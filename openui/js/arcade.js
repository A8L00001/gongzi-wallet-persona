// No budget, URL or saved stamp access. Each game lives only in its own panel.
(() => {
  const dialog = document.getElementById('arcade');
  const menu = document.getElementById('arcade-menu');
  const back = document.getElementById('arcade-back');
  const stage = document.getElementById('arcade-stage');
  const title = document.getElementById('arcade-title');
  const games = new Map();
  let selected = null;

  function showMenu() {
    stage.replaceChildren();
    stage.hidden = back.hidden = true;
    menu.hidden = false;
    title.textContent = document.querySelector('.arcade-open strong').textContent;
    dialog.scrollTop = 0;
    selected?.focus();
    selected = null;
  }

  for (const button of menu.querySelectorAll('[data-game]')) {
    const id = button.dataset.game;
    const mount = globalThis.PaydayArcadeModes?.[id];
    if (!mount) {
      button.disabled = true;
      continue;
    }
    button.addEventListener('click', () => {
      const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
      const key = lang + ':' + id;
      selected = button;
      menu.hidden = true;
      stage.hidden = back.hidden = false;
      title.textContent = button.querySelector('strong').textContent;

      // Detach, rather than discard, a game when returning to the menu.
      if (!games.has(key)) {
        const panel = document.createElement('div');
        panel.className = 'arcade-game';
        stage.replaceChildren(panel);
        mount(panel, lang);
        games.set(key, panel);
      } else {
        stage.replaceChildren(games.get(key));
      }
      dialog.scrollTop = 0;
      title.focus({ preventScroll: true });
    });
  }

  back.addEventListener('click', showMenu);
  document.getElementById('arcade-close').addEventListener('click', () => dialog.close());
  for (const button of document.querySelectorAll('[aria-controls="arcade"]')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      showMenu();
      dialog.showModal();
    });
  }
})();
