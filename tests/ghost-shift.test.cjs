const test = require('node:test');
const assert = require('node:assert/strict');
const { counts, filterItems, handoffText, itemKind } = require('../dist/lib.js');
const items = [
  { id: '1', name: 'Gloves', group: 'Supplies', note: 'Restock box', status: 'low' },
  { id: '2', name: 'Radio', group: 'Equipment', note: '', status: 'missing' },
  { id: '3', name: 'Flashlight', group: 'Equipment', note: '', status: 'ready' },
  { id: '4', name: 'Wipes', group: 'Supplies', note: 'Cabinet', status: 'unchecked' },
];
test('summary counts flag low and missing without treating unchecked as complete', () => {
  assert.deepEqual(counts(items), { total: 4, ready: 1, low: 1, missing: 1, unchecked: 1, attention: 2, checked: 3 });
  assert.equal(counts([]).checked, 0);
});
test('filters compose status and case-insensitive search', () => {
  assert.deepEqual(filterItems(items, 'attention', 'SUPPLIES').map(x => x.name), ['Gloves']);
  assert.deepEqual(filterItems(items, 'unchecked', '').map(x => x.name), ['Wipes']);
  assert.deepEqual(filterItems(items, 'all', 'cabinet').map(x => x.name), ['Wipes']);
});
test('handoff includes issues, item notes, unchecked items, and crew note', () => {
  const out = handoffText(items, 'Please restock', new Date('2026-11-04T12:00:00Z'));
  assert.match(out, /3 of 4 items checked/);
  assert.match(out, /Gloves \(Supplies\): Low — Restock box/);
  assert.match(out, /Radio \(Equipment\): Missing/);
  assert.match(out, /NOT YET CHECKED\n- Wipes/);
  assert.match(out, /NOTE FOR THE NEXT CREW\nPlease restock/);
  assert.doesNotMatch(out, /- Flashlight/);
});
test('all-clear handoff explicitly reports no flagged items', () => {
  assert.match(handoffText([{...items[2]}], '', new Date('2026-11-04T12:00:00Z')), /NEEDS ATTENTION\n- None flagged/);
});
const { equipmentFor, addMissing, medications, medicationExamplesFor, jurisdictions, referenceAvailable } = require('../dist/catalog.js');
test('BLS equipment is included for advanced levels and additional ALS prompts remain unchecked', () => {
  const basic = equipmentFor('emt'), advanced = equipmentFor('aemt'), medic = equipmentFor('paramedic');
  assert.ok(basic.length > 50);
  assert.ok(advanced.length > basic.length);
  assert.deepEqual(advanced.map(x => x.id), medic.map(x => x.id));
  assert.ok(basic.every(x => advanced.some(y => y.id === x.id)));
  assert.ok(advanced.every(x => x.status === 'unchecked'));
  assert.throws(() => equipmentFor('unknown'));
});
test('adding an equipment reference preserves existing statuses and avoids duplicate imports', () => {
  const first = equipmentFor('emt');
  const current = [{ ...first[0], status:'ready', note:'My existing note' }];
  const merged = addMissing(current, first);
  assert.equal(merged.length, first.length);
  assert.equal(merged[0].status, 'ready');
  assert.equal(merged[0].note, 'My existing note');
  assert.equal(addMissing(merged, first).length, merged.length);
  assert.ok(medications.includes('Naloxone'));
});
test('handoff includes optional quantity and expiration for flagged or unchecked items', () => {
  const out = handoffText([{ ...items[0], quantity:'2 sealed packs', expiry:'2026-12-01' }, { ...items[3], quantity:'1 tube', expiry:'2026-11-30' }], '', new Date('2026-11-04T12:00:00Z'));
  assert.match(out, /Quantity\/package: 2 sealed packs; Expiration: 2026-12-01/);
  assert.match(out, /Quantity\/package: 1 tube; Expiration: 2026-11-30/);
});
test('Colorado BLS and ALS lists use vehicle service level and preserve Virginia items', () => {
  const va = equipmentFor('bls', 'va');
  const basic = equipmentFor('bls', 'co');
  const advanced = equipmentFor('als', 'co');
  assert.ok(basic.some(item => item.name.includes('tourniquet') || item.note.includes('tourniquet')));
  assert.ok(basic.every(item => item.id.startsWith('co-bls-') && item.status === 'unchecked'));
  assert.ok(basic.every(item => advanced.some(other => other.id === item.id)));
  assert.ok(advanced.some(item => item.name.includes('cardiac monitor')));
  assert.ok(advanced.every(item => item.source.includes('Colorado')));
  const oldItem = { ...va[0], status:'ready', note:'Keep this note', expiry:'2026-12-01' };
  const merged = addMissing([oldItem], basic);
  assert.deepEqual(merged[0], oldItem);
  assert.equal(addMissing(merged, basic).length, merged.length);
  assert.throws(() => equipmentFor('bls', 'unknown'));
});
test('Colorado medication examples retain level and table context without claiming a complete formulary', () => {
  const emt = medicationExamplesFor('co', 'emt');
  const iv = medicationExamplesFor('co', 'emt_iv');
  const advanced = medicationExamplesFor('co', 'aemt');
  const medic = medicationExamplesFor('co', 'paramedic');
  assert.ok(emt.some(item => item.name === 'Naloxone' && item.source.includes('B.2')));
  assert.ok(emt.some(item => item.name.startsWith('Epinephrine auto-injector') && item.source.includes('B.9')));
  assert.ok(!emt.some(item => item.name.startsWith('IV dextrose')));
  assert.ok(iv.some(item => item.name.startsWith('IV dextrose')));
  assert.ok(advanced.some(item => item.name.startsWith('Glucagon') && item.source.includes('B.6')));
  assert.ok(!advanced.some(item => item.name.startsWith('Adenosine')));
  assert.ok(medic.some(item => item.name.startsWith('Adenosine') && item.source.includes('B.4')));
  assert.ok(medicationExamplesFor('va', 'emt').some(item => item.name === 'Naloxone' && item.id.startsWith('va-')));
  assert.throws(() => medicationExamplesFor('co', 'unknown'));
});
test('all 50 states and DC are selectable without fabricating missing state lists', () => {
  assert.equal(jurisdictions.length, 51);
  assert.equal(new Set(jurisdictions.map(state => state.id)).size, 51);
  assert.ok(jurisdictions.some(state => state.id === 'dc' && state.name === 'District of Columbia'));
  for (const state of jurisdictions) {
    if (referenceAvailable(state.id)) {
      assert.ok(equipmentFor('bls', state.id).length);
    } else {
      assert.deepEqual(equipmentFor('bls', state.id), []);
      assert.deepEqual(medicationExamplesFor(state.id, 'emt'), []);
    }
  }
  assert.ok(!equipmentFor('bls', 'va').some(item => item.name === 'Oral glucose'));
});
test('legacy medications stay in their own checklist with their original details', () => {
  const priorMed = { id:'co-med-naloxone', name:'Naloxone', group:'Medication • agency review', status:'low', note:'Keep sealed', quantity:'2 boxes', expiry:'2027-03-01', source:'Colorado B.2' };
  const original = structuredClone(priorMed);
  assert.equal(itemKind(priorMed), 'medication');
  assert.deepEqual(priorMed, original);
  assert.equal(itemKind({id:'va-bls-32', name:'Oral glucose', group:'Dressings', status:'ready'}), 'medication');
  assert.equal(itemKind({id:'co-bls-7', name:'Medication supplies', group:'Medication', status:'unchecked'}), 'equipment');
  assert.equal(itemKind({id:'custom', group:'Medication', kind:'equipment'}), 'equipment');
  assert.equal(itemKind({id:'custom-2', group:'Medications'}), 'medication');
  const summary = handoffText([items[1], priorMed], '', new Date('2026-11-04T12:00:00Z'));
  assert.match(summary, /EQUIPMENT — NEEDS ATTENTION\n- Radio/);
  assert.match(summary, /MEDICATIONS — NEEDS ATTENTION\n- Naloxone/);
  assert.match(summary, /Quantity\/package: 2 boxes; Expiration: 2027-03-01/);
});
