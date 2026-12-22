/* Petpet's original button sounds. The native WAVs use the same notes and envelopes. */
(function (scope) {
  'use strict';
  const key = 'petpet.sound.v1';
  const rate = 22050;
  // Delay (ms), MIDI pitch, duration (ms), relative level, initial pitch dip.
  const cues = {
    tap:     [[0, 72,  83, .76, .29]],
    pick:    [[0, 76, 102, .75, .22], [42, 79, 72, .30, .09]],
    next:    [[0, 72, 115, .73, .16], [62, 79, 125, .61, .13]],
    back:    [[0, 74,  92, .61, .11], [55, 67, 106, .63, .18]],
    add:     [[0, 76, 106, .68, .26], [54, 81, 137, .53, .12]],
    remove:  [[0, 67, 106, .76, -.26]],
    success: [[0, 72, 202, .62, .13], [62, 76, 192, .57, .09],
              [128, 79, 211, .54, .06], [139, 84, 193, .28, .04]]
  };
  function render(name) {
    const notes = cues[name];
    const length = Math.max(...notes.map(([ms,, duration]) => ms + duration));
    const pcm = new Float32Array(Math.ceil(rate * length / 1000));
    for (const [ms, pitch, duration, level, dip] of notes) {
      const offset = Math.round(rate * ms / 1000);
      const frames = Math.min(Math.round(rate * duration / 1000), pcm.length - offset);
      const hz = 440 * Math.pow(2, (pitch - 69) / 12);
      for (let i = 0; i < frames; i++) {
        const t = i / rate, u = i / (frames - 1);
        const attack = Math.sin(Math.min(1, t / .004) * Math.PI / 2) ** 2;
        const envelope = attack * (1 - u) ** 2 * Math.exp(-1.4 * u);
        // A quick pitch scoop followed by a rounded, softly struck wooden tone.
        const phase = 2 * Math.PI * hz * (t - dip * .013 * (1 - Math.exp(-t / .013)));
        const overtones = .17 * Math.sin(phase * 2.002) + .056 * Math.sin(phase * 3.96);
        pcm[offset + i] += .173 * level * envelope *
          (Math.sin(phase) + Math.exp(-t / .025) * overtones);
      }
    }
    return pcm;
  }

  if (typeof module !== 'undefined' && module.exports && !scope) {
    module.exports = { render, rate, names: Object.keys(cues) };
    return;
  }
  let on = true, context, playing, sequence = 0;
  const buffers = new Map();
  try { on = scope.localStorage.getItem(key) !== 'off'; } catch (_) {}
  function quiet() {
    if (!playing) return;
    const { source, gain } = playing;
    playing = null;
    try {
      const t = context.currentTime;
      gain.gain.setValueAtTime(1, t);
      gain.gain.linearRampToValueAtTime(0, t + .008);
      source.stop(t + .009);
    } catch (_) {}
  }
  function start(name, ticket) {
    if (!on || ticket !== sequence || !context) return;
    try {
      if (!buffers.has(name)) {
        const pcm = render(name);
        const buffer = context.createBuffer(1, pcm.length, rate);
        buffer.getChannelData(0).set(pcm);
        buffers.set(name, buffer);
      }
      quiet();
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = buffers.get(name);
      source.connect(gain);
      gain.connect(context.destination);
      source.onended = () => {
        if (playing && playing.source === source) playing = null;
        source.disconnect();
        gain.disconnect();
      };
      source.start();
      playing = { source, gain };
    } catch (_) { /* Sound must never interrupt a button action. */ }
  }
  function play(cue = 'tap') {
    if (!on) return;
    const name = Object.prototype.hasOwnProperty.call(cues, cue) ? cue : 'tap';
    const ticket = ++sequence;
    try {
      if (!context || context.state === 'closed') {
        const Audio = scope.AudioContext || scope.webkitAudioContext;
        if (!Audio) return;
        context = new Audio({ latencyHint: 'interactive' });
      }
      // Create/resume synchronously inside the triggering gesture. If several
      // clicks arrive during unlock, only the latest one can play.
      if (context.state !== 'running') {
        Promise.resolve(context.resume()).then(() => start(name, ticket)).catch(() => {});
      } else start(name, ticket);
    } catch (_) {}
  }
  function toggle() {
    on = !on;
    try { scope.localStorage.setItem(key, on ? 'on' : 'off'); } catch (_) {}
    if (on) play('pick');
    else { sequence++; quiet(); }
    return on;
  }
  function release() {
    sequence++;
    quiet();
    buffers.clear();
    try { if (context) Promise.resolve(context.close()).catch(() => {}); } catch (_) {}
    context = null;
  }
  scope.PetSound = { play, enabled: () => on, toggle, release };
})(typeof window === 'undefined' ? null : window);
