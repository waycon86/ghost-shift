(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhostShiftProfiles = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const key = 'ghost-shift-profiles-v2';
  const legacyKey = 'ghost-shift-demo-v1';
  const preferenceKey = 'ghost-shift-library-preferences-v1';
  const statuses = ['ready', 'low', 'missing', 'unchecked'];
  function validItems(items) {
    return Array.isArray(items) && items.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.group === 'string' && typeof item.note === 'string' && statuses.includes(item.status));
  }
  function validStore(store) {
    return !!store && store.version === 2 && Array.isArray(store.profiles) && store.profiles.length > 0 &&
      store.profiles.every(profile => profile && typeof profile.id === 'string' && typeof profile.name === 'string' && typeof profile.note === 'string' && validItems(profile.items)) &&
      new Set(store.profiles.map(profile => profile.id)).size === store.profiles.length && store.profiles.some(profile => profile.id === store.activeId);
  }
  function read(storage, fallbackItems) {
    const existing = storage.getItem(key);
    if (existing !== null) {
      const store = JSON.parse(existing);
      if (!validStore(store)) throw new Error('Saved truck data could not be read. It has not been overwritten.');
      return store;
    }
    const rawLegacy = storage.getItem(legacyKey);
    const legacy = rawLegacy ? JSON.parse(rawLegacy) : { items:fallbackItems.map(item => ({...item})), note:'' };
    if (!validItems(legacy.items) || typeof legacy.note !== 'string') throw new Error('Existing checklist data could not be read. It has not been overwritten.');
    let settings = {};
    try { settings = JSON.parse(storage.getItem(preferenceKey) || '{}'); } catch (_) { settings = {}; }
    return { version:2, activeId:'original', profiles:[{ id:'original', name:'My first truck', agency:'', items:legacy.items, note:legacy.note, settings }] };
  }
  function createProfile(id, name, agency, settings) {
    return { id, name, agency, items:[], note:'', settings:{...settings} };
  }
  return { key, legacyKey, preferenceKey, validItems, validStore, read, createProfile };
});
