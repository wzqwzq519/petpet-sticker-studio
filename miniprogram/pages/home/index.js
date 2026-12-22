const M = require('../../utils/cover-motion');
const sound = require('../../utils/pet-sound');

Page({
  data: { coverHeight: 790, ready: false, entering: false, fallback: false, soundOn: true },
  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this._width = Math.min(info.windowWidth, info.windowHeight * M.W / M.H);
    this._ratio = Math.min(info.pixelRatio || 1, 2);
    this.setData({ coverHeight: info.windowHeight, coverWidth: this._width, soundOn: sound.enabled() });
  },
  onReady() {
    wx.createSelectorQuery().in(this).select('#coverCanvas').fields({ node: true, size: true }).exec(async result => {
      if (this._closed) return;
      try {
        if (!result[0] || !result[0].node) throw Error('Canvas unavailable');
        const canvas = this._canvas = result[0].node;
        canvas.width = Math.round(this._width * this._ratio);
        canvas.height = Math.round(canvas.width * M.H / M.W);
        this._ctx = canvas.getContext('2d');
        const load = src => new Promise((resolve, reject) => {
          const img = canvas.createImage();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
        await new Promise((resolve, reject) => wx.loadSubpackage({name: 'cover-art', success: resolve, fail: reject}));
        if (this._closed) return;
        const images = await Promise.all([load('/assets/cover.png'), load('/cover-art/assets/cover-room.png'), load('/assets/entry-static.png')]);
        if (this._closed) return;
        [this._source, this._plate, this._entry] = images;
        this._start = Date.now();
        this._last = 0;
        if (this._hidden) this._hiddenAt = this._start;
        else {
          sound.playCover();
          this.tick();
        }
      } catch (_) {
        if (!this._closed) this.setData({fallback: true, ready: true});
      }
    });
  },
  tick() {
    if (this._closed || this._hidden || !this._source) return;
    const now = Date.now();
    if (now - this._last > 30) {
      this._last = now;
      const status = M.draw(this._ctx, this._canvas.width, this._canvas.height, this._source, this._plate, now - this._start,
        {entry: this._entry, press: this._press ? {mode: 'static', elapsed: now - this._press} : null});
      if (status.ready && !this.data.ready) this.setData({ready: true});
    }
    this._frame = this._canvas.requestAnimationFrame(() => this.tick());
  },
  pause() {
    clearTimeout(this._enterTimer);
    if (this._canvas && this._frame != null) this._canvas.cancelAnimationFrame(this._frame);
    this._frame = null;
    this._press = 0;
    sound.release();
  },
  onHide() {
    this._hidden = true;
    this._hiddenAt = Date.now();
    this.pause();
  },
  onShow() {
    if (this._closed) return;
    this._hidden = false;
    this.setData({entering: false, soundOn: sound.enabled()});
    if (this._returnToCover && this._source) {
      this._returnToCover = false;
      this._start = Date.now();
      this._last = 0;
      this.setData({ready: false});
      sound.playCover();
    } else if (this._hiddenAt && this._source) {
      this._start += Date.now() - this._hiddenAt;
      sound.playCover(Date.now() - this._start);
    }
    this._hiddenAt = 0;
    if (this._frame == null) this.tick();
  },
  onUnload() {
    this._closed = true;
    this.pause();
  },
  toggleSound() {
    if (this._hidden || this._closed || this.data.entering) return;
    const soundOn = sound.toggle(this._source ? Date.now() - this._start : undefined);
    this.setData({soundOn});
  },
  enter() {
    if (!this.data.ready || this.data.entering || this._hidden || this._closed) return;
    sound.play('next');
    this.setData({entering: true});
    this._press = Date.now();
    this._enterTimer = setTimeout(() => {
      if (this._closed || this._hidden) return;
      this._returnToCover = true;
      wx.navigateTo({url: '/pages/studio/index', fail: () => {
        this._returnToCover = false;
        if (this._closed) return;
        this._press = 0;
        this.setData({entering: false});
        wx.showToast({title: '打开失败，请重试', icon: 'none'});
      }});
    }, 230);
  }
});
