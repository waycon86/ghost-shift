const test = require('node:test');
const assert = require('node:assert/strict');
const stock = require('../dist/stock.js');
const alerts = require('../dist/alerts.js');

const now = new Date(2026, 10, 5, 12);
const item = {id:'med-1', name:'Demo medication', group:'Medication', note:'', kind:'medication', bag:'medication', onHand:1, minimum:3, expiry:'2026-12-10', status:'low'};

test('restock adds the confirmed quantity and records a timestamp without silently changing status', () => {
  const updated = stock.recordRestock(item, {current:1, added:3, expiry:'2026-12-10', markReady:false}, now);
  assert.equal(updated.onHand, 4);
  assert.equal(updated.status, 'low');
  assert.deepEqual(updated.restockLog[0], {at:now.toISOString(), before:1, added:3, after:4});
  assert.equal(item.onHand, 1);
  assert.equal(item.restockLog, undefined);
});

test('marking ready is explicit and cannot hide expiration warnings', () => {
  const expired = {...item, expiry:'2026-11-04'};
  const updated = stock.recordRestock(expired, {current:1, added:3, expiry:'2026-11-04', markReady:true}, now);
  assert.equal(updated.status, 'ready');
  assert.equal(alerts.needsAttention(updated, now), true);
  assert.match(alerts.itemAlerts(updated, now).join(' '), /Expired/);
});

test('a corrected physical count is retained alongside the previous recorded count', () => {
  const updated = stock.recordRestock(item, {current:2, added:3, expiry:'2026-12-10'}, now);
  assert.equal(updated.onHand, 5);
  assert.equal(updated.restockLog[0].previouslyRecorded, 1);
  assert.equal(updated.restockLog[0].before, 2);
});

test('different and unknown expiration batches cannot be silently combined', () => {
  assert.throws(() => stock.recordRestock(item, {current:1, added:2, expiry:'2027-01-10'}), /separate item/);
  assert.throws(() => stock.recordRestock(item, {current:1, added:2, expiry:''}), /Enter the expiration/);
  assert.throws(() => stock.recordRestock({...item, expiry:''}, {current:1, added:2, expiry:'2027-01-10'}), /separate item/);
  const empty = stock.recordRestock(item, {current:0, added:2, expiry:'2027-01-10'});
  assert.equal(empty.expiry, '2027-01-10');
  assert.equal(empty.onHand, 2);
  assert.equal(item.expiry, '2026-12-10');
});

test('stock counts must be confirmed whole numbers and are never inferred from free text', () => {
  for (const invalid of ['', -1, 1.5, 'abc', 1000001]) assert.throws(() => stock.recordRestock(item, {current:invalid, added:1, expiry:'2026-12-10'}));
  for (const invalid of ['', 0, -1, 1.2]) assert.throws(() => stock.recordRestock(item, {current:1, added:invalid, expiry:'2026-12-10'}));
  assert.throws(() => stock.recordRestock(item, {current:1, added:1, expiry:'2026-02-30'}), /valid expiration/);
});

test('item labels round-trip exact truck and item IDs without containing inventory details', () => {
  const site = 'https://example.test/ghost/';
  const link = stock.makeLabelURL(site, 'truck & 1', 'item/2');
  assert.deepEqual(stock.parseLabel(link, site), {truck:'truck & 1', item:'item/2'});
  assert.ok(!link.includes('medication'));
  assert.throws(() => stock.parseLabel(link.replace('example.test', 'untrusted.test'), site), /different app address/);
  assert.throws(() => stock.parseLabel('https://example.test/ghost/#restock=1&truck=x&item=a&item=b', site), /not a Ghost Shift/);
  assert.throws(() => stock.parseLabel('https://example.test/ghost/#handoff=abc', site), /not a Ghost Shift/);
});
