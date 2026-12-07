(function () {
  const panel = document.getElementById('selected-game-panel');
  const createForm = document.getElementById('new-game-lobby-form');
  const dialog = document.getElementById('game-settings-dialog');
  if (!panel || !createForm || !dialog) return;
  const joinForm = document.getElementById('join-game-lobby-form');
  const gameInput = document.getElementById('selected-game-id');
  const settingsInput = document.getElementById('selected-game-settings');
  const nickInput = createForm.querySelector('[name="nick"]');
  const mapSelect = createForm.querySelector('[name="map"]');
  const mapChoice = createForm.querySelector('.map-choice');
  const title = document.getElementById('game-settings-title');
  const fields = document.getElementById('game-settings-fields');
  const labels = {
    players:'\u0418\u0433\u0440\u043e\u043a\u0438', cash:'\u0421\u0442\u0430\u0440\u0442\u043e\u0432\u044b\u0439 \u0431\u0430\u043d\u043a', fast:'\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0438\u0433\u0440\u0430', auction:'\u0410\u0443\u043a\u0446\u0438\u043e\u043d \u043d\u0435\u043f\u0440\u0438\u043a\u0443\u043f\u043b\u0435\u043d\u043d\u044b\u0445 \u0443\u043b\u0438\u0446', hand:'\u041a\u0430\u0440\u0442 \u043d\u0430 \u0440\u0443\u043a\u0435', stacking:'\u0421\u043a\u043b\u0430\u0434\u044b\u0432\u0430\u0442\u044c +2 / +4', score:'\u041e\u0447\u043a\u0438 \u0434\u043e \u043f\u043e\u0431\u0435\u0434\u044b', map:'\u041a\u0430\u0440\u0442\u0430', target:'\u0426\u0435\u043b\u044c \u043f\u043e \u043e\u0447\u043a\u0430\u043c', buffs:'\u0411\u0430\u0444\u0444\u043e\u0432 \u043d\u0430 \u0432\u044b\u0431\u043e\u0440 \u043f\u0440\u043e\u0438\u0433\u0440\u0430\u0432\u0448\u0435\u043c\u0443', clock:'\u041a\u043e\u043d\u0442\u0440\u043e\u043b\u044c \u0432\u0440\u0435\u043c\u0435\u043d\u0438', increment:'\u0414\u043e\u0431\u0430\u0432\u043a\u0430 \u0437\u0430 \u0445\u043e\u0434', variant:'\u0412\u0430\u0440\u0438\u0430\u043d\u0442', rules:'\u041f\u0440\u0430\u0432\u0438\u043b\u0430', capture:'\u041e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0435 \u0432\u0437\u044f\u0442\u0438\u0435', attempts:'\u041f\u043e\u043f\u044b\u0442\u043e\u043a', digits:'\u0426\u0438\u0444\u0440 \u0432 \u043f\u0430\u0440\u043e\u043b\u0435', repeats:'\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044c \u043f\u043e\u0432\u0442\u043e\u0440\u044b', length:'\u0414\u043b\u0438\u043d\u0430 \u0441\u043b\u043e\u0432\u0430', mode:'\u0420\u0435\u0436\u0438\u043c', deck:'\u041a\u043e\u043b\u043e\u0434\u0430'
  };
  const schema = {
    monopoly:{players:{type:'select',value:4,options:[2,3,4,5,6]},cash:{type:'select',value:1500,options:[1000,1500,2000]},fast:{type:'check',value:false},auction:{type:'check',value:true}},
    uno:{players:{type:'select',value:4,options:[2,3,4,5,6,7,8]},hand:{type:'select',value:7,options:[5,7]},stacking:{type:'check',value:false},score:{type:'select',value:500,options:[200,300,500]}},
    onegun:{map:{type:'map',value:'depot'},target:{type:'select',value:10,options:[5,10,15,20]},buffs:{type:'fixed',value:5}},
    chess:{clock:{type:'select',value:'10+0',options:['1+0','3+0','5+0','10+0','15+10','30+0']},variant:{type:'select',value:'classic',options:['classic','960']}},
    checkers:{rules:{type:'select',value:'russian',options:['russian','international']},capture:{type:'check',value:true},players:{type:'select',value:1,options:[1,3,5]}},
    password:{digits:{type:'select',value:4,options:[3,4,5,6]},attempts:{type:'select',value:10,options:[6,8,10,12]},repeats:{type:'check',value:false}},
    word:{length:{type:'select',value:5,options:[4,5,6,7]},attempts:{type:'select',value:6,options:[4,6,8,10]}},
    durak:{mode:{type:'select',value:'podkidnoy',options:['podkidnoy','transfer']},deck:{type:'select',value:36,options:[24,36,52]},players:{type:'select',value:4,options:[2,3,4,5,6]}},
    shooter:{map:{type:'map',value:'depot'},mode:{type:'select',value:'tdm',options:['tdm','ffa','gungame']},target:{type:'select',value:10,options:[5,10,15,20]}}
  };
  const gameNames = {monopoly:'\u041c\u043e\u043d\u043e\u043f\u043e\u043b\u0438\u044f',uno:'UNO',onegun:'\u041e\u0434\u0438\u043d \u043f\u0438\u0441\u0442\u043e\u043b\u0435\u0442',chess:'\u0428\u0430\u0445\u043c\u0430\u0442\u044b',checkers:'\u0428\u0430\u0448\u043a\u0438',password:'\u041e\u0442\u0433\u0430\u0434\u0430\u0439 \u043f\u0430\u0440\u043e\u043b\u044c',word:'\u041e\u0442\u0433\u0430\u0434\u0430\u0439 \u0441\u043b\u043e\u0432\u043e',durak:'\u041a\u0430\u0440\u0442\u044b: \u0434\u0443\u0440\u0430\u043a',shooter:'3D \u0448\u0443\u0442\u0435\u0440'};
  const storageKey = game => `poligon.gameSettings.${game}`;
  function getSettings(game) {
    const defaults = Object.fromEntries(Object.entries(schema[game]).map(([key, item]) => [key, item.value]));
    try { return {...defaults, ...JSON.parse(localStorage.getItem(storageKey(game)) || '{}')}; } catch { return defaults; }
  }
  function syncSettings(game) { if (game && schema[game]) settingsInput.value = JSON.stringify(getSettings(game)); }
  function addField(game, key, item, values) {
    const label = document.createElement('label'); label.className = 'game-setting-field';
    const caption = document.createElement('span'); caption.textContent = labels[key] || key; label.append(caption);
    if (item.type === 'check') {
      label.classList.add('is-check'); const input = document.createElement('input'); input.type = 'checkbox'; input.checked = Boolean(values[key]); input.name = key; label.append(input);
    } else if (item.type === 'fixed') {
      const output = document.createElement('strong'); output.textContent = String(item.value); label.append(output);
    } else {
      const select = document.createElement('select'); select.name = key;
      const options = item.type === 'map' ? [...mapSelect.options].map(option => option.value) : item.options;
      for (const value of options) { const option = document.createElement('option'); option.value = value; option.textContent = item.type === 'map' ? [...mapSelect.options].find(source => source.value === value)?.textContent || value : String(value); if (String(value) === String(values[key])) option.selected = true; select.append(option); }
      label.append(select);
    }
    fields.append(label);
  }
  function openSettings(game) {
    if (!schema[game]) return; title.textContent = `${gameNames[game]} - \u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438`; fields.replaceChildren();
    const values = getSettings(game); for (const [key,item] of Object.entries(schema[game])) addField(game,key,item,values);
    dialog.dataset.game = game; dialog.showModal();
  }
  document.querySelectorAll('[data-game-settings]').forEach(button => button.addEventListener('click', () => openSettings(button.dataset.gameSettings)));
  document.getElementById('game-settings-cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.getElementById('game-settings-form').addEventListener('submit', event => {
    event.preventDefault(); const game = dialog.dataset.game; const values = getSettings(game);
    for (const [key,item] of Object.entries(schema[game])) { const input = event.currentTarget.elements.namedItem(key); if (!input || item.type === 'fixed') continue; values[key] = item.type === 'check' ? input.checked : (item.type === 'select' && typeof item.value === 'number' ? Number(input.value) : input.value); }
    localStorage.setItem(storageKey(game), JSON.stringify(values)); syncSettings(game);
    if (game === gameInput.value && values.map) mapSelect.value = values.map;
    dialog.close();
  });
  document.querySelectorAll('[data-game-pick]').forEach(button => button.addEventListener('click', () => {
    const game = button.dataset.gamePick;
    const secretControls = document.querySelector('[data-secret-new]').closest('.mini-game');
    const wordControls = document.querySelector('[data-word-new]').closest('.mini-game');
    secretControls.hidden = game !== 'password'; wordControls.hidden = game !== 'word';
    gameInput.value = game; syncSettings(game);
    panel.querySelector('#selected-game-title').textContent = gameNames[game]; panel.hidden = false;
    mapChoice.hidden = !['onegun','shooter'].includes(game);
    const settings = getSettings(game); if (settings.map) mapSelect.value = settings.map;
    joinForm.querySelector('.selected-game-id').value = game;
    joinForm.querySelector('.selected-nick').value = nickInput.value || '\u0418\u0433\u0440\u043e\u043a';
    nickInput.oninput = () => { joinForm.querySelector('.selected-nick').value = nickInput.value || '\u0418\u0433\u0440\u043e\u043a'; };
    panel.scrollIntoView({behavior:'smooth',block:'center'});
  }));
  joinForm.addEventListener('submit', () => { joinForm.querySelector('.selected-nick').value = nickInput.value || '\u0418\u0433\u0440\u043e\u043a'; });
  createForm.addEventListener('submit', () => { const values = getSettings(gameInput.value); if (values.map) mapSelect.value = values.map; syncSettings(gameInput.value); });
})();
