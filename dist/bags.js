(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhostShiftBags = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const bags = [
    { id:'airway', name:'Airway bag' },
    { id:'trauma', name:'Trauma bag' },
    { id:'medication', name:'Medication bag' },
    { id:'truck', name:'Truck loadout' },
    { id:'unassigned', name:'Unassigned' }
  ];
  const examples = {
    airway: [
      ['Adult bag-valve mask','Airway'], ['Pediatric bag-valve mask','Airway'], ['Airway adjuncts','Airway'],
      ['Oxygen masks and cannulas','Airway'], ['Portable suction and catheters','Airway'], ['Portable oxygen supplies','Airway']
    ],
    trauma: [
      ['Tourniquet','Trauma'], ['Trauma dressings','Trauma'], ['Gauze and bandages','Trauma'],
      ['Chest dressings','Trauma'], ['Trauma shears','Trauma'], ['Splinting supplies','Trauma']
    ],
    medication: [['Medication bag or container','Medication supplies'], ['Medication administration supplies','Medication supplies']],
    truck: [
      ['Stretcher and restraints','Truck'], ['Installed oxygen and suction','Truck'], ['Communications equipment','Truck'],
      ['Protective supplies','Truck'], ['Vehicle safety equipment','Truck'], ['Sharps and waste containers','Truck']
    ]
  };
  function itemBag(item) { return bags.some(bag => bag.id === item.bag) ? item.bag : 'unassigned'; }
  function label(id) { return bags.find(bag => bag.id === id)?.name || 'Unassigned'; }
  function itemLocation(item) { return item.cabinet ? `${item.cabinet} cabinet` : label(itemBag(item)); }
  function exampleItems(id) {
    return (examples[id] || []).map(([name, group], index) => ({
      id:`example-${id}-${index + 1}`, name, group, bag:id, kind:'equipment', status:'unchecked',
      note:'Example only — review your agency’s approved inventory', source:'Ghost Shift example; not an agency-approved list'
    }));
  }
  return { bags, itemBag, label, itemLocation, exampleItems };
});
