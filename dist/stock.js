(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./alerts.js'));
  else root.GhostShiftStock = factory(root.GhostShiftAlerts);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (alerts) {
  'use strict';
  const MAX_COUNT = 1000000;
  function count(value, minimum, label) {
    if (value === '' || value === null || value === undefined || (typeof value === 'string' && !value.trim())) throw new Error(`Enter ${label}.`);
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < minimum || n > MAX_COUNT) throw new Error(`${label} must be a whole number from ${minimum} to ${MAX_COUNT}.`);
    return n;
  }
  function validDate(value) { return typeof value === 'string' && alerts.daysToExpiry(value) !== null; }
  function recordRestock(item, input, now = new Date()) {
    if (!item || typeof item.id !== 'string') throw new Error('Choose an item to restock.');
    const before = count(input.current, 0, 'Current on hand');
    const added = count(input.added, 1, 'Quantity added');
    if (before + added > MAX_COUNT) throw new Error(`The new total cannot exceed ${MAX_COUNT}.`);
    const existing = item.expiry || '';
    const incoming = typeof input.expiry === 'string' ? input.expiry : '';
    if (existing && !validDate(existing)) throw new Error('The existing expiration date is invalid. Edit this item before restocking.');
    if (incoming && !validDate(incoming)) throw new Error('Enter a valid expiration date.');
    if (existing && !incoming) throw new Error('Enter the expiration date for the added stock so the batch can be checked.');
    if (before > 0 && existing !== incoming) throw new Error('The added stock has a different or unknown expiration date. Add it as a separate item to track each batch.');
    const after = before + added;
    const history = Array.isArray(item.restockLog) ? item.restockLog.filter(entry => entry && typeof entry.at === 'string' && Number.isSafeInteger(entry.added) && entry.added > 0).slice(-19) : [];
    const entry = {at:now.toISOString(), before, added, after};
    if (Number.isSafeInteger(item.onHand) && item.onHand >= 0 && item.onHand !== before) entry.previouslyRecorded = item.onHand;
    history.push(entry);
    return {...item, onHand:after, expiry:before === 0 ? incoming : existing, status:input.markReady === true ? 'ready' : item.status, restockLog:history};
  }
  function makeLabelURL(site, truckId, itemId) {
    if (typeof truckId !== 'string' || !truckId || truckId.length > 160 || typeof itemId !== 'string' || !itemId || itemId.length > 160) throw new Error('Unable to create a label for this item.');
    const url = new URL(site); url.search = '';
    const params = new URLSearchParams({restock:'1', truck:truckId, item:itemId});
    url.hash = params.toString(); return url.href;
  }
  function parseLabel(value, site) {
    const raw = String(value || '').trim();
    if (!raw || raw.length > 2048) throw new Error('That item label is invalid.');
    const base = new URL(site);
    let url;
    try { url = new URL(raw.startsWith('restock=') ? `#${raw}` : raw, base); }
    catch (_) { throw new Error('That item label is invalid.'); }
    if (url.origin !== base.origin || url.pathname !== base.pathname) throw new Error('This item label belongs to a different app address.');
    const params = new URLSearchParams(url.hash.slice(1));
    if (params.get('restock') !== '1' || params.getAll('truck').length !== 1 || params.getAll('item').length !== 1) throw new Error('That is not a Ghost Shift item label.');
    const truck = params.get('truck'), item = params.get('item');
    if (!truck || truck.length > 160 || !item || item.length > 160) throw new Error('That item label is invalid.');
    return {truck, item};
  }
  return { recordRestock, makeLabelURL, parseLabel };
});
