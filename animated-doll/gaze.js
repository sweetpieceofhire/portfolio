import calibration from './gaze-settings.js';
import {calibratedOffsets} from './gaze-geometry.js';
import {fitSquint, interpolateGazeGrid, isGazeGrid} from './gaze-grid.js';

const W = 1800, H = 2294;
const ns = 'http://www.w3.org/2000/svg';
const centers = [[756.5,813.5], [1041.5,788.5]];
const limits = ['left','right','up','down'];
const defaults = {
  sensitivity: 1, deadZone: 0, follow: 100, return: 220,
  open: [
    {x:756.5,y:813.5,left:19,right:17,up:12,down:12,points:[[667,821],[687,796],[730,779],[775,778],[815,789],[830,806],[810,829],[768,841],[720,839],[684,831]]},
    {x:1041.5,y:788.5,left:17,right:19,up:12,down:12,points:[[970,795],[986,772],[1023,752],[1067,747],[1108,761],[1129,780],[1111,802],[1072,814],[1028,815],[988,808]]}
  ],
  half: [
    {x:756.5,y:818,left:13,right:12,up:5,down:6,points:[[671,824],[697,807],[735,802],[778,800],[812,804],[826,810],[806,827],[768,839],[722,838],[689,831]]},
    {x:1041.5,y:793,left:12,right:13,up:5,down:6,points:[[973,797],[996,779],[1029,774],[1070,771],[1107,775],[1124,784],[1107,800],[1070,813],[1028,813],[991,807]]}
  ]
};
function clamp(v,min,max,fallback=min) {
  return Number.isFinite(v) ? Math.min(max,Math.max(min,v)) : fallback;
}

// Both pupils travel the same distance from their own neutral centers.
// The common boundary is the intersection of their directional ellipses.
export function sharedOffset(eyes, x, y) {
  const axisX = x < 0 ? 'left' : 'right';
  const axisY = y < 0 ? 'up' : 'down';
  if (eyes.some(eye => !eye[axisX])) x = 0;
  if (eyes.some(eye => !eye[axisY])) y = 0;
  if (!x && !y) return [0, 0];
  const length = Math.hypot(x, y);
  const u = x / length, v = y / length;
  const radius = Math.min(...eyes.map(eye =>
    1 / Math.hypot(u ? u / eye[axisX] : 0, v ? v / eye[axisY] : 0)
  ));
  const distance = radius * Math.min(1, length);
  return [u * distance, v * distance];
}
function svg(name, attrs = {}) {
  const node = document.createElementNS(ns,name);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  return node;
}
let serial = 0;

