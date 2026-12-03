import {asset} from './assets.js';
const layerNames = ['base', 'irises', 'open', 'half', 'closed'];
const manualPoses = ['open', 'half', 'closed'];
export const blinkDefaults = Object.freeze({ closeMs: 120, holdMs: 20, openMs: 180 });

export function createDollEyes({ label = 'Перевернутая кукла в очках' } = {}) {
  const element = document.createElement('div');
  element.className = 'doll-eyes';
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', label);

  const layers = Object.fromEntries(layerNames.map(name => {
    const image = document.createElement('img');
    image.className = 'doll-eyes__layer';
    image.dataset.layer = name;
    image.alt = '';
    image.width = 1800;
    image.height = 2294;
    image.decoding = 'async';
    image.draggable = false;
    image.src = asset("layers/" + name);
    element.append(image);
    return [name, image];
  }));

  let frameId = null, squintAnimation;
  function stopBlink() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    squintAnimation?.cancel();
    squintAnimation = null;
  }

  function showPose(pose, underlay = 'open') {
    for (const name of manualPoses) {
      layers[name].hidden = pose === 'blend' ? name !== 'closed' && name !== underlay : name !== pose;
    }
    element.dataset.pose = pose;
    element.dispatchEvent(new Event('doll-eye-pose'));
  }

  function paintOpacity(percent, underlay = 'open') {
    if (element.dataset.pose !== 'blend' || layers[underlay].hidden) showPose('blend', underlay);
    layers.closed.style.opacity = String(percent / 100);
    element.dispatchEvent(new Event('doll-eye-pose'));
  }

  function setPose(pose) {
    if (!manualPoses.includes(pose)) throw new RangeError(`Unknown eye pose: ${pose}`);
    stopBlink();
    showPose(pose);
    layers.closed.style.opacity = '1';
  }

  function easeSquint() {
    const alreadyHalf = element.dataset.pose === 'half';
    setPose('half');
    if (alreadyHalf) return;
    layers.open.hidden = false;
    squintAnimation = layers.half.animate([{opacity:0},{opacity:1}], {
      duration:150, easing:'ease-out'
    });
    squintAnimation.onfinish = () => {
      layers.open.hidden = true;
      squintAnimation = null;
    };
  }

  function setClosedOpacity(percent) {
    if (!Number.isFinite(percent)) throw new TypeError('Expected a numeric opacity');
    stopBlink();
    paintOpacity(Math.max(0, Math.min(100, percent)));
  }

  function blink(onOpacity = () => {}, {
    mode = 'two', closeMs = blinkDefaults.closeMs, holdMs = blinkDefaults.holdMs,
    openMs = blinkDefaults.openMs, onComplete = () => {}, getRestPose = () => 'open'
  } = {}) {
    stopBlink();
    const three = mode === 'three';
    let restPose = getRestPose();
    function paint(percent, pose) {
      if (three) {
        showPose(pose === 'open' ? restPose : pose);
        layers.closed.style.opacity = '1';
      } else {
        paintOpacity(percent, restPose);
      }
      onOpacity(percent);
    }

    paint(0, 'open');
    let phase = 'closing';
    let started;
    function frame(now) {
      started ??= now;
      const elapsed = now - started;
      if (phase === 'hold') {
        if (elapsed >= holdMs) {
          phase = 'opening';
          started += holdMs;
          restPose = getRestPose();
        } else {
          frameId = requestAnimationFrame(frame);
          return;
        }
      }

      const closing = phase === 'closing';
      const progress = Math.min(1, (now - started) / (closing ? closeMs : openMs));
      if (!closing && progress === 1) restPose = getRestPose();
      const eased = progress * progress * (3 - 2 * progress);
      const pose = closing
        ? (progress === 1 ? 'closed' : progress >= .5 ? 'half' : 'open')
        : (progress === 1 ? 'open' : progress > 0 ? 'half' : 'closed');
      paint(three ? ({open: 0, half: 50, closed: 100})[pose]
        : Math.round(100 * (closing ? eased : 1 - eased)), pose);
      if (progress === 1) {
        if (!closing) {
          frameId = null;
          onComplete();
          return;
        }
        phase = holdMs > 0 ? 'hold' : 'opening';
        if (!holdMs) restPose = getRestPose();
        started = now;
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
  }

  setPose('open');
  const ready = Promise.all(Object.values(layers).map(image => image.decode()));
  return { element, ready, setPose, easeSquint, setClosedOpacity, blink, stopBlink };
}
