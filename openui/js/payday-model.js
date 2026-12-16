/* Integer-only play coins. No storage, network requests or real salary inputs. */
(function (root) {
  'use strict';

  const total = 10000;
  const step = 100;
  const limit = 1000;
  const plans = {
    moon:       { needs: 4000, save: 1000, fun: 5000 },
    saver:      { needs: 4800, save: 4300, fun: 900 },
    negotiator: { needs: 4300, save: 2600, fun: 3100 },
    planner:    { needs: 5000, save: 2000, fun: 3000 }
  };

  // Each expense has one envelope. Only the reserve may cover either gap.
  const challenges = [
    { id: 'train', needs: 4500, fun: 3100, goal: 2000 },
    { id: 'phone', needs: 6600, fun: 800, goal: 2500 },
    { id: 'gift',  needs: 4000, fun: 3600, goal: 2400 }
  ];

  function preset(id) {
    return { ...(Object.hasOwn(plans, id) ? plans[id] : plans.planner) };
  }

  function check(plan) {
    const values = [plan.needs, plan.save, plan.fun];
    if (values.some(n => !Number.isInteger(n) || n < 0 || n % step !== 0)
        || plan.needs + plan.save + plan.fun !== total) {
      throw new RangeError('Invalid coin split');
    }
  }

  // A single slider move first trades with the flexible envelope. If that
  // runs out, take the rest from the other one. Never create extra coins.
  function move(plan, key, value) {
    check(plan);
    if (!['needs', 'save', 'fun'].includes(key) || !Number.isFinite(value)) {
      throw new RangeError('Invalid slider change');
    }
    const next = { ...plan };
    const first = key === 'fun' ? 'save' : 'fun';
    const second = key === 'needs' ? 'save' : 'needs';
    next[key] = Math.min(total, Math.max(0, Math.round(value / step) * step));
    const available = plan[first] - (next[key] - plan[key]);
    next[first] = Math.max(0, available);
    next[second] += Math.min(0, available);
    return next;
  }

  function transfer(plan, from, to, amount) {
    check(plan);
    const keys = ['needs', 'save', 'fun'];
    if (!keys.includes(from) || !keys.includes(to) || from === to ||
        !Number.isInteger(amount) || amount <= 0 || amount % step !== 0 || amount > plan[from]) {
      throw new RangeError('Invalid transfer');
    }
    return { ...plan, [from]: plan[from] - amount, [to]: plan[to] + amount };
  }

  function receipt(plan, challenge) {
    check(plan);
    let buffer = Math.min(plan.save, limit);
    // Existing shared savings cap. List essentials first so the receipt can
    // attribute the same total withdrawals and unpaid costs to specific bills.
    return ['needs', 'fun'].map(pot => {
      const cost = challenge[pot];
      const own = Math.min(cost, plan[pot]);
      const savings = Math.min(cost - own, buffer);
      buffer -= savings;
      return { pot, cost, own, savings, unpaid: cost - own - savings };
    });
  }

  function settle(plan, challenge) {
    const bills = receipt(plan, challenge);
    const spent = bills[0].savings + bills[1].savings;
    const saved = plan.save - spent;
    const shortage = bills[0].unpaid + bills[1].unpaid;
    return { spent, saved, shortage, won: shortage === 0 && saved >= challenge.goal };
  }

  const api = { total, step, limit, challenges, preset, move, transfer, receipt, settle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Payday = api;
})(globalThis);
