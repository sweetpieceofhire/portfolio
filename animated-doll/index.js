import {createDollEyes} from './component.js';
import {createGaze} from './gaze.js';
import {mountHair} from './hair.js';
import {mountExpressions} from './expressions.js';
import {createPlayback} from './playback.js';
import profile from './profile.js';

export function mountAnimatedDoll(box) {
  const label = box.getAttribute('aria-label');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const options = {signal: events.signal, passive: true};
  let doll, gaze, hair, cycle, playback, loading;
  let visible = false, active = false, point, inverse, frame;
  let manual = false;
  let touchId = null;
  let touchInput = matchMedia("(hover: none) and (pointer: coarse)").matches;
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(invalidate);
  intersection.observe(box);
  resize.observe(box);

  function stopTracking() {
    point = null;
    if (!active) return;
    gaze.move(null);
    hair.track(null);
  }
  function leave() {
    playback?.setFace(false);
    stopTracking();
  }
  function finishTouch(cancelled) {
    touchId = null;
    stopTracking();
    if (cancelled) playback?.resetFace();
    else playback.setFace(false);
  }
  function localPoint(client) {
    inverse ??= gaze.matrix()?.inverse();
    if (!inverse) return null;
    const {x,y} = new DOMPoint(...client).matrixTransform(inverse);
    return Number.isFinite(x) && Number.isFinite(y) ? {x,y} : null;
  }
  function updateFace(local) {
    // The ellipse covers the face, clear of hair and headphones.
    playback.setFace(!!local && Math.hypot((local.x-900)/252,(local.y-775)/328) <= 1);
  }
  function invalidate() {
    inverse = null;
    queue();
  }
  function queue() {
    if (active && point && frame == null) frame = requestAnimationFrame(update);
  }
  function update() {
    frame = null;
    if (!active || !point) return;
    const local = localPoint(point);
    if (!local) return leave();
    const {x,y} = local;
    gaze.move(local);
    updateFace(local);
    if (touchInput) return;
    hair.track(x >= 0 && x <= 1800 && y >= 0 && y <= 2294 ? local : null);
  }
  function sync() {
    const next = !!playback && !manual && visible && !document.hidden && !media.matches && !events.signal.aborted;
    if (next === active) return;
    active = next;
    box.dataset.running = String(active);
    if (active) {
      inverse = null;
      cycle.suspend(false);
      hair.suspend(false);
      playback.schedule();
      queue();
    } else {
      if (frame != null) cancelAnimationFrame(frame);
      frame = point = inverse = null;
      finishTouch(true);
      playback.cancel();
      playback.restore();
      cycle.suspend(true);
      hair.suspend(true);
      gaze.reset();
    }
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') {
      if (event.pointerId !== touchId) return;
    } else {
      if (event.pointerType !== 'mouse' || touchId !== null) return;
      touchInput = false;
    }
    point = [event.clientX,event.clientY];
    queue();
  }, options);
  window.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && !event.relatedTarget && touchId === null) leave();
  }, options);
  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !active) return;
    if (!event.isPrimary || touchId !== null) return finishTouch(true);
    touchInput = true;
    touchId = event.pointerId;
    cycle.endNose();
    hair.track(null);
    point = [event.clientX,event.clientY];
    updateFace(localPoint(point));
    queue();
  }, options);
  window.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && event.pointerId === touchId) finishTouch(false);
  }, options);
  window.addEventListener('pointercancel', event => {
    if (event.pointerType === 'touch') {
      if (event.pointerId === touchId) finishTouch(true);
    } else leave();
  }, options);
  window.addEventListener('blur', () => { finishTouch(true); leave(); }, options);
  window.addEventListener('resize', invalidate, options);
  window.addEventListener('scroll', invalidate, {...options,capture:true});
  document.addEventListener('visibilitychange', sync, options);
  media.addEventListener('change', () => { sync(); prepare(); }, options);

  function prepare() {
    if (events.signal.aborted || media.matches || loading) return loading;
    loading = (async () => {
      doll = createDollEyes({label});
      doll.element.setAttribute('aria-hidden','true');
      gaze = createGaze(doll);
      const expressions = mountExpressions(doll);
      cycle = expressions.cycle;
      hair = mountHair(doll, Object.values(profile.hair?.curls ?? {}).some(curl => curl.pointer && curl.pointerStrength > 0));
      gaze.load(profile.gaze);
      cycle.configure(profile.expressions);
      hair.load(profile.hair);
      await Promise.all([doll.ready, expressions.ready, hair.ready]);
      if (events.signal.aborted) return false;
      box.append(doll.element);
      playback = createPlayback(doll, {
        ...cycle, beginDouble: (force = false) => touchInput && !force ? null : cycle.beginDouble()
      }, {
        settings: () => profile, rhythm: () => profile.rhythm,
        enabled: () => profile.autoBlink !== false, blocked: () => !active
      });
      cycle.suspend(true);
      cycle.start();
      box.dataset.ready = 'true';

      sync();
      return true;
    })().catch(error => {
      box.dataset.failed = 'true';
      console.warn('Animated Doll: static fallback', error);
      return false;
    });
    return loading;
  }
  return {
    ready: prepare() ?? Promise.resolve(false),
    defaultGazeGrid: () => gaze.defaultGrid(),
    setGazeGrid: grid => gaze.setGrid(grid),
    refreshGazeGeometry: invalidate,
    setManualGaze(offsets) {
      const next = offsets !== null;
      if (next !== manual) {
        manual = next;
        sync();
        if (manual) doll.setPose('open');
      }
      gaze.setManual(offsets);
    },
    destroy() {
      events.abort();
      sync();
      intersection.disconnect();
      resize.disconnect();
      doll?.element.remove();
      delete box.dataset.ready;
    }
  };
}
