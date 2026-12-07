"""Страницы сайта. Представления асинхронные, чтобы работать с комнатами
в том же потоке событий, что и игровой цикл."""
import json
import random
import socket
import time

from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils.http import urlencode
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from . import profiles, rooms
from .engine import MODES, WEAPON_ORDER, WEAPONS
from .skins import RARITIES, SKINS
from .world import MAPS


TABLE_GAMES = {
    "monopoly": "Монополия", "uno": "UNO", "chess": "Шахматы",
    "checkers": "Шашки", "durak": "Дурак", "password": "Отгадай пароль",
    "word": "Отгадай слово",
}
TABLE_ROOMS = {}
TABLE_ROOM_TTL = 60 * 60 * 4


def _clean_table_rooms():
    cutoff = time.time() - TABLE_ROOM_TTL
    for code, room in list(TABLE_ROOMS.items()):
        if room["created"] < cutoff:
            TABLE_ROOMS.pop(code, None)


def _new_code():
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ"
    while True:
        code = "".join(random.choices(alphabet, k=4))
        if code not in TABLE_ROOMS and rooms.get_handle(code) is None:
            return code


def _safe_nick(value):
    return " ".join(str(value or "Игрок").split())[:16] or "Игрок"


def _table_payload(room):
    return {"code": room["code"], "game": room["game"], "gameName": TABLE_GAMES[room["game"]],
            "host": room["host"], "players": list(room["players"]), "settings": room.get("settings", {}),
            "created": room["created"]}


def _game_settings(raw):
    try:
        values = json.loads(raw or "{}")
    except (TypeError, ValueError):
        return {}
    if not isinstance(values, dict):
        return {}
    safe = {}
    for key, value in list(values.items())[:24]:
        if not isinstance(key, str) or len(key) > 32:
            continue
        if isinstance(value, bool) or value is None:
            safe[key] = value
        elif isinstance(value, (int, float)):
            safe[key] = value
        elif isinstance(value, str):
            safe[key] = value[:48]
    return safe


