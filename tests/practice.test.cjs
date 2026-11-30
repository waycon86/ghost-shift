const test = require('node:test');
const assert = require('node:assert/strict');
const practice = require('../dist/practice.js');
const alerts = require('../dist/alerts.js');
const profiles = require('../dist/profiles.js');

test('practice shift covers the bags and keeps an unchecked scenario separate from a flagged medication', () => {
  const now = new Date(2026, 10, 5, 12);
  const items = practice.createItems(now);
  assert.equal(items.length, 21);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  for (const bag of ['airway', 'trauma', 'medication', 'truck']) {
    assert.ok(items.some(item => item.bag === bag), `${bag} has practice items`);
  }
  const tourniquet = items.find(item => item.id === 'example-trauma-1');
  assert.equal(tourniquet.status, 'unchecked');
  const medication = items.find(item => item.id === 'practice-medication-1');
  assert.equal(medication.status, 'ready');
  assert.equal(medication.expiry, '2026-11-19');
  assert.equal(alerts.needsAttention(medication, now), true);
  assert.ok(alerts.itemAlerts(medication, now).some(alert => alert.includes('Low stock')));
  assert.ok(items.every(item => /fictional/i.test(item.source)));
});

test('practice dates use the local calendar across year and leap-day boundaries', () => {
  assert.equal(practice.dateInDays(14, new Date(2026, 11, 25, 23)), '2027-01-08');
  assert.equal(practice.dateInDays(14, new Date(2028, 1, 20, 23)), '2028-03-05');
});

test('creating a practice profile does not change an existing truck', () => {
  const original = profiles.createProfile('truck-1', 'Medic 1', 'Station', {});
  original.items.push({id:'user-item', name:'User item', group:'Equipment', note:'Keep me', status:'missing'});
  const before = JSON.stringify(original);
  const demo = profiles.createProfile('practice-1', 'Medic 1', 'Fictional practice agency', {});
  demo.practiceTag = practice.tag;
  demo.items = practice.createItems(new Date(2026, 10, 5));
  demo.items[0].status = 'missing';
  demo.note = 'A fictional note';
  demo.incoming = { packet: { items: [] }, resolved: [] };
  practice.resetProfile(demo, new Date(2026, 10, 5));
  assert.equal(demo.items[0].status, 'ready');
  assert.equal(demo.note, '');
  assert.equal(demo.incoming, undefined);
  assert.equal(JSON.stringify(original), before);
  assert.throws(() => practice.resetProfile(original), /Only a practice truck/);
  assert.equal(JSON.stringify(original), before);
  assert.ok(profiles.validStore({version:2, activeId:'practice-1', profiles:[original, demo]}));
});

test('a practice link opens the missing tourniquet and flagged medication without crew notes', async () => {
  const handoff = require('../dist/handoff.js');
  const now = new Date(2026, 10, 5, 12);
  const items = practice.createItems(now);
  const tourniquet = items.find(item => item.id === practice.equipmentId);
  tourniquet.status = 'missing';
  const packet = handoff.makePacket(items, 'PRACTICE: Medic 1', 'Crew note', false, now);
  const token = await handoff.encode(packet);
  const received = await handoff.decode(`https://example.test/#handoff=${token}`);
  assert.equal(received.unit, 'PRACTICE: Medic 1');
  assert.equal(received.note, '');
  assert.equal(received.items.length, 2);
  assert.ok(received.items.some(item => item.name === tourniquet.name && item.status === 'missing'));
  assert.ok(received.items.some(item => item.kind === 'medication' && item.alerts.length === 2));
});

test('simulated cabinet readings update only the named bin and flow into both handoffs', async () => {
  const handoff = require('../dist/handoff.js');
  const { handoffText } = require('../dist/lib.js');
  const original = practice.createItems();
  const items = practice.addCabinetBins(original);
  const bins = items.filter(item => item.cabinet);
  assert.deepEqual(bins.map(item => item.cabinet), ['Airway', 'Trauma', 'Medications', 'PEDS']);
  const [, gauze] = bins;

  assert.equal(practice.applyCabinetReading(gauze, 1), true);
  assert.deepEqual(bins.map(item => item.onHand), [4, 1, 4, 3]);
  assert.equal(practice.applyCabinetReading(gauze, -1), false);
  assert.equal(practice.applyCabinetReading(gauze, 1.5), false);
  assert.equal(practice.applyCabinetReading(original[0], 1), false);
  assert.equal(practice.addCabinetBins(items).find(item => item.id === gauze.id).onHand, 1);
  assert.match(handoffText(items, ''), /Gauze packs \(Trauma\).*Low stock: 1 on hand/);
  const packet = handoff.makePacket(items, 'PRACTICE: Medic 1', '', false);
  const received = await handoff.decode(await handoff.encode(packet));
  assert.ok(received.items.some(item => item.name === gauze.name && item.bag === 'Trauma cabinet' && item.onHand === 1));

  assert.equal(practice.applyCabinetReading(gauze, 2), true);
  assert.equal(alerts.needsAttention(gauze), false);
  assert.ok(!handoff.makePacket(items, 'PRACTICE: Medic 1', '', false).items.some(item => item.name === gauze.name));
  assert.equal(original.some(item => item.cabinet), false);
});

test('only complete directional beam crossings update the simulated count', () => {
  const {countAfterPassage, beamPaths} = practice;
  assert.equal(countAfterPassage(3, beamPaths.out), 2);
  assert.equal(countAfterPassage(1, beamPaths.in), 2);
  assert.equal(countAfterPassage(0, beamPaths.out), null);
  assert.equal(countAfterPassage(3, [0,1,0]), null);
  assert.equal(countAfterPassage(3, [0,3,0]), null);
});
