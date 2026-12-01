(() => {
  'use strict';
  const { counts, filterItems, handoffText, itemKind } = window.GhostShift;
  const { equipmentFor, addMissing, medicationExamplesFor, jurisdictions, referenceAvailable } = window.GhostShiftCatalog;
  const { itemAlerts, needsAttention } = window.GhostShiftAlerts;
  const { bags, itemBag, label:bagLabel, exampleItems, starterEquipment } = window.GhostShiftBags;
  const practice = window.GhostShiftPractice;
  const stock = window.GhostShiftStock;
  const profiles = window.GhostShiftProfiles;
  const handoffTools = window.GhostShiftHandoff;
  const statuses = ['ready', 'low', 'missing', 'unchecked'];
  const labels = { ready: 'Ready', low: 'Low', missing: 'Missing', unchecked: 'To check' };
  const bagIcons = {
    all:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    airway:'<path d="M12 4v6M10 8c-2-3-4-2-5 1L3 15c-.5 2 1 4 3 4 3 0 5-3 5-7V9M14 8c2-3 4-2 5 1l2 6c.5 2-1 4-3 4-3 0-5-3-5-7V9"/>',
    trauma:'<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M9 13.5h6M12 10.5v6"/>',
    medication:'<path d="M8 4.5h8v3l1.5 2v9a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5v-9L8 7.5zM8 7.5h8M9.5 13.5h5M12 11v5"/>',
    peds:'<circle cx="12" cy="6" r="2.5"/><path d="M6 11h12M12 10v5m0 0-4 5m4-5 4 5"/>',
    truck:'<path d="M3 7h12v10H3zM15 10h3l3 3v4h-6zM7 17v2M18 17v2M7 10v4M5 12h4"/>',
    unassigned:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12h8"/>'
  };
  const demoItems = [
    { id: 'gloves', name: 'Nitrile gloves', group: 'Protective supplies', note: 'Restock the supply box', status: 'low' },
    { id: 'masks', name: 'Protective masks', group: 'Protective supplies', note: 'General supplies', status: 'ready' },
    { id: 'wipes', name: 'Cleaning wipes', group: 'Protective supplies', note: 'Check the supply cabinet', status: 'ready' },
    { id: 'gauze', name: 'Gauze pads', group: 'General supplies', note: 'Sample inventory item', status: 'ready' },
    { id: 'bandages', name: 'Bandages', group: 'General supplies', note: 'Sample inventory item', status: 'ready' },
    { id: 'tape', name: 'Medical tape', group: 'General supplies', note: 'Sample inventory item', status: 'unchecked' },
    { id: 'flashlight', name: 'Flashlight', group: 'Equipment', note: 'Check that it turns on', status: 'ready' },
    { id: 'batteries', name: 'Spare batteries', group: 'Equipment', note: 'Add batteries to the kit', status: 'low' },
    { id: 'scissors', name: 'Utility scissors', group: 'Equipment', note: 'Check the supply cabinet', status: 'ready' },
    { id: 'radio', name: 'Portable radio', group: 'Equipment', note: 'Locate before the next shift', status: 'missing' }
  ];
  const byId = id => document.getElementById(id);
  const validItem = item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.group === 'string' && typeof item.note === 'string' && statuses.includes(item.status);
  let store;
  let state;
  let storageReadError = '';
  let filter = 'all';
  let query = '';
  let category = '';
  let medicationFilter = 'all';
  let medicationQuery = '';
  let bagFilter = 'all';
  let canSave = true;
  let toastTimer;

  try {
    store = profiles.read(localStorage, demoItems);
  } catch (error) {
    storageReadError = error.message || 'Saved data could not be read. It has not been overwritten.';
    canSave = false;
    store = { version:2, activeId:'temporary', profiles:[profiles.createProfile('temporary','Temporary demo','',{})] };
  }
  const currentProfile = () => store.profiles.find(profile => profile.id === store.activeId);
  const isPractice = () => currentProfile().practiceTag === practice.tag;
  state = { items:currentProfile().items, note:currentProfile().note };

  function showToast(message) {
    const toast = byId('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }
  function renderStorageState() {
    const warning = byId('storageWarning');
    warning.hidden = canSave;
    warning.textContent = canSave ? '' : (storageReadError || 'Changes could not be saved on this device. Download a handoff before leaving.');
    document.querySelectorAll('.panel-footer > span').forEach(footer => {
      footer.lastChild.textContent = canSave ? ' Changes saved on this device' : ' Changes could not be saved';
    });
  }
  function save() {
    const profile = currentProfile(); profile.items = state.items; profile.note = state.note;
    if (byId('referenceState') && byId('referenceState').value) profile.settings = {
      jurisdiction:byId('referenceState').value, provider:byId('providerLevel').value,
      vehicle:document.querySelector('input[name="vehicle"]:checked')?.value || 'bls'
    };
    if (storageReadError) { canSave = false; renderStorageState(); showToast(storageReadError); return; }
    try { localStorage.setItem(profiles.key, JSON.stringify(store)); canSave = true; }
    catch (_) { canSave = false; showToast('Could not save on this device. Download your handoff before leaving.'); }
    renderStorageState();
  }
  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }
  function newId() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  function profileSettings() {
    return { jurisdiction:byId('referenceState').value, provider:byId('providerLevel').value, vehicle:document.querySelector('input[name="vehicle"]:checked').value };
  }
  function renderProfiles() {
    const select = byId('profileSelect'); select.replaceChildren();
    store.profiles.forEach(profile => select.add(new Option(profile.practiceTag === practice.tag ? `${profile.name} · PRACTICE` : profile.name, profile.id, false, profile.id === store.activeId)));
    byId('profileAgency').textContent = currentProfile().agency ? `Agency or station: ${currentProfile().agency}` : 'Stored only on this device.';
  }
  function populateBagSelects() {
    ['itemBag','medBag','editBag','equipmentCatalogLocation'].forEach(id => {
      const select = byId(id); select.replaceChildren();
      bags.forEach(bag => select.add(new Option(bag.name, bag.id)));
    });
  }
  function renderBagTabs() {
    const container = byId('bagTabs'); container.replaceChildren();
    [{id:'all', name:'All items'}, ...bags].forEach(bag => {
      const items = bag.id === 'all' ? state.items : state.items.filter(item => itemBag(item) === bag.id);
      const button = element('button', `bag-tab${bagFilter === bag.id ? ' selected' : ''}`);
      button.type = 'button'; button.dataset.bag = bag.id; button.setAttribute('aria-pressed', String(bagFilter === bag.id));
      const c = counts(items);
      const icon = element('span', 'bag-icon'); icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${bagIcons[bag.id]}</svg>`;
      const copy = element('span', 'bag-copy');
      copy.append(element('strong', '', bag.name), element('small', '', `${items.length} ${items.length === 1 ? 'item' : 'items'} · ${c.attention} flagged · ${c.unchecked} to check`));
      button.append(icon, copy);
      container.append(button);
    });
    const chosen = bagFilter === 'all' ? state.items : state.items.filter(item => itemBag(item) === bagFilter);
    byId('bagSummary').textContent = `${bagFilter === 'all' ? 'All locations' : bagLabel(bagFilter)}: ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'}, ${counts(chosen).unchecked} still to check.`;
    byId('addBagExamples').hidden = bagFilter === 'all' || bagFilter === 'unassigned';
  }
  function renderIncoming() {
    const incoming = currentProfile().incoming;
    const panel = byId('incomingHandoff');
    if (!incoming || !incoming.packet || !Array.isArray(incoming.packet.items) || !Array.isArray(incoming.resolved)) { panel.hidden = true; return; }
    panel.hidden = false;
    const summary = incoming.packet.summary;
    byId('incomingTitle').textContent = `${incoming.packet.unit} · ${new Date(incoming.packet.created).toLocaleString()}${summary ? ` · Source checklist: ${summary.equipment} equipment items, ${summary.medication} ${summary.medication === 1 ? 'medication' : 'medications'}, ${summary.unchecked} unchecked` : ''}`;
    const list = byId('incomingItems'); list.replaceChildren();
    if (!incoming.packet.items.length) list.append(element('p', '', 'No flagged or unchecked items were included. This does not verify that the inventory is complete.'));
    if (summary && summary.medication === 0) list.append(element('p', '', 'No medications were present in the sender’s checklist.'));
    incoming.packet.items.forEach((item, index) => {
      const row = element('div', 'incoming-item');
      const details = element('div', '');
      const status = item.status === 'unchecked' ? 'not checked' : item.status === 'ready' && item.alerts.length ? 'needs attention' : item.status;
      const extra = [item.bag, status, ...(item.alerts || []), item.quantity, Number.isFinite(item.onHand) ? `On hand: ${item.onHand}` : '', Number.isFinite(item.minimum) ? `Minimum: ${item.minimum}` : '', item.expiry ? `Expires ${item.expiry}` : '', item.note].filter(Boolean).join(' · ');
      details.append(element('strong', '', item.name), element('div', '', extra));
      const button = element('button', '', incoming.resolved.includes(index) ? 'Resolved' : 'Mark resolved');
      button.type = 'button'; button.dataset.incomingIndex = String(index); button.disabled = incoming.resolved.includes(index);
      row.append(details, button); list.append(row);
    });
    if (incoming.packet.note) list.append(element('p', '', `Crew note: ${incoming.packet.note}`));
  }
  function renderFocus() {
    const c = counts(state.items);
    const attention = state.items.filter(item => needsAttention(item));
    const pending = state.items.filter(item => item.status === 'unchecked');
    const mode = attention.length ? 'attention' : 'unchecked';
    const items = attention.length ? attention : pending;
    byId('focusUnit').textContent = `${isPractice() ? 'PRACTICE · ' : ''}${currentProfile().name}`;
    byId('focusSummary').textContent = !c.total ? 'No items added to this truck yet.'
      : attention.length ? `${attention.length} ${attention.length === 1 ? 'item needs' : 'items need'} attention${pending.length ? ` · ${pending.length} still to check` : ''}.`
      : pending.length ? `${pending.length} ${pending.length === 1 ? 'item is' : 'items are'} still waiting to be checked.`
      : 'All listed items have a status and none are flagged.';
    const list = byId('focusItems'); list.replaceChildren();
    items.slice(0, 3).forEach(item => {
      const button = element('button', 'focus-item'); button.type = 'button'; button.dataset.focusId = item.id;
      const description = [];
      if (item.status === 'unchecked') description.push('To check');
      if (item.status === 'low') description.push('Low');
      if (item.status === 'missing') description.push('Missing');
      description.push(...itemAlerts(item));
      const copy = element('span', 'focus-item-copy');
      copy.append(element('strong', '', item.name), element('small', '', `${bagLabel(itemBag(item))} · ${description.join(' · ')}`));
      button.append(copy, element('span', 'focus-arrow', '→'));
      button.setAttribute('aria-label', `Review ${item.name}, ${description.join(', ')}`); list.append(button);
    });
    if (items.length > 3) list.append(element('p', 'focus-more', `Showing 3 of ${items.length}. Use the buttons below to see the full list.`));
    for (const [kind, id] of [['equipment','focusEquipment'], ['medication','focusMedication']]) {
      const button = byId(id), count = items.filter(item => itemKind(item) === kind).length;
      button.hidden = count === 0; button.dataset.mode = mode;
      const name = kind === 'equipment' ? 'equipment' : mode === 'attention' ? 'medication' : 'medications';
      button.textContent = `View ${name} ${mode === 'attention' ? 'issues' : 'to check'} (${count})`;
    }
  }
  function clearCheckFilters() {
    bagFilter = 'all'; filter = 'all'; category = ''; medicationFilter = 'all'; query = ''; medicationQuery = '';
    byId('searchInput').value = ''; byId('medCheckSearch').value = '';
  }
  function renderList(kind = 'equipment') {
    const isMedication = kind === 'medication';
    const list = byId(isMedication ? 'medicationCheckList' : 'itemList');
    list.replaceChildren();
    const section = state.items.filter(item => itemKind(item) === kind && (bagFilter === 'all' || itemBag(item) === bagFilter));
    const visible = filterItems(section, isMedication ? medicationFilter : filter, isMedication ? medicationQuery : query)
      .filter(item => isMedication || !category || item.group === category);
    if (!visible.length) {
      const empty = isMedication ? 'No medications added yet. Add medications from your agency’s list.' : 'Your equipment list is empty. Add an item to get started.';
      list.append(element('p', 'empty-state', section.length ? 'No items match this view.' : empty));
      return;
    }
    const groups = new Map();
    visible.forEach(item => { if (!groups.has(item.group)) groups.set(item.group, []); groups.get(item.group).push(item); });
    for (const [name, items] of groups) {
      list.append(element('h3', 'group-label', name));
      items.forEach(item => {
        const row = element('div', 'item-row'); row.tabIndex = -1;
        const info = element('div', 'item-info');
        const symbol = element('div', 'item-symbol', needsAttention(item) ? '!' : item.status === 'ready' ? '✓' : '◌');
        symbol.setAttribute('aria-hidden', 'true');
        const copy = element('div', 'item-copy');
        copy.append(element('div', 'item-name', item.name));
        copy.append(element('div', 'item-bag', bagLabel(itemBag(item))));
        if (item.note) copy.append(element('div', 'item-note', item.note));
        if (item.source) copy.append(element('div', 'item-source', `Reference: ${item.source}`));
        const meta = [item.quantity ? `Quantity / package: ${item.quantity}` : '', Number.isFinite(item.onHand) ? `On hand: ${item.onHand}` : '', Number.isFinite(item.minimum) ? `Minimum: ${item.minimum}` : '', item.expiry ? `Expiration: ${item.expiry}` : ''].filter(Boolean).join(' · ');
        if (meta) copy.append(element('div', 'item-meta', meta));
        const lastRestock = Array.isArray(item.restockLog) ? item.restockLog.slice().reverse().find(entry => entry && Number.isSafeInteger(entry.added) && entry.added > 0 && Number.isFinite(Date.parse(entry.at))) : null;
        if (lastRestock) copy.append(element('div', 'item-restock', `Last restocked +${lastRestock.added} · ${new Date(lastRestock.at).toLocaleDateString()}`));
        itemAlerts(item).forEach(alert => copy.append(element('span', `item-alert${alert.startsWith('Expired') ? ' critical' : ''}`, alert)));
        info.append(symbol, copy);
        const actions = element('div', 'item-actions');
        actions.setAttribute('role', 'group');
        actions.setAttribute('aria-label', `Actions for ${item.name}`);
        statuses.forEach(status => {
          const button = element('button', `status-option ${status}${item.status === status ? ' selected' : ''}${status === 'ready' && item.status === 'ready' && itemAlerts(item).length ? ' flagged' : ''}`, labels[status]);
          button.type = 'button';
          button.dataset.action = 'status';
          button.dataset.id = item.id;
          button.dataset.status = status;
          button.setAttribute('aria-label', `Mark ${item.name} ${labels[status].toLowerCase()}`);
          button.setAttribute('aria-pressed', String(item.status === status));
          actions.append(button);
        });
        const restock = element('button', 'restock-item', 'Restock');
        restock.type = 'button'; restock.dataset.action = 'restock'; restock.dataset.id = item.id; restock.setAttribute('aria-label', `Restock ${item.name}`); actions.append(restock);
        const label = element('button', 'qr-item', 'QR');
        label.type = 'button'; label.dataset.action = 'label'; label.dataset.id = item.id; label.setAttribute('aria-label', `QR label for ${item.name}`); actions.append(label);
        const edit = element('button', 'edit-item', 'Edit');
        edit.type = 'button'; edit.dataset.action = 'edit'; edit.dataset.id = item.id; edit.setAttribute('aria-label', `Edit ${item.name}`); actions.append(edit);
        const remove = element('button', 'remove-item', '×');
        remove.type = 'button';
        remove.dataset.action = 'remove';
        remove.dataset.id = item.id;
        remove.setAttribute('aria-label', `Remove ${item.name}`);
        actions.append(remove);
        row.append(info, actions);
        list.append(row);
      });
    }
  }
  function renderCabinets() {
    const panel=byId('smartCabinets'), list=byId('cabinetSlots'), events=byId('cabinetEvents');
    panel.hidden=!isPractice(); list.replaceChildren(); events.replaceChildren();
    if(!isPractice()) return;
    const profile=currentProfile(), model=window.GhostShiftCabinets;
    byId('enableCabinets').hidden=Array.isArray(profile.sensorEvents);
    if(!Array.isArray(profile.sensorEvents)) return;
    model.slots.forEach(slot=>{
      const item=state.items.find(i=>i.id===slot.id);
      if(!item) return;
      const card=element('div','panel');
      card.append(element('h3','',slot.cabinet),element('p','',item.name),
        element('strong','',Number.isSafeInteger(item.onHand)?String(item.onHand)+' on hand':'Count not set'),
        element('p','',Number.isSafeInteger(item.onHand)&&item.onHand<item.minimum?'Below minimum':'Review physical stock'));
      const site = new URL(location.pathname, location.origin).href;
      const label = stock.makeLabelURL(site, profile.id, item.id);
      const scan = element('button', 'button button-outline', 'Simulate QR scan');
      const visual = element('div', 'cabinet-scan-visual');
      visual.hidden = true;
      const crossing = element('div', 'cabinet-crossing');
      crossing.append(element('span', 'cabinet-inside', 'Cabinet'), element('span', 'crossing-beam beam-a', 'A'),
        element('span', 'crossing-beam beam-b', 'B'), element('span', 'crossing-pack', '▰'));
      crossing.setAttribute('aria-hidden', 'true');
      let scanned = null;
      let crossingActive = false;
      const controls = ['Remove one', 'Return one'].map(title => {
        const button = element('button', 'button button-outline', title);
        button.type = 'button';
        button.disabled = true;
        return button;
      });
      scan.type = 'button';
      scan.addEventListener('click', () => {
        try {
          visual.replaceChildren(drawQR(label), element('p', '', `QR identified: ${item.name}`));
          scanned = stock.parseLabel(label, site);
          visual.hidden = false;
          controls[0].disabled = !Number.isSafeInteger(item.onHand) || item.onHand <= 0;
          controls[1].disabled = !Number.isSafeInteger(item.onHand) || item.onHand >= slot.capacity;
        } catch (error) {
          byId('cabinetMessage').textContent = error.message;
        }
      });
      controls.forEach((button, index) => button.addEventListener('click', async () => {
        if (crossingActive || !scanned || currentProfile() !== profile || !profile.items.includes(item)) return;
        const dialog = byId('cabinetCloseup');
        if (dialog.open) return;
        crossingActive = true;
        const closeup = crossing.cloneNode(true);
        closeup.querySelector('.crossing-pack').textContent = item.name;
        closeup.querySelector('.beam-a').textContent = 'Beam A';
        closeup.querySelector('.beam-b').textContent = 'Beam B';
        closeup.append(element('span', 'cabinet-outside', 'Outside'));
        byId('cabinetCloseupTitle').textContent = slot.cabinet + ' cabinet';
        byId('cabinetCloseupVisual').replaceChildren(closeup);
        const countLine = byId('cabinetCloseupCount');
        countLine.textContent = `${item.onHand} on hand · Minimum ${item.minimum}`;
        const originalCount = item.onHand;
        const readings = index === 0 ? [0,1,3,2,0] : [0,2,3,1,0];
        try {
          dialog.showModal();
          const pack = closeup.querySelector('.crossing-pack');
          for (const [step, reading] of readings.entries()) {
            pack.style.left = [10, 38, 50, 62, 90][index === 0 ? step : 4 - step] + '%';
            closeup.querySelector('.beam-a').classList.toggle('interrupted', Boolean(reading & 1));
            closeup.querySelector('.beam-b').classList.toggle('interrupted', Boolean(reading & 2));
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
              await new Promise(resolve => setTimeout(resolve, 330));
            }
            if (!dialog.open || !crossing.isConnected || currentProfile() !== profile || !profile.items.includes(item) || item.onHand !== originalCount) return;
          }
          const event = model.recordScan(profile, slot.id, scanned, readings);
          scanned = null;
          save(); render();
          countLine.textContent = `${event.before} → ${event.after} on hand${event.after < item.minimum ? ' · Low stock' : ''}`;
          const order = index === 0 ? 'A → A+B → B' : 'B → A+B → A';
          byId('cabinetMessage').textContent = canSave
            ? `Simulated QR · ${item.name} · Beams ${order} → clear · ${event.before} → ${event.after} on hand`
            : 'Event not saved to device.';
        } catch (error) {
          byId('cabinetMessage').textContent = error.message;
        }
        finally { crossingActive = false; }
      }));
      card.append(crossing, scan, visual, ...controls);
      list.append(card);
    });
    profile.sensorEvents.slice(0,10).forEach(event=>events.append(element('li','',new Date(event.at).toLocaleString()+' · '+event.cabinet+' · '+event.direction+' · '+event.before+' → '+event.after)));
  }
  function catalogEquipment() {
    const vehicle = document.querySelector('input[name="vehicle"]:checked').value;
    const templates = bags.flatMap(bag => exampleItems(bag.id)).filter(item => itemKind(item) === 'equipment');
    return templates.concat(equipmentFor(vehicle, byId('referenceState').value));
  }

  function renderEquipmentCatalog() {
    if (!byId('equipmentCatalog').open) return;
    const query = byId('equipmentCatalogSearch').value.trim().toLowerCase();
    const matches = catalogEquipment().filter(item => [item.name, item.group, item.source]
      .some(value => value?.toLowerCase().includes(query)));
    const list = byId('equipmentCatalogItems');
    list.replaceChildren();
    byId('equipmentCatalogCount').textContent = matches.length ? `${matches.length} matching equipment entries` : 'No matching equipment.';
    matches.forEach(item => {
      const row = element('div', 'med-item');
      const details = element('div', '');
      details.append(element('strong', '', item.name), element('div', 'item-meta', item.source));
      const saved = state.items.some(entry => entry.id === item.id);
      const button = element('button', 'button button-outline', saved ? 'Added' : 'Add');
      button.type = 'button';
      button.disabled = saved;
      button.dataset.equipmentId = item.id;
      button.setAttribute('aria-label', saved ? `${item.name} already added` : `Add ${item.name}`);
      row.append(details, button);
      list.append(row);
    });
  }

  function render() {
    renderEquipmentCatalog();
    renderCabinets();
    byId('practiceBanner').hidden = !isPractice();
    byId('resetPractice').hidden = !isPractice();
    byId('tryPractice').textContent = isPractice() ? 'Practice truck open' : 'Try a practice shift';
    const c = counts(state.items);
    const inBag = item => bagFilter === 'all' || itemBag(item) === bagFilter;
    const equipment = state.items.filter(item => itemKind(item) === 'equipment' && inBag(item));
    const meds = state.items.filter(item => itemKind(item) === 'medication' && inBag(item));
    const allEquipment = state.items.filter(item => itemKind(item) === 'equipment');
    const allMeds = state.items.filter(item => itemKind(item) === 'medication');
    const ec = counts(equipment), mc = counts(meds);
    const locationLabel = bagFilter === 'all' ? 'All locations' : bagLabel(bagFilter);
    byId('equipmentView').textContent = `${locationLabel} · Select a status for each item.`;
    byId('medicationView').textContent = `${locationLabel} · Review stock and expiration dates.`;
    byId('totalCount').textContent = c.total;
    byId('readyCount').textContent = c.ready;
    byId('attentionCount').textContent = c.attention;
    byId('uncheckedCount').textContent = c.unchecked;
    byId('filterAllCount').textContent = ec.total;
    byId('filterAttentionCount').textContent = ec.attention;
    byId('filterUncheckedCount').textContent = ec.unchecked;
    byId('progressText').textContent = `${ec.checked} of ${ec.total} reviewed`;
    const percent = ec.total ? Math.round(ec.checked / ec.total * 100) : 0;
    byId('progressFill').style.width = `${percent}%`;
    byId('progressBar').setAttribute('aria-valuenow', String(percent));
    byId('medFilterAllCount').textContent = mc.total;
    byId('medFilterAttentionCount').textContent = mc.attention;
    byId('medFilterUncheckedCount').textContent = mc.unchecked;
    byId('medProgressText').textContent = `${mc.checked} of ${mc.total} reviewed`;
    const medPercent = mc.total ? Math.round(mc.checked / mc.total * 100) : 0;
    byId('medProgressFill').style.width = `${medPercent}%`;
    byId('medProgressBar').setAttribute('aria-valuenow', String(medPercent));
    byId('handoffStatus').textContent = c.attention ? `${c.attention} ${c.attention === 1 ? 'item needs' : 'items need'} attention.`
      : !c.total ? 'No checklist items have been added yet.'
      : c.unchecked ? `${c.unchecked} ${c.unchecked === 1 ? 'item is' : 'items are'} still waiting to be checked.`
      : 'No items flagged; all listed items have a status.';
    function renderHandoffSection(items, listId, uncheckedId, empty) {
      const summaryList = byId(listId); summaryList.replaceChildren();
      const attention = items.filter(item => needsAttention(item));
      if (!attention.length) summaryList.append(element('li', '', items.length ? 'No items flagged.' : empty));
      attention.forEach(item => summaryList.append(element('li', '', `${item.name} — ${item.status === 'low' ? 'low' : item.status === 'missing' ? 'missing' : 'review'}${itemAlerts(item).length ? ` · ${itemAlerts(item).join(' · ')}` : ''}${item.note ? ` · ${item.note}` : ''}${item.quantity ? ` · ${item.quantity}` : ''}${item.expiry ? ` · Expires ${item.expiry}` : ''}`)));
      const unchecked = counts(items).unchecked;
      byId(uncheckedId).textContent = !items.length ? 'No items to check yet.' : unchecked ? `${unchecked} ${unchecked === 1 ? 'item is' : 'items are'} still waiting to be checked.` : 'All items have been checked.';
    }
    renderHandoffSection(allEquipment, 'handoffItems', 'handoffUnchecked', 'No equipment added.');
    renderHandoffSection(allMeds, 'handoffMedItems', 'handoffMedUnchecked', 'No medications added.');
    document.querySelectorAll('.equipment-filter, .medication-filter').forEach(button => {
      const selected = button.dataset.filter === (button.classList.contains('medication-filter') ? medicationFilter : filter);
      button.classList.toggle('active', selected); button.setAttribute('aria-pressed', String(selected));
    });
    const select = byId('categoryFilter');
    const groups = [...new Set(equipment.map(item => item.group))].sort((a,b) => a.localeCompare(b));
    if (category && !groups.includes(category)) category = '';
    select.replaceChildren(new Option('All categories', ''));
    groups.forEach(group => select.add(new Option(group, group)));
    select.value = category;
    renderFocus(); renderBagTabs(); renderList('equipment'); renderList('medication'); renderIncoming();
  }
  function renderMeds() {
    const phrase = byId('medSearch').value.trim().toLocaleLowerCase();
    const list = byId('medList'); list.replaceChildren();
    const jurisdiction = byId('referenceState').value;
    const matching = medicationExamplesFor(jurisdiction, byId('providerLevel').value)
      .filter(item => item.name.toLocaleLowerCase().includes(phrase));
    if (!matching.length) { list.append(element('p', 'empty-state', referenceAvailable(jurisdiction) ? 'No matching examples. Add your own medication below.' : 'No verified state examples added yet. Add your agency’s medications in the Medication check.')); return; }
    matching.forEach(item => {
      const row = element('div', 'med-item'); row.append(element('span', '', item.name));
      const exists = state.items.some(entry => entry.id === item.id || (jurisdiction === 'va' && item.name === 'Oral glucose' && entry.id === 'va-bls-32'));
      const button = element('button', 'med-add', exists ? 'Added' : '+ Add');
      button.type = 'button'; button.dataset.id = item.id; button.dataset.name = item.name; button.dataset.source = item.source;
      button.setAttribute('aria-label', `Add ${item.name} to check`);
      button.disabled = exists; row.append(button); list.append(row);
    });
  }
  function updateKitSummary() {
    const jurisdiction = byId('referenceState').value;
    const isColorado = jurisdiction === 'co';
    const isVirginia = jurisdiction === 'va';
    const isMaryland = jurisdiction === 'md';
    const hasReference = referenceAvailable(jurisdiction);
    const ivOption = byId('providerLevel').querySelector('option[value="emt_iv"]');
    ivOption.hidden = !isColorado; ivOption.disabled = !isColorado;
    if (!isColorado && byId('providerLevel').value === 'emt_iv') byId('providerLevel').value = 'emt';
    const vehicle = document.querySelector('input[name="vehicle"]:checked').value;
    const total = equipmentFor(vehicle, jurisdiction).length;
    const stateName = jurisdictions.find(state => state.id === jurisdiction).name;
    const officialSources = {
      md:{equipment:'https://www.miemss.org/home/vaip', medication:'https://www.miemss.org/home/ems-providers/protocols', label:'Maryland EMS resources ↗'},
      dc:{equipment:'https://dchealth.dc.gov/page/ems-program-forms', medication:'https://dchealth.dc.gov/service/emergency-medical-services', label:'D.C. EMS resources ↗'},
      mi:{equipment:'https://www.michigan.gov/mdhhs/inside-mdhhs/legislationpolicy/ems/agencylic', medication:'https://www.michigan.gov/mdhhs/inside-mdhhs/legislationpolicy/ems/protocols/michigan-protocols', label:'Michigan EMS resources ↗'}
    };
    const resource = officialSources[jurisdiction];
    const officeLink = byId('stateOfficeLink'), medicationLink = byId('stateMedicationLink');
    officeLink.href = resource ? resource.equipment : 'https://www.nremt.org/resources/state-ems-offices';
    medicationLink.href = resource ? resource.medication : 'https://www.nremt.org/resources/state-ems-offices';
    officeLink.textContent = resource ? resource.label : 'Find your state EMS office ↗';
    medicationLink.textContent = resource ? resource.label : 'Find your state EMS office ↗';
    byId('kitSummary').textContent = hasReference ? `${total} equipment prompts · ${vehicle === 'bls' ? 'BLS ground ambulance' : 'BLS plus ALS package'}` : `No ${stateName} reference list added yet`;
    byId('addKit').disabled = !hasReference;
    renderEquipmentCatalog();
    byId('referenceBadge').textContent = `${stateName.toLocaleUpperCase()} · ${hasReference ? 'REFERENCE' : 'CUSTOM LIST'}`;
    byId('scopeSnapshot').textContent = isColorado
      ? 'Colorado medication examples below change with the provider level. They are a small selection, not a complete formulary, stocking list, or authorization.'
      : isVirginia ? 'Virginia medication examples below are not filtered by provider level. Review the state formulary and your agency protocols.'
      : isMaryland ? 'Maryland examples come from a voluntary 2026–27 BLS inspection list; they do not establish provider authorization or a complete stock list.'
      : resource ? 'Official state resources are linked below. An in-app list has not been transcribed; add your agency-approved items manually.' : 'State-specific equipment and medication references have not been reviewed yet. Add your agency-approved items manually and use the state office directory for current rules.';
    byId('vaEquipmentSource').hidden = !isVirginia; byId('coEquipmentSource').hidden = !isColorado; byId('mdEquipmentSource').hidden = !isMaryland; byId('otherEquipmentSource').hidden = hasReference;
    byId('vaMedCaution').hidden = !isVirginia; byId('coMedCaution').hidden = !isColorado; byId('mdMedCaution').hidden = !isMaryland; byId('otherMedCaution').hidden = hasReference;
    byId('vaMedicationSources').hidden = !isVirginia; byId('coMedicationSources').hidden = !isColorado; byId('mdMedicationSources').hidden = !isMaryland; byId('otherMedicationSources').hidden = hasReference;
  }
  function setupStateOptions() {
    const select = byId('referenceState'); select.replaceChildren();
    jurisdictions.forEach(state => select.add(new Option(state.name, state.id, false, state.id === 'va')));
  }
  function saveLibraryPreferences() {
    save();
  }
  function restoreLibraryPreferences(saved = currentProfile().settings || {}) {
    try {
      byId('referenceState').value = jurisdictions.some(state => state.id === saved.jurisdiction) ? saved.jurisdiction : 'va';
      const ivOption = byId('providerLevel').querySelector('option[value="emt_iv"]');
      ivOption.hidden = byId('referenceState').value !== 'co'; ivOption.disabled = ivOption.hidden;
      byId('providerLevel').value = ['emt','aemt','paramedic'].includes(saved.provider) || (saved.provider === 'emt_iv' && !ivOption.disabled) ? saved.provider : 'emt';
      const vehicle = ['bls','als'].includes(saved.vehicle) ? saved.vehicle : 'bls';
      document.querySelector(`input[name="vehicle"][value="${vehicle}"]`).checked = true;
    } catch (_) { /* Invalid or unavailable preferences fall back to defaults. */ }
  }
  function openEdit(item) {
    byId('editId').value = item.id; byId('editName').value = item.name; byId('editGroup').value = item.group;
    byId('editQuantity').value = item.quantity || ''; byId('editExpiry').value = item.expiry || ''; byId('editNote').value = item.note || '';
    byId('editBag').value = itemBag(item); byId('editBarcode').value = item.barcode || '';
    byId('editOnHand').value = Number.isFinite(item.onHand) ? item.onHand : '';
    byId('editMinimum').value = Number.isFinite(item.minimum) ? item.minimum : '';
    byId('editDialog').showModal(); byId('editName').focus();
  }
  function formVisible(visible) {
    byId('addForm').hidden = !visible;
    byId('toggleAdd').setAttribute('aria-expanded', String(visible));
    if (visible) byId('itemName').focus();
  }
  function medFormVisible(visible) {
    byId('medAddForm').hidden = !visible;
    byId('toggleMedAdd').setAttribute('aria-expanded', String(visible));
    if (visible) byId('medName').focus();
  }
  function handoff() { return `${isPractice() ? 'PRACTICE ONLY — FICTIONAL DATA\n\n' : ''}${handoffText(state.items, state.note)}`; }
  function drawQR(value, description = 'QR code containing the handoff link') {
    if (value.length > 1700) throw new Error('This handoff has too many details for a practical QR code. Copy the link or download the text summary instead.');
    const qr = new window.GhostShiftQRCode(0, 0); qr.addData(value); qr.make();
    const modules = qr.getModuleCount(), scale = 5, border = 4;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = (modules + border * 2) * scale;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', description);
    const context = canvas.getContext('2d'); context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#000000';
    for (let row = 0; row < modules; row++) for (let column = 0; column < modules; column++) if (qr.isDark(row, column)) context.fillRect((column + border) * scale, (row + border) * scale, scale, scale);
    return canvas;
  }
  async function prepareHandoffQR() {
    byId('qrOutput').replaceChildren(); byId('handoffLink').value = ''; byId('qrMessage').textContent = 'Preparing handoff…';
    try {
      const unit = `${isPractice() ? 'PRACTICE: ' : ''}${currentProfile().name}`;
      const packet = handoffTools.makePacket(state.items, unit, state.note, byId('includeHandoffNotes').checked);
      const token = await handoffTools.encode(packet);
      if (token.length > 20000) throw new Error('This handoff is too large for a link. Copy or download the text summary instead.');
      const link = new URL(location.pathname, location.origin); link.hash = `handoff=${token}`;
      byId('handoffLink').value = link.href;
      try { byId('qrOutput').append(drawQR(link.href)); byId('qrMessage').textContent = `${packet.items.length} flagged or unchecked ${packet.items.length === 1 ? 'item' : 'items'} included. Scan with a phone camera.`; }
      catch (error) { byId('qrMessage').textContent = error.message; }
    } catch (error) { byId('qrMessage').textContent = error.message || 'Could not create the handoff.'; }
  }
  async function reviewHandoff(value) {
    const packet = await handoffTools.decode(value);
    if (currentProfile().incoming && !window.confirm('Replace the previously received handoff for this truck?')) return false;
    currentProfile().incoming = {packet, resolved:[]}; save(); renderIncoming();
    if (location.hash.startsWith('#handoff=')) history.replaceState(null, '', `${location.pathname}${location.search}`);
    return true;
  }
  let restockTarget = null;
  function openRestock(item) {
    restockTarget = {truck:currentProfile().id, item:item.id};
    byId('restockForm').reset();
    byId('restockItem').textContent = `${item.name} · ${bagLabel(itemBag(item))}${isPractice() ? ' · PRACTICE' : ''}`;
    byId('restockBefore').value = Number.isSafeInteger(item.onHand) && item.onHand >= 0 ? item.onHand : '';
    byId('restockExpiryHelp').textContent = item.expiry ? `Currently recorded expiration: ${item.expiry}. Verify the added stock’s date below.` : 'No expiration date is recorded for this item.';
    byId('restockError').textContent = '';
    const history = Array.isArray(item.restockLog) ? item.restockLog.filter(entry => entry && Number.isSafeInteger(entry.before) && Number.isSafeInteger(entry.added) && Number.isSafeInteger(entry.after) && Number.isFinite(Date.parse(entry.at))).slice(-20).reverse() : [];
    const historyView = byId('restockHistory'); historyView.hidden = history.length === 0; historyView.open = false;
    byId('restockHistoryCount').textContent = `(${history.length})`;
    const historyList = byId('restockHistoryList'); historyList.replaceChildren();
    history.forEach(entry => {
      const corrected = Number.isSafeInteger(entry.previouslyRecorded) && entry.previouslyRecorded !== entry.before ? ` · Count corrected from ${entry.previouslyRecorded} to ${entry.before}` : '';
      historyList.append(element('li', '', `${new Date(entry.at).toLocaleString()} · +${entry.added} · ${entry.before} to ${entry.after} on hand${corrected}`));
    });
    byId('restockDialog').showModal(); byId('restockAmount').focus();
  }
  let labelDetails = null;
  function showItemLabel(item) {
    const link = stock.makeLabelURL(new URL(location.pathname, location.origin).href, currentProfile().id, item.id);
    labelDetails = {item:item.name, truck:currentProfile().name, practice:isPractice()};
    byId('itemLabelSummary').textContent = `${item.name} · ${currentProfile().name}${isPractice() ? ' · PRACTICE' : ''}`;
    byId('itemLabelLink').value = link; byId('itemQrOutput').replaceChildren(); byId('itemQrMessage').textContent = '';
    try {
      const label = printableItemLabel(drawQR(link), labelDetails);
      label.setAttribute('role', 'img'); label.setAttribute('aria-label', `QR label for ${item.name} in ${currentProfile().name}`);
      byId('itemQrOutput').append(label); byId('downloadItemQR').disabled = false;
    }
    catch (error) { byId('itemQrMessage').textContent = error.message; byId('downloadItemQR').disabled = true; }
    byId('itemLabelDialog').showModal();
  }
  function printableItemLabel(qr, details) {
    const canvas = document.createElement('canvas'); canvas.width = Math.max(400, qr.width + 40);
    const context = canvas.getContext('2d'); const max = canvas.width - 40;
    function wrap(value, font) {
      context.font = font; const lines = []; let line = '';
      for (const word of String(value).trim().split(/\s+/)) {
        if (!word) continue;
        if (context.measureText(line ? `${line} ${word}` : word).width <= max) { line = line ? `${line} ${word}` : word; continue; }
        if (line) { lines.push(line); line = ''; }
        for (const character of Array.from(word)) {
          if (context.measureText(line + character).width > max && line) { lines.push(line); line = ''; }
          line += character;
        }
      }
      if (line) lines.push(line); return lines;
    }
    const titleLines = wrap(details.item, '700 19px sans-serif');
    const truckLines = wrap(`${details.truck}${details.practice ? ' · PRACTICE' : ''}`, '15px sans-serif');
    canvas.height = qr.height + 82 + titleLines.length * 25 + truckLines.length * 21;
    context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(qr, Math.round((canvas.width - qr.width) / 2), 20);
    context.textAlign = 'center'; context.fillStyle = '#173b47';
    let y = qr.height + 43; context.font = '700 12px sans-serif'; context.fillText('GHOST SHIFT · ITEM LABEL', canvas.width / 2, y);
    context.font = '700 19px sans-serif';
    for (const line of titleLines) { y += 26; context.fillText(line, canvas.width / 2, y); }
    context.font = '15px sans-serif'; context.fillStyle = '#4d6b69';
    for (const line of truckLines) { y += 22; context.fillText(line, canvas.width / 2, y); }
    return canvas;
  }
  let pendingStockLabel = null;
  function activateItemLabel(selected) {
    const profile = store.profiles.find(entry => entry.id === selected.truck);
    if (!profile || !profile.items.some(entry => entry.id === selected.item)) throw new Error('This item is no longer available in that truck.');
    if (profile.id !== store.activeId) {
      byId('profileSelect').value = profile.id;
      byId('profileSelect').dispatchEvent(new Event('change', {bubbles:true}));
    }
    openRestock(state.items.find(entry => entry.id === selected.item));
  }
  function openItemLabel(value) {
    const selected = stock.parseLabel(value, new URL(location.pathname, location.origin).href);
    const profile = store.profiles.find(entry => entry.id === selected.truck);
    if (!profile) throw new Error('This truck is not saved in this browser. Item labels work in the browser where the truck was created.');
    const item = profile.items.find(entry => entry.id === selected.item);
    if (!item) throw new Error('This item was not found in the saved truck. It may have been removed.');
    if (byId('scanDialog').open) { stopScanner(); byId('scanDialog').close(); }
    if (profile.id !== store.activeId) {
      pendingStockLabel = selected;
      byId('stockSwitchSummary').textContent = `${item.name} is saved in ${profile.name}${profile.practiceTag === practice.tag ? ' (practice)' : ''}.`;
      byId('stockSwitchDialog').showModal();
      return true;
    }
    activateItemLabel(selected);
    return true;
  }
  let scannerMode = 'lookup', scannerStream = null, scannerTimer = null, scannerGeneration = 0;
  function stopScanner() {
    scannerGeneration++;
    if (scannerTimer) { clearTimeout(scannerTimer); scannerTimer = null; }
    if (scannerStream) scannerStream.getTracks().forEach(track => track.stop());
    scannerStream = null; byId('scanVideo').srcObject = null; byId('scanVideo').hidden = true;
    byId('startScan').hidden = false; byId('stopScan').hidden = true;
    byId('startScan').disabled = !('BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia);
  }
  function openScanner(mode) {
    scannerMode = mode; byId('manualBarcode').value = '';
    byId('scanMatches').replaceChildren();
    byId('scanInputLabel').textContent = mode === 'edit' ? 'Product barcode' : 'Product barcode or item link';
    byId('useBarcode').textContent = mode === 'edit' ? 'Use barcode' : 'Find item';
    const supported = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
    byId('startScan').disabled = !supported;
    byId('scanMessage').textContent = supported ? '' : 'In-app scanning is unavailable here. Enter the product code, or scan an item QR with your phone camera.';
    byId('scanDialog').showModal(); byId('manualBarcode').focus();
  }
  function useBarcode(value) {
    const raw = String(value || '').trim();
    if (raw.includes('#restock=') || raw.startsWith('restock=')) {
      if (scannerMode === 'edit') { byId('scanMessage').textContent = 'This is an item QR. Scan a product barcode to link it instead.'; return; }
      try { openItemLabel(raw); } catch (error) { byId('scanMessage').textContent = error.message || 'Could not open this item label.'; }
      return;
    }
    const code = raw.slice(0, 80);
    if (!code) { byId('scanMessage').textContent = 'Enter a barcode first.'; return; }
    if (scannerMode === 'edit') {
      byId('editBarcode').value = code; stopScanner(); byId('scanDialog').close(); byId('editBarcode').focus(); return;
    }
    const matches = state.items.filter(item => item.barcode && item.barcode === code);
    byId('scanMatches').replaceChildren();
    if (!matches.length) { byId('scanMessage').textContent = 'No saved item has this barcode. Edit an item to link its barcode, then scan again.'; return; }
    stopScanner();
    byId('scanMessage').textContent = `${matches.length} matching ${matches.length === 1 ? 'item' : 'items'} found. Choose the correct entry and expiration date.`;
    matches.forEach(item => {
      const row = element('div', 'scan-match'); const copy = element('div', '');
      copy.append(element('strong', '', item.name), element('small', '', [bagLabel(itemBag(item)), item.expiry ? `Expires ${item.expiry}` : 'No date recorded', Number.isFinite(item.onHand) ? `${item.onHand} on hand` : 'Count not set'].join(' · ')));
      const actions = element('div', 'scan-match-actions');
      for (const [action, label] of [['restock','Restock'], ['view','View item']]) {
        const button = element('button', 'button button-outline', label); button.type = 'button';
        button.dataset.scanAction = action; button.dataset.itemId = item.id; button.setAttribute('aria-label', `${label}: ${item.name}`); actions.append(button);
      }
      row.append(copy, actions); byId('scanMatches').append(row);
    });
  }
  async function startScanner() {
    if (!('BarcodeDetector' in window)) { byId('scanMessage').textContent = 'Camera barcode scanning is not supported in this browser. Enter the code below.'; return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { byId('scanMessage').textContent = 'Camera access is unavailable here. Enter the code below.'; return; }
    const generation = ++scannerGeneration; byId('startScan').disabled = true;
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (generation !== scannerGeneration || !byId('scanDialog').open) return;
      const selected = formats.filter(format => ['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf','qr_code'].includes(format));
      if (!selected.length) throw new Error('Product barcode scanning is not available in this browser. Enter the code below.');
      const detector = new window.BarcodeDetector({formats:selected});
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}, audio:false});
      if (generation !== scannerGeneration || !byId('scanDialog').open) { stream.getTracks().forEach(track => track.stop()); return; }
      scannerStream = stream;
      const video = byId('scanVideo'); video.srcObject = scannerStream; video.hidden = false; await video.play();
      if (generation !== scannerGeneration || !byId('scanDialog').open) { stopScanner(); return; }
      byId('startScan').hidden = true; byId('stopScan').hidden = false; byId('scanMessage').textContent = 'Point the camera at a linked product barcode or item QR.';
      const tick = async () => {
        if (!scannerStream) return;
        try { const found = await detector.detect(video); if (found.length && found[0].rawValue) { useBarcode(found[0].rawValue); if (!scannerStream) return; } } catch (_) { /* Try the next frame. */ }
        if (scannerStream) scannerTimer = setTimeout(tick, 350);
      };
      tick();
    } catch (error) { stopScanner(); byId('scanMessage').textContent = error.message || 'Could not access the camera. Enter the code below.'; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    byId('todayDate').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    byId('handoffNote').value = state.note;
    setupStateOptions(); populateBagSelects(); restoreLibraryPreferences(); renderProfiles(); render(); updateKitSummary(); renderMeds(); renderStorageState();
    if (!canSave) showToast(storageReadError || 'Saving is unavailable in this browser. Download your handoff before leaving.');
    function updateNavigation() {
      const hash = ['#top','#bags','#equipment','#medications','#handoff','#kits'].includes(location.hash) ? location.hash : '#top';
      document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
        const selected = link.getAttribute('href') === hash;
        link.classList.toggle('active', selected);
        if (selected) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('hashchange', updateNavigation); updateNavigation();
    byId('focusItems').addEventListener('click', event => {
      const button = event.target.closest('button[data-focus-id]'); if (!button) return;
      const item = state.items.find(entry => entry.id === button.dataset.focusId); if (!item) return;
      clearCheckFilters(); render();
      const list = byId(itemKind(item) === 'medication' ? 'medicationCheckList' : 'itemList');
      const target = Array.from(list.querySelectorAll('button[data-action="status"]')).find(entry => entry.dataset.id === item.id)?.closest('.item-row');
      if (target) { target.scrollIntoView({behavior:'smooth', block:'center'}); target.focus({preventScroll:true}); }
    });
    [['focusEquipment','equipment'], ['focusMedication','medication']].forEach(([id, kind]) => byId(id).addEventListener('click', () => {
      const mode = byId(id).dataset.mode; clearCheckFilters();
      if (kind === 'medication') medicationFilter = mode; else filter = mode;
      render(); byId(kind === 'medication' ? 'medications' : 'equipment').scrollIntoView({behavior:'smooth'});
    }));
    byId('profileSelect').addEventListener('change', event => {
      const next = event.target.value; save();
      if (!store.profiles.some(profile => profile.id === next)) return;
      byId('profileForm').reset(); profileFormVisible(false); editingProfile = false;
      store.activeId = next; state = {items:currentProfile().items, note:currentProfile().note};
      bagFilter = 'all'; filter = 'all'; query = ''; category = ''; medicationFilter = 'all'; medicationQuery = '';
      byId('searchInput').value = ''; byId('medCheckSearch').value = ''; byId('handoffNote').value = state.note;
      restoreLibraryPreferences(); updateKitSummary(); renderProfiles(); render(); renderMeds(); save();
    });
    let editingProfile = false;
    function profileFormVisible(visible) { byId('profileForm').hidden = !visible; byId('toggleProfileAdd').setAttribute('aria-expanded', String(visible)); if (visible) byId('profileName').focus(); }
    byId('toggleProfileAdd').addEventListener('click', () => { editingProfile = false; byId('profileForm').reset(); byId('saveProfile').textContent = 'Create truck'; profileFormVisible(byId('profileForm').hidden); });
    byId('editProfile').addEventListener('click', () => { editingProfile = true; byId('profileName').value = currentProfile().name; byId('profileAgencyInput').value = currentProfile().agency || ''; byId('saveProfile').textContent = 'Save truck'; profileFormVisible(true); });
    byId('cancelProfileAdd').addEventListener('click', () => profileFormVisible(false));
    byId('profileForm').addEventListener('submit', event => {
      event.preventDefault(); const name = byId('profileName').value.trim(); if (!name) return;
      if (editingProfile) { currentProfile().name = name; currentProfile().agency = byId('profileAgencyInput').value.trim(); event.target.reset(); profileFormVisible(false); renderProfiles(); save(); showToast('Truck details saved.'); return; }
      const settings = profileSettings(); save();
      const profile = profiles.createProfile(newId(), name, byId('profileAgencyInput').value.trim(), settings);
      profile.items = starterEquipment();
      store.profiles.push(profile); store.activeId = profile.id; state = {items:profile.items, note:profile.note};
      bagFilter = 'all'; filter = 'all'; query = ''; category = ''; medicationFilter = 'all'; medicationQuery = '';
      byId('searchInput').value = ''; byId('medCheckSearch').value = ''; byId('handoffNote').value = '';
      event.target.reset(); profileFormVisible(false); renderProfiles(); render(); renderMeds(); save(); showToast(`${name} created with a starter equipment checklist.`);
    });
    function openPractice(withCabinets) {
      const settings = profileSettings(); save();
      let profile = store.profiles.find(entry => entry.practiceTag === practice.tag);
      const created = !profile;
      if (!profile) {
        profile = profiles.createProfile(newId(), 'Medic 1', 'Fictional practice agency', settings);
        profile.practiceTag = practice.tag; profile.items = practice.createItems(); store.profiles.push(profile);
      }
      if (withCabinets) window.GhostShiftCabinets.initialize(profile);
      store.activeId = profile.id; state = {items:profile.items, note:profile.note};
      clearCheckFilters(); byId('handoffNote').value = state.note;
      byId('profileForm').reset(); profileFormVisible(false); editingProfile = false;
      restoreLibraryPreferences(); updateKitSummary(); renderProfiles(); render(); renderMeds(); save();
      showToast(created ? 'Fictional practice truck created. Your other trucks were kept.' : 'Practice truck opened with its saved changes.');
      const target = byId(withCabinets ? 'smartCabinets' : 'bags');
      target.scrollIntoView({behavior:'smooth'});
      if (withCabinets) byId('cabinetTitle').focus({preventScroll:true});
    }
    byId('tryPractice').addEventListener('click', () => openPractice(false));
    byId('tryCabinetDemo').addEventListener('click', () => openPractice(true));
    byId('resetPractice').addEventListener('click', () => {
      if (!isPractice() || !window.confirm('Reset this practice truck to the fictional starting scenario? Changes and received handoffs in this practice truck will be cleared. Other trucks will not change.')) return;
      const profile = practice.resetProfile(currentProfile());
      state = {items:profile.items, note:profile.note}; clearCheckFilters(); byId('handoffNote').value = '';
      save(); render(); renderMeds(); showToast('Fictional practice scenario reset.');
    });
    byId('bagTabs').addEventListener('click', event => {
      const button = event.target.closest('button[data-bag]'); if (!button) return;
      bagFilter = button.dataset.bag; filter = 'all'; query = ''; category = ''; medicationFilter = 'all'; medicationQuery = '';
      byId('searchInput').value = ''; byId('medCheckSearch').value = ''; render();
    });
    byId('addBagExamples').addEventListener('click', () => {
      const before = state.items.length; state.items = addMissing(state.items, exampleItems(bagFilter));
      const added = state.items.length - before; save(); render();
      showToast(added ? `${added} sample items added for agency review.` : 'These sample items are already in this truck.');
    });
    byId('incomingItems').addEventListener('click', event => {
      const button = event.target.closest('button[data-incoming-index]'); if (!button || button.disabled) return;
      const incoming = currentProfile().incoming; const index = Number(button.dataset.incomingIndex);
      if (!incoming || !Number.isInteger(index) || index < 0 || index >= incoming.packet.items.length) return;
      if (!incoming.resolved.includes(index)) incoming.resolved.push(index);
      save(); renderIncoming();
    });
    function handleItemClick(event) {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const item = state.items.find(entry => entry.id === button.dataset.id);
      if (!item) return;
      if (button.dataset.action === 'status' && statuses.includes(button.dataset.status)) {
        item.status = button.dataset.status;
        save(); render();
        const container = byId(itemKind(item) === 'medication' ? 'medicationCheckList' : 'itemList');
        const nextButton = Array.from(container.querySelectorAll('button[data-action="status"]')).find(el => el.dataset.id === item.id && el.dataset.status === item.status);
        if (nextButton) nextButton.focus({ preventScroll: true });
      } else if (button.dataset.action === 'restock') {
        openRestock(item);
      } else if (button.dataset.action === 'label') {
        try { showItemLabel(item); } catch (error) { showToast(error.message || 'Could not create the item label.'); }
      } else if (button.dataset.action === 'edit') {
        openEdit(item);
      } else if (button.dataset.action === 'remove' && window.confirm(`Remove ${item.name} from your ${itemKind(item)} check?`)) {
        state.items = state.items.filter(entry => entry.id !== item.id);
        save(); render(); renderMeds(); showToast(`${item.name} removed.`);
      }
    }
    byId('itemList').addEventListener('click', handleItemClick);
    byId('medicationCheckList').addEventListener('click', handleItemClick);
    byId('referenceState').addEventListener('change', () => { updateKitSummary(); renderMeds(); saveLibraryPreferences(); });
    byId('providerLevel').addEventListener('change', () => { updateKitSummary(); renderMeds(); saveLibraryPreferences(); });
    document.querySelectorAll('input[name="vehicle"]').forEach(input => input.addEventListener('change', () => { updateKitSummary(); saveLibraryPreferences(); }));
    byId('addKit').addEventListener('click', () => {
      const vehicle = document.querySelector('input[name="vehicle"]:checked').value;
      const previous = state.items.length; state.items = addMissing(state.items, equipmentFor(vehicle, byId('referenceState').value));
      const added = state.items.length - previous; bagFilter = 'all'; filter = 'all'; query = ''; category = ''; byId('searchInput').value = '';
      save(); render(); showToast(added ? `${added} equipment items added as unassigned for review.` : 'These equipment items are already in your check.');
    });
    byId('medSearch').addEventListener('input', renderMeds);
    byId('openMedicationReference').addEventListener('click', () => { byId('medicationReference').open = true; });
    byId('medList').addEventListener('click', event => {
      const button = event.target.closest('button[data-id]'); if (!button || button.disabled) return;
      state.items.push({ id:button.dataset.id, name:button.dataset.name, group:'Medication • agency review', kind:'medication', bag:bagFilter === 'all' ? 'medication' : bagFilter, note:'Verify formulation and agency authorization', status:'unchecked', source:button.dataset.source });
      medicationFilter = 'all'; medicationQuery = ''; byId('medCheckSearch').value = ''; save(); render(); renderMeds(); showToast(`${button.dataset.name} added to the medication check.`);
    });
    byId('editForm').addEventListener('submit', event => {
      event.preventDefault(); const item = state.items.find(entry => entry.id === byId('editId').value); if (!item) return;
      const name = byId('editName').value.trim(), group = byId('editGroup').value.trim(); if (!name || !group) return;
      item.kind = itemKind(item); item.name = name; item.group = group; item.quantity = byId('editQuantity').value.trim(); item.expiry = byId('editExpiry').value; item.note = byId('editNote').value.trim();
      item.bag = byId('editBag').value; item.barcode = byId('editBarcode').value.trim();
      item.onHand = byId('editOnHand').value === '' ? null : Number(byId('editOnHand').value);
      item.minimum = byId('editMinimum').value === '' ? null : Number(byId('editMinimum').value);
      if (bagFilter !== 'all' && bagFilter !== item.bag) bagFilter = item.bag;
      byId('editDialog').close(); save(); render(); showToast('Item details saved.');
    });
    byId('closeEdit').addEventListener('click', () => byId('editDialog').close());
    byId('cancelEdit').addEventListener('click', () => byId('editDialog').close());
    byId('showItemQR').addEventListener('click', () => {
      const item = state.items.find(entry => entry.id === byId('editId').value); if (!item) return;
      try { showItemLabel(item); } catch (error) { showToast(error.message || 'Could not create the item label.'); }
    });
    byId('closeItemLabel').addEventListener('click', () => byId('itemLabelDialog').close());
    byId('copyItemLink').addEventListener('click', async () => {
      const value = byId('itemLabelLink').value; if (!value) return;
      try { await navigator.clipboard.writeText(value); showToast('Item link copied.'); }
      catch (_) { byId('itemLabelLink').focus(); byId('itemLabelLink').select(); showToast('Select and copy the item link.'); }
    });
    byId('downloadItemQR').addEventListener('click', () => {
      const canvas = byId('itemQrOutput').querySelector('canvas'); if (!canvas || !labelDetails) return;
      canvas.toBlob(blob => {
        if (!blob) { showToast('Could not prepare the image. Take a screenshot of the label instead.'); return; }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'ghost-shift-item-qr.png';
        document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
        showToast('QR image prepared. Check your downloads.');
      }, 'image/png');
    });
    byId('closeRestock').addEventListener('click', () => byId('restockDialog').close());
    byId('cancelRestock').addEventListener('click', () => byId('restockDialog').close());
    function closeStockSwitch() { pendingStockLabel = null; byId('stockSwitchDialog').close(); }
    byId('closeStockSwitch').addEventListener('click', closeStockSwitch);
    byId('cancelStockSwitch').addEventListener('click', closeStockSwitch);
    byId('confirmStockSwitch').addEventListener('click', () => {
      const selected = pendingStockLabel; closeStockSwitch(); if (!selected) return;
      try { activateItemLabel(selected); } catch (error) { showToast(error.message || 'Could not open this item.'); }
    });
    byId('restockForm').addEventListener('submit', event => {
      event.preventDefault();
      if (!restockTarget || restockTarget.truck !== currentProfile().id) { byId('restockError').textContent = 'The active truck changed. Reopen this item before saving.'; return; }
      const index = state.items.findIndex(entry => entry.id === restockTarget.item);
      if (index < 0) { byId('restockError').textContent = 'This item is no longer in the active truck.'; return; }
      try {
        const updated = stock.recordRestock(state.items[index], {current:byId('restockBefore').value, added:byId('restockAmount').value, expiry:byId('restockExpiry').value, markReady:byId('restockReady').checked});
        state.items[index] = updated; save(); render(); byId('restockDialog').close();
        showToast(canSave ? `${updated.name}: ${updated.onHand} on hand.` : 'Restock updated in memory, but could not be saved.');
      } catch (error) { byId('restockError').textContent = error.message || 'Could not record this restock.'; }
    });
    document.querySelectorAll('.equipment-filter').forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
    document.querySelectorAll('.medication-filter').forEach(button => button.addEventListener('click', () => { medicationFilter = button.dataset.filter; render(); }));
    byId('searchInput').addEventListener('input', event => { query = event.target.value; renderList(); });
    byId('medCheckSearch').addEventListener('input', event => { medicationQuery = event.target.value; renderList('medication'); });
    byId('categoryFilter').addEventListener('change', event => { category = event.target.value; renderList(); });
    byId('equipmentCatalog').addEventListener('toggle', renderEquipmentCatalog);
    byId('equipmentCatalogSearch').addEventListener('input', renderEquipmentCatalog);
    byId('equipmentCatalogItems').addEventListener('click', event => {
      const button = event.target.closest('button[data-equipment-id]');
      if (!button || button.disabled) return;
      const item = catalogEquipment().find(entry => entry.id === button.dataset.equipmentId);
      if (!item) return;
      const bag = byId('equipmentCatalogLocation').value;
      state.items = addMissing(state.items, [{...item, bag, kind:'equipment'}]);
      save(); render();
      byId('equipmentCatalogSearch').focus();
      showToast(`${item.name} added to ${bagLabel(bag)}.`);
    });
    byId('toggleAdd').addEventListener('click', () => { const show = byId('addForm').hidden; if (show) byId('itemBag').value = bagFilter === 'all' ? 'unassigned' : bagFilter; formVisible(show); });
    byId('cancelAdd').addEventListener('click', () => { formVisible(false); byId('toggleAdd').focus(); });
    byId('addForm').addEventListener('submit', event => {
      event.preventDefault();
      const name = byId('itemName').value.trim();
      const group = byId('itemGroup').value.trim();
      const note = byId('itemNote').value.trim();
      if (!name || !group) return;
      const id = newId();
      const location = byId('itemBag').value;
      state.items.push({ id, name, group, note, bag:location, kind:'equipment', status: 'unchecked' });
      if (bagFilter !== 'all' && bagFilter !== location) bagFilter = location;
      event.target.reset(); filter = 'all'; query = ''; category = ''; byId('searchInput').value = '';
      formVisible(false); save(); render(); showToast(`${name} added to your check.`); byId('toggleAdd').focus();
    });
    byId('toggleMedAdd').addEventListener('click', () => { const show = byId('medAddForm').hidden; if (show) byId('medBag').value = bagFilter === 'all' ? 'medication' : bagFilter; medFormVisible(show); });
    byId('cancelMedAdd').addEventListener('click', () => { medFormVisible(false); byId('toggleMedAdd').focus(); });
    byId('medAddForm').addEventListener('submit', event => {
      event.preventDefault(); const name = byId('medName').value.trim(); if (!name) return;
      const id = newId();
      const location = byId('medBag').value;
      state.items.push({ id, name, group:'Medication • agency review', kind:'medication', bag:location, quantity:byId('medQuantity').value.trim(), expiry:byId('medExpiry').value, onHand:byId('medOnHand').value === '' ? null : Number(byId('medOnHand').value), minimum:byId('medMinimum').value === '' ? null : Number(byId('medMinimum').value), note:byId('medNote').value.trim(), status:'unchecked' });
      if (bagFilter !== 'all' && bagFilter !== location) bagFilter = location;
      event.target.reset(); medicationFilter = 'all'; medicationQuery = ''; byId('medCheckSearch').value = '';
      medFormVisible(false); save(); render(); showToast(`${name} added to the medication check.`); byId('toggleMedAdd').focus();
    });
    byId('resetCheck').addEventListener('click', () => {
      if (!window.confirm('Start a new check? This clears all equipment and medication statuses and the handoff note, but keeps both lists.')) return;
      state.items.forEach(item => { item.status = 'unchecked'; });
      state.note = ''; byId('handoffNote').value = ''; filter = 'all'; query = ''; category = ''; medicationFilter = 'all'; medicationQuery = ''; byId('searchInput').value = ''; byId('medCheckSearch').value = '';
      save(); render(); showToast('New check started.');
    });
    byId('handoffNote').addEventListener('input', event => { state.note = event.target.value; save(); });
    byId('copySummary').addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(handoff()); showToast('Handoff summary copied.');
      } catch (_) { showToast('Copy is unavailable here. Download the text file instead.'); }
    });
    byId('downloadSummary').addEventListener('click', () => {
      const blob = new Blob([handoff()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'ghost-shift-handoff.txt'; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); showToast('Handoff summary downloaded.');
    });
    byId('showHandoffQR').addEventListener('click', () => { byId('includeHandoffNotes').checked = false; byId('shareDialog').showModal(); prepareHandoffQR(); });
    byId('includeHandoffNotes').addEventListener('change', prepareHandoffQR);
    byId('closeShare').addEventListener('click', () => byId('shareDialog').close());
    byId('copyHandoffLink').addEventListener('click', async () => {
      const value = byId('handoffLink').value; if (!value) return;
      try { await navigator.clipboard.writeText(value); showToast('Handoff link copied.'); }
      catch (_) { byId('handoffLink').focus(); byId('handoffLink').select(); showToast('Select and copy the handoff link.'); }
    });
    byId('receiveHandoff').addEventListener('click', () => { byId('receiveInput').value = ''; byId('receiveError').textContent = ''; byId('receiveDialog').showModal(); });
    byId('closeReceive').addEventListener('click', () => byId('receiveDialog').close());
    byId('importHandoff').addEventListener('click', async () => {
      byId('receiveError').textContent = '';
      try { if (await reviewHandoff(byId('receiveInput').value)) { byId('receiveDialog').close(); byId('incomingHandoff').scrollIntoView({behavior:'smooth'}); showToast('Handoff ready to review.'); } }
      catch (error) { byId('receiveError').textContent = error.message || 'Could not read that handoff.'; }
    });
    function openIncomingHash() {
      if (!location.hash.startsWith('#handoff=')) return;
      byId('receiveInput').value = location.href; byId('receiveError').textContent = 'A handoff link is ready to review.';
      if (!byId('receiveDialog').open) byId('receiveDialog').showModal();
    }
    window.addEventListener('hashchange', openIncomingHash); openIncomingHash();
    function openRestockHash() {
      if (!location.hash.startsWith('#restock=')) return;
      const value = location.href; history.replaceState(null, '', `${location.pathname}${location.search}`);
      try { openItemLabel(value); }
      catch (error) { if (!byId('scanDialog').open) openScanner('lookup'); byId('scanMessage').textContent = error.message || 'Could not open this item label.'; }
    }
    window.addEventListener('hashchange', openRestockHash); openRestockHash();
    byId('enableCabinets').addEventListener('click',()=>{
      if(!isPractice()) return;
      window.GhostShiftCabinets.initialize(currentProfile());save();render();
    });
    byId('scanInventory').addEventListener('click', () => openScanner('lookup'));
    byId('scanForEdit').addEventListener('click', () => openScanner('edit'));
    byId('startScan').addEventListener('click', startScanner);
    byId('stopScan').addEventListener('click', stopScanner);
    byId('closeScan').addEventListener('click', () => { stopScanner(); byId('scanDialog').close(); });
    byId('scanDialog').addEventListener('close', stopScanner);
    byId('useBarcode').addEventListener('click', () => useBarcode(byId('manualBarcode').value));
    byId('manualBarcode').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); useBarcode(event.target.value); } });
    byId('scanMatches').addEventListener('click', event => {
      const button = event.target.closest('button[data-scan-action]'); if (!button) return;
      const item = state.items.find(entry => entry.id === button.dataset.itemId); if (!item) return;
      stopScanner(); byId('scanDialog').close();
      if (button.dataset.scanAction === 'restock') { openRestock(item); return; }
      clearCheckFilters(); render();
      const list = byId(itemKind(item) === 'medication' ? 'medicationCheckList' : 'itemList');
      const target = Array.from(list.querySelectorAll('button[data-action="status"]')).find(entry => entry.dataset.id === item.id)?.closest('.item-row');
      if (target) { target.scrollIntoView({behavior:'smooth', block:'center'}); target.focus({preventScroll:true}); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && scannerStream) stopScanner(); });
    const updateConnection = () => { byId('connectionStatus').textContent = navigator.onLine ? 'Online' : 'Offline · saved on this device'; };
    window.addEventListener('online', updateConnection); window.addEventListener('offline', updateConnection); updateConnection();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
})();