export function createGaze(doll) {
  const model = structuredClone(defaults);
  const root = doll.element;
  const id = 'gaze-' + ++serial;
  const art = svg('svg',{class:'gaze-art',viewBox:`0 0 ${W} ${H}`,'aria-hidden':'true'});
  const defs = svg('defs');
  art.append(defs);
  const original = root.querySelector('[data-layer="irises"]');
  const eyes = centers.map((_,i) => {
    const mask = svg('clipPath',{id:id+'-mask-'+i});
    const polygon = svg('polygon');
    mask.append(polygon);
    const split = svg('clipPath',{id:id+'-split-'+i});
    split.append(svg('rect',{x:i*900,y:0,width:900,height:H}));
    defs.append(mask,split);
    const outer = svg('g',{'clip-path':`url(#${id}-mask-${i})`});
    const mover = svg('g');
    const source = svg('g',{'clip-path':`url(#${id}-split-${i})`});
    source.append(svg('image',{href:original.src,width:W,height:H}));
    mover.append(source);outer.append(mover);art.append(outer);
    return {polygon,mover};
  });
  original.before(art);
  original.hidden = true;

  let pointer = null, frame = null, lastTime = null;
  const vector = [0,0];
  let paintedPose, grid, manualOffsets;
  const half = root.querySelector('[data-layer="half"]');
  const closedLayer = root.querySelector('[data-layer="closed"]');
  const pointList = points => points.map(p=>p.join(',')).join(' ');
  const activePose = () => root.dataset.pose === 'half' ||
    (root.dataset.pose === 'blend' && !half.hidden) ? 'half' : 'open';

  function render() {
    const closed = root.dataset.pose === 'closed' || (root.dataset.pose === 'blend' &&
      +closedLayer.style.opacity >= 1);
    art.style.visibility = closed ? 'hidden' : 'visible';
    const pose = activePose();
    let offsets = manualOffsets;
    if (!offsets && grid) {
      offsets = interpolateGazeGrid(grid, ...vector);
      if (pose === 'half') offsets = fitSquint(offsets, model.half);
    }
    if (!offsets) {
      const [dx, dy] = sharedOffset(model[pose], ...vector);
      offsets = [dx, dy, dx, dy];
    }
    if (!manualOffsets) offsets = calibratedOffsets(calibration.geometry.eyes, vector, pose === 'half' ? model.half : null);
    eyes.forEach(({polygon,mover},i) => {
      const eye = model[pose][i];
      const x = eye.x - centers[i][0] + offsets[2 * i];
      const y = eye.y - centers[i][1] + offsets[2 * i + 1];
      if (paintedPose !== pose) polygon.setAttribute('points',pointList(eye.points));
      mover.setAttribute('transform',`translate(${x} ${y})`);
    });
    paintedPose = pose;
  }

  function animate(now) {
    const dt = lastTime === null ? 16 : Math.min(50,now-lastTime);
    lastTime = now;
    const alpha = 1-Math.exp(-dt/(pointer ? model.follow : model.return));
    let moving = false;
    let x = 0, y = 0;
    if (pointer) {
      // Keep the reference point fixed when the eyelids switch poses.
      const [left, right] = model.open;
      const dx = pointer.x - (left.x + right.x) / 2;
      const dy = pointer.y - (left.y + right.y) / 2;
      const distance = Math.hypot(dx, dy);
      if (distance > model.deadZone) {
        const strength = Math.min(1, (distance - model.deadZone) * model.sensitivity / 420);
        x = dx / distance * strength;
        y = dy / distance * strength;
      }
    }
    for (const [axis,target] of [[0,x],[1,y]]) {
      const delta=target-vector[axis];
      if(Math.abs(delta)<.001)vector[axis]=target;
      else {vector[axis]+=delta*alpha;moving=true;}
    }
    render();
    frame = moving ? requestAnimationFrame(animate) : null;
    if (!moving) lastTime = null;
  }
  function move(point) {
    pointer = point;
    if (frame === null) frame=requestAnimationFrame(animate);
  }
  function reset() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = lastTime = pointer = null;
    vector.fill(0);
    render();
  }
  root.addEventListener('doll-eye-pose', () => {
    render();
    if (pointer) move(pointer);
  });
  const tuning = {sensitivity: [0,2], deadZone: [0,80], follow: [20,500], return: [20,800]};
  function load(saved){
    if(!saved)return;
    grid = isGazeGrid(saved.calibration) ? saved.calibration : null;
    for(const [k,[min,max]] of Object.entries(tuning))model[k]=clamp(saved[k],min,max,model[k]);
    for(const pose of ['open','half'])model[pose].forEach((eye,i)=>{
      const s=saved[pose]?.[i];
      if(!s)return;
      eye.x=clamp(s.x,0,W,eye.x);eye.y=clamp(s.y,0,H,eye.y);
      for(const k of limits)eye[k]=clamp(s[k],0,80,eye[k]);
      if(Array.isArray(s.points)&&s.points.length===eye.points.length)eye.points=eye.points.map((p,j)=>[
        clamp(s.points[j]?.[0],0,W,p[0]),clamp(s.points[j]?.[1],0,H,p[1])
      ]);
    });
    paintedPose = null;
    render();
  }
  render();
  function defaultGrid() {
    const coordinates = [-1, 0, 1];
    return coordinates.flatMap(y => coordinates.map(x => {
      const length = Math.hypot(x, y) || 1;
      const [dx, dy] = sharedOffset(model.open, x / length, y / length);
      return [dx, dy, dx, dy];
    }));
  }

  function setGrid(points) {
    if (points !== null && !isGazeGrid(points)) throw new TypeError('Invalid gaze grid');
    grid = points;
    render();
  }

  function setManual(offsets) {
    manualOffsets = offsets;
    reset();
  }

  return {move, reset, load, defaultGrid, setGrid, setManual, matrix: () => art.getScreenCTM()};
}
