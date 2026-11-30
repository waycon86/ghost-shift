(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhostShiftAlerts = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function daysToExpiry(value, now = new Date()) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const expiry = Date.UTC(year, month - 1, day);
    const check = new Date(expiry);
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((expiry - today) / 86400000);
  }
  function itemAlerts(item, now = new Date()) {
    const out = [];
    const days = daysToExpiry(item.expiry, now);
    if (days !== null && days < 0) out.push('Expired — review');
    else if (days === 0) out.push('Expires today — review');
    else if (days !== null && days <= 30) out.push(`Expires in ${days} ${days === 1 ? 'day' : 'days'}`);
    const onHand = item.onHand, minimum = item.minimum;
    if (Number.isFinite(onHand) && onHand >= 0 && Number.isFinite(minimum) && minimum >= 0 && onHand < minimum) {
      out.push(`Low stock: ${onHand} on hand, minimum ${minimum}`);
    }
    return out;
  }
  function needsAttention(item, now) {
    return item.status === 'low' || item.status === 'missing' || itemAlerts(item, now).length > 0;
  }
  return { daysToExpiry, itemAlerts, needsAttention };
});
