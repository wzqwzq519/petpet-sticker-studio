
// Small hand-drawn symbols for the four tools, playback and history.
const icons={
  home:'<path d="M3 11l9-8 9 8v8q0 2-2 2h-4v-6H9v6H5q-2 0-2-2z"/>',
  landscape:'<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4 17l4-4 3 3 5-6 5 6"/>',
  pose:'<ellipse cx="5" cy="10" rx="2.1" ry="2.6" transform="rotate(-26 5 10)"/><ellipse cx="9.5" cy="5.4" rx="2" ry="2.8"/><ellipse cx="15.5" cy="5.7" rx="2" ry="2.8"/><ellipse cx="20" cy="10.5" rx="2" ry="2.7" transform="rotate(22 20 10.5)"/><path d="M12.4 11c-3 0-7.3 5.2-7.3 7.4 0 4.5 4.2 2.3 7.3 2.3 2.7 0 7.2 2.2 7.2-2.3 0-2.2-4.1-7.4-7.2-7.4Z"/>',
  mood:'<path d="M3.5 13Q3 3 12 3c5.8 0 9 3.6 9 9s-3.2 9.3-9 9.3Q4 21.3 3.5 13Z"/><path d="M9 10v1m6-1v1m-6.5 3q3.5 5 7 0"/>',
  text:'<path d="M4 19C1.5 16 1 8 5 5q2-2 7-2 10-1 10 8 0 9-11 8l-6 3 1-4M9 8h7m-3.5 0v7m-2 0h4"/>',
  paint:'<path d="M12 2C5.2 2 2 6.5 2 12s4.1 10 9 10c5 0-.9-6 4.8-6C24 16 24.5 2 12 2Z"/><g fill="currentColor" stroke="none"><circle cx="6.6" cy="11.8" r="1.5"/><circle cx="10" cy="7.3" r="1.5"/><circle cx="15" cy="7.2" r="1.5"/><circle cx="18" cy="11" r="1.5"/></g>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q5.5 6 0 12"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
  back:'<path d="m15 5-7 7 7 7"/>',
  undo:'<path d="m8 4-5 5 5 5M4 9h10a6 6 0 1 1 0 12h-4"/>',
  reset:'<path d="M4 10a8.5 8.5 0 1 1 .2 5M4 4v6h6"/>',
  add:'<path d="M5 12h14M12 5v14"/>',
  tick:'<path d="m5 12 4.5 5L19 7"/>',
  save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  sparkle:'<path d="M10 4c-.6 6.5-2.4 8.2-8 9 5.6.9 7.4 2.6 8 9 .8-6.4 2.5-8.1 8-9-5.5-.8-7.2-2.5-8-9Zm9-3v6m-3-3h6"/>',
  camera:'<path d="M4 7h3l1.5-3h7L17 7h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  plus:'<rect x="3" y="3" width="18" height="18" rx="6"/><path d="M12 8v8m-4-4h8"/>',
  swap:'<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
  pen:'<path d="m4 16 12-12q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4"/>'
};
function icon(key){return `<svg class="ico" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;}
const tabs=[['pose','姿势'],['mood','心情'],['text','配字'],['paint','样式']];
const photos=[['exotic','加菲猫'],['cat','橘猫'],['dog','边牧小狗'],['bird','牡丹鹦鹉']];
const backgrounds=[['#FFFCF4','奶油白'],['#FFFFFF','纯白'],['#FFF0D9','杏黄'],['transparent','透明']];
const inks=['#596069','#EF7324','#38894C','#D94D62','#5677C8','#8360B0','#FFFFFF'];
function soundBtn(){const on=window.PetSound?.enabled()??true;return `<button data-do="sound" class="round sound" aria-label="${on?'关闭':'开启'}音效" aria-pressed="${on}">${icon(on?'sound':'mute')}</button>`}
function nav(){return `<nav class="nav"><button class="round back" data-do="back" aria-label="返回上一步">${icon('back')}</button><img class="brand" src="ui/petpet.webp" alt="Petpet"><div class="actions">${soundBtn()}<button class="round" data-do="about" aria-label="关于预览">${icon('info')}</button></div></nav>`}
function steps(){return `<div class="steps" aria-label="表情制作进度">${['照片','风格','搭配','保存'].map((x,i)=>`<button class="step ${state.step>i+1?'done':''}" data-step="${i+1}" ${i+1===state.step?'aria-current="step"':''} ${i+1>state.step?'disabled':''}><i>${state.step>i+1?icon('tick'):i+1}</i>${x}</button>`).join('')}</div>`}
function photosUI(){return photos.map(([id,name])=>`<button class="sample" data-sample="${id}" aria-label="使用${name}参考照片体验" aria-pressed="${!!rawPhoto&&state.source==='reference'&&state.sample===id}"><span><img src="ui/${id}.webp" alt=""></span>${name}</button>`).join('')}
function uploadUI(){return `
  <div class="heading"><img class="photo-art" src="../miniprogram/assets/photo-heading.png" alt="从它的日常开始"><p>一张照片，留下它独有的小模样。</p></div>
  <div class="stage photo-stage ${rawPhoto?'has-photo':''}">
    <canvas id="main" width="512" height="512" aria-label="宠物照片"></canvas>
    ${rawPhoto?`<button class="photo-change" data-do="upload">${icon('camera')}更换照片</button>`:`<button class="upload-trigger" data-do="upload" aria-label="上传宠物照片"><span>${icon('camera')}${icon('add')}</span><b>选择一张宠物照片</b><small>最好能看清脸蛋和毛色</small></button>`}
  </div>
  <div class="sample-box"><div class="label">用参考照片体验</div><div class="examples">${photosUI()}</div></div>
  ${state.source==='photo'?'<div class="hint">新照片仅可预览，选择上面的参考照片可体验搭配。</div>':''}
  <button class="primary forward" data-do="character" ${!rawPhoto?'disabled':''}>${state.source==='photo'?'查看照片预览':'下一步，看看它的形象'}</button>`}
function characterUI(){
 const style=R.styles.find(p=>p.id===state.style);
 if(!R.canCreate(state))return `<div class="stage photo-stage has-photo"><canvas id="main" width="512" height="512" aria-label="你的照片"></canvas></div>
 <div class="pending"><b>这张照片还没有卡通形象</b><p>体验版暂时不能实时生成新照片。选一只参考宠物，就能试试它的四种画风。</p></div><div class="examples">${photosUI()}</div><button class="secondary" data-do="back">重新选图</button>`;
 return `<div class="heading"><img class="style-art" src="../miniprogram/assets/style-heading.png" alt="选择最喜欢的风格吧！"></div>
 <div class="identity"><img src="${esc(photoURL||sourceURL())}" alt="参考照片"><button class="subtle" data-do="back">换一张</button></div>
 <div class="stage character-stage"><canvas id="main" width="512" height="512" aria-label="${style.name}形象预览"></canvas><button class="compare" data-do="compare" aria-pressed="false">${icon('swap')}看原图</button></div>
 <div class="style-grid" aria-label="选择画风">${R.styles.map(s=>`<button class="style-option" data-style="${s.id}" aria-pressed="${state.style===s.id}"><div style="background:${s.color}"><canvas width="180" height="180" data-style-thumb="${s.id}"></canvas></div><b>${s.name}</b></button>`).join('')}</div>
 <div class="error" id="asset-error" role="alert"></div><button data-do="retry" class="subtle" hidden>重试加载</button>
 <button class="primary forward" data-do="edit" ${!currentAtlas()||!P.captionFontReady()?'disabled':''}>选好啦，去搭配表情</button>`
}
function pill(key,choice,label,cls,html){
 return `<button class="${cls}" data-${key}="${choice}" aria-pressed="${state[key]===choice}" aria-label="${label}">${html}<span>${label}</span></button>`
}
function petRow(key,items){
 const pose=key==='pose',name=pose?'姿势':'心情';
 return `<div class="gallery">
  <div class="pet-row ${pose?'pose-options':'emotion-options'}" role="group" aria-label="${name}，可左右滑动">
   ${items.map(item=>`<button class="pet-choice" data-${key}="${item.id}" aria-label="${item.name}" aria-pressed="${state[key]===item.id}">
    <canvas width="192" height="192" data-${pose?'pose':'mood'}-thumb="${item.id}" aria-hidden="true"></canvas>
    <span>${item.name}</span></button>`).join('')}
  </div>
  <div class="slide-mark" aria-hidden="true"><i></i></div>
 </div>`
}
function posesUI(){return petRow('pose',R.posesFor(state.sample))}
function moodsUI(){return petRow('emotion',R.emotions)}
function lineRange(id,key,title,min,max,unit=''){return `<label class="adjust">${title}<input id="${id}" type="range" min="${min}" max="${max}" value="${state[key]}" data-range="${key}"><output>${state[key]}${unit}</output></label>`}
function captionUI(){return `<div class="write"><label class="field"><input class="caption-input" id="caption" aria-label="表情文字" maxlength="24" value="${esc(state.caption)}" placeholder="写一句有趣的话…"><button data-do="erase" aria-label="清空配字">×</button></label>
 <div class="phrases">${R.emotions.find(e=>e.id===state.emotion).phrases.map(p=>`<button data-phrase="${esc(p)}" aria-pressed="${state.caption===p}">${p}</button>`).join('')}</div>
 ${lineRange('size','fontSize','字号',28,86)}${lineRange('angle','angle','倾斜',-25,25,'°')}</div>`}
function paintsUI(){
 const custom=!state.backdrop&&!backgrounds.some(([color])=>color===state.background);
 return `<div class="paint">
 <div class="label">文字颜色<label class="switch">白色描边<input type="checkbox" id="outline" ${state.outline?'checked':''}></label></div>
 <div class="swatches">${inks.map((color,i)=>`<button class="ink" data-color="${color}" aria-label="${['墨灰','橙色','绿色','玫红','蓝色','紫色','白色'][i]}文字" aria-pressed="${state.color===color}" style="--sw:${color}"></button>`).join('')}<button data-do="palette" aria-label="自定义文字颜色" class="ink palette" aria-pressed="${!inks.includes(state.color)}">${icon('add')}</button></div>
 <div class="label" id="background-label">表情背景</div>
 <div class="papers" role="group" aria-labelledby="background-label">
  ${backgrounds.map(([color,title])=>pill('background',color,title,'paper',`<i class="${color==='transparent'?'blank-grid':''}" style="background-color:${color}"></i>`)).join('')}
  <button class="paper" data-do="bg-color" aria-label="自定义背景颜色" aria-pressed="${custom}"><i class="tint" ${custom?'style="background:'+state.background+'"':''}>${custom?'':icon('add')}</i><span>调色</span></button>
  <button class="paper" data-do="bg-upload" aria-label="${state.backdrop?'更换背景图片':'上传背景图片'}" aria-pressed="${!!state.backdrop}"><i class="photo-swatch">${icon('landscape')}</i><span>${state.backdrop?'换图片':'上传图片'}</span></button>
 </div></div>`}
function panelUI(){return [posesUI,moodsUI,captionUI,paintsUI][tool]()}
function trayUI(){return drafts.length?`<div class="tray-head"><label class="switch">整组导出<input type="checkbox" id="exportSet" ${state.exportSet?'checked':''}></label></div>
 <div class="drafts" role="group" aria-label="我的表情组，已有 ${drafts.length} 张，共可添加 6 张">${drafts.map((item,i)=>`<div><canvas width="112" height="112" data-draft="${i}"></canvas><button data-remove="${i}" aria-label="移除第 ${i+1} 张">×</button></div>`).join('')}</div>`:''}
function generateLabel(){return state.exportSet&&drafts.length?'生成这组 '+drafts.length+' 张':'生成表情包'}
function editUI(){
 return `<div class="editor-meta"><button data-do="character" class="swap">${icon('swap')}${R.styles.find(s=>s.id===state.style).name}</button>
 <div class="actions"><button class="round" data-do="write" aria-label="编辑配字">${icon('pen')}</button><button class="round" data-do="undo" aria-label="撤销上一步" ${undoList.length?'':'disabled'}>${icon('undo')}</button><button class="round" data-do="reset" aria-label="重置本张编辑">${icon('reset')}</button></div></div>
 <div class="stage editor-stage">
  <div class="artboard ${state.background==='transparent'?'blank-grid':''}"><canvas id="main" width="512" height="512" aria-label="表情包预览，拖动文字可调整位置"></canvas></div>
 </div>
 <div class="caption-hint">${icon('sparkle')}<span>拖动文字，挪到喜欢的位置</span></div>
 <div class="tray">${trayUI()}</div>
 <div class="toolbox"><div class="tools" role="tablist" aria-label="搭配工具" style="--tab:${tool}">${tabs.map(([id,label],i)=>`<button id="tab-${i}" data-tool="${i}" role="tab" aria-controls="choices" aria-selected="${tool===i}">${icon(id)}${label}</button>`).join('')}</div>
 <div id="choices" role="tabpanel" aria-labelledby="tab-${tool}">${panelUI()}</div>
 <div class="export-bar"><button class="secondary" data-do="add" ${drafts.length>=6?'disabled':''}>${icon('plus')}加入表情组</button><button class="primary" data-do="generate">${icon('sparkle')}<span>${generateLabel()}</span></button></div>
 </div>`
}
function resultUI(){return `<div class="congrats"><em>${icon('tick')}</em><h2>表情做好啦！</h2><p>把这一刻，放进聊天里。</p></div>
 <div class="results ${results.length===1?'single':''}">${results.map((r,i)=>`<button class="result" data-result="${i}" aria-pressed="${selected.has(i)}" aria-label="选择第 ${i+1} 张表情"><img src="${r.url}" alt="${esc(r.caption||'无文字表情')}"><i>${icon('tick')}</i></button>`).join('')}</div>
 <div class="export-info"><span>PNG · 768 × 768</span><span id="count">已选 ${selected.size} / ${results.length} 张</span></div>
 <div class="save-actions">
  <button class="save-secondary" data-do="home" aria-label="返回封面">${icon('home')}封面</button>
  <button class="save-secondary" data-do="edit" aria-label="返回调整">${icon('pen')}调整</button>
  <button class="primary" data-do="download">${icon('save')}<span>${selected.size>1?'下载表情组（ZIP）':'下载 PNG 表情'}</span></button>
 </div>`}
function loadingUI(){
 return `<div class="loading-center minimal">
   <button class="motion-only paw-button" data-do="skip" aria-label="跳过爪印动画">
    <span class="paw-zone" aria-hidden="true"><span class="orbit"><i></i></span>
     <span class="paw"><i></i><i></i><i></i><i></i><b></b></span><i class="glint"></i><i class="glint"></i>
    </span>
   </button>
  </div>`
}
function sceneAccents(){
 return `<div class="scene-stars" aria-hidden="true">${['✦','✧','✦','✧','✦'].map((symbol,i)=>`<i style="--j:${i}" data-star="${symbol}"></i>`).join('')}</div>`
}
function dressingUI(){
 return `<div class="loading-center minimal">
  <div class="scene lookbook" aria-hidden="true">${sceneAccents()}
   ${['left','middle','right'].map(side=>`<div class="keepsake ${side}"><canvas width="248" height="248"></canvas></div>`).join('')}
  </div>
  <button class="motion-only cards-button" data-do="skip" aria-label="跳过卡片动画"></button>
 </div>`
}
function packingUI(count){
 return `<div class="loading-center minimal">
  <div class="scene packing" aria-hidden="true">${sceneAccents()}
   <div class="envelope-back"></div>
   <div class="prints">${Array.from({length:Math.min(count,3)},(_,i)=>`<div class="portrait" style="--offset:${(i-(Math.min(count,3)-1)/2)}"><canvas width="240" height="240"></canvas></div>`).join('')}</div>
   <div class="envelope-front"><i><img src="ui/paw.svg" alt=""></i></div>
  </div>
  <button class="motion-only letter-button" data-do="skip" aria-label="跳过信封动画"></button>
 </div>`
}
