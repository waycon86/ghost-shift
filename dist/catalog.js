(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhostShiftCatalog = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const jurisdictions = [
    ['al','Alabama'],['ak','Alaska'],['az','Arizona'],['ar','Arkansas'],['ca','California'],['co','Colorado'],
    ['ct','Connecticut'],['de','Delaware'],['dc','District of Columbia'],['fl','Florida'],['ga','Georgia'],
    ['hi','Hawaii'],['id','Idaho'],['il','Illinois'],['in','Indiana'],['ia','Iowa'],['ks','Kansas'],
    ['ky','Kentucky'],['la','Louisiana'],['me','Maine'],['md','Maryland'],['ma','Massachusetts'],
    ['mi','Michigan'],['mn','Minnesota'],['ms','Mississippi'],['mo','Missouri'],['mt','Montana'],
    ['ne','Nebraska'],['nv','Nevada'],['nh','New Hampshire'],['nj','New Jersey'],['nm','New Mexico'],
    ['ny','New York'],['nc','North Carolina'],['nd','North Dakota'],['oh','Ohio'],['ok','Oklahoma'],
    ['or','Oregon'],['pa','Pennsylvania'],['ri','Rhode Island'],['sc','South Carolina'],['sd','South Dakota'],
    ['tn','Tennessee'],['tx','Texas'],['ut','Utah'],['vt','Vermont'],['va','Virginia'],['wa','Washington'],
    ['wv','West Virginia'],['wi','Wisconsin'],['wy','Wyoming']
  ].map(([id, name]) => ({ id, name }));
  const referenceAvailable = jurisdiction => ['va','co','md'].includes(jurisdiction);
  const validJurisdiction = jurisdiction => jurisdictions.some(state => state.id === jurisdiction);
  // Source: 12VAC5-31-860 B (ground ambulance) and D (ALS package).
  // Short descriptions are inventory prompts, not a substitute for the full rule.
  const basic = [
    ['Airway & breathing','AED or combination device','Check device and pads'],
    ['Airway & breathing','Pocket masks or one-way airway barriers','Check adult/pediatric availability'],
    ['Airway & breathing','Oropharyngeal airway set','Infant through adult sizes'],
    ['Airway & breathing','Nasopharyngeal airway set','Varied sizes with water-soluble lubricant'],
    ['Airway & breathing','Adult bag-valve mask and reservoir','Adult and child masks'],
    ['Airway & breathing','Infant bag-valve mask and reservoir','Infant mask'],
    ['Oxygen & suction','Portable oxygen unit','Check cylinder, regulator, and flowmeter'],
    ['Oxygen & suction','Installed oxygen system','Check flowmeters and humidifier attachment'],
    ['Oxygen & suction','High-concentration oxygen masks','Adult and child sizes'],
    ['Oxygen & suction','Nasal cannulas','Adult and child sizes'],
    ['Oxygen & suction','Battery-powered portable suction','Check operation and power'],
    ['Oxygen & suction','Installed suction','Check operation'],
    ['Oxygen & suction','Suction catheters','Rigid tip and assorted sizes'],
    ['Assessment & triage','Adult stethoscopes','Check quantity and condition'],
    ['Assessment & triage','Pediatric stethoscope','Check condition'],
    ['Assessment & triage','Blood-pressure cuffs','Child, adult, and large adult'],
    ['Assessment & triage','Triage tape','Red, black, green, and yellow'],
    ['Assessment & triage','OEMS-approved triage tags','Confirm quantity'],
    ['Assessment & triage','Penlight','Check operation'],
    ['Assessment & triage','Medical protocols','Verify current agency version'],
    ['Dressings & supplies','First aid kit','Check contents'],
    ['Dressings & supplies','Trauma dressings','Sterile, individually wrapped'],
    ['Dressings & supplies','Sterile gauze pads','4 × 4 inches'],
    ['Dressings & supplies','Occlusive dressings','Check size and packaging'],
    ['Dressings & supplies','Roller or conforming gauze','Assorted widths'],
    ['Dressings & supplies','Triangular bandages','Check quantity'],
    ['Dressings & supplies','Medical adhesive tape','1-inch and 2-inch rolls'],
    ['Dressings & supplies','Trauma scissors','Check condition'],
    ['Dressings & supplies','Alcohol prep pads','Check quantity and packaging'],
    ['Dressings & supplies','Emesis basins or equivalent','Check quantity'],
    ['Dressings & supplies','Sterile normal saline for irrigation','Check container, quantity, and expiry'],
    ['Dressings & supplies','Oral glucose','Check agency formulation and expiry'],
    ['Obstetrical kits','Obstetrical kits','Check both kits and their contents'],
    ['Obstetrical kits','Sterile surgical gloves','For obstetrical kits'],
    ['Obstetrical kits','Cutting instrument','For obstetrical kits'],
    ['Obstetrical kits','Umbilical cord ties or clamps','For obstetrical kits'],
    ['Obstetrical kits','Sanitary pads','For obstetrical kits'],
    ['Obstetrical kits','Hand towels and soft-tipped bulb syringe','For obstetrical kits'],
    ['Personal protection','Waterless antiseptic hand wash','Check supply'],
    ['Personal protection','Nonsterile exam gloves','Small through extra-large sizes'],
    ['Personal protection','Disposable gowns or coveralls','Check sizes and quantity'],
    ['Personal protection','Face shields or protective eyewear','Check condition'],
    ['Personal protection','Infectious waste bags','Check supply'],
    ['Linens & comfort','Cloth towels','Check supply'],
    ['Linens & comfort','Pillows and pillowcases','Check supply'],
    ['Linens & comfort','Sheets and blankets','Check supply'],
    ['Linens & comfort','Urinal and bedpan with toilet paper','Check supply'],
    ['Splints & mobility','Cervical collars','Adult and pediatric sizes or approved adjustable type'],
    ['Splints & mobility','Traction splints','Adult and pediatric capability'],
    ['Splints & mobility','Upper and lower extremity splints','Check both sets'],
    ['Splints & mobility','Long spine boards and restraints','Check both boards and restraints'],
    ['Splints & mobility','Short spine board or equivalent','Check condition'],
    ['Splints & mobility','Pediatric immobilization device','Check condition'],
    ['Splints & mobility','Cervical immobilization devices','Check supply'],
    ['Vehicle safety','Wheeled ambulance cot and restraints','Check cot, straps, and mounting'],
    ['Vehicle safety','Flashlights','Check operation and batteries'],
    ['Vehicle safety','Fire extinguishers','Check placement and condition'],
    ['Vehicle safety','Safety apparel','Check supply'],
    ['Vehicle safety','Secured sharps container','Check placement and capacity'],
    ['Vehicle safety','No-smoking sign','Check patient compartment'],
    ['Tools & roadside','Adjustable wrench','Check tools'],
    ['Tools & roadside','Standard and Phillips screwdrivers','Check tools'],
    ['Tools & roadside','Spring-loaded center punch','Check tools'],
    ['Tools & roadside','Hazard warning devices','Cones, triangles, or approved equivalent'],
    ['Tools & roadside','Current Emergency Response Guidebook','Confirm current version']
  ];
  const advanced = [
    ['ALS monitoring','ECG monitor and manual defibrillator','Confirm agency-approved configuration'],
    ['ALS monitoring','ECG monitoring electrodes','Adult and pediatric sets'],
    ['ALS monitoring','Defibrillation and pacing electrodes','Adult and pediatric sets'],
    ['ALS equipment','Agency-authorized medication kit','Verify contents and security per policy'],
    ['ALS equipment','Medication delivery supplies','Per operational medical director'],
    ['ALS equipment','Pediatric assessment guides','Verify current agency version'],
    ['Advanced airway','Supraglottic or other secondary airway','Check agency-approved device'],
    ['Advanced airway','Laryngoscope and batteries','Check adult and pediatric blades'],
    ['Advanced airway','Magill forceps','Adult and pediatric sizes'],
    ['Advanced airway','Endotracheal tubes','Check required sizes and packaging'],
    ['Advanced airway','Adult stylets','Check quantity and condition'],
    ['Advanced airway','Syringes and water-soluble lubricant','Check supplies'],
    ['Advanced airway','Secondary airway confirmation devices','Check packaging and expiry']
  ];
  // Named examples from LFEMS medication accountability forms (2023/2024), plus oral glucose from 12VAC5-31-860 B. They are not a statewide formulary or stocking list.
  const medications = [
    'Acetaminophen','Adenosine','Albuterol','Amiodarone','Aspirin','Atropine','Calcium chloride','Cefazolin',
    'Dextrose','Diazepam','Diltiazem','Diphenhydramine','Dopamine','Epinephrine','Fentanyl','Glucagon',
    'Haloperidol','Hydroxocobalamin','Ipratropium','Ketamine','Ketorolac','Lidocaine','Magnesium sulfate',
    'Methylprednisolone','Metoprolol','Midazolam','Morphine','Naloxone','Nitroglycerin','Norepinephrine',
    'Ondansetron','Oral glucose','Promethazine','Sodium bicarbonate','Tranexamic acid'
  ];

  // Colorado's rule specifies equipment capabilities; these are abbreviated review
  // prompts rather than a complete agency inventory or a compliance checklist.
  const coloradoBasic = [
    ['Assessment','Pediatric sizing and assessment guide','Check the agency-approved length, age, or weight-based system'],
    ['Airway & breathing','Ventilation and airway equipment','Check sizes and equipment required by agency protocol'],
    ['Splints & mobility','Orthopedic and spinal injury equipment','Check agency-approved splints and supplies'],
    ['Dressings & supplies','Bleeding and burn dressings','Review the agency inventory and patient sizes'],
    ['Dressings & supplies','Hemorrhage control equipment','Include a commercially manufactured tourniquet'],
    ['Obstetrical supplies','Obstetrical supplies','Review the agency inventory for field deliveries'],
    ['Medication','Agency-approved medication supplies','Inventory only; review contents and security with the agency'],
    ['Assessment','Defibrillation device','Check agency-approved device and supplies'],
    ['Communications','Two-way voice radio','Check communications per the agency protocol'],
    ['Communications','Backup communications','Check redundant communication equipment'],
    ['Infection control','Infection control supplies','Review the agency inventory'],
    ['Vehicle safety','Equipment securing mechanisms','Check restraints for equipment in the patient compartment'],
    ['Vehicle safety','Traffic safety equipment','Review warning devices and safety apparel'],
    ['Vehicle safety','Flashlight and scene lighting','Check daytime and nighttime operation'],
    ['Vehicle safety','All-weather equipment','Review equipment required by the agency for local conditions'],
    ['Vehicle safety','Fire extinguishers','Check placement and condition'],
    ['Personal protection','Personal protective equipment','Check appropriate sizes for on-duty personnel'],
    ['Infection control','Sharps container and biohazard waste receptacles','Check placement and capacity'],
    ['Patient safety','Child protective restraint','Review the state rule and agency equipment policy'],
    ['Patient safety','Occupant protective restraints','Check restraints for patients, crew, and other occupants']
  ];
  const coloradoAdvanced = [
    ['ALS monitoring','End-tidal CO₂ monitoring or detection','Check agency-approved equipment'],
    ['ALS monitoring','Portable battery-operated cardiac monitor-defibrillator','Check device and power'],
    ['Advanced airway','Advanced airway equipment','Check the equipment required by agency protocol'],
    ['ALS equipment','Fluid maintenance solutions','Check supplies per agency protocol'],
    ['ALS equipment','Medication administration equipment','Check supplies per agency protocol']
  ];
  // Selected prompts from Maryland's voluntary 2026–27 inspection program.
  // They are abbreviated and do not reproduce quantities or local conditions.
  const marylandBasic = [
    ['Dressings & supplies','Sterile gauze pads','Review agency sizes and quantities'],
    ['Dressings & supplies','Sterile dressings and multi-trauma dressings','Review packaging and quantities'],
    ['Dressings & supplies','Occlusive dressing','Review agency-approved supplies'],
    ['Dressings & supplies','Triangular bandages and roller gauze','Review sizes and quantities'],
    ['Dressings & supplies','Commercial tourniquets','Review the source and agency-approved devices'],
    ['Dressings & supplies','Medical tape and bandage strips','Review sizes and quantities'],
    ['Dressings & supplies','Obstetrical kits','Review agency-approved contents'],
    ['Assessment','Stethoscope and blood pressure cuffs','Review pediatric and adult capability'],
    ['Assessment','Pulse oximeter','Review pediatric and adult sensors'],
    ['Assessment','Glucometer and supplies','Review test strips and expiration'],
    ['Assessment','Current Maryland medical protocols','Review the current agency-approved version'],
    ['Airway & breathing','Oxygen masks and nasal cannulas','Review adult and pediatric sizes'],
    ['Airway & breathing','Adult, child, and infant bag-valve masks','Review device components and agency requirements'],
    ['Airway & breathing','Oropharyngeal and nasopharyngeal airways','Review sizes and packaging'],
    ['Personal protection','Gloves, masks, gowns, and eye protection','Review quantities and sizes'],
    ['Personal protection','Sharps and biohazard supplies','Review placement and capacity'],
    ['Vehicle safety','Linens, blankets, and restraints','Review agency-approved equipment'],
    ['Dressings & supplies','Sterile saline or sterile water','Review packaging and expiration']
  ];
  const marylandAdvanced = [
    ['ALS monitoring','Cardiac monitor and defibrillator','Review required capabilities and agency configuration'],
    ['ALS monitoring','Adult and pediatric monitor pads','Review packaging and expiration'],
    ['ALS equipment','CPAP device and circuits','Review agency-approved equipment'],
    ['ALS equipment','Medication administration supplies','Review agency-approved supplies'],
    ['Advanced airway','Intubation and airway equipment','Review agency-approved sizes and contents'],
    ['Advanced airway','End-tidal CO₂ monitoring','Review the current inspection source and protocol']
  ];
  const marylandMedications = ['Acetaminophen','Activated charcoal','Albuterol','Aspirin','Glucose paste','Naloxone','Epinephrine auto-injector (adult)','Epinephrine auto-injector (pediatric)'];
  // A deliberately limited set of Appendix B rows marked Y in the cited
  // Colorado rule for each selected level. Y is not agency credentialing or
  // permission to administer; other routes, indications, VO rows and waivers
  // must be checked in the rule and local protocols.
  const coloradoMedications = [
    {id:'co-med-oxygen', name:'Oxygen', levels:['emt','emt_iv','aemt','paramedic'], table:'B.1'},
    {id:'co-med-naloxone', name:'Naloxone', levels:['emt','emt_iv','aemt','paramedic'], table:'B.2'},
    {id:'co-med-aspirin', name:'Aspirin', levels:['emt','emt_iv','aemt','paramedic'], table:'B.4'},
    {id:'co-med-oral-glucose', name:'Oral glucose', levels:['emt','emt_iv','aemt','paramedic'], table:'B.6'},
    {id:'co-med-ondansetron-odt', name:'Ondansetron ODT', levels:['emt','emt_iv','aemt','paramedic'], table:'B.7'},
    {id:'co-med-charcoal', name:'Activated charcoal', levels:['emt','emt_iv','aemt','paramedic'], table:'B.7'},
    {id:'co-med-albuterol', name:'Albuterol (respiratory)', levels:['emt','emt_iv','aemt','paramedic'], table:'B.9'},
    {id:'co-med-ipratropium', name:'Ipratropium (respiratory)', levels:['emt','emt_iv','aemt','paramedic'], table:'B.9'},
    {id:'co-med-epinephrine-auto', name:'Epinephrine auto-injector (allergic reaction)', levels:['emt','emt_iv','aemt','paramedic'], table:'B.9'},
    {id:'co-med-iv-dextrose', name:'IV dextrose (endocrine/metabolism)', levels:['emt_iv','aemt','paramedic'], table:'B.6'},
    {id:'co-med-ondansetron-imiv', name:'Ondansetron IM/IVP', levels:['emt_iv','aemt','paramedic'], table:'B.7'},
    {id:'co-med-glucagon', name:'Glucagon (endocrine/metabolism)', levels:['aemt','paramedic'], table:'B.6'},
    {id:'co-med-iv-acetaminophen', name:'Acetaminophen IV', levels:['aemt','paramedic'], table:'B.8'},
    {id:'co-med-diphenhydramine', name:'Diphenhydramine (allergic reaction)', levels:['aemt','paramedic'], table:'B.9'},
    {id:'co-med-adenosine', name:'Adenosine (cardiovascular)', levels:['paramedic'], table:'B.4'},
    {id:'co-med-amiodarone', name:'Amiodarone (cardiovascular)', levels:['paramedic'], table:'B.4'},
    {id:'co-med-ketorolac', name:'Ketorolac (pain management)', levels:['paramedic'], table:'B.8'}
  ];
  function equipmentFor(level, jurisdiction = 'va') {
    if (!['emt','aemt','paramedic','bls','als'].includes(level)) throw new Error('Unknown level');
    if (!validJurisdiction(jurisdiction)) throw new Error('Unknown state');
    if (!referenceAvailable(jurisdiction)) return [];
    const isAls = ['aemt','paramedic','als'].includes(level);
    const base = jurisdiction === 'co' ? coloradoBasic : jurisdiction === 'md' ? marylandBasic : basic;
    const extra = jurisdiction === 'co' ? coloradoAdvanced : jurisdiction === 'md' ? marylandAdvanced : advanced;
    const baseSource = jurisdiction === 'co' ? 'Colorado 6 CCR 1015-3, ch. 4 § 13.2' : jurisdiction === 'md' ? 'Maryland VAIP voluntary BLS checklist, July 2026' : 'Virginia ground ambulance, § 12VAC5-31-860 B';
    const alsSource = jurisdiction === 'co' ? 'Colorado 6 CCR 1015-3, ch. 4 § 13.3' : jurisdiction === 'md' ? 'Maryland VAIP voluntary ALS checklist, July 2026' : 'Virginia ALS equipment package, § 12VAC5-31-860 D';
    return base.map((row, i) => ({ id:`${jurisdiction}-bls-${i+1}`,group:row[0],name:row[1],note:row[2],status:'unchecked',source:baseSource }))
      .filter(item => item.id !== 'va-bls-32') // Oral glucose is added through the medication checklist.
      .concat(isAls ? extra.map((row,i) => ({ id:`${jurisdiction}-als-${i+1}`,group:row[0],name:row[1],note:row[2],status:'unchecked',source:alsSource })) : []);
  }
  function medicationExamplesFor(jurisdiction, level) {
    if (!['emt','emt_iv','aemt','paramedic'].includes(level)) throw new Error('Unknown provider level');
    if (jurisdiction === 'va') return medications.map((name, i) => ({
      name, id:`va-med-${i+1}`,
      source:name === 'Oral glucose' ? 'Virginia ground ambulance, § 12VAC5-31-860 B' : 'LFEMS 2023/2024 medication inventory example'
    }));
    if (!validJurisdiction(jurisdiction)) throw new Error('Unknown state');
    if (jurisdiction === 'md') return marylandMedications.map((name, i) => ({name, id:`md-med-${i+1}`, source:'Maryland VAIP voluntary BLS checklist, July 2026'}));
    if (jurisdiction !== 'co') return [];
    return coloradoMedications.filter(item => item.levels.includes(level)).map(item => ({
      id:item.id, name:item.name, source:`Colorado 6 CCR 1015-3, ch. 2 Appendix ${item.table}`
    }));
  }
  function addMissing(existing, additions) {
    const ids = new Set(existing.map(x => x.id));
    return existing.concat(additions.filter(item => !ids.has(item.id)).map(item => ({...item})));
  }
  return { equipmentFor, addMissing, medications, medicationExamplesFor, jurisdictions, referenceAvailable };
});
