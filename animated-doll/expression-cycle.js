export const expressionDefaults = Object.freeze({
  // Retain the duration key from older profiles.
  duration: 350, nosePause: 60,
  lipsAuto: false, lipsInterval: 12000, lipsDuration: 350,
  hoverLips: true, hoverNose: true
});

const automatic = {
  'lips-pressed': { enabled: 'lipsAuto', interval: 'lipsInterval', duration: 'lipsDuration' }
};

export function expressionProfile(saved = {}) {
  saved ??= {};
  const profile = {...expressionDefaults};
  if (Number.isFinite(saved.duration)) profile.duration = Math.round(Math.min(10000, Math.max(50, saved.duration)));
  if (Number.isFinite(saved.nosePause)) profile.nosePause = Math.round(Math.min(10000, Math.max(0, saved.nosePause)));
  for (const {enabled, interval, duration} of Object.values(automatic)) {
    if (typeof saved[enabled] === 'boolean') profile[enabled] = saved[enabled];
    if (Number.isFinite(saved[interval])) profile[interval] = Math.round(Math.min(120000, Math.max(100, saved[interval])));
    if (Number.isFinite(saved[duration])) profile[duration] = Math.round(Math.min(10000, Math.max(50, saved[duration])));
  }
  for (const key of ['hoverLips', 'hoverNose']) {
    if (typeof saved[key] === 'boolean') profile[key] = saved[key];
  }
  return profile;
}

export function createExpressionCycle({render, clock = globalThis, now = Date.now}) {
  let profile = expressionProfile(), started = false, paused = false, face = false;
  let pulse = null, pulseTimer, seriesNose = false, doubleSeries = false;
  const autoTimers = new Map();

  function paint() {
    if (paused) return render([]);
    if (!face) return render(seriesNose ? ['nose'] : pulse ? [pulse.layer] : []);
    const layers = [];
    if (profile.hoverNose || seriesNose) layers.push('nose');
    if (profile.hoverLips) layers.push('lips-pressed');
    render(layers);
  }

  function clearPulse() {
    if (pulseTimer !== undefined) clock.clearTimeout(pulseTimer);
    pulse = null;
    pulseTimer = undefined;
  }

  function armPulse() {
    if (pulseTimer !== undefined) clock.clearTimeout(pulseTimer);
    const duration = pulse.manual ? 1400 : profile[automatic[pulse.layer].duration];
    pulseTimer = clock.setTimeout(() => {
      clearPulse();
      paint();
    }, Math.max(0, duration - (now() - pulse.started)));
  }

  function showPulse(layer, manual = false) {
    pulse = {layer, manual, started: now()};
    armPulse();
    paint();
  }

  function armAuto(layer) {
    if (autoTimers.has(layer)) clock.clearTimeout(autoTimers.get(layer));
    autoTimers.delete(layer);
    const {enabled, interval} = automatic[layer];
    if (!started || paused || !profile[enabled]) return;
    autoTimers.set(layer, clock.setTimeout(() => {
      // A busy tick is skipped, never queued behind the current reaction.
      if (!face && !pulse && !doubleSeries) showPulse(layer);
      armAuto(layer);
    }, profile[interval]));
  }

  return {
    start() {
      if (started) return;
      started = true;
      for (const layer of Object.keys(automatic)) armAuto(layer);
      paint();
    },
    setFace(active) {
      if (paused || active === face) return;
      face = active;
      if (active) clearPulse();
      if (active && profile.hoverNose) seriesNose = false;
      paint();
    },
    beginDouble() {
      doubleSeries = true;
      clearPulse();
      const alreadyWrinkled = face && profile.hoverNose;
      seriesNose = !paused && !alreadyWrinkled;
      paint();
      return seriesNose ? {duration: profile.duration, pause: profile.nosePause} : null;
    },
    endNose() {
      seriesNose = false;
      paint();
    },
    endDouble() {
      if (!doubleSeries) return;
      doubleSeries = seriesNose = false;
      paint();
    },
    configure(next) {
      const previous = profile;
      profile = expressionProfile(next);
      for (const [layer, {enabled, interval, duration}] of Object.entries(automatic)) {
        if (previous[enabled] !== profile[enabled] || previous[interval] !== profile[interval]) armAuto(layer);
        if (pulse?.layer === layer && !pulse.manual) {
          if (!profile[enabled] || now() - pulse.started >= profile[duration]) clearPulse();
          else if (previous[duration] !== profile[duration]) armPulse();
        }
      }
      paint();
    },
    suspend(active) {
      if (paused === active) return;
      paused = active;
      face = false;
      doubleSeries = seriesNose = false;
      clearPulse();
      for (const layer of Object.keys(automatic)) armAuto(layer);
      paint();
    },
    preview(layer) {
      if (paused || face || doubleSeries) return;
      if (layer === 'nose' || layer === 'lips-pressed') showPulse(layer, true);
      else { clearPulse(); paint(); }
    }
  };
}
