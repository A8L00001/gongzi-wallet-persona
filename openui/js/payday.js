(function () {
  'use strict';

  const { challenges, limit, total, step, move, transfer, receipt, preset, settle } = window.Payday;
  const byId = id => document.getElementById(id);
  const keys = ['needs', 'save', 'fun'];
  const options = byId('persona');
  const tabs = Array.from(byId('levels').querySelectorAll('button'));
  const translations = Array.from(document.querySelectorAll('[data-zh]'),
    el => ({ el, en: el.textContent, zh: el.dataset.zh }));
  // Versioned, public puzzle starts. These are fictional and are the
  // only values a share link can reference; no state is decoded from it.
  const puzzle = (start, amount, to, from) => Object.freeze({
    start: Object.freeze(start), amount, to, from: Object.freeze(from)
  });
  const playPuzzles = Object.freeze({
    train: puzzle({ needs: 5000, save: 2000, fun: 3000 }, 100, 'fun', ['needs', 'save']),
    phone: puzzle({ needs: 6300, save: 2500, fun: 1200 }, 300, 'needs', ['save', 'fun']),
    gift: puzzle({ needs: 4000, save: 3900, fun: 2100 }, 500, 'fun', ['needs', 'save'])
  });
  const [lang, id, version, sharedId, extra] = location.hash.slice(1).split('/');
  const shared = extra === undefined && (lang === 'zh' || lang === 'en')
    && id === 'play' && version === '1' && Object.hasOwn(playPuzzles, sharedId) ? sharedId : null;
  const fromQuiz = Array.from(options.options).some(option => option.value === id);
  const initialId = fromQuiz ? id : 'planner';
  let chinese = lang === 'zh';
  let index = shared ? challenges.findIndex(challenge => challenge.id === shared) : 0;
  let transferFeedback = null;
  const bucketNames = {
    needs: ['essentials', '日常开支'],
    save: ['savings', '储蓄'],
    fun: ['fun money', '自由消费']
  };
  const choose = (en, zh) => chinese ? zh : en;
  const coins = value => value.toLocaleString('en-US');

  // Each challenge keeps its own split until this tab is refreshed.
  const rounds = challenges.map(({ id }) => ({
    persona: initialId,
    plan: id === shared ? { ...playPuzzles[id].start } : preset(initialId)
  }));
  const result = i => settle(rounds[i].plan, challenges[i]);

  // Read-only snapshot for the experimental UI. A preview cannot mutate the
  // game; the host accepts a transfer only for the current revision.
  let recapSnapshot;
  let recapRevision = 0;
  let recapSource;
  function publishRecap() {
    const round = rounds[index];
    if (recapSource !== round.plan || recapSnapshot?.index !== index) {
      recapSource = round.plan;
      recapRevision++;
    }
    if (recapSnapshot?.revision === recapRevision && recapSnapshot?.chinese === chinese) return;
    recapSnapshot = Object.freeze({
      revision: recapRevision, index, chinese,
      plan: Object.freeze({ ...round.plan }),
      challenge: Object.freeze({ ...challenges[index] }),
      puzzle: playPuzzles[challenges[index].id]
    });
    window.dispatchEvent(new Event('payday:recap-update'));
  }
  window.PaydayRecap = Object.freeze({
    read: () => recapSnapshot,
    loadPuzzle(revision, id) {
      if (revision !== recapRevision || challenges[index].id !== id || !Object.hasOwn(playPuzzles, id)) return false;
      rounds[index].plan = { ...playPuzzles[id].start };
      transferFeedback = null;
      draw();
      return true;
    },
    apply(revision, from, to, amount) {
      if (revision !== recapRevision) return false;
      const round = rounds[index];
      try {
        round.plan = transfer(round.plan, from, to, amount);
      } catch (error) {
        if (error instanceof RangeError) return false;
        throw error;
      }
      transferFeedback = { kind: 'success', from, to, amount };
      draw();
      return true;
    }
  });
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
    receipt(round.plan, event).forEach(bill => {
      for (const field of ['cost', 'own', 'savings', 'unpaid']) {
        const cell = byId('bill-' + bill.pot + '-' + field);
        cell.textContent = coins(bill[field]);
        if (field === 'unpaid') cell.classList.toggle('unpaid', bill.unpaid > 0);
      }
    });
    const note = byId('bill-note');
    note.hidden = current.shortage === 0;
    note.textContent = current.shortage === 0 ? '' : current.spent === limit
      ? choose('Still unpaid: the 1,000-coin withdrawal limit was reached.', '还有开销未付：已达到 1,000 枚的储蓄支取上限。')
      : choose('Still unpaid: the savings pot ran out.', '还有开销未付：储蓄已用完。');
    renderTransfer();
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
    publishRecap();
  }

  function amountFromInput() {
    const value = byId('transfer-amount').value.trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return NaN;
    return Number(value.replace(/,/g, ''));
  }

  function renderTransfer() {
    const from = byId('transfer-from').value;
    const available = coins(rounds[index].plan[from]);
    const messages = {
      different: choose('Choose two different pots.', '请选择两个不同的钱包。'),
      invalid: choose('Enter at least 100 coins, in steps of 100.', '请输入至少 100 枚，且为 100 的整数倍。'),
      unavailable: choose('Not enough coins in the source pot. Available: ' + available + '.', '转出钱包余额不足，目前有 ' + available + ' 枚。'),
      ready: choose(available + ' coins available to move.', '当前可转出 ' + available + ' 枚。')
    };
    const status = byId('transfer-status');
    status.classList.toggle('error', transferFeedback != null && transferFeedback.kind !== 'success');
    byId('transfer-amount').setAttribute('aria-invalid', String(
      transferFeedback != null && ['invalid', 'unavailable'].includes(transferFeedback.kind)));
    if (transferFeedback?.kind === 'success') {
      const { from, to, amount } = transferFeedback;
      const [fromEn, fromZh] = bucketNames[from];
      const [toEn, toZh] = bucketNames[to];
      status.textContent = choose(
        'Moved ' + coins(amount) + ' from ' + fromEn + ' to ' + toEn + '.',
        '已从' + fromZh + '转出 ' + coins(amount) + ' 枚至' + toZh + '。');
    } else {
      status.textContent = messages[transferFeedback?.kind || 'ready'];
    }
  }

  function clearTransferStatus() {
    transferFeedback = null;
    renderTransfer();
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
    byId('transfer-minus').setAttribute('aria-label', choose('Subtract 100 coins', '减少 100 枚'));
    byId('transfer-plus').setAttribute('aria-label', choose('Add 100 coins', '增加 100 枚'));
    byId('back-label').textContent = fromQuiz ? choose('← My result (中文)', '← 返回人格结果') : choose('Wallet quiz (中文)', '钱包人格测试');
    byId('back').href = fromQuiz ? 'index.html#result' : 'index.html';
    translations.forEach(item => { item.el.textContent = choose(item.en, item.zh); });
    show();
  }

  keys.forEach(key => {
    byId(key).addEventListener('input', e => {
      const round = rounds[index];
      round.plan = move(round.plan, key, e.target.valueAsNumber);
      transferFeedback = null;
      draw();
    });
  });

  byId('language').addEventListener('click', () => {
    chinese = !chinese;
    translate();
  });

  const transferAmount = byId('transfer-amount');
  transferAmount.addEventListener('input', clearTransferStatus);
  byId('transfer-from').addEventListener('change', clearTransferStatus);
  byId('transfer-to').addEventListener('change', clearTransferStatus);
  for (const [id, delta] of [['transfer-minus', -step], ['transfer-plus', step]]) {
    byId(id).addEventListener('click', () => {
      const current = amountFromInput();
      transferAmount.value = coins(Math.min(total, Math.max(step, (Number.isFinite(current) ? current : 0) + delta)));
      clearTransferStatus();
    });
  }

  byId('transfer').addEventListener('submit', e => {
    e.preventDefault();
    const from = byId('transfer-from').value;
    const to = byId('transfer-to').value;
    const amount = amountFromInput();
    const round = rounds[index];

    if (from === to) {
      transferFeedback = { kind: 'different' };
      byId('transfer-to').focus();
    } else if (!Number.isInteger(amount) || amount < step || amount % step !== 0) {
      transferFeedback = { kind: 'invalid' };
      transferAmount.focus();
    } else if (amount > round.plan[from]) {
      transferFeedback = { kind: 'unavailable' };
      transferAmount.focus();
    } else {
      round.plan = transfer(round.plan, from, to, amount);
      transferAmount.value = coins(amount);
      transferFeedback = { kind: 'success', from, to, amount };
    }
    draw();
  });

  function reset() {
    transferFeedback = null;
    rounds[index] = { persona: options.value, plan: preset(options.value) };
    draw();
  }
  byId('reset').addEventListener('click', reset);
  options.addEventListener('change', reset);
  tabs.forEach((tab, i) => tab.addEventListener('click', () => {
    index = i;
    transferFeedback = null;
    show();
  }));
  byId('next').addEventListener('click', () => {
    if (rounds.every((_, i) => result(i).won)) {
      rounds.forEach((_, i) => { rounds[i] = { persona: initialId, plan: preset(initialId) }; });
      index = 0;
    } else {
      index = (index + 1) % rounds.length;
    }
    transferFeedback = null;
    show();
    tabs[index].focus({ preventScroll: true });
    byId('levels').scrollIntoView({ block: 'nearest' });
  });

  byId('payday-recap')?.previousElementSibling?.querySelector('.recap-jump')?.addEventListener('click', event => {
    // Preserve the #zh/persona entry route when scrolling to the experiment.
    event.preventDefault();
    byId('payday-recap').scrollIntoView({ block: 'start' });
    byId('recap-input')?.focus({ preventScroll: true });
  });

  translate();
})();
