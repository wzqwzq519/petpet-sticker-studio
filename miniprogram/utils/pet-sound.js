// Mono WAVs are rendered from preview/pet-sound.js by tests/pet-sound.cjs --render.
const key = 'petpet.sound.v1';
const names = ['tap', 'pick', 'next', 'back', 'success', 'add', 'remove'];
const pool = Object.create(null);
let on = true;
let current = null;
try { on = wx.getStorageSync(key) !== 'off'; } catch (_) {}

function quiet() {
  const old = current;
  current = null;
  try { if (old) old.stop(); } catch (_) {}
}

function dispose(name, player) {
  if (pool[name] !== player) return;
  delete pool[name];
  if (current === player) current = null;
  try { player.destroy(); } catch (_) {}
}

function play(cue) {
  if (!on) return;
  const name = names.includes(cue) ? cue : 'tap';
  start(name, 0);
}

// A fresh playback always starts at the visible frame, including a return from the background.
function playCover(elapsed = 0) {
  if (!on || elapsed >= 4500) return;
  start('cover-theme', Math.max(0, elapsed) / 1000);
}

function start(name, offset) {
  quiet();
  try {
    if (!pool[name]) {
      const player = wx.createInnerAudioContext();
      pool[name] = player;
      player.autoplay = false;
      player.loop = false;
      player.obeyMuteSwitch = true;
      player.onError(() => dispose(name, player));
      player.src = '/assets/sound/' + name + '.wav';
    }
    current = pool[name];
    if (name === 'cover-theme') { current.volume = .78; current.startTime = offset; }
    current.play();
  } catch (_) {
    if (pool[name]) dispose(name, pool[name]);
  }
}

function toggle(coverElapsed) {
  on = !on;
  try { wx.setStorageSync(key, on ? 'on' : 'off'); } catch (_) {}
  if (!on) quiet();
  else if (typeof coverElapsed === 'number' && coverElapsed < 4500) playCover(coverElapsed);
  else play('pick');
  return on;
}

function release() {
  quiet();
  Object.keys(pool).forEach(name => dispose(name, pool[name]));
}

module.exports = { play, playCover, enabled: () => on, toggle, release };
