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
