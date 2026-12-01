(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./alerts.js'), require('./lib.js'), require('./bags.js'));
  else root.GhostShiftHandoff = factory(root.GhostShiftAlerts, root.GhostShift, root.GhostShiftBags);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (alerts, lib, bags) {
  'use strict';
  const MAX_JSON = 100000;
  const MAX_ITEMS = 200;
  function makePacket(items, truck, note, includeNotes, now = new Date()) {
    const selected = items.filter(item => item.status === 'unchecked' || alerts.needsAttention(item, now));
    if (selected.length > MAX_ITEMS) throw new Error('Too many items for one handoff. Copy or download the full summary instead.');
    return {
      v:1, unit:String(truck || 'Truck').slice(0, 80), created:now.toISOString(),
      note:includeNotes ? String(note || '').slice(0, 800) : '',
      summary:{
        equipment:items.filter(item => lib.itemKind(item) === 'equipment').length,
        medication:items.filter(item => lib.itemKind(item) === 'medication').length,
        unchecked:items.filter(item => item.status === 'unchecked').length,
        flagged:items.filter(item => alerts.needsAttention(item, now)).length
      },
      items:selected.map(item => ({
        name:String(item.name || '').slice(0, 80), kind:lib.itemKind(item), bag:bags.label(bags.itemBag(item)),
        status:item.status, alerts:alerts.itemAlerts(item, now), quantity:String(item.quantity || '').slice(0, 80),
        expiry:String(item.expiry || '').slice(0, 10),
        onHand:Number.isFinite(item.onHand) ? item.onHand : null,
        minimum:Number.isFinite(item.minimum) ? item.minimum : null,
        note:includeNotes ? String(item.note || '').slice(0, 140) : ''
      }))
    };
  }
  function encodeBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeBase64(value) {
    if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('That handoff code is invalid.');
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  }
  async function readLimited(stream) {
    const reader = stream.getReader(); const chunks = []; let size = 0;
    while (true) {
      const {done, value} = await reader.read(); if (done) break;
      size += value.length;
      if (size > MAX_JSON) { await reader.cancel(); throw new Error('That handoff is too large.'); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    chunks.forEach(chunk => { bytes.set(chunk, offset); offset += chunk.length; });
    return bytes;
  }
  async function encode(packet) {
    const bytes = new TextEncoder().encode(JSON.stringify(packet));
    if (bytes.length > MAX_JSON) throw new Error('This handoff is too large. Copy or download the summary instead.');
    if (typeof CompressionStream !== 'undefined') {
      const compressed = await readLimited(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate')));
      if (compressed.length < bytes.length) return `z${encodeBase64(compressed)}`;
    }
    return `j${encodeBase64(bytes)}`;
  }
  function validate(packet) {
    const statuses = ['ready','low','missing','unchecked'];
    if (!packet || packet.v !== 1 || typeof packet.unit !== 'string' || packet.unit.length > 80 ||
      typeof packet.created !== 'string' || packet.created.length > 40 || !Number.isFinite(Date.parse(packet.created)) || typeof packet.note !== 'string' || packet.note.length > 800 ||
      !Array.isArray(packet.items) || packet.items.length > MAX_ITEMS) throw new Error('That handoff has an invalid format.');
    if (packet.summary !== undefined && (!packet.summary || ['equipment','medication','unchecked','flagged'].some(key => !Number.isSafeInteger(packet.summary[key]) || packet.summary[key] < 0 || packet.summary[key] > 100000))) throw new Error('That handoff has invalid inventory counts.');
    for (const item of packet.items) {
      if (!item || typeof item.name !== 'string' || !item.name || item.name.length > 80 || !['equipment','medication'].includes(item.kind) ||
        typeof item.bag !== 'string' || item.bag.length > 40 || !statuses.includes(item.status) ||
        !Array.isArray(item.alerts) || item.alerts.length > 4 || item.alerts.some(a => typeof a !== 'string' || a.length > 80) ||
        typeof item.quantity !== 'string' || item.quantity.length > 80 || typeof item.expiry !== 'string' || item.expiry.length > 10 ||
        typeof item.note !== 'string' || item.note.length > 140 ||
        (item.onHand !== null && (!Number.isFinite(item.onHand) || item.onHand < 0)) ||
        (item.minimum !== null && (!Number.isFinite(item.minimum) || item.minimum < 0))) throw new Error('That handoff has invalid item details.');
    }
    return packet;
  }
  async function decode(tokenOrLink) {
    let token = String(tokenOrLink || '').trim();
    if (token.includes('#handoff=')) token = token.split('#handoff=')[1].split('&')[0];
    if (token.length > 20000 || token.length < 2) throw new Error('That handoff code is invalid or too large.');
    const prefix = token[0], bytes = decodeBase64(token.slice(1));
    let decoded = bytes;
    if (prefix === 'z') {
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open compressed handoffs. Use another browser or the text summary.');
      decoded = await readLimited(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')));
    } else if (prefix !== 'j' || bytes.length > MAX_JSON) throw new Error('That handoff code is invalid.');
    return validate(JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(decoded)));
  }
  return { makePacket, encode, decode, validate };
});
