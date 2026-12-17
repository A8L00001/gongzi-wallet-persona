/* Wallet Arcade · Weekend Market. One visit per stall; the album lasts only
   while this game is mounted. Nothing here can debit the sandbox wallets. */
;(globalThis.PaydayArcadeModes ||= {}).market = function mount(container, lang) {
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const stalls = [
    { id: 'projector', name: t('投影仪', 'Projector'), price: 300,
      pitch: t('想给整条街放电影？还差一块大白幕。', 'A film for the whole block! All you need is a big white screen.'),
      clue: t('一根弦都没断', 'Six strings, all intact') },
    { id: 'guitar', name: t('木吉他', 'Acoustic guitar'), price: 240,
      pitch: t('琴声够响，得想办法让后排听见你唱。', 'The guitar sounds great. Can the back row hear you sing?'),
      clue: t('一束光，专照主角', 'A beam for the star') },
    { id: 'light', name: t('聚光灯', 'Spotlight'), price: 120,
      pitch: t('照亮台上的你，或让你的影子登台。', 'Light up the stage for yourself or your shadow.'),
      clue: t('晒在晾衣绳上的一片白', 'Something white on a clothesline') },
    { id: 'sheet', name: t('白床单', 'White sheet'), price: 150,
      pitch: t('挂起来，正好接住一束光。', 'Hang it up and see what the light brings.'),
      clue: t('试音：喂，喂，听得见吗？', 'Check, one, two. Is this thing on?') },
    { id: 'mic', name: t('麦克风', 'Microphone'), price: 150,
      pitch: t('有伴奏就唱，只有灯光就讲段子。', 'Sing with a band, or tell jokes under the lights.') }
  ];
  const combos = [
    { pair: ['projector', 'sheet'], name: t('露天影院', 'Outdoor Cinema'),
      reward: t('整条街都来了，连飞蛾都坐了第一排。', 'The whole block showed up. The moths took the front row.') },
    { pair: ['guitar', 'mic'], name: t('屋顶演唱会', 'Rooftop Concert'),
      reward: t('楼下敲了三下天花板。是安可吧？', 'Three knocks from downstairs. An encore, right?') },
    { pair: ['light', 'sheet'], name: t('手影剧场', 'Shadow Theatre'),
      reward: t('两根手指演小兔，一只猫演大反派。', 'Two fingers play the bunny. Your cat plays the villain.') },
    { pair: ['light', 'mic'], name: t('单口喜剧夜', 'Comedy Night'),
      reward: t('钱包一打开，全场都笑了。', 'You opened your wallet. The crowd cracked up.') }
  ];
  const album = new Set();
  let index = 0, coins = 500;
  const basket = new Set();
  const make = (tag, text, name) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = 'arcade-game-' + name;
    return el;
  };
  // Tiny original price-tag illustrations. Only fixed, local shapes are used.
  function art(item) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '84');
    svg.setAttribute('height', '52');
    svg.setAttribute('viewBox', '0 0 84 52');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.flexShrink = '0';
    const shapes = {
      projector: '<path fill="#ffe84a" d="M56 22 79 8v34L56 32Z"/><rect x="6" y="12" width="54" height="29" rx="6" fill="#b8f36b"/><path d="M14 42v3m34-3v3M14 22h10m-10 5h10m-10 5h10"/><circle cx="46" cy="26" r="12" fill="#fff"/><circle cx="46" cy="26" r="7" fill="#91ccff"/><path d="m45 23-2 2"/>',
      guitar: '<path d="M25 21C8 15 2 40 20 45q10 3 15-8c12 2 17-8 10-17s-14-10-20 1Z" fill="#ffae67"/><path d="m35 23 31-18 10 2 2 6-10 1-30 16Z" fill="#ffe84a"/><circle cx="33" cy="28" r="5" fill="#292720"/><path d="m17 30 5 9M65 3l2 4m5-4 1 4"/>',
      light: '<path fill="#ffe84a" d="m45 16 31-12v38L45 30Z"/><path d="M29 29v10m0 0-12 8m12-8 12 8"/><path d="M7 22q0-7 7-7h18l15-6v28l-15-6H14q-7 0-7-9Z" fill="#a3beff"/><path d="M17 20v6m6-6v6"/><circle cx="30" cy="34" r="4" fill="#ff91c3"/>',
      sheet: '<path d="M2 5q40 13 80 0"/><path fill="white" d="M14 9q28 7 56 0v32q-8 6-19 2t-20 0-17-2Z"/><path d="m22 6-1 10m39-10 1 10" stroke-width="5"/><path d="M24 25v10m34-14v13" stroke="#a3beff"/>',
      mic: '<path d="m49 31-26 15-5-7 21-23Z" fill="#ff91c3"/><circle cx="52" cy="18" r="15" fill="#bcafff"/><path d="m40 9 21 21m-13-24 16 16m-25-4 13 13m-5-10 13-13m-22 21-5 4M18 43q-8 7-10-1"/>'
    };
    svg.innerHTML = '<g fill="none" stroke="#27241e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + shapes[item.id] + '</g>';
    return svg;
  }
  const status = make('p', '', 'status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  const stage = make('div', '', 'market');
  stage.style.cssText = 'display:grid;gap:9px;min-width:0';
  container.replaceChildren(status, stage);

  function action(key, label, run, disabled = false) {
    const b = make('button', label);
    b.type = 'button';
    b.dataset.action = key;
    b.disabled = disabled;
    b.addEventListener('click', () => {
      if (!b.disabled && stage.contains(b)) run();
    });
    return b;
  }
  function names(ids) {
    return stalls.filter(item => ids.has(item.id)).map(item => item.name).join(' + ');
  }
  function decide(buy) {
    const item = stalls[index];
    if (!item || (buy && item.price > coins)) return;
    if (buy) {
      coins -= item.price;
      basket.add(item.id);
    }
    index++;
    render(true);
  }
  function render(moveFocus) {
    stage.replaceChildren();
    const heading = make('h3', '', 'title');
    heading.tabIndex = -1;
    const actions = make('div', '', 'actions');
    const item = stalls[index];
    if (item) {
      status.textContent = t('第 ' + (index + 1) + '/5 摊 · 还剩 ' + coins + ' 币', 'Stall ' + (index + 1) + '/5 · ' + coins + ' coins left');
      const row = make('div', '', 'market-item');
      row.style.cssText = 'display:flex;align-items:center;gap:12px;background:#fff6cd;border:2px solid currentColor;border-radius:13px;padding:8px';
      heading.textContent = item.name + ' · ' + item.price + t(' 币', ' coins');
      row.append(art(item), heading);
      if (index === 0) stage.append(make('p', t('用 500 虚拟币搭出隐藏组合。过摊不回头！', 'Make a secret combo with 500 play coins. No going back!')));
      stage.append(row, make('p', item.pitch));
      if (item.clue) stage.append(make('small', t('下摊线索：', 'Next stall: ') + item.clue));
      if (basket.size) stage.append(make('p', t('已买：', 'Bag: ') + names(basket)));
      const short = item.price - coins;
      actions.append(
        action('buy', short > 0 ? t('还差 ' + short + ' 币', short + ' coins short') : t('买下', 'Buy'), () => decide(true), short > 0),
        action('pass', t('跳过', 'Pass'), () => decide(false))
      );
    } else {
      const wins = combos.filter(combo => combo.pair.every(id => basket.has(id)));
      wins.forEach(combo => album.add(combo));
      status.textContent = t('收摊 · 花了 ' + (500 - coins) + ' 币 · 还剩 ' + coins + ' 币', 'Market closed · ' + (500 - coins) + ' spent · ' + coins + ' left');
      heading.textContent = wins.length ? wins.map(c => c.name).join(' + ') : t('这次没凑成组合', 'No match this time');
      stage.append(heading);
      if (wins.length) {
        wins.forEach(combo => {
          stage.append(make('strong', names(new Set(combo.pair))), make('p', combo.reward));
        });
      } else {
        stage.append(make('p', basket.size ? t('已买：', 'Bag: ') + names(basket) : t('空手而归，钱包毫发无伤。', 'Empty bag. Wallet in mint condition.')));
        stage.append(make('p', t('提示：试试把第 1 摊的光投到第 4 摊的布上。', 'Hint: Aim the beam from stall 1 at the fabric from stall 4.')));
      }
      stage.append(make('small', t('本次游玩已发现 ', 'Combos found this session: ') + album.size + '/4' + (album.size === 4 ? t(' · 全部集齐！', ' · Full set!') : '')));
      actions.append(action('replay', t('再逛一次', 'Play again'), () => {
        index = 0;
        coins = 500;
        basket.clear();
        render(true);
      }));
    }
    stage.append(actions);
    if (moveFocus) heading.focus();
  }
  render(false);
};
