const P = require('../../utils/studio');
const R = require('../../utils/pet-atlas');
const sound = require('../../utils/pet-sound');
const composition = require('../../utils/native-background');
const invoke = (name, options = {}) => new Promise((resolve, reject) =>
  wx[name]({...options, success: resolve, fail: reject}));
const backgrounds = [P.CREAM, '#FFFFFF', '#FFF0D9', 'transparent'];
const CUSTOM = backgrounds.length;
const PHOTO = CUSTOM + 1;
const pickerFields = color => {
  const hsv = P.hexToHsv(color);
  return {colorHue: hsv.h, colorS: hsv.s, colorV: hsv.v, colorHex: color, colorHueBase: P.hsvToHex(hsv.h, 100, 100)};
};
const tabs = ['姿势', '心情', '配字', '样式'];
const initialColor = P.hexToHsv(P.INK);
const samples = R.samples.map(s => ({...s, loaded: false}));
const timeout = (promise, ms = 18000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(Error('加载超时')), ms);
  promise.then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); });
});

Page({
  data: {
    ...R.defaults, sample: 'exotic', samples, sampleName: '加菲猫', topInset: 24, accent: P.ORANGE,
    stepLabels: ['照片', '风格', '搭配', '保存'], tabs, tab: 0, railOffset: 0, soundOn: true, pop: false,
    styleOptions: [], poseOptions: [], emotions: [], showOriginal: false, styleName: '插画风',
    phrases: R.emotions[0].phrases, colors: [P.INK, P.ORANGE, P.GREEN, '#FFFFFF'],
    colorHue: initialColor.h, colorS: initialColor.s, colorV: initialColor.v,
    colorHex: P.INK, colorHueBase: P.hsvToHex(initialColor.h, 100, 100),
    backgroundNames: ['奶油白', '纯白', '杏黄', '透明'], backgrounds, backgroundIndex: 0,
    pickerBackground: false, customBackground: '#F7CFA9', backgroundPhoto: '', lastBackgroundPhoto: '',
    photoPath: '', ready: false, busy: false, busyText: '', progress: 0, canCancel: false,
    transition: 0, skipped: false, transitionCards: [], loadingStyle: false, styleError: '', error: '', results: [], selectedCount: 0, drafts: [], showPrivacy: false
  },
  onLoad() {
    this._token = 0;
    this._atlases = {};
    this._loads = {};
    this._packages = {};
    this._privacy = [];
    this._privacyHandler = resolve => {
      if (this._closed) return resolve({event: 'disagree'});
      this._privacy.push(resolve);
      this.setData({showPrivacy: true});
    };
    if (wx.onNeedPrivacyAuthorization) wx.onNeedPrivacyAuthorization(this._privacyHandler);
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({topInset: info.statusBarHeight || 24, soundOn: sound.enabled()});
    this.refreshOptions();
  },
  onReady() {
    this.initCanvas();
    // Only the four original reference photos are needed for the chooser.
    this.data.samples.forEach((s, i) => this.loadPackage(s.photoPackage).then(() => {
      if (!this._closed) this.setData({['samples[' + i + '].loaded']: true});
    }).catch(() => {}));
  },
  initCanvas() {
    wx.createSelectorQuery().in(this).select('#main').fields({node: true, size: true}).exec(r => {
      if (this._closed) return;
      if (!r[0] || !r[0].node) {
        this.setData({error: '画布不可用，请重试或更新微信。'});
        return;
      }
      this._canvas = r[0].node;
      this._canvas.width = this._canvas.height = 768;
      this._ctx = this._canvas.getContext('2d');
      this.setData({error: ''});
      this.draw();
    });
  },
  onHide() {
    this._hidden = true;
    this.touchEnd();
    this.colorPlaneEnd();
    sound.release();
  },
  onShow() {
    if (this._closed) return;
    this._hidden = false;
    this.setData({soundOn: sound.enabled()});
    if (this._resumeTransition) this._resumeTransition();
    if (!this.data.busy) this.draw();
  },
  onUnload() {
    this._closed = true;
    this._token++;
    this.clearWait();
    clearTimeout(this._popTimer);
    this._privacy.splice(0).forEach(r => r({event: 'disagree'}));
    if (wx.offNeedPrivacyAuthorization) wx.offNeedPrivacyAuthorization(this._privacyHandler);
    this._atlases = {};
    this._photo = null;
    this._background = null;
    sound.release();
  },
  play(kind) {
    if (!this._closed && !this._hidden) sound.play(kind);
  },
  toggleSound() {
    if (!this._closed && !this._hidden) this.setData({soundOn: sound.toggle()});
  },
  isCurrent(token) {
    return !this._closed && token === this._token;
  },
  loadImage(src) {
    return timeout(new Promise((resolve, reject) => {
      if (this._closed || !this._canvas) return reject(Error('画布不可用'));
      const im = this._canvas.createImage();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    }));
  },
  loadPackage(name) {
    if (!this._packages[name]) this._packages[name] = timeout(invoke('loadSubpackage', {name}))
      .catch(e => { delete this._packages[name]; throw e; });
    return this._packages[name];
  },
  currentAtlas(s = this.data) {
    return this._atlases && this._atlases[R.atlasKey(s.style, s.sample)];
  },
  loadAtlas(style, sample = this.data.sample) {
    const key = R.atlasKey(style, sample);
    if (this._atlases[key]) return Promise.resolve(this._atlases[key]);
    if (!this._loads[key]) this._loads[key] = this.loadPackage(key)
      .then(() => this.loadImage('/' + key + '/atlas.png'))
      .then(im => {
        if (!this._closed && sample === this.data.sample) this._atlases[key] = im;
        return im;
      }).finally(() => { delete this._loads[key]; });
    return this._loads[key];
  },
  ensureCaptionFont() {
    if (P.captionFontReady()) return Promise.resolve();
    if (!this._fontLoad) this._fontLoad = this.loadPackage('caption-font')
      .then(() => P.loadCaptionFont(wx.getFileSystemManager().readFileSync('/caption-font/rounded.woff')))
      .catch(e => { this._fontLoad = null; throw e; });
    return this._fontLoad;
  },
  ensureAssets(sample) {
    return Promise.all([this.ensureCaptionFont(), ...R.styles.map(s => this.loadAtlas(s.id, sample))]);
  },
  clearWait() {
    clearTimeout(this._waitTimer);
    if (this._waitDone) this._waitDone();
    this._waitDone = null;
    this._resumeTransition = null;
  },
  // The animation and the real work run together. Skipping only releases the animation.
  beginTransition(target, cards = []) {
    this.clearWait();
    const token = ++this._token;
    this.setData({
      transition: target, skipped: false, transitionCards: cards, styleError: '',
      loadingStyle: target === 2, busy: true, canCancel: target === 4, progress: 0, error: ''
    });
    const animation = new Promise(resolve => {
      this._waitDone = resolve;
      this._waitTimer = setTimeout(resolve, target === 2 ? 2300 : 2100);
    });
    return {token, animation};
  },
  finishTransition(token, target, patch = {}) {
    if (!this.isCurrent(token)) return;
    if (this._hidden) {
      this._resumeTransition = () => this.finishTransition(token, target, patch);
      return;
    }
    this.clearWait();
    this.setData({transition: 0, loadingStyle: false, busy: false, canCancel: false, transitionCards: [], ...patch});
    if (target === 2) this.refreshOptions();
    if (target === 4) this.play('success');
    this.navigate(target);
  },
  skipTransition() {
    if (!this.data.transition || this.data.skipped || this.data.styleError) return;
    this.play('tap');
    this.setData({skipped: true});
    clearTimeout(this._waitTimer);
    if (this._waitDone) this._waitDone();
    this._waitDone = null;
  },
  cancelTransition() {
    if (!this.data.transition) return;
    this.play('back');
    this._token++;
    this.clearWait();
    this.setData({
      transition: 0, transitionCards: [], canCancel: false, busy: false, loadingStyle: false, styleError: ''
    }, () => this.draw());
  },
  transitionCard(s, size) {
    return {
      image: '/' + R.atlasKey(s.style, s.sample) + '/atlas.png',
      imageStyle: R.cssThumb(s.style, s.pose, s.emotion, size, s.sample)
    };
  },
  async prepareStyle() {
    if (this.data.source !== 'reference' || this.data.step !== 1 || this._closed) return;
    const {token, animation} = this.beginTransition(2);
    try {
      await Promise.all([animation, this.ensureAssets(this.data.sample)]);
      this.finishTransition(token, 2);
    } catch (_) {
      if (!this.isCurrent(token)) return;
      this.clearWait();
      this.setData({styleError: '画风素材加载失败，请再试一次。'});
    }
  },
  cancelStyle() {
    if (this.data.loadingStyle) this.cancelTransition();
  },
  retryStyle() {
    if (!this.data.styleError || !this.data.loadingStyle) return;
    this.play('next');
    return this.prepareStyle();
  },
  refreshOptions() {
    const {style, pose, emotion, sample} = this.data;
    const info = R.sampleInfo(sample);
    const image = '/' + R.atlasKey(style, sample) + '/atlas.png';
    this.setData({
      ready: P.captionFontReady() && !!this.currentAtlas(), sampleName: info.name,
      styleName: R.styles.find(s => s.id === style).name,
      styleOptions: R.styles.map(s => ({
        ...s, loaded: !!this.currentAtlas({style: s.id, sample}), image: '/' + R.atlasKey(s.id, sample) + '/atlas.png',
        imageStyle: R.cssThumb(s.id, 'sit', 'surprise', 136, sample)
      })),
      poseOptions: R.posesFor(sample).map(p => ({...p, image, imageStyle: R.cssThumb(style, p.id, emotion, 116, sample)})),
      emotions: R.emotions.map(e => ({...e, image, imageStyle: R.cssThumb(style, pose, e.id, 116, sample)})),
      phrases: R.emotions.find(e => e.id === emotion).phrases
    });
  },
  draw() {
    if (!this._ctx || this._closed || this._hidden || this.data.step === 4) return;
    const size = this._canvas.width;
    if (this.data.step === 1 || (this.data.step === 2 && this.data.showOriginal)) {
      R.renderPhoto(this._ctx, size, this._photo);
      return;
    }
    if (this.data.source !== 'reference') { this._ctx.clearRect(0, 0, size, size); return; }
    const state = this.data.step === 2 ?
      {...this.data, background: P.CREAM, backgroundPhoto: '', caption: '', pose: 'sit', emotion: 'surprise'} : this.data;
    this._bounds = composition.render(this._ctx, size, state, this.currentAtlas(), this._background);
  },
  update(values, bounce = false) {
    if (this.data.busy || this._closed) return;
    if (values.color) Object.assign(values, {pickerBackground: false, ...pickerFields(values.color)});
    if (bounce) {
      clearTimeout(this._popTimer);
      values.pop = true;
      this._popTimer = setTimeout(() => { if (!this._closed) this.setData({pop: false}); }, 260);
    }
    this.setData({...values, error: ''});
    if (values.style || values.pose || values.emotion || values.sample) this.refreshOptions();
    this.draw();
  },
  navigate(step) {
    if (this._closed || this.data.busy || step >= 3 && (!R.canCreate(this.data) || !this.data.ready)) return;
    this.touchEnd();
    this.colorPlaneEnd();
    this.setData({step, showOriginal: false, error: ''}, () => {
      if (this._closed || this._hidden) return;
      this.draw();
      wx.pageScrollTo({scrollTop: 0, duration: 160});
    });
  },
  back() {
    if (this.data.transition) return this.cancelTransition();
    if (this.data.busy) return;
    this.play('back');
    if (this.data.step === 1) wx.navigateBack();
    else this.navigate(this.data.step - 1);
  },
  goHome() {
    if (!this.data.busy) { this.play('back'); wx.navigateBack(); }
  },
  character() {
    if (this.data.busy || !this.data.photoPath) return;
    if (this.data.step === 3) { this.play('back'); this.navigate(2); return; }
    this.play('next');
    if (this.data.source === 'reference') return this.prepareStyle();
    this.navigate(2);
  },
  async edit() {
    if (this.data.busy || !this.data.ready || !R.canCreate(this.data)) return;
    if (this.data.step === 4) {
      this.play('back');
      this.navigate(3);
      return;
    }
    if (this.data.step !== 2) return;
    this.play('next');
    const cards = ['wave', this.data.pose, 'jump'].map((pose, index) =>
      ({key: index, ...this.transitionCard({...this.data, pose, emotion: ['proud', this.data.emotion, 'surprise'][index]}, 166)}));
    const {token, animation} = this.beginTransition(3, cards);
    await animation;
    this.finishTransition(token, 3);
  },
  applyPhoto(photo, photoPath, sample) {
    this._photo = photo;
    this._background = null;
    this._offsets = [0, 0];
    this._railTouch = null;
    if (!sample || sample !== this.data.sample) this._atlases = {};
    this._captionTouched = false;
    this._textMoved = false;
    this.setData({sample: sample || this.data.sample, source: sample ? 'reference' : 'photo', photoPath, step: 1, tab: 0, railOffset: 0,
      background: P.CREAM, backgroundIndex: 0, backgroundPhoto: '', lastBackgroundPhoto: '', pickerBackground: false, ...pickerFields(this.data.color),
      pose: 'sit', emotion: 'happy', caption: '收到！', textX: R.defaults.textX, textY: R.defaults.textY,
      drafts: [], exportSet: false, results: [], selectedCount: 0, error: ''});
    this.refreshOptions();
    this.draw();
  },
  async useReference(e) {
    const sample = e.currentTarget.dataset.sample;
    if (this.data.busy || !this._canvas || !R.samples.some(p => p.id === sample)) return;
    const info = R.sampleInfo(sample), current = ++this._token;
    this.play('pick');
    this._retryPhoto = sample;
    this.setData({busy: true, busyText: '加载' + info.name + '照片…', canCancel: false, error: ''});
    try {
      await this.loadPackage(info.photoPackage);
      if (!this.isCurrent(current)) return;
      const im = await this.loadImage(info.photo);
      if (!this.isCurrent(current)) return;
      this.applyPhoto(im, info.photo, sample);
      this.setData({['samples[' + R.samples.findIndex(s => s.id === sample) + '].loaded']: true});
    } catch (_) {
      if (this.isCurrent(current)) this.setData({error: '参考照片加载失败，请重试。'});
    } finally {
      if (this.isCurrent(current)) this.setData({busy: false});
    }
  },
  async matchReference(file) {
    const fs = wx.getFileSystemManager(), bytes = fs.readFileSync(file, 'base64');
    for (const s of R.samples) {
      if (this._closed) return '';
      try {
        await this.loadPackage(s.photoPackage);
        if ([s.photo, ...(s.photoAliases || [])].some(photo => bytes === fs.readFileSync(photo, 'base64'))) return s.id;
      } catch (_) { /* An unavailable reference never substitutes another animal. */ }
    }
    return '';
  },
  async choosePhoto() {
    if (this.data.busy || !this._canvas) return;
    const current = ++this._token;
    this.play('tap');
    this._retryPhoto = '';
    this.setData({busy: true, busyText: '读取照片…', canCancel: false, error: ''});
    try {
      if (wx.requirePrivacyAuthorize) await invoke('requirePrivacyAuthorize');
      if (!this.isCurrent(current)) return;
      const out = await invoke('chooseMedia', {count: 1, mediaType: ['image'], sourceType: ['album', 'camera'], sizeType: ['original']});
      if (!this.isCurrent(current)) return;
      const file = out.tempFiles[0], src = file.tempFilePath;
      if (file.size > 15 * 1024 * 1024) throw Error('请选择 15 MB 以内的图片');
      const info = await invoke('getImageInfo', {src});
      if (info.width * info.height > 24000000) throw Error('请选择 2400 万像素以内的图片');
      const im = await this.loadImage(src);
      const matched = await this.matchReference(src).catch(() => '');
      if (!this.isCurrent(current)) return;
      this.applyPhoto(im, src, matched);
      wx.showToast({title: matched ? '已匹配参考样例' : '照片已载入', icon: 'none'});
    } catch (e) {
      if (this.isCurrent(current) && !/cancel|disagree/i.test(e.errMsg || '')) this.setData({error: e.message || '照片读取失败，请重试。'});
    } finally {
      if (this.isCurrent(current)) this.setData({busy: false});
    }
  },
  retryPhoto() {
    if (!this._canvas) { this.play('tap'); this.initCanvas(); return; }
    if (this._retryPhoto) return this.useReference({currentTarget: {dataset: {sample: this._retryPhoto}}});
    return this.choosePhoto();
  },
  comparePhoto() {
    if (this.data.step !== 2 || this.data.source !== 'reference' || this.data.busy) return;
    this.play('pick');
    this.update({showOriginal: !this.data.showOriginal}, true);
  },
  chooseStyle(e) {
    const style = e.currentTarget.dataset.id;
    if (this.data.busy || !this.currentAtlas({style, sample: this.data.sample})) return;
    this.play('pick');
    this.update({style, showOriginal: false}, true);
  },
  chooseTab(e) {
    const tab = Number(e.currentTarget.dataset.index);
    if (this.data.busy || !tabs[tab]) return;
    this.play('tap');
    this.colorPlaneEnd();
    this._railTouch = null;
    this.setData({tab, railOffset: this._offsets && this._offsets[tab] || 0});
  },
  rememberRail(e) {
    if (!this._offsets) this._offsets = [0, 0];
    this._offsets[Number(e.currentTarget.dataset.rail)] = Math.max(0, e.detail.scrollLeft);
  },
  railStart(e) {
    const touch = e.touches[0];
    this._railTouch = touch ? {x: touch.clientX, y: touch.clientY} : null;
  },
  railMove(e) {
    const touch = e.touches[0], start = this._railTouch;
    if (start && touch && Math.hypot(touch.clientX-start.x, touch.clientY-start.y) > 7) start.moved = true;
  },
  railWasDragged() {
    const moved = this._railTouch && this._railTouch.moved;
    this._railTouch = null;
    return !!moved;
  },
  choosePose(e) {
    if (this.railWasDragged()) return;
    const pose = e.currentTarget.dataset.id;
    if (this.data.busy || !R.poses.some(s => s.id === pose)) return;
    const {textX, textY} = this._textMoved ? this.data : R.selectPose(this.data, pose);
    this.play('pick');
    this.update({pose, textX, textY}, true);
  },
  choose(e) {
    const {key, value} = e.currentTarget.dataset;
    if (key === 'emotion' && this.railWasDragged()) return;
    if (this.data.busy || !['emotion', 'color'].includes(key)) return;
    const patch = {[key]: value};
    if (key === 'emotion') {
      const emotion = R.emotions.find(item => item.id === value);
      if (!emotion) return;
      if (!this._captionTouched && value !== this.data.emotion) patch.caption = emotion.phrases[0];
    }
    this.play('pick');
    this.update(patch, key === 'emotion');
  },
  inputCaption(e) {
    this._captionTouched = true;
    this.update({caption: Array.from(e.detail.value).slice(0, 24).join('')});
  },
  choosePhrase(e) {
    this._captionTouched = true;
    this.play('pick');
    this.update({caption: e.currentTarget.dataset.text}, true);
  },
  slide(e) {
    const key = e.currentTarget.dataset.key;
    if (!['fontSize', 'angle'].includes(key)) return;
    if (e.type === 'change') this.play('tap');
    this.update({[key]: Number(e.detail.value)});
  },
  toggle(e) {
    const key = e.currentTarget.dataset.key;
    if (!['outline', 'exportSet'].includes(key)) return;
    this.play('tap');
    this.update({[key]: e.detail.value});
  },
  chooseBackground(e) {
    const i = Number(e.currentTarget.dataset.index);
    if (!backgrounds[i] || this.data.busy) return;
    this.play('pick');
    this.colorPlaneEnd();
    this.update({backgroundIndex: i, background: backgrounds[i], backgroundPhoto: '',
      pickerBackground: false, ...pickerFields(this.data.color)});
  },
  switchPalette(e) {
    if (this.data.busy) return;
    const pickerBackground = e.currentTarget.dataset.target === 'background';
    const color = pickerBackground ? this.data.customBackground : this.data.color;
    const patch = {pickerBackground, ...pickerFields(color)};
    if (pickerBackground) Object.assign(patch, {background: color, backgroundIndex: CUSTOM, backgroundPhoto: ''});
    this.colorPlaneEnd();
    this.play('pick');
    this.update(patch);
  },
  async chooseBackgroundPhoto() {
    if (this.data.busy || !this._canvas || this._closed || this.data.step !== 3) return;
    this.play('tap');
    this.colorPlaneEnd();
    const current = ++this._token;
    this.setData({busy: true, busyText: '读取背景照片…', canCancel: false, error: ''});
    try {
      if (wx.requirePrivacyAuthorize) await invoke('requirePrivacyAuthorize');
      if (!this.isCurrent(current)) return;
      const out = await invoke('chooseMedia', {count: 1, mediaType: ['image'], sourceType: ['album'], sizeType: ['compressed']});
      if (!this.isCurrent(current)) return;
      const file = out.tempFiles[0], src = file.tempFilePath;
      if (file.size > 15 * 1024 * 1024) throw Error('请选择 15 MB 以内的背景照片');
      const info = await invoke('getImageInfo', {src});
      if (info.width * info.height > 24000000) throw Error('请选择 2400 万像素以内的背景照片');
      if (!this.isCurrent(current)) return;
      const photo = await this.loadImage(src);
      if (!this.isCurrent(current)) return;
      if (!photo.width || !photo.height) throw Error('无法读取背景照片，请重新选择');
      this._background = photo;
      this.setData({lastBackgroundPhoto: src, backgroundPhoto: src, backgroundIndex: PHOTO,
        background: 'transparent', pickerBackground: false, ...pickerFields(this.data.color)});
      this.draw();
    } catch (e) {
      if (this.isCurrent(current) && !/cancel|disagree/i.test(e.errMsg || e.message || '')) {
        this.setData({error: e.message || '背景照片加载失败，请重试。'});
      }
    } finally {
      if (this.isCurrent(current)) this.setData({busy: false});
    }
  },
  reuseBackgroundPhoto() {
    if (this.data.busy || !this._background || !this.data.lastBackgroundPhoto) return;
    this.play('pick');
    this.update({backgroundPhoto: this.data.lastBackgroundPhoto, backgroundIndex: PHOTO,
      background: 'transparent', pickerBackground: false, ...pickerFields(this.data.color)});
  },
  applyColor(h, s, v) {
    if (this._closed || this.data.busy) return;
    const value = P.hsvToHex(h, s, v);
    const patch = this.data.pickerBackground ?
      {customBackground: value, background: value, backgroundPhoto: '', backgroundIndex: CUSTOM} : {color: value};
    this.setData({...patch, colorHue: h, colorS: s, colorV: v, colorHex: value, colorHueBase: P.hsvToHex(h, 100, 100)});
    this.draw();
  },
  colorHueChange(e) {
    if (e.type === 'change') this.play('tap');
    this.applyColor(Number(e.detail.value), this.data.colorS, this.data.colorV);
  },
  colorHexInput(e) {
    const value = e.detail.value;
    this.setData({colorHex: value});
    const color = P.normalizeColor(value);
    if (color && value.replace('#', '').length === 6) {
      const hsv = P.hexToHsv(color);
      this.applyColor(hsv.h, hsv.s, hsv.v);
    }
  },
  colorHexBlur() {
    const color = P.normalizeColor(this.data.colorHex);
    if (color) {
      const hsv = P.hexToHsv(color);
      this.applyColor(hsv.h, hsv.s, hsv.v);
    } else this.setData({colorHex: this.data.pickerBackground ? this.data.customBackground : this.data.color});
  },
  colorPlaneStart(e) {
    const touch = e.touches[0];
    this._colorDragging = true;
    wx.createSelectorQuery().in(this).select('#color-plane').boundingClientRect(rect => {
      if (!rect || this._closed || this._hidden || !this._colorDragging) return;
      this._colorRect = rect;
      this.pickColor(touch);
    }).exec();
  },
  colorPlaneMove(e) {
    if (this._colorDragging && this._colorRect) this.pickColor(e.touches[0]);
  },
  colorPlaneEnd(e) {
    if (e && e.type === 'touchend' && this._colorDragging) this.play('pick');
    this._colorDragging = false;
    this._colorRect = null;
  },
  pickColor(t) {
    const r = this._colorRect;
    if (!r || !t) return;
    this.applyColor(this.data.colorHue, P.clamp((t.clientX-r.left)/r.width*100, 0, 100), P.clamp(100-(t.clientY-r.top)/r.height*100, 0, 100));
  },
  reset() {
    const {mode, source, sample, style, pose, emotion, exportSet} = this.data;
    this.play('back');
    this._captionTouched = false;
    this._textMoved = false;
    this.update(R.selectPose({...R.defaults, mode, source, sample, style, pose, emotion, exportSet, step: 3,
      caption: emotion === 'happy' ? '收到！' : R.emotions.find(x => x.id === emotion).phrases[0], backgroundIndex: 0, backgroundPhoto: '', pickerBackground: false}, pose), true);
  },
  addDraft() {
    if (this.data.busy || !R.canCreate(this.data)) return;
    if (this.data.drafts.length >= 6) { wx.showToast({title: '一组最多 6 张', icon: 'none'}); return; }
    const s = composition.snapshot(this.data);
    this.play('add');
    this.update({drafts: [...this.data.drafts, {...s, id: Date.now(), label: s.caption || '无文字表情',
      image: '/' + R.atlasKey(s.style, s.sample) + '/atlas.png', imageStyle: R.cssThumb(s.style, s.pose, s.emotion, 112, s.sample)}],
      exportSet: true});
  },
  removeDraft(e) {
    const drafts = this.data.drafts.filter((_, i) => i !== Number(e.currentTarget.dataset.index));
    this.play('remove');
    this.update({drafts, exportSet: !!drafts.length && this.data.exportSet});
  },
  touchStart(e) {
    if (this.data.step !== 3 || this.data.busy || !this._bounds) return;
    const touch = this._pendingTouch = e.touches[0];
    this._drag = null;
    wx.createSelectorQuery().in(this).select('#main').boundingClientRect(rect => {
      if (!rect || this._pendingTouch !== touch || !this._bounds || this._closed || this._hidden) return;
      const x = touch.x === undefined ? touch.clientX - rect.left : touch.x;
      const y = touch.y === undefined ? touch.clientY - rect.top : touch.y;
      const b = this._bounds, dx = x * 512 / rect.width - b.x, dy = y * 512 / rect.height - b.y;
      if (Math.abs(dx*Math.cos(b.angle) + dy*Math.sin(b.angle)) > b.width/2 + 12 ||
          Math.abs(-dx*Math.sin(b.angle) + dy*Math.cos(b.angle)) > b.height/2 + 12) return;
      this._drag = {x, y, sx: this.data.textX, sy: this.data.textY, rect};
    }).exec();
  },
  touchMove(e) {
    if (!this._drag || !e.touches.length) return;
    const t = e.touches[0], d = this._drag;
    const x = t.x === undefined ? t.clientX-d.rect.left : t.x;
    const y = t.y === undefined ? t.clientY-d.rect.top : t.y;
    if (!d.moving && Math.hypot(x-d.x, y-d.y) < 3) return;
    d.moving = this._textMoved = true;
    const nextX = d.sx + (x-d.x)/d.rect.width*100;
    this.update({textX: Math.abs(nextX-50)<1.8 ? 50 : P.clamp(nextX, 0, 100), textY: P.clamp(d.sy + (y-d.y)/d.rect.height*100, 0, 100)});
  },
  touchEnd() { this._drag = null; this._pendingTouch = null; },
  cancelExport() {
    if (this.data.transition === 4) this.cancelTransition();
  },
  async generate() {
    if (this.data.busy || !this._canvas || !R.canCreate(this.data) || !this.data.ready || this.data.step !== 3) return;
    this.play('next');
    const items = this.data.exportSet && this.data.drafts.length ? this.data.drafts : [composition.snapshot(this.data)];
    const {token, animation} = this.beginTransition(4, [this.transitionCard(items[0], 182)]);
    const results = [];
    try {
      for (let n = 0; n < items.length; n++) {
        const s = items[n], im = await this.loadAtlas(s.style, s.sample);
        if (!this.isCurrent(token)) return;
        // Only decode the background for this item. Six different full-size photos
        // do not need to remain resident at the same time.
        let photo = null;
        if (s.backgroundPhoto) {
          photo = s.backgroundPhoto === this.data.lastBackgroundPhoto && this._background ?
            this._background : await this.loadImage(s.backgroundPhoto);
          if (!this.isCurrent(token)) return;
        }
        composition.render(this._ctx, 768, s, im, photo);
        await new Promise(resolve => this._canvas.requestAnimationFrame(resolve));
        if (!this.isCurrent(token)) return;
        const output = await invoke('canvasToTempFilePath', {canvas: this._canvas, width: 768, height: 768, destWidth: 768, destHeight: 768, fileType: 'png'});
        if (!this.isCurrent(token)) return;
        results.push({path: output.tempFilePath, selected: true, caption: s.caption});
        this.setData({progress: Math.round((n+1)/items.length*100)});
      }
      await animation;
      this.finishTransition(token, 4, {results, selectedCount: results.length});
    } catch (_) {
      if (!this.isCurrent(token)) return;
      this.clearWait();
      this.setData({transition: 0, transitionCards: [], busy: false, canCancel: false, error: '合成失败，请重试。'});
      this.draw();
    }
  },
  selectResult(e) {
    if (this.data.busy) return;
    const i = Number(e.currentTarget.dataset.index);
    const results = this.data.results.map((r, n) => n === i ? {...r, selected: !r.selected} : r);
    this.play('pick');
    this.setData({results, selectedCount: results.filter(r => r.selected).length});
  },
  async savePng() {
    if (this.data.busy || !this.data.selectedCount) return;
    this.play('tap');
    this.setData({busy: true, busyText: '保存到相册…', canCancel: false, error: ''});
    let saved = 0;
    try {
      if (wx.requirePrivacyAuthorize) await invoke('requirePrivacyAuthorize');
      for (const r of this.data.results.filter(r => r.selected)) {
        if (this._closed) return;
        await invoke('saveImageToPhotosAlbum', {filePath: r.path});
        saved++;
      }
      if (!this._closed) {
        this.play('success');
        wx.showToast({title: '已保存 ' + saved + ' 张', icon: 'none'});
      }
    } catch (e) {
      if (this._closed) return;
      this.setData({error: '已保存 ' + saved + ' 张。请检查相册权限后重试。'});
      if (/auth|permission/i.test(e.errMsg || '')) {
        const out = await invoke('showModal', {title: '需要相册权限', content: '允许后才能保存表情图片。', confirmText: '去设置'}).catch(() => null);
        if (!this._closed && out && out.confirm) await invoke('openSetting').catch(() => {});
      }
    } finally {
      if (!this._closed) this.setData({busy: false});
    }
  },
  ignoreMove() {},
  agreePrivacy() {
    this.play('next');
    this._privacy.splice(0).forEach(r => r({event: 'agree', buttonId: 'agree-privacy'}));
    this.setData({showPrivacy: false});
  },
  rejectPrivacy() {
    this.play('back');
    this._privacy.splice(0).forEach(r => r({event: 'disagree'}));
    this.setData({showPrivacy: false});
  },
  openPrivacy() {
    this.play('tap');
    wx.openPrivacyContract({fail: () => { if (!this._closed) wx.showToast({title: '隐私指引待账号配置', icon: 'none'}); }});
  }
});
