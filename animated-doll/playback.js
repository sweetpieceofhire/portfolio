export function createPlayback(doll, expressions, {
  settings, rhythm, enabled, blocked = () => false,
  onPose = () => {}, onPhase = () => {}, onOpacity = () => {},
  clock = globalThis, random = Math.random
}) {
  let timer, releaseTimer, playing = false, squinting = false, exiting = false, faceHeld = false;
  const sample = (min, max) => min + Math.floor(random() * (max - min + 1));
  const after = (fn, ms) => { timer = clock.setTimeout(fn, ms); };
  function cancel() {
    clock.clearTimeout(timer);
    doll.stopBlink();
    expressions.endDouble();
    playing = false;
  }
  function restore() {
    const pose = squinting ? 'half' : 'open';
    doll.setPose(pose);
    onOpacity(0);
    onPose(pose);
  }
  function schedule() {
    clock.clearTimeout(timer);
    if (!enabled() || playing || releaseTimer != null || exiting || blocked()) return;
    const r = rhythm();
    after(() => {
      if (faceHeld) run(1, r, 'held');
      else run(random() * 100 < r['double-chance'] ? 2 : 1, r);
    },
      sample(r['min-pause'], r['max-pause']));
  }
  function run(count = 1, r = null, kind = 'auto') {
    if (blocked()) return;
    cancel();
    playing = true;
    const config = settings();
    const pick = key => sample(r[key + '-min'], r[key + '-max']);
    const gap = r && count === 2 ? pick('gap') : 0;
    const speed = kind === 'exit' ? 0.65 : 1;
    const duration = key => Math.round(pick(key) * speed);
    onPhase('start');
    function complete() {
      if (kind === 'exit' && count === 1) squinting = false;
      restore();
      if (--count > 0) return after(next, Math.round(gap * speed));
      playing = false;
      expressions.endDouble();
      if (kind === 'exit') return run(1, r, 'followup');
      if (kind === 'followup') exiting = false;
      schedule();
    }
    function next() {
      onPhase(config.mode);
      if (r && config.mode === 'two' && kind === 'auto') {
        doll.setPose('closed');
        onOpacity(100);
        return after(complete, pick('hold'));
      }
      doll.blink(config.mode === 'two' ? onOpacity : undefined, {
        ...config,
        ...(r ? {closeMs: duration('close'), holdMs: duration('hold'), openMs: duration('open')} : {}),
        getRestPose: () => squinting ? 'half' : 'open',
        onComplete: complete
      });
    }
    const prelude = kind === 'followup' ? expressions.beginDouble(true) : count === 2 && kind === 'auto' ? expressions.beginDouble() : null;
    if (!prelude) return next();
    restore();
    onPhase('nose');
    after(() => {
      expressions.endNose();
      if (!prelude.pause) return next();
      onPhase('pause');
      after(next, prelude.pause);
    }, prelude.duration);
  }
  function setFace(inside) {
    if (inside === faceHeld) return;
    faceHeld = inside;
    if (!inside) {
      clock.clearTimeout(timer);
      releaseTimer = clock.setTimeout(() => {
        releaseTimer = null;
        exiting = true;
        run(2, rhythm(), 'exit');
      }, 500);
      return;
    }

    clock.clearTimeout(releaseTimer);
    releaseTimer = null;
    if (!squinting || exiting) {
      cancel();
      exiting = false;
      squinting = true;
      doll.easeSquint();
    }
    schedule();
  }

  function resetFace() {
    if (!squinting && !exiting) return;
    clock.clearTimeout(releaseTimer);
    releaseTimer = null;
    faceHeld = squinting = exiting = false;
    cancel();
    restore();
    schedule();
  }

  return {cancel, restore, schedule, run, setFace, resetFace, get playing() { return playing; }};
}
