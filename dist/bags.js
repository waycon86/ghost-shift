(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhostShiftBags = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const bags = [
    { id:'airway', name:'Airway bag' },
    { id:'trauma', name:'Trauma bag' },
    { id:'medication', name:'Medication bag' },
    { id:'peds', name:'PEDS' },
    { id:'truck', name:'Truck loadout' },
    { id:'unassigned', name:'Unassigned' }
  ];
  const examples = {
    airway: [
      ['1', 'Adult BVM with oxygen reservoir'],
      ['adult-bvm-mask', 'Adult BVM face mask'],
      ['barrier', 'Pocket mask or one-way barrier'],
      ...[0, 1, 2, 3, 4, 5].map(size => [`opa-${size}`, `Oropharyngeal airway, size ${size}`]),
      ['npa-set', 'Nasopharyngeal airway set, four assorted sizes'],
      ['lubricant', 'Water-soluble lubricant'],
      ['adult-oxygen-mask', 'Adult high-concentration oxygen mask'],
      ['adult-cannula', 'Adult nasal cannula'],
      ['suction-tip', 'Rigid tonsil-tip suction catheter'],
      ...[18, 14, 8, 6].map(size => [`suction-${size}`, `Flexible suction catheter, ${size} Fr`])
    ],
    trauma: [
      ['1', 'Tourniquet'], ['2', 'Trauma dressing, 8 × 10 in or larger'],
      ['gauze', 'Sterile gauze pad, 4 × 4 in'], ['4', 'Occlusive dressing'],
      ['roller-gauze', 'Roller gauze'], ['triangular-bandage', 'Triangular bandage'],
      ['tape-1', 'Medical tape, 1 in'], ['tape-2', 'Medical tape, 2 in'],
      ['5', 'Trauma shears'], ['upper-splint', 'Upper-extremity padded splint'],
      ['lower-splint', 'Lower-extremity padded splint'], ['irrigation', 'Sterile saline for irrigation']
    ],
    medication: [
      ['1', 'Medication bag or container'],
      ['oral-glucose', 'Oral glucose', 'medication'],
      ['alcohol-prep', 'Alcohol prep pads']
    ],
    peds: [
      ['child-bvm-mask', 'Child BVM face mask'],
      ['infant-bvm', 'Infant BVM with oxygen reservoir'],
      ['infant-bvm-mask', 'Infant BVM face mask'],
      ['child-oxygen-mask', 'Child high-concentration oxygen mask'],
      ['child-cannula', 'Child nasal cannula'],
      ['child-bp-cuff', 'Child blood pressure cuff'],
      ['child-stethoscope', 'Pediatric stethoscope'],
      ['child-immobilizer', 'Pediatric immobilization device']
    ],
    truck: [
      ['aed', 'AED and pads'], ['1', 'Stretcher and restraints'], ['portable-oxygen', 'Portable oxygen unit and flowmeter'],
      ['installed-oxygen', 'Installed oxygen system'], ['portable-suction', 'Battery-powered portable suction'],
      ['installed-suction', 'Installed suction system'], ['3', 'Communications equipment'],
      ['gloves', 'Exam gloves'], ['eye-protection', 'Eye or face protection'],
      ['gowns', 'Disposable gowns or coveralls'], ['flashlight', 'Flashlight'],
      ['extinguisher', 'Fire extinguisher'], ['sharps', 'Sharps container'],
      ['waste-bags', 'Infectious waste bags']
    ]
  };
  function itemBag(item) { return bags.some(bag => bag.id === item.bag) ? item.bag : 'unassigned'; }
  function label(id) { return bags.find(bag => bag.id === id)?.name || 'Unassigned'; }
  function exampleItems(id) {
    return (examples[id] || []).map(([key, name, kind = 'equipment']) => ({
      id:`example-${id}-${key}`, name, group:label(id), bag:id, kind, status:'unchecked',
      note:'Example only — review your agency’s approved inventory', source:'Ghost Shift example; not an agency-approved list'
    }));
  }
  function starterEquipment() {
    const keys = {
      airway:['1','adult-bvm-mask','barrier','adult-oxygen-mask','adult-cannula','suction-tip'],
      trauma:['1','2','gauze','roller-gauze','5'],
      peds:['child-bvm-mask','infant-bvm','infant-bvm-mask','child-oxygen-mask','child-cannula'],
      truck:['aed','1','portable-oxygen','installed-oxygen','portable-suction','installed-suction','gloves']
    };
    return Object.entries(keys).flatMap(([bag, entries]) =>
      exampleItems(bag).filter(item => entries.includes(item.id.slice(`example-${bag}-`.length)))
    );
  }
  return { starterEquipment, bags, itemBag, label, exampleItems };
});
