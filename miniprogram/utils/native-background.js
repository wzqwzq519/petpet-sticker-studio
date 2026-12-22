// A local photo stays in the WeChat temporary directory. The page owns decoded
// images and drafts keep only their local paths, never sending them to a service.
const R = require('./pet-atlas');
function snapshot(s) {
  return {...R.snapshot(s), backgroundPhoto: s.backgroundPhoto || ''};
}

function render(ctx, size, state, atlas, photo) {
  if (!state.backgroundPhoto) return R.render(ctx, size, state, atlas);
  if (!photo || !(photo.width > 0 && photo.height > 0)) throw Error('背景照片不可用，请重新选择');
  const bounds = R.render(ctx, size, {...state, background: 'transparent'}, atlas);
  const side = Math.min(photo.width, photo.height);
  const x = (photo.width - side) / 2;
  const y = (photo.height - side) / 2;
  // The shared renderer clears the canvas, so composite the square photo behind it.
  ctx.save();
  try {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(photo, x, y, side, side, 0, 0, size, size);
  } finally {
    ctx.restore();
  }
  return bounds;
}

module.exports = {snapshot, render};
