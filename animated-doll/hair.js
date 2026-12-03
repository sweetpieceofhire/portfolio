import {asset} from './assets.js';
import { hairRegions } from './hair/regions.js';
import { curlAngle, curlRoots, curlSettings, frontHit } from './hair-motion.js';

const portrait = 'portrait';
const headphones = 'headphones';
const curlIds = Object.keys(hairRegions);
const layerRegions = {...hairRegions, [headphones]: [0, 0, 1800, 2294]};
export const defaultHairOrder = Object.freeze([...curlIds, headphones, portrait]);

export function normalizeHairOrder(order) {
  const allowed = new Set(defaultHairOrder);
  const result = [];
  for (const id of Array.isArray(order) ? order : []) {
    if (allowed.delete(id)) result.push(id);
  }
  for (const id of defaultHairOrder) {
    if (!allowed.has(id)) continue;
    const boundary = result.indexOf(portrait);
    result.splice(boundary < 0 ? result.length : boundary, 0, id);
  }
  return result;
}

const ns = 'http://www.w3.org/2000/svg';
function svg(tag, attrs) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

export function mountHair(doll, allowPointer) {
  const makeStack = kind => svg('svg', {
    class: 'doll-hair', viewBox: '0 0 1800 2294', 'aria-hidden': 'true', 'data-hair-stack': kind
  });
  const rear = makeStack('rear'), front = makeStack('front');
  doll.element.prepend(rear);
  doll.element.insertBefore(front, doll.element.querySelector('.gaze-overlay'));
  let order = [...defaultHairOrder], frame = null;
  let lastTime = null, lastPoint = null, lastHit = null;
  let active = false;
  const sprites = {};
  let settings = Object.fromEntries(curlIds.map(id => [id, curlSettings()]));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  function readAlpha(image, sprite) {
    const [, , width, height] = sprite.bounds;
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(image, 0, 0, width, height);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    sprite.alpha = new Uint8Array(width * height);
    for (let i = 0; i < sprite.alpha.length; i++) sprite.alpha[i] = rgba[i * 4 + 3];
  }
  const pending = Object.entries(layerRegions).map(([id, [x, y, width, height]]) => {
    const href = asset("hair/" + id);
    const attrs = { href, x, y, width, height };
    const layer = svg('image', {...attrs, ...(id === headphones ? {'data-headphones': ''} : {'data-curl': id})});
    const root = curlRoots[id]?.map((fraction, axis) => axis === 0 ? x + fraction * width : y + fraction * height);
    const sprite = sprites[id] = {
      layer, attrs, bounds: layerRegions[id], root, angle: 0, transform: '', response: 0, drive: 0
    };
    const image = new Image();
    image.src = href;
    return image.decode().then(() => { if (allowPointer) readAlpha(image, sprite); });
  });
  sprites[portrait] = {bounds: [0, 0, 1800, 2294]};
  if (allowPointer) pending.push(doll.ready.then(() => readAlpha(doll.element.querySelector('[data-layer="base"]'), sprites[portrait])));

  function renderOrder() {
    const boundary = order.indexOf(portrait);
    // SVG paints in document order. The first row must be painted last.
    front.replaceChildren(...order.slice(0, boundary).reverse().map(id => sprites[id].layer));
    rear.replaceChildren(...order.slice(boundary + 1).reverse().map(id => sprites[id].layer));
  }

  const mayMove = () => active;
  function paint(now) {
    for (const id of curlIds) {
      const sprite = sprites[id];
      sprite.angle = mayMove() ? Number(curlAngle(now, id, settings[id], sprite.response).toFixed(4)) : 0;
      const transform = sprite.angle ? 'rotate(' + sprite.angle + ' ' + sprite.root.join(' ') + ')' : '';
      if (sprite.transform === transform) continue;
      sprite.transform = transform;
      if (transform) sprite.layer.setAttribute('transform', transform);
      else sprite.layer.removeAttribute('transform');
    }
  }
  function animate(now) {
    frame = null;
    const dt = lastTime === null ? 16 : Math.min(50, now - lastTime);
    lastTime = now;
    for (const id of curlIds) {
      const s = sprites[id];
      s.response += (s.drive - s.response) * (1 - Math.exp(-dt / 105));
      s.drive *= Math.exp(-dt / 230);
      if (Math.abs(s.drive) < .002) s.drive = 0;
      if (!s.drive && Math.abs(s.response) < .002) s.response = 0;
    }
    paint(now);
    queueMotion();
  }
  function queueMotion() {
    if (frame !== null || !mayMove()) return;
    if (curlIds.some(id => (settings[id].ambient && settings[id].ambientStrength > 0) ||
      sprites[id].drive || sprites[id].response)) frame = requestAnimationFrame(animate);
    else lastTime = null;
  }
  function refreshMotion() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = lastTime = null;
    if (!mayMove()) {
      lastPoint = lastHit = null;
      for (const id of curlIds) sprites[id].drive = sprites[id].response = 0;
    }
    paint(performance.now());
    queueMotion();
  }
  function track(point) {
    if (!point || !mayMove()) {
      lastPoint = lastHit = null;
      return;
    }
    if (!curlIds.some(id => settings[id].pointer && settings[id].pointerStrength > 0)) return;
    const hit = frontHit(order, point, sprites);
    const dx = lastPoint ? point.x - lastPoint.x : 0;
    const dy = lastPoint ? point.y - lastPoint.y : 0;
    if (settings[hit]?.pointer && settings[hit].pointerStrength > 0 &&
        (hit !== lastHit || Math.hypot(dx, dy) > 1.5)) {
      const sprite = sprites[hit];
      const direction = Math.abs(dx) > 2 ? -Math.sign(dx) : Math.sign(point.x - sprite.root[0]) || 1;
      sprite.drive = direction * Math.min(1, .55 + Math.hypot(dx, dy) / 45);
      queueMotion();
    }
    lastPoint = point;
    lastHit = hit;
  }
  renderOrder();
  return {
    ready: Promise.all(pending).then(() => { canvas.width = canvas.height = 0; }),
    track,
    suspend(paused) { active = !paused; refreshMotion(); },
    load(saved) {
      order = normalizeHairOrder(saved?.order);
      settings = Object.fromEntries(curlIds.map(id => [id, curlSettings(saved?.curls?.[id], saved?.motion === true)]));
      renderOrder();
      refreshMotion();
    },
    snapshot: () => ({order: [...order], curls: structuredClone(settings)})
  };
}
