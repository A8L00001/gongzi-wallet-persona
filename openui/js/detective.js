/* Wallet Arcade · Receipt Detective. All coins and progress belong to this run. */
(globalThis.PaydayArcadeModes ||= {}).detective = function mount(container, lang) {
  'use strict';
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const cases = [
    {
      shop: t('奶茶店', 'Bubble tea'),
      clue: t('14:05 买了唯一一杯奶茶，另加一份珍珠。', 'You bought just one milk tea at 14:05, plus one scoop of pearls.'),
      lines: [
        [t('14:05 奶茶', '14:05 Milk tea'), 20],
        [t('14:06 珍珠', '14:06 Pearls'), 3],
        [t('14:09 奶茶', '14:09 Milk tea'), 20]
      ],
      bad: 2, excess: 20,
      hint: t('看时间，哪一杯是后来多记的？', 'Check the times. Which tea was added later?'),
      proof: t('14:05 已付过，14:09 又扣了一杯。', 'You paid at 14:05. The 14:09 tea is a duplicate.')
    },
    {
      shop: t('露天影院', 'Open-air cinema'),
      clue: t('你只买了两张电影票和一桶爆米花，自己带了眼镜。', 'You bought two tickets and popcorn. You brought your own glasses.'),
      lines: [
        [t('3D 眼镜租金', '3D glasses rental'), 8],
        [t('电影票 × 2', 'Tickets × 2'), 60],
        [t('爆米花', 'Popcorn'), 12]
      ],
      bad: 0, excess: 8,
      hint: t('哪件东西是从家里带来的？', 'Which item came from home?'),
      proof: t('眼镜是自己的，租金应为 0。', 'Your own glasses cost nothing to rent.')
    },
    {
      shop: t('深夜披萨', 'Midnight pizza'),
      clue: t('披萨原价 40，今天半价。饮料不打折。', 'Pizza is half off its usual 40. Drinks are full price.'),
      lines: [
        [t('披萨原价', 'Pizza, full price'), 40],
        [t('披萨折扣', 'Pizza discount'), -10],
        [t('柠檬茶', 'Lemon tea'), 6]
      ],
      bad: 1, excess: 10,
      hint: t('半价应该减去原价的一半。', 'The discount should take half of 40 off the bill.'),
      proof: t('半价应减 20，实际只减了 10。', 'The discount should be 20, not 10.')
    },
    {
      shop: t('猫咪外卖', 'Cat delivery'),
      clue: t('猫粮和猫砂合计满 50 免配送费。', 'Spend 50 or more on cat food and litter for free delivery.'),
      lines: [
        [t('猫粮', 'Cat food'), 38],
        [t('猫砂', 'Litter'), 12],
        [t('配送费', 'Delivery'), 7]
      ],
      bad: 2, excess: 7,
      hint: t('刚好 50 也算满额。', 'Exactly 50 qualifies too.'),
      proof: t('38 + 12 = 50，配送费应为 0。', '38 + 12 = 50. Delivery should be free.')
    },
    {
      shop: t('文具铺', 'Stationery'),
      clue: t('笔记本每本 9，买了两本。笔和贴纸价格无误。', 'You got two notebooks at 9 each. The pen and sticker prices are right.'),
      lines: [
        [t('签字笔', 'Pen'), 6],
        [t('笔记本 × 2', 'Notebooks × 2'), 27],
        [t('猫咪贴纸', 'Cat sticker'), 3]
      ],
      bad: 1, excess: 9,
      hint: t('把两本的单价相加，再对照那一行。', 'Add 9 twice and check the line total.'),
      proof: t('2 × 9 = 18，却收了三本的钱。', '2 × 9 = 18. You were charged for three.')
    },
    {
      shop: t('单车租赁', 'Bike rental'),
      clue: t('车已完好归还，押金 30 全退。正数是扣款，负数是退款。', 'Bike returned intact. Your 30 deposit is fully refundable. Charges are +, refunds are −.'),
      lines: [
        [t('还车退押金', 'Deposit refund'), 30],
        [t('租车时交押金', 'Initial deposit'), 30],
        [t('骑行费', 'Ride fee'), 12]
      ],
      bad: 0, excess: 60,
      hint: t('退押金应该和收押金的符号相反。', 'The refund and the initial deposit need opposite signs.'),
      proof: t('退款应为 −30，却记成 +30，相差 60。', 'The refund should be −30, not +30. That’s a 60-coin swing.')
    }
  ];
  let index = 0;
  let recovered = 0;
  let round = 0;

  function node(tag, className, text) {
    const el = document.createElement(tag);
    el.className = 'arcade-game-' + className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function button(action, label, onClick) {
    const el = node('button', action, label);
    el.type = 'button';
    el.dataset.action = 'detective-' + action;
    el.addEventListener('click', onClick);
    return el;
  }

  function render() {
    const item = cases[index];
    const done = index === cases.length - 1;
    let solved = false;
    const title = node('h3', 'title', (index + 1) + ' / ' + cases.length + ' · ' + item.shop);
    title.tabIndex = -1;
    const clue = node('p', 'clue', item.clue + t('点出错扣的一行。', ' Tap the wrong charge.'));
    const lines = node('div', 'actions');
    lines.classList.add('arcade-game-lines');
    lines.setAttribute('role', 'group');
    lines.setAttribute('aria-label', t('小票明细（虚拟币）', 'Receipt in play coins'));
    const status = node('p', 'status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    const controls = node('div', 'actions');

    // Rotate the printed lines on replay; the evidence, not the row position, decides.
    item.lines.forEach((_, position) => {
      const id = (position + round) % item.lines.length;
      const [label, value] = item.lines[id];
      const choice = button('pick', undefined, () => {
        if (solved) return;
        if (id !== item.bad) {
          choice.dataset.result = 'miss';
          status.textContent = t('再试试：', 'Try again: ') + item.hint;
          return;
        }
        solved = true;
        recovered += item.excess;
        for (const row of lines.children) row.disabled = true;
        choice.dataset.result = 'correct';
        choice.firstChild.textContent = '✓ ' + label;
        status.textContent = item.proof + t(' 找回 ' + item.excess + ' 币。', ' Recovered ' + item.excess + ' coins.');
        if (done) {
          status.textContent += t(' 六案告破！共找回 ' + recovered + ' 币。', ' All six solved! ' + recovered + ' coins recovered in total.');
        }
        const advance = button(done ? 'replay' : 'next', done ? t('再查一轮', 'Play again') : t('下一张小票', 'Next receipt'), () => {
          if (!container.contains(advance)) return;
          if (done) {
            round++;
            index = 0;
            recovered = 0;
          } else index++;
          render();
        });
        controls.append(advance);
        advance.focus();
      });
      choice.className = 'arcade-game-line';
      choice.dataset.index = String(position);
      choice.append(node('span', 'item', label), node('strong', 'amount', (value < 0 ? ' −' : ' +') + Math.abs(value)));
      lines.append(choice);
    });
    container.replaceChildren(title, clue, lines, status, controls);
    title.focus();
  }
  render();
};
