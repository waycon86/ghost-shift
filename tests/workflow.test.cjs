const test = require('node:test');
const assert = require('node:assert/strict');
const alerts = require('../dist/alerts.js');
const lib = require('../dist/lib.js');
const bags = require('../dist/bags.js');
const profiles = require('../dist/profiles.js');
const handoff = require('../dist/handoff.js');
const catalog = require('../dist/catalog.js');

const now = new Date(2026, 10, 5, 12, 0, 0);
const sample = {id:'m1', name:'Sample medication', group:'Medication', note:'Stored in bag', kind:'medication', status:'ready', bag:'medication'};

test('expiration alerts use calendar dates and keep expired items out of ready totals', () => {
  assert.equal(alerts.daysToExpiry('2026-11-04', now), -1);
  assert.equal(alerts.daysToExpiry('2026-11-05', now), 0);
  assert.equal(alerts.daysToExpiry('2026-12-05', now), 30);
  assert.equal(alerts.daysToExpiry('2026-12-06', now), 31);
  assert.equal(alerts.daysToExpiry('2026-02-30', now), null);
  const expired = {...sample, expiry:'2026-11-04'};
  assert.match(alerts.itemAlerts(expired, now)[0], /Expired/);
  assert.equal(lib.counts([expired], now).ready, 0);
  assert.equal(lib.counts([expired], now).attention, 1);
  assert.deepEqual(lib.filterItems([expired], 'attention', '', now).map(x => x.id), ['m1']);
  assert.match(lib.handoffText([expired], '', now), /Expired — review/);
});
test('low-stock alerts require explicit numeric quantities and do not guess from old free text', () => {
  assert.match(alerts.itemAlerts({...sample, onHand:0, minimum:2}, now)[0], /0 on hand, minimum 2/);
  assert.deepEqual(alerts.itemAlerts({...sample, onHand:2, minimum:2}, now), []);
  assert.deepEqual(alerts.itemAlerts({...sample, quantity:'one vial', minimum:2}, now), []);
  assert.equal(alerts.needsAttention({...sample, onHand:1, minimum:2}, now), true);
});
test('bag examples are explicitly unapproved, unchecked, and stay in their location', () => {
  assert.deepEqual(bags.bags.map(x => x.id), ['airway','trauma','medication','peds','truck','unassigned']);
  for (const bag of ['airway','trauma','medication','peds','truck']) {
    const items = bags.exampleItems(bag);
    assert.ok(items.length > 0);
    assert.ok(items.every(item => item.bag === bag && item.status === 'unchecked' && item.source.includes('not an agency-approved list')));
  }
  assert.equal(bags.itemBag({id:'legacy'}), 'unassigned');
});
test('truck profile migration preserves existing inventory, notes, and reference preferences', () => {
  const legacy = {items:[{...sample, quantity:'2 sealed', expiry:'2027-02-01', source:'old source'}], note:'Crew note'};
  const data = new Map([[profiles.legacyKey, JSON.stringify(legacy)], [profiles.preferenceKey, JSON.stringify({jurisdiction:'co', provider:'emt', vehicle:'als'})]]);
  const storage = {getItem:key => data.has(key) ? data.get(key) : null};
  const store = profiles.read(storage, []);
  assert.deepEqual(store.profiles[0].items, legacy.items);
  assert.equal(store.profiles[0].note, legacy.note);
  assert.equal(store.profiles[0].settings.jurisdiction, 'co');
  assert.equal(data.get(profiles.legacyKey), JSON.stringify(legacy));
  const second = profiles.createProfile('2', 'Medic 2', 'Station 3', {});
  second.items.push({...sample, id:'other'});
  assert.equal(store.profiles[0].items.length, 1);
  assert.equal(profiles.validStore({...store, profiles:[store.profiles[0], store.profiles[0]]}), false);
});
test('invalid saved profile data is not silently replaced', () => {
  const data = new Map([[profiles.key, '{bad json']]);
  assert.throws(() => profiles.read({getItem:key => data.has(key) ? data.get(key) : null}, []));
  assert.equal(data.get(profiles.key), '{bad json');
});
test('handoff links round trip flags and unchecked items without notes by default', async () => {
  const items = [{...sample, name:'O₂ supply', status:'ready', expiry:'2026-11-04', onHand:1, minimum:2}, {...sample,id:'m2',name:'Supply B',status:'unchecked'}, {...sample,id:'m3',name:'Fine supply',status:'ready'}];
  const packet = handoff.makePacket(items, 'Medic 1', 'Private note', false, now);
  assert.equal(packet.items.length, 2);
  assert.deepEqual(packet.summary, {equipment:0, medication:3, unchecked:1, flagged:1});
  assert.equal(packet.note, '');
  assert.equal(packet.items[0].note, '');
  assert.equal(packet.items[0].onHand, 1);
  const token = await handoff.encode(packet);
  const decoded = await handoff.decode(`https://example.test/#handoff=${token}`);
  assert.deepEqual(decoded, packet);
  assert.match(decoded.items[0].alerts.join(' '), /Expired/);
  assert.equal(items[0].status, 'ready');
});
test('empty handoffs disclose that no medications were in the source checklist', async () => {
  const packet = handoff.makePacket([], 'Truck', '', false, now);
  assert.equal(packet.summary.medication, 0);
  assert.equal((await handoff.decode(await handoff.encode(packet))).summary.equipment, 0);
});
test('invalid handoffs are rejected rather than imported', async () => {
  await assert.rejects(handoff.decode('garbage'));
  assert.throws(() => handoff.validate({v:1, unit:'truck', created:'x', note:'', items:[{name:'x',kind:'anything'}]}));
  assert.throws(() => handoff.makePacket(Array.from({length:201}, (_, i) => ({...sample,id:String(i),status:'unchecked'})), 'x', '', false, now));
});
test('Maryland starter prompts retain the voluntary 2026 source and do not claim provider scope', () => {
  const basic = catalog.equipmentFor('bls', 'md');
  const advanced = catalog.equipmentFor('als', 'md');
  assert.ok(basic.length > 0 && advanced.length > basic.length);
  assert.ok(advanced.every(item => item.status === 'unchecked' && item.source.includes('voluntary')));
  const names = catalog.medicationExamplesFor('md', 'emt');
  assert.ok(names.some(item => item.name === 'Naloxone' && item.source.includes('July 2026')));
  assert.deepEqual(names, catalog.medicationExamplesFor('md', 'paramedic'));
});
