export const calibrationLimit = 48;

export function isGazeGrid(grid) {
  return Array.isArray(grid) && grid.length === 9 && grid.every(point =>
    Array.isArray(point) && point.length === 4 && point.every(value =>
      Number.isFinite(value) && Math.abs(value) <= calibrationLimit
    )
  );
}

// Grid order is top-left to bottom-right, with the neutral pose in slot 4.
export function interpolateGazeGrid(grid, x, y) {
  const edge = Math.max(Math.abs(x), Math.abs(y));
  if (!edge) return grid[4];

  // Map a saturated diagonal of the circular input to the corresponding corner.
  const scale = Math.min(1, Math.hypot(x, y)) / edge;
  const u = Math.abs(x) * scale;
  const v = Math.abs(y) * scale;
  const column = Math.sign(x);
  const row = Math.sign(y) * 3;
  return grid[4].map((center, i) => (
    center * (1 - u) * (1 - v) +
    grid[4 + column][i] * u * (1 - v) +
    grid[4 + row][i] * (1 - u) * v +
    grid[4 + column + row][i] * u * v
  ));
}

export function fitSquint(offsets, eyes) {
  const radius = Math.max(1, ...eyes.map((eye, i) => {
    const x = offsets[2 * i];
    const y = offsets[2 * i + 1];
    return Math.hypot(x ? x / eye[x < 0 ? 'left' : 'right'] : 0,
      y ? y / eye[y < 0 ? 'up' : 'down'] : 0);
  }));
  return offsets.map(value => value / radius);
}
