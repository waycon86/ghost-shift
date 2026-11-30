(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./bags.js'));
  else root.GhostShiftPractice = factory(root.GhostShiftBags);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (bagLibrary) {
  'use strict';
  const tag = 'fictional-medic-1-v1';
  const equipmentId = 'example-trauma-1';
  const medicationId = 'practice-medication-1';
  const cabinetBins = [
    {id:'cabinet-airway-mask', cabinet:'Airway', bag:'airway', name:'Adult oxygen masks', count:4},
    {id:'cabinet-trauma-gauze', cabinet:'Trauma', bag:'trauma', name:'Gauze packs', count:3},
    {id:'cabinet-medication-glucose', cabinet:'Medications', bag:'medication', name:'Oral glucose tubes', count:4, kind:'medication'},
    {id:'cabinet-peds-mask', cabinet:'PEDS', bag:'truck', name:'Child oxygen masks', count:3}
  ];
  function addCabinetBins(items) {
    const additions = cabinetBins.filter(bin => !items.some(item => item.id === bin.id));
    return items.concat(additions.map(bin => ({
      id:bin.id, cabinet:bin.cabinet, bag:bin.bag, group:bin.cabinet, name:bin.name,
      kind:bin.kind || 'equipment', onHand:bin.count, minimum:2, status:'ready',
      note:'', source:'Simulated cabinet inventory'
    })));
  }
  const beamPaths = {out:[0,1,3,2,0], in:[0,2,3,1,0]};
  function countAfterPassage(count, readings) {
    if (!Number.isSafeInteger(count) || count < 0) return null;
    if (readings.join() === beamPaths.out.join()) return count > 0 ? count - 1 : null;
    if (readings.join() === beamPaths.in.join()) return count < Number.MAX_SAFE_INTEGER ? count + 1 : null;
    return null;
  }
  function applyCabinetReading(item, count) {
    if (!item || !cabinetBins.some(bin => bin.id === item.id && bin.cabinet === item.cabinet)) return false;
    if (!Number.isSafeInteger(count) || count < 0) return false;
    item.onHand = count;
    return true;
  }
  function dateInDays(days, today = new Date()) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    const part = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
  }
  function createItems(today = new Date()) {
    const supplies = ['airway', 'trauma', 'medication', 'truck']
      .flatMap(bag => bagLibrary.exampleItems(bag))
      .map(item => ({
        ...item,
        status: item.id === equipmentId ? 'unchecked' : 'ready',
        note: item.id === equipmentId
          ? 'Practice scenario: mark this item missing to try a handoff.'
          : 'Fictional practice item; not an agency-approved checklist.',
        source: 'Fictional practice scenario; not an agency-approved list'
      }));
    return supplies.concat({
      id:medicationId, name:'Oral glucose (practice)', group:'Medication • practice', kind:'medication', bag:'medication',
      note:'Fictional stock and date for demonstration only.', quantity:'Practice package', onHand:1, minimum:2,
      expiry:dateInDays(14, today), status:'ready', source:'Fictional practice scenario; verify your agency list'
    });
  }
  function resetProfile(profile, today = new Date()) {
    if (!profile || profile.practiceTag !== tag) throw new Error('Only a practice truck can be reset as a practice scenario.');
    profile.items = createItems(today); profile.note = ''; delete profile.incoming;
    return profile;
  }
  return { tag, equipmentId, medicationId, cabinetBins, addCabinetBins, beamPaths, countAfterPassage, applyCabinetReading, dateInDays, createItems, resetProfile };
});
