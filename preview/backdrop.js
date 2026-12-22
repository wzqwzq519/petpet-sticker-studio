// A draft keeps its own reference to an immutable square photo.
(function (root) {
  function crop(image, canvas) {
    const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
    const side = Math.min(w, h);
    if (!(side > 0)) throw new Error('无法读取背景图片');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (w - side) / 2, (h - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function snapshot(R, state) {
    return { ...R.snapshot(state), backdrop: state.backdrop || null };
  }
  function render(R, ctx, size, item, atlas) {
    if (!item.backdrop) return R.render(ctx, size, item, atlas);
    const bounds = R.render(ctx, size, { ...item, background: 'transparent' }, atlas);
    ctx.save();
    try {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.drawImage(item.backdrop, 0, 0, size, size);
    } finally { ctx.restore(); }
    return bounds;
  }
  const api = { crop, snapshot, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PetBackdrop = api;
})(typeof window !== 'undefined' ? window : globalThis);
