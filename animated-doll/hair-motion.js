// Root points measured on the cropped PNGs, as fractions of each crop.
export const curlRoots = {
  1: [.52, .04], 2: [.29, .06], 3: [.47, .05], 4: [.32, .04],
  5: [.52, .04], 6: [.37, .035], 7: [.70, .08], 8: [.28, .045],
  9: [.16, .045], 10: [.87, .07], 11: [.84, .12], 12: [.45, .065],
  13: [.11, .045], 14: [.62, .04], 15: [.22, .045], 16: [.47, .045],
  17: [.55, .085]
};

export function curlSettings(saved = {}, legacyMotion = false) {
  const strength = value => Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 30;
  return {
    ambient: typeof saved?.ambient === 'boolean' ? saved.ambient : legacyMotion,
    ambientStrength: strength(saved?.ambientStrength),
    pointer: saved?.pointer === true,
    pointerStrength: strength(saved?.pointerStrength)
  };
}

export function curlAngle(now, id, settings, response) {
  const wave = Math.sin(now / 960);
  const amplitude = (0.86 + (Number(id) % 5) * .07) * 2.2;
  const ambient = settings.ambient ? wave * amplitude * settings.ambientStrength / 100 : 0;
  const pointer = settings.pointer ? response * 3.2 * settings.pointerStrength / 100 : 0;
  return Math.max(-2.8, Math.min(2.8, ambient + pointer));
}

export function hitsAlpha(point, bounds, alpha, angle = 0, root = [0, 0]) {
  const [x, y, width, height] = bounds;
  const radians = -angle * Math.PI / 180;
  const dx = point.x - root[0], dy = point.y - root[1];
  const u = Math.floor(root[0] + dx * Math.cos(radians) - dy * Math.sin(radians) - x);
  const v = Math.floor(root[1] + dx * Math.sin(radians) + dy * Math.cos(radians) - y);
  return u >= 0 && v >= 0 && u < width && v < height && alpha?.[v * width + u] >= 16;
}

export function frontHit(order, point, layers) {
  return order.find(id => {
    const {bounds, alpha, angle, root} = layers[id];
    return hitsAlpha(point, bounds, alpha, angle, root);
  });
}
