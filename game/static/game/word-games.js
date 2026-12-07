(() => {
  const randomUnique = (n, alphabet) => {
    const chars = [...alphabet];
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.slice(0, n).join('');
  };
  const secretForm = document.querySelector('[data-secret-form]');
  if (secretForm) {
    let answer = '';
    const output = document.querySelector('[data-secret-output]');
    const input = secretForm.querySelector('input');
    document.querySelector('[data-secret-new]').addEventListener('click', () => {
      answer = randomUnique(4, '0123456789');
      output.textContent = 'Загадка готова. В коде 4 разные цифры.';
      input.value = '';
    });
    secretForm.addEventListener('submit', event => {
      event.preventDefault();
      const guess = input.value;
      if (!answer) { output.textContent = 'Сначала нажмите «Новая загадка».'; return; }
      if (new Set(guess).size !== 4) { output.textContent = 'Цифры не должны повторяться.'; return; }
      const exact = [...guess].filter((digit, i) => answer[i] === digit).length;
      const misplaced = [...guess].filter((digit, i) => answer.includes(digit) && answer[i] !== digit).length;
      if (exact === 4) { output.textContent = `Верно! Код ${answer}. Нажмите «Новая загадка», чтобы сыграть ещё.`; answer = ''; }
      else output.textContent = `На месте: ${exact}. Есть в коде, но стоят не там: ${misplaced}.`;
    });
  }
  const wordForm = document.querySelector('[data-word-form]');
  if (wordForm) {
    const words = ['арбуз','билет','ветер','город','доска','жизнь','замок','игрок','книга','кошка','масло','небо','океан','пламя','радость','салют','театр','улица','фильм','хлеб'];
    let answer = '';
    let attempts = 0;
    const output = document.querySelector('[data-word-output]');
    const input = wordForm.querySelector('input');
    document.querySelector('[data-word-new]').addEventListener('click', () => {
      answer = words[Math.floor(Math.random() * words.length)];
      attempts = 0; input.value = '';
      output.textContent = 'Загадано слово из 5 букв. У вас 6 попыток.';
    });
    wordForm.addEventListener('submit', event => {
      event.preventDefault();
      const guess = input.value.trim().toLowerCase();
      if (!answer) { output.textContent = 'Сначала нажмите «Новое слово».'; return; }
      if ([...guess].length !== 5) { output.textContent = 'Введите слово ровно из 5 букв.'; return; }
      attempts++;
      const marks = [...guess].map((letter, i) => answer[i] === letter ? '🟩' : answer.includes(letter) ? '🟨' : '⬛').join('');
      if (guess === answer) { output.textContent = `Угадали за ${attempts} ${attempts === 1 ? 'попытку' : 'попыток'}! Слово: ${answer}.`; answer = ''; }
      else if (attempts >= 6) { output.textContent = `${marks} Попытки закончились. Было слово «${answer}».`; answer = ''; }
      else output.textContent = `${marks} Осталось попыток: ${6 - attempts}.`;
      input.value = '';
    });
  }
})();
