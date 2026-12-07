(function () {
  const panel = document.getElementById('selected-game-panel');
  const createForm = document.getElementById('new-game-lobby-form');
  const gameInput = document.getElementById('selected-game-id');
  if (!panel || !createForm) return;
  const joinForm = document.getElementById('join-game-lobby-form');
  const nickInput = createForm.querySelector('[name="nick"]');
  const mapChoice = createForm.querySelector('.map-choice');
  const titles = {monopoly:'\u041c\u043e\u043d\u043e\u043f\u043e\u043b\u0438\u044f',uno:'UNO',onegun:'\u041e\u0434\u0438\u043d \u043f\u0438\u0441\u0442\u043e\u043b\u0435\u0442',chess:'\u0428\u0430\u0445\u043c\u0430\u0442\u044b',checkers:'\u0428\u0430\u0448\u043a\u0438',password:'\u041e\u0442\u0433\u0430\u0434\u0430\u0439 \u043f\u0430\u0440\u043e\u043b\u044c',word:'\u041e\u0442\u0433\u0430\u0434\u0430\u0439 \u0441\u043b\u043e\u0432\u043e',durak:'\u0414\u0443\u0440\u0430\u043a',shooter:'3D \u0448\u0443\u0442\u0435\u0440'};
  document.querySelectorAll('[data-game-pick]').forEach(button => button.addEventListener('click', () => {
    const game = button.dataset.gamePick;
    const secretControls = document.querySelector('[data-secret-new]').closest('.mini-game');
    const wordControls = document.querySelector('[data-word-new]').closest('.mini-game');
    secretControls.hidden = game !== 'password';
    wordControls.hidden = game !== 'word';
    gameInput.value = game;
    panel.querySelector('#selected-game-title').textContent = titles[game];
    panel.hidden = false;
    mapChoice.hidden = !['onegun','shooter'].includes(game);
    joinForm.querySelector('.selected-game-id').value = game;
    joinForm.querySelector('.selected-nick').value = nickInput.value || 'Игрок';
    nickInput.oninput = () => { joinForm.querySelector('.selected-nick').value = nickInput.value || 'Игрок'; };
    panel.scrollIntoView({behavior:'smooth',block:'center'});
  }));
  joinForm.addEventListener('submit', () => { joinForm.querySelector('.selected-nick').value = nickInput.value || 'Игрок'; });
})();