def _lan_ip() -> str | None:
    """IP компьютера в локальной сети. Пакеты при этом никуда не отправляются."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("10.255.255.255", 1))
        return sock.getsockname()[0]
    except OSError:
        return None
    finally:
        sock.close()


def _base_url(request) -> str:
    """Адрес для друзей: по localhost с другого компьютера не зайти."""
    host = request.get_host().rsplit(":", 1)[0]
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "[::1]"):
        return f"http://{_lan_ip() or host}:{request.get_port()}"
    return f"{request.scheme}://{request.get_host()}"


def _catalog() -> dict:
    return {
        "skins": SKINS,
        "rarities": RARITIES,
        "weapons": {key: weapon["name"] for key, weapon in WEAPONS.items()},
        "weaponTypes": {key: weapon["cat"] for key, weapon in WEAPONS.items()},
        "order": WEAPON_ORDER,
        "goldPrices": profiles.SKIN_GOLD_PRICE,
        "sprays": profiles.SPRAYS,
    }


@require_GET
async def lobby(request):
    """Главное меню: вход в игру, кейсы, инвентарь, спреи и профиль на одной странице."""
    return render(request, "game/lobby.html", {
        "catalog": _catalog(),
        "base_url": _base_url(request),
        "missing": request.GET.get("missing", "")[:8],
        # Keep the player's name when a stale/expired room sends them back.
        "nick": request.GET.get("nick", "")[:16],
        "full": "full" in request.GET,
        "modes": [
            {"id": key, "name": mode["name"], "text": mode["text"],
             "default": mode["target"][0] if mode["target"] else "",
             "min": mode["target"][1] if mode["target"] else "",
             "max": mode["target"][2] if mode["target"] else "",
             "unit": "побед в раундах" if mode["rounds"] else "убийств"}
            for key, mode in MODES.items()
        ],
        "maps": MAPS.values(),
        "table_games": [{"id": key, "name": value} for key, value in TABLE_GAMES.items()],
    })


@require_POST
async def create_game_lobby(request):
    game_id = request.POST.get("game", "")
    nick = _safe_nick(request.POST.get("nick"))
    settings = _game_settings(request.POST.get("settings"))
    if game_id in ("onegun", "shooter"):
        mode = "onegun" if game_id == "onegun" else settings.get("mode", "tdm")
        if mode not in MODES or (game_id == "onegun" and mode != "onegun"):
            mode = "onegun" if game_id == "onegun" else "tdm"
        fallback_target = 10 if game_id == "onegun" else MODES[mode]["target"][0] if MODES[mode]["target"] else None
        target = settings.get("target", fallback_target)
        if isinstance(target, bool) or not isinstance(target, int):
            target = fallback_target
        bounds = MODES[mode]["target"]
        if bounds and not bounds[1] <= target <= bounds[2]:
            target = fallback_target
        map_id = settings.get("map", request.POST.get("map", "depot"))
        if map_id not in MAPS:
            map_id = "depot"
        room_obj = rooms.create_room(mode, target, map_id, game_id=game_id)
        return redirect(f"{reverse('room', kwargs={'code': room_obj.code})}?{urlencode({'nick': nick})}")
    if game_id not in TABLE_GAMES:
        return redirect(reverse("lobby"))
    _clean_table_rooms()
    code = _new_code()
    TABLE_ROOMS[code] = {"code": code, "game": game_id, "host": nick, "players": [nick],
                         "settings": settings, "created": time.time()}
    return redirect(f"{reverse('game_lobby', kwargs={'code': code})}?{urlencode({'nick': nick})}")


@require_POST
async def join_game_lobby(request):
    code = request.POST.get("code", "").strip().upper()[:4]
    game_id = request.POST.get("game", "")
    nick = _safe_nick(request.POST.get("nick"))
    handle = rooms.get_handle(code)
    if handle is not None:
        if game_id in ("onegun", "shooter") and handle.game_id == game_id:
            return redirect(f"{reverse('room', kwargs={'code': code})}?{urlencode({'nick': nick})}")
    _clean_table_rooms()
    room = TABLE_ROOMS.get(code)
    if room and room["game"] == game_id:
        if nick not in room["players"] and len(room["players"]) < 12:
            room["players"].append(nick)
        return redirect(f"{reverse('game_lobby', kwargs={'code': code})}?{urlencode({'nick': nick})}")
    return redirect(f"{reverse('lobby')}?{urlencode({'missing': code, 'nick': nick})}#play")


@require_GET
def game_lobby(request, code):
    _clean_table_rooms()
    room = TABLE_ROOMS.get(code.upper())
    if not room:
        return redirect(reverse("lobby"))
    nick = _safe_nick(request.GET.get("nick"))
    if nick not in room["players"] and len(room["players"]) < 12:
        room["players"].append(nick)
    return render(request, "game/game_lobby.html", {"room": _table_payload(room), "nick": nick,
                 "base_url": _base_url(request)})


@require_GET
def game_lobby_api(request, code):
    _clean_table_rooms()
    room = TABLE_ROOMS.get(code.upper())
    if not room:
        return JsonResponse({"error": "Лобби не найдено"}, status=404)
    return JsonResponse(_table_payload(room))


@require_POST
async def create(request):
    if rooms.is_full():
        return redirect(f"{reverse('lobby')}?full=1")
    mode = request.POST.get("mode", "tdm")
    try:
        target = int(request.POST.get("target", ""))
    except ValueError:
        target = None
    room_obj = rooms.create_room(mode, target, request.POST.get("map", "depot"))
    nick = request.POST.get("nick", "").strip()[:16]
    room_url = reverse("room", kwargs={"code": room_obj.code})
    return redirect(f"{room_url}?{urlencode({'nick': nick})}" if nick else room_url)


@require_GET
async def room(request, code):
    handle = rooms.get_handle(code)
    if handle is None:
        return redirect(f"{reverse('lobby')}?{urlencode({'missing': code[:8], 'nick': request.GET.get('nick', '')[:16]})}")
    room_obj = handle.room
    return render(request, "game/room.html", {
        "code": room_obj.code,
        "game_id": handle.game_id,
        "nick": request.GET.get("nick", "")[:16],
        "mode_name": room_obj.cfg["name"],
        "map_name": room_obj.map.name,
        "has_teams": not room_obj.cfg["ffa"],
        "has_shop": room_obj.cfg["shop"],
        "is_defuse": room_obj.mode == "defuse",
        "config": {
            "code": room_obj.code,
            "nick": request.GET.get("nick", "")[:16],
            "base": _base_url(request),
            "share": f"{_base_url(request)}/room/{room_obj.code}/",
        },
    })


@require_GET
async def rooms_api(request):
    return JsonResponse({"rooms": rooms.list_rooms()})


# ---------- Профиль и кейсы ----------
# Эти представления обычные, а не асинхронные: они работают с базой, а не с комнатами.
# CSRF не нужен: доступ даёт код профиля в теле запроса, а не куки браузера.

def _json_body(request) -> dict:
    try:
        data = json.loads(request.body or b"{}")
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


@require_GET
def inventory(request):
    """Старый адрес инвентаря: теперь это вкладка главного меню."""
    return redirect(f"{reverse('lobby')}#cases")


@csrf_exempt
@require_POST
def profile_api(request):
    """С кодом возвращает его профиль, а без кода создаёт новый."""
    code = _json_body(request).get("code")
    if not code:
        return JsonResponse(profiles.payload(profiles.create_profile()))
    profile = profiles.get_profile(code)
    if profile is None:
        return JsonResponse({"error": "Профиль с таким кодом не найден"}, status=404)
    return JsonResponse(profiles.payload(profile))


@csrf_exempt
@require_POST
def open_case_api(request):
    data = _json_body(request)
    profile = profiles.get_profile(data.get("code"))
    if profile is None:
        return JsonResponse({"error": "Профиль не найден"}, status=404)
    case_type = data.get("type", "free")
    reward = profiles.open_case(profile, case_type if isinstance(case_type, str) else "")
    if reward is None:
        return JsonResponse({"error": "Такого кейса нет или он закончился. Обычный кейс стоит 100 кредитов."}, status=409)
    result = {"reward": reward, "profile": profiles.payload(profile)}
    if reward["type"] == "skin":
        result["skin"] = reward["id"]
    return JsonResponse(result)


@csrf_exempt
@require_POST
def buy_case_api(request):
    data = _json_body(request)
    profile = profiles.get_profile(data.get("code"))
    case_type = data.get("type")
    if profile is None:
        return JsonResponse({"error": "Профиль не найден"}, status=404)
    if not profiles.buy_case(profile, case_type):
        return JsonResponse({"error": "Не хватает золота/кредитов или выбран неверный кейс"}, status=409)
    return JsonResponse(profiles.payload(profile))


@csrf_exempt
@require_POST
def buy_skin_api(request):
    data = _json_body(request)
    profile = profiles.get_profile(data.get("code"))
    if profile is None:
        return JsonResponse({"error": "Профиль не найден"}, status=404)
    if not profiles.buy_skin(profile, data.get("skin")):
        return JsonResponse({"error": "Не хватает золота или скин не найден"}, status=409)
    return JsonResponse(profiles.payload(profile))


@csrf_exempt
def market_api(request):
    if request.method == "GET":
        return JsonResponse({"listings": profiles.market_payload()})
    if request.method != "POST":
        return JsonResponse({"error": "Метод не поддерживается"}, status=405)
    data = _json_body(request)
    profile = profiles.get_profile(data.get("code"))
    if profile is None:
        return JsonResponse({"error": "Профиль не найден"}, status=404)
    action = data.get("action")
    if action == "listings":
        return JsonResponse({"listings": profiles.market_payload(profile)})
    if action == "list":
        raw_price = data.get("price")
        try:
            price = int(raw_price) if not isinstance(raw_price, bool) else 0
        except (TypeError, ValueError, OverflowError):
            price = 0
        ok = profiles.list_skin(profile, data.get("skin"), price)
        error = "Не удалось выставить скин: проверьте владение, цену и что скин не надет"
    elif action == "buy":
        ok = profiles.buy_listing(profile, data.get("listing"))
        error = "Сделка недоступна, это ваше объявление или не хватает золота"
    elif action == "cancel":
        ok = profiles.cancel_listing(profile, data.get("listing"))
        error = "Объявление не найдено"
    else:
        return JsonResponse({"error": "Неизвестное действие рынка"}, status=400)
    if not ok:
        return JsonResponse({"error": error}, status=409)
    profile.refresh_from_db()
    return JsonResponse({"profile": profiles.payload(profile), "listings": profiles.market_payload(profile)})


@csrf_exempt
@require_POST
def equip_api(request):
    data = _json_body(request)
    profile = profiles.get_profile(data.get("code"))
    if profile is None:
        return JsonResponse({"error": "Профиль не найден"}, status=404)
    if not profiles.set_equipped(profile, data.get("skin"), bool(data.get("equip", True))):
        return JsonResponse({"error": "Этого скина нет в инвентаре"}, status=409)
    return JsonResponse(profiles.payload(profile))
