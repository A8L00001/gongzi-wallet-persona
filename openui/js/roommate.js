(globalThis.PaydayArcadeModes ||= {}).roommate = function mount(container, lang) {
  'use strict';
  const zh = lang === 'zh';
  const t = (cn, en) => zh ? cn : en;
  // The first two items solve the two needs. The third is a tempting extra.
  const rounds = [
    {
      title: t('搬家第一晚', 'Move-in night'),
      prompt: t('牛奶得冷藏，今晚还得有床睡。', 'Keep the milk cold and get a bed for tonight.'),
      items: [
        ['fridge', t('冰箱', 'Fridge'), 300],
        ['bed', t('床', 'Bed'), 220],
        ['swing', t('秋千', 'Swing'), 180]
      ],
      order: [0, 2, 1],
      win: t('牛奶有了冷窝，你们有了暖窝。', 'Cold milk, warm bed. Everyone has a home.'),
      miss: [
        t('没买冰箱。今晚的任务变成了喝完所有牛奶。', 'No fridge. Now you have to finish all the milk.'),
        t('没买床。牛奶住进去了，你们还得打地铺。', 'No bed. The milk moved in, but you’re sleeping on the floor.')
      ],
      double: t('两台冰箱，没买床。牛奶睡双间，你俩打地铺。', 'Two fridges, no bed. The milk gets a suite. You get the floor.'),
      extra: t('两架秋千，没冰箱也没床。客厅先开了游乐园。', 'Two swings, no fridge or bed. At least the playground is open.')
    },
    {
      title: t('深夜面馆', 'Midnight noodles'),
      prompt: t('厨房没通燃气。要烧水煮面，也要有筷子吃面。', 'No gas yet. Cook the noodles and eat them with chopsticks.'),
      items: [
        ['pot', t('电煮锅', 'Electric pot'), 160],
        ['chopsticks', t('筷子套装', 'Chopstick set'), 40],
        ['mic', t('麦克风', 'Microphone'), 140]
      ],
      order: [2, 1, 0],
      win: t('一锅热面，两双筷子。深夜食堂开张！', 'Hot noodles and two pairs of chopsticks. Dinner is served!'),
      miss: [
        t('没买电煮锅。今晚只好把面捏碎，干吃。', 'No pot. Crunchy noodles it is.'),
        t('没买筷子。今晚先喝汤，面条明天再捞。', 'No chopsticks. Soup tonight, noodles tomorrow.')
      ],
      extra: t('两支麦克风，没锅也没筷子。合唱一首《好饿》。', 'Two mics, no pot or chopsticks. Time for a hungry duet.')
    },
    {
      title: t('洗衣日', 'Laundry day'),
      prompt: t('球衣要机洗，洗完还得挂起来晾干。', 'Machine-wash the jerseys, then hang them up to dry.'),
      items: [
        ['washer', t('洗衣机', 'Washer'), 280],
        ['rack', t('晾衣架', 'Drying rack'), 70],
        ['bubbles', t('泡泡机', 'Bubble machine'), 120]
      ],
      order: [1, 0, 2],
      win: t('衣服洗净晾好，阳台终于不用办水上乐园了。', 'Clean jerseys on the rack. No indoor water park today.'),
      miss: [
        t('没买洗衣机。今天的运动项目是手洗球衣。', 'No washer. Hand-washing jerseys is today’s workout.'),
        t('没买晾衣架。你俩得各举一件，等风来。', 'No rack. Hold those jerseys up and hope for a breeze.')
      ],
      extra: t('两台泡泡机，没洗衣机也没晾衣架。只有气氛组到齐了。', 'Two bubble machines, no washer or rack. Great party, dirty jerseys.')
    }
  ];
  let round = 0;
  let score = 0;

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function button(name, label, onClick, item) {
    const btn = node('button', 'arcade-game-button', label);
    btn.type = 'button';
    btn.dataset.action = 'roommate-' + name;
    if (item) btn.dataset.item = item;
    btn.addEventListener('click', onClick, { once: true });
    return btn;
  }

  function screen(title, lines, buttons) {
    const heading = node('h3', 'arcade-game-title', title);
    heading.tabIndex = -1;
    const status = node('p', 'arcade-game-status',
      t('第 ' + (round + 1) + '/3 轮 · 默契 ' + score + '/3',
        'Round ' + (round + 1) + '/3 · Matches ' + score + '/3'));
    status.setAttribute('role', 'status');
    const actions = node('div', 'arcade-game-actions');
    actions.append(...buttons);
    container.replaceChildren(status, heading, ...lines.map(line => node('p', 'arcade-game-prompt', line)), actions);
    heading.focus();
  }

  function choose(first) {
    const r = rounds[round];
    const player = first ? 'B' : 'A';
    const title = t(player + ' 选一件 · ', player + ' picks · ') + r.title;
    const rules = first
      ? t('轮到 B 了。猜猜 A 缺哪件，买完一起揭晓。', 'B, pick what you think A left out. Then look together.')
      : t('两人各有 300 币，凑齐两件必需品得 1 分。B 先别看！', '300 coins each. Cover both needs for a point. B, look away!');
    screen(title, [r.prompt, rules], r.order.map(i => {
      const item = r.items[i];
      return button('pick', item[1] + ' · ' + item[2] + t(' 币', ' coins'), () => {
        if (first) reveal(first, item);
        else screen(t('交给 B', 'Pass to B'),
          [t('A 的选择已藏好。把屏幕交给 B，先别剧透。', 'A’s pick is hidden. Hand the screen to B. No hints!')],
          [button('ready', t('我是 B，开始选', 'I’m B, let me pick'), () => choose(item))]);
      }, item[0]);
    }));
  }

  function reveal(a, b) {
    const r = rounds[round];
    const missing = r.items.slice(0, 2).findIndex(item => item !== a && item !== b);
    const won = missing === -1;
    if (won) score++;
    const result = won ? r.win : a === b && a === r.items[2] ? r.extra :
      a === b && r.double && a === r.items[0] ? r.double : r.miss[missing];
    const total = a[2] + b[2];
    const lines = [
      'A: ' + a[1] + ' · B: ' + b[1] + t('（共 ' + total + ' 币）', ' (' + total + ' coins)'),
      result
    ];
    const done = round === rounds.length - 1;
    if (done) lines.push(t('本局默契值：' + score + '/3。' + ['下次先对个暗号吧！', '总算想到一块儿了。', '就差一点！', '钥匙可以交给你俩了！'][score],
      'Final score: ' + score + '/3. ' + ['Try a secret handshake!', 'One moment of magic.', 'So close!', 'Here are the keys!'][score]));
    const next = done
      ? button('replay', t('再玩一局', 'Play again'), () => { round = 0; score = 0; choose(); })
      : button('next', t('下一轮 · 交给 A', 'Next round · Pass to A'), () => { round++; choose(); });
    screen(won ? t('刚好互补！+1', 'Perfect match! +1') :
      a === b ? t('撞单了！', 'Double order!') : t('漏买了一件', 'Something’s missing'), lines, [next]);
  }

  choose();
};
