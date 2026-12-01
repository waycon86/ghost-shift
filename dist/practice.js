(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./bags.js'));
  else root.GhostShiftPractice = factory(root.GhostShiftBags);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (bagLibrary) {
  'use strict';
  const tag = 'fictional-medic-1-v1';
  function dateInDays(days, today = new Date()) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    const part = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
  }
  function createItems(today = new Date()) {
    const supplies = ['airway', 'trauma', 'medication', 'peds', 'truck']
      .flatMap(bag => bagLibrary.exampleItems(bag))
      .filter(item => item.id !== 'example-medication-oral-glucose')
      .map(item => ({
        ...item,
        status: item.id === 'example-trauma-1' ? 'unchecked' : 'ready',
        note: item.id === 'example-trauma-1'
          ? 'Practice scenario: mark this item missing to try a handoff.'
          : 'Fictional practice item; not an agency-approved checklist.',
        source: 'Fictional practice scenario; not an agency-approved list'
      }));
    return supplies.concat({
      id:'practice-medication-1', name:'Oral glucose (practice)', group:'Medication • practice', kind:'medication', bag:'medication',
      note:'Fictional stock and date for demonstration only.', quantity:'Practice package', onHand:1, minimum:2,
      expiry:dateInDays(14, today), status:'ready', source:'Fictional practice scenario; verify your agency list'
    });
  }
  function resetProfile(profile, today = new Date()) {
    if (!profile || profile.practiceTag !== tag) throw new Error('Only a practice truck can be reset as a practice scenario.');
    profile.items = createItems(today); profile.note = ''; delete profile.incoming; delete profile.sensorEvents;
    return profile;
  }
  return { tag, dateInDays, createItems, resetProfile };
});
