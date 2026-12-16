(function () {
  'use strict';

  const { challenges, move, preset, settle } = window.Payday;
  const byId = id => document.getElementById(id);
  const keys = ['needs', 'save', 'fun'];
  const options = byId('persona');
  const tabs = Array.from(byId('levels').querySelectorAll('button'));
  const translations = Array.from(document.querySelectorAll('[data-zh]'),
    el => ({ el, en: el.textContent, zh: el.dataset.zh }));
  const [lang, id] = location.hash.slice(1).split('/');
  const fromQuiz = Array.from(options.options).some(option => option.value === id);
  const initialId = fromQuiz ? id : 'planner';
  let chinese = lang === 'zh';
  let index = 0;
  const choose = (en, zh) => chinese ? zh : en;
  const coins = value => value.toLocaleString('en-US');

  // Each challenge keeps its own split until this tab is refreshed.
  const rounds = challenges.map(() => ({ persona: initialId, plan: preset(initialId) }));
  const result = i => settle(rounds[i].plan, challenges[i]);
  const stories = {
    train: ['Last train home', '赶上回家的末班车',
      'Bills cost 4,500. A last-minute ticket home costs another 3,100 from fun money.',
      '本月日常开支 4,500 枚。临时买票回家，还要从自由消费里拿出 3,100 枚。'],
    phone: ['One very bad drop', '手机摔碎了',
      'A repair brings essentials to 6,600. You also promised a friend dinner for 800.',
      '修手机后，本月日常开支涨到 6,600 枚。别忘了还答应请朋友吃饭，要花 800 枚。'],
    gift: ['The gift swap', '年末礼物交换',
      'Essentials are 4,000. Gifts and a party cost 3,600. Every coin counts this time.',
      '本月日常开支 4,000 枚。礼物和聚会要花 3,600 枚。这次一枚也不能浪费。']
  };

  function draw() {
    const round = rounds[index];
    const event = challenges[index];
    const current = result(index);
    const difference = current.saved - settle(preset(round.persona), event).saved;
    const signed = (difference > 0 ? '+' : '') + coins(difference);

    keys.forEach(key => {
      const value = round.plan[key];
      const slider = byId(key);
      const amount = coins(value);
      slider.value = value;
      slider.setAttribute('aria-valuetext', amount + choose(' coins', ' 枚'));
      slider.style.setProperty('--progress', (value / 100) + '%');
      document.querySelector('.split .' + key).style.width = (value / 100) + '%';
      byId(key + '-value').textContent = amount;
    });
    byId('spent').textContent = coins(current.spent);
    byId('saved').textContent = coins(current.saved);
    byId('comparison').textContent = choose(signed + ' saved vs. starting plan', '与起始方案的储蓄差额：' + signed + ' 枚');
    const missing = coins(current.shortage || event.goal - current.saved);
    const status = byId('outcome');
    status.classList.toggle('success', current.won);
    if (current.shortage) {
      status.textContent = choose('Unpaid costs: ' + missing, '还有 ' + missing + ' 枚开销没付清');
    } else if (!current.won) {
      status.textContent = choose(missing + ' short of the savings goal', '离储蓄目标还差 ' + missing + ' 枚');
    } else {
      status.textContent = choose('✓ Costs covered. Goal met!', '✓ 付清开销，储蓄达标！');
    }

    const complete = rounds.every((_, i) => result(i).won);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(index === i));
      tab.querySelector('span').textContent = result(i).won ? '✓' : '0' + (i + 1);
    });
    if (complete) {
      byId('next').textContent = choose('3/3 solved! Play again ↺', '全部通关！再玩一次 ↺');
    } else if (index === rounds.length - 1) {
      byId('next').textContent = choose('Review your plans →', '回看方案 →');
    } else {
      byId('next').textContent = choose('Next challenge →', '下一关 →');
    }
  }

  function show() {
    const event = challenges[index];
    const story = stories[event.id];
    options.value = rounds[index].persona;
    byId('scene').src = 'art/' + event.id + '.svg';
    byId('story').textContent = choose(story[0], story[1]);
    byId('context').textContent = choose(story[2], story[3]);
    byId('save-target').textContent = choose('Keep ', '保留 ') + coins(event.goal);
    for (const key of ['needs', 'fun']) {
      byId(key + '-target').textContent = choose('Cost ', '需付 ') + coins(event[key]);
    }
    draw();
  }

  function translate() {
    document.documentElement.lang = choose('en', 'zh-CN');
    document.title = choose('Payday Sandbox · Wallet Persona', '发薪日沙盘 · 工资去哪儿了？');
    byId('language').textContent = choose('中文', 'English');
    byId('language').lang = choose('zh-CN', 'en');
    byId('levels').setAttribute('aria-label', choose('Challenges', '挑战关卡'));
    byId('back-label').textContent = fromQuiz ? choose('← My result (中文)', '← 返回人格结果') : choose('Wallet quiz (中文)', '钱包人格测试');
    byId('back').href = fromQuiz ? 'index.html#result' : 'index.html';
    translations.forEach(item => { item.el.textContent = choose(item.en, item.zh); });
    show();
  }

  keys.forEach(key => {
    byId(key).addEventListener('input', e => {
      const round = rounds[index];
      round.plan = move(round.plan, key, e.target.valueAsNumber);
      draw();
    });
  });

  byId('language').addEventListener('click', () => {
    chinese = !chinese;
    translate();
  });

  function reset() {
    rounds[index] = { persona: options.value, plan: preset(options.value) };
    draw();
  }
  byId('reset').addEventListener('click', reset);
  options.addEventListener('change', reset);
  tabs.forEach((tab, i) => tab.addEventListener('click', () => {
    index = i;
    show();
  }));
  byId('next').addEventListener('click', () => {
    if (rounds.every((_, i) => result(i).won)) {
      rounds.forEach((_, i) => { rounds[i] = { persona: initialId, plan: preset(initialId) }; });
      index = 0;
    } else {
      index = (index + 1) % rounds.length;
    }
    show();
    tabs[index].focus({ preventScroll: true });
    byId('levels').scrollIntoView({ block: 'nearest' });
  });

  translate();
})();
