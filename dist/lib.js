(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./alerts.js'));
  else root.GhostShift = factory(root.GhostShiftAlerts);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (alerts) {
  'use strict';
  function counts(items, now) {
    const result = { total: items.length, ready: 0, low: 0, missing: 0, unchecked: 0 };
    items.forEach(item => { if (Object.prototype.hasOwnProperty.call(result, item.status) && item.status !== 'total' && !(item.status === 'ready' && alerts.itemAlerts(item, now).length)) result[item.status]++; });
    result.attention = items.filter(item => alerts.needsAttention(item, now)).length;
    result.checked = result.total - result.unchecked;
    return result;
  }
  function filterItems(items, filter, query, now) {
    const phrase = (query || '').trim().toLocaleLowerCase();
    return items.filter(item => {
      const matchesStatus = filter === 'all' || (filter === 'attention' && alerts.needsAttention(item, now)) || item.status === filter;
      return matchesStatus && (!phrase || [item.name, item.group, item.note, item.quantity, item.expiry, item.barcode].some(text => (text || '').toLocaleLowerCase().includes(phrase)));
    });
  }
  function itemKind(item) {
    if (item.kind === 'equipment' || item.kind === 'medication') return item.kind;
    // Recognize entries saved before medication checks had their own section.
    // The Virginia equipment rule previously imported oral glucose as va-bls-32.
    if (item.id === 'va-bls-32' || /^(va|co|md)-med-/.test(item.id)) return 'medication';
    if (/^(va|co|md)-(bls|als)-/.test(item.id)) return 'equipment';
    return /^medications?(?:\s*[•:—-].*)?$/i.test((item.group || '').trim()) ? 'medication' : 'equipment';
  }
  function handoffText(items, note, date) {
    const c = counts(items, date);
    const stamp = (date || new Date()).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const lines = ['GHOST SHIFT — HANDOFF SUMMARY', `Created: ${stamp}`, '', `Check progress: ${c.checked} of ${c.total} items checked`, `Ready: ${c.ready} | Low: ${c.low} | Missing: ${c.missing} | Not checked: ${c.unchecked}`];
    const metadata = item => [item.quantity ? `Quantity/package: ${item.quantity}` : '', Number.isFinite(item.onHand) ? `On hand: ${item.onHand}` : '', Number.isFinite(item.minimum) ? `Minimum: ${item.minimum}` : '', item.expiry ? `Expiration: ${item.expiry}` : ''].filter(Boolean).join('; ');
    for (const [kind, title] of [['equipment','EQUIPMENT'], ['medication','MEDICATIONS']]) {
      const section = items.filter(item => itemKind(item) === kind);
      const attention = section.filter(item => alerts.needsAttention(item, date));
      lines.push('', `${title} — NEEDS ATTENTION`);
      if (!section.length) lines.push(kind === 'medication' ? '- No medications added.' : '- No equipment added.');
      else if (!attention.length) lines.push('- None flagged.');
      else attention.forEach(item => {
        const status = item.status === 'low' ? 'Low' : item.status === 'missing' ? 'Missing' : 'Attention';
        const flags = alerts.itemAlerts(item, date).join('; ');
        lines.push(`- ${item.name} (${item.group}): ${status}${flags ? ` — ${flags}` : ''}${item.note ? ` — ${item.note}` : ''}${metadata(item) ? ` [${metadata(item)}]` : ''}`);
      });
      const unchecked = section.filter(item => item.status === 'unchecked');
      if (unchecked.length) { lines.push('', `${title} — NOT YET CHECKED`); unchecked.forEach(item => lines.push(`- ${item.name} (${item.group})${metadata(item) ? ` [${metadata(item)}]` : ''}`)); }
    }
    if ((note || '').trim()) lines.push('', 'NOTE FOR THE NEXT CREW', note.trim());
    lines.push('', 'Prototype summary. Verify against your organization’s required procedures.');
    return lines.join('\n');
  }
  return { counts, filterItems, handoffText, itemKind };
});
