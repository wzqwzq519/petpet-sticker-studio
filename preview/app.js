/* Operable, pre-generated reference-photo preview; no runtime AI service is connected. */
const P=window.PetStudio,R=window.PetAtlas,BG=window.PetBackdrop,$=q=>document.querySelector(q);
let captionFontLoad=null;
let state={...R.defaults,sample:'exotic'},route='home',rawPhoto=null,photoURL='',bounds=null,token=0,busy=false,error='',drafts=[],results=[],selected=new Set(),atlases={},assetLoads={};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canvas=(size=512)=>{const c=document.createElement('canvas');c.width=c.height=size;return c;};
const asset=(style,sample=state.sample)=>`../miniprogram/${R.atlasKey(style,sample)}/atlas.png`;
const currentAtlas=(s=state)=>atlases[R.atlasKey(s.style,s.sample)];
const sourceURL=(sample=state.sample)=>'../miniprogram'+R.sampleInfo(sample).photo;
function toast(t){$('#toast').textContent=t;$('#toast').className='show';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').className='',3400);}
async function loadImage(src){const im=new Image();im.src=src;await im.decode();return im;}
async function loadAtlas(style,sample=state.sample){const key=R.atlasKey(style,sample);if(atlases[key])return atlases[key];if(!assetLoads[key])assetLoads[key]=loadImage(asset(style,sample)).then(im=>atlases[key]=im).catch(e=>{delete assetLoads[key];throw e;});return assetLoads[key];}
async function ensureCaptionFont(){if(P.captionFontReady())return;if(!captionFontLoad)captionFontLoad=fetch('../miniprogram/caption-font/rounded.woff').then(r=>{if(!r.ok)throw Error('Font unavailable');return r.arrayBuffer();}).then(P.loadCaptionFont).catch(e=>{captionFontLoad=null;throw e;});return captionFontLoad;}
function clearResults(){results.forEach(r=>URL.revokeObjectURL(r.url));results=[];selected.clear();}
function cancel(){token++;busy=false;}
function colorPickerUI(initial,background){
 const hsv=P.hexToHsv(initial),title=background?'背景颜色':'文字颜色';
 return `<div class="color-picker">
  <div class="color-picker-title"><b>${title}</b><span class="color-preview" style="background:${initial}"></span><input id="color-hex" type="text" value="${initial}" maxlength="7" aria-label="${title}值" spellcheck="false"></div>
  <canvas class="picker-sample ${!background&&state.background==='transparent'?'blank-grid':''}" width="256" height="256" aria-label="调色预览"></canvas>
  <div id="color-plane" class="color-plane" style="background-color:${P.hsvToHex(hsv.h,100,100)}" tabindex="0" role="group" aria-label="色盘，左右调整浓淡，上下调整明暗"><span class="color-cursor" style="left:${hsv.s}%;top:${100-hsv.v}%"></span></div>
  <div class="color-hue-row"><label for="color-hue">色相</label><input id="color-hue" class="color-hue" type="range" min="0" max="360" value="${hsv.h}"></div>
 </div>
 <div class="color-actions"><button class="secondary" data-do="close">取消</button><button class="primary" data-do="apply-color">确定</button></div>`;
}
function bindColorPicker(dialog,initial,background){
 const plane=$('#color-plane'),hue=$('#color-hue'),hex=$('#color-hex'),sample=$('.picker-sample');
 let hsv=P.hexToHsv(initial),color=initial;
 function apply(exact){
  color=exact||P.hsvToHex(hsv.h,hsv.s,hsv.v);
  plane.style.backgroundColor=P.hsvToHex(hsv.h,100,100);
  const cursor=plane.querySelector('.color-cursor');
  cursor.style.left=hsv.s+'%';cursor.style.top=100-hsv.v+'%';
  hex.value=color;hue.value=hsv.h;$('.color-preview').style.background=color;
  const preview=background?{...state,background:color,backdrop:null}:{...state,color};
  BG.render(R,sample.getContext('2d'),sample.width,preview,currentAtlas());
 }
 apply(initial);
 const pick=e=>{const r=plane.getBoundingClientRect();hsv.s=P.clamp((e.clientX-r.left)/r.width*100,0,100);hsv.v=P.clamp(100-(e.clientY-r.top)/r.height*100,0,100);apply();};
 plane.onpointerdown=e=>{plane.setPointerCapture(e.pointerId);pick(e);};plane.onpointermove=e=>{if(plane.hasPointerCapture(e.pointerId))pick(e);};plane.onpointerup=plane.onpointercancel=e=>{if(plane.hasPointerCapture(e.pointerId))plane.releasePointerCapture(e.pointerId);};
 plane.onkeydown=e=>{const n=e.shiftKey?10:1;if(e.key==='ArrowLeft')hsv.s=P.clamp(hsv.s-n,0,100);else if(e.key==='ArrowRight')hsv.s=P.clamp(hsv.s+n,0,100);else if(e.key==='ArrowUp')hsv.v=P.clamp(hsv.v+n,0,100);else if(e.key==='ArrowDown')hsv.v=P.clamp(hsv.v-n,0,100);else return;e.preventDefault();apply();};
 hue.oninput=()=>{hsv.h=Number(hue.value);apply()};
 function readHex(){
  const value=P.normalizeColor(hex.value);
  if(value){hsv=P.hexToHsv(value);apply(value)}
  else hex.value=color;
 }
 hex.oninput=()=>{if(/^#?[0-9a-f]{6}$/i.test(hex.value))readHex()};
 hex.onblur=readHex;
 hex.onkeydown=e=>{if(e.key==='Enter'){readHex();dialog.close('apply')}};
 dialog.onclose=()=>{
  dialog.remove();
  if(dialog.returnValue!=='apply'||state.step!==3)return;
  if(background?state.background===color:state.color===color)return;
  remember();
  if(background)setBackground(color);
  else {state.color=color;draw();chooseTool(3,false)}
 };
}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
async function download(){if(!selected.size)return;const ext='png';if(selected.size===1){save(results[[...selected][0]].blob,'petpet-表情.'+ext);return;}const z=new JSZip();for(const i of selected)z.file('petpet-'+(i+1)+'.'+ext,results[i].blob);save(await z.generateAsync({type:'blob'}),'petpet-表情组.zip');}

const many=q=>Array.from(document.querySelectorAll(q));
const sound=window.PetSound;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let tool=0,undoList=[],isCustom=false,compared=false,transforming=false,lastStep=0;
function motion(node,frames,duration=260,easing='cubic-bezier(.22,.78,.27,1)'){
 if(reduce.matches||!node?.animate)return;
 return node.animate(frames,{duration,easing});
}
function pop(node){motion(node,[{transform:'scale(.90)'},{transform:'scale(1.055)',offset:.58},{transform:'scale(1)'}],280)}
function changePet(){
 motion($('#main'),[{opacity:.35,transform:'translateY(6px) scale(.91) rotate(-2deg)'},{opacity:1,transform:'translateY(-3px) scale(1.025)',offset:.63},{transform:'none'}],310);
}
function remember(){
 undoList.push({snap:BG.snapshot(R,state),custom:isCustom,moved:!!state.moved});if(undoList.length>28)undoList.shift();
 const undo=$('[data-do=undo]');if(undo)undo.disabled=false;
}
function resetEditor(){
 Object.assign(state,{...R.defaults,backdrop:null,moved:false,step:3,mode:'static',source:'reference',sample:state.sample,style:state.style,exportSet:state.exportSet,emotion:state.emotion,pose:state.pose});
 state=R.selectPose(state,state.pose);isCustom=false;
}
function goTop(){ const screen=$('.screen');if(screen)screen.scrollTop=0; }
function restart(){
 galleryPositions.clear();
 cancel();clearResults();transforming=false;error='';drafts=[];undoList=[];tool=0;lastStep=0;isCustom=false;compared=false;
 if(photoURL)URL.revokeObjectURL(photoURL);
 photoURL='';rawPhoto=null;state={...R.defaults,sample:'exotic',source:'empty',mode:'static',step:1};
}
function mode(){restart();route='studio';renderUI();goTop();ensureCaptionFont().catch(()=>{})}
function home(){restart();route='home';renderUI();goTop()}
function navigate(next){
 if(busy||next===state.step)return;
 if(next>=3&&(!R.canCreate(state)||!currentAtlas()||!P.captionFontReady()))return;
 const previous=state.step;
 if(next===2&&previous===1&&R.canCreate(state)){transformPhoto();return}
 if(next===3&&previous===2){prepareEditor();return}
 state.step=next;compared=false;renderUI();goTop()
}
function draw(){
 const c=$('#main');if(!c)return;
 const ctx=c.getContext('2d');
 if(state.step===1||state.step===2&&(compared||!R.canCreate(state))){R.renderPhoto(ctx,512,rawPhoto);return}
 if(state.step===2){R.thumb(ctx,512,currentAtlas(),state.style,'sit','surprise',state.sample);return}
 bounds=BG.render(R,ctx,512,state,currentAtlas());
}
function drawThumbs(){
 for(const c of many('[data-style-thumb]')){const style=c.dataset.styleThumb;R.thumb(c.getContext('2d'),c.width,atlases[R.atlasKey(style,state.sample)],style,'sit','surprise',state.sample)}
 for(const c of many('[data-pose-thumb],[data-mood-thumb]'))R.thumb(c.getContext('2d'),c.width,currentAtlas(),state.style,c.dataset.poseThumb||state.pose,c.dataset.moodThumb||state.emotion,state.sample);
 for(const c of many('[data-draft]')){const d=drafts[+c.dataset.draft];BG.render(R,c.getContext('2d'),c.width,d,currentAtlas(d))}
}
function renderUI(){
 galleryObserver?.disconnect();
 window.PetCoverPlayer.dispose();
 const app=$('#app');
 if(route==='home'){
  app.innerHTML=`<div class="cover cover-motion"><img class="cover-fallback" src="../miniprogram/assets/cover-static.png?v=7" alt="Petpet，小动物们在屋子里做表情包"><canvas class="cover-canvas" aria-label="Petpet 动画封面"></canvas><button disabled class="cover-entry static" data-mode="static" aria-label="开始制作"></button><audio class="theme" src="ui/cover-theme.wav" preload="auto"></audio></div>${soundBtn()}`;
  window.PetCoverPlayer.mount();return;
 }
 const step=state.step;
 const markup=[null,uploadUI,characterUI,editUI,resultUI][step]();
 app.innerHTML=`<section class="screen step-${step}">${nav()}${steps()}<div class="body">${markup}</div></section>`;
 draw();drawThumbs();
 if(step===3){bindDrag();bindPanel()}
 if(step===2)bindReady();
 if(step!==lastStep){
  const reverse=step<lastStep;
  motion($('.body'),[{opacity:.18,transform:`translateX(${step>lastStep?'18':'-18'}px)`},{opacity:1,transform:'none'}],reverse?1450:510);
  if(step===3)motion($('.toolbox'),[{transform:'translateY(26px)',opacity:.1},{transform:'none',opacity:1}],590);
  pop($('.step[aria-current] i'));lastStep=step;
 }
}
function bindReady(){
 if(state.step!==2)return;
 const edit=$('[data-do=edit]');if(edit)edit.disabled=!R.canCreate(state)||!currentAtlas()||!P.captionFontReady();
 if($('#asset-error'))$('#asset-error').textContent=error;
 if($('[data-do=retry]'))$('[data-do=retry]').hidden=!error;
}
function fetchAssets(sample){
 return Promise.all([ensureCaptionFont(),...R.styles.map(s=>loadAtlas(s.id,sample))])
}
// Resolve the visual pause independently from image loading and PNG encoding.
let passage=null;
function passInterlude(){
 if(!passage)return;
 passage.skip=true;passage.wake?.();
 const button=$('[data-do=skip]');
 if(button)button.disabled=true;
}
function beginPassage(kind,markup){
 const job=++token;
 busy=true;transforming=true;error='';compared=false;
 $('#app').innerHTML=`<section class="screen between ${kind}">${markup}</section>`;
 goTop();$('#toast').className='';
 const current=()=>job===token&&passage===trip;
 const trip=passage={current,skip:reduce.matches,wake:null,
  wait(ms){
   if(trip.skip||!current())return Promise.resolve();
   return new Promise(resolve=>{
    const timer=setTimeout(finish,ms);
    function finish(){clearTimeout(timer);trip.wake=null;resolve()}
    trip.wake=finish;
   });
  },
  finish(step){
   if(!current())return;
   busy=false;transforming=false;passage=null;
   state.step=step;renderUI();goTop()
  }
 };
 return trip;
}
async function prepareEditor(){
 const trip=beginPassage('to-editor',dressingUI());
 const poses=[state.pose==='wave'?'stand':'wave',state.pose,state.pose==='jump'?'loaf':'jump'];
 many('.keepsake canvas').forEach((c,i)=>{
  R.thumb(c.getContext('2d'),c.width,currentAtlas(),state.style,poses[i],['proud',state.emotion,'happy'][i],state.sample)
 });
 await trip.wait(1810);
 if(!trip.current())return;
 $('.between').classList.add('exit-scene');
 await trip.wait(400);
 trip.finish(3);
}
async function transformPhoto(){
 if(transforming||!R.canCreate(state)||!rawPhoto)return;
 const sample=state.sample,trip=beginPassage('to-styles',loadingUI());
 const valid=trip.current;
 let timer;
 const failAfter=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),18000)});
 try{
  const ready=Promise.race([fetchAssets(sample),failAfter]);
  await Promise.all([ready,trip.wait(1930)]);
  if(!valid())return;
  $('.between').classList.add('reveal');
  await trip.wait(520);
  if(!valid())return;
  trip.finish(2);changePet()
 }catch(e){
  if(!valid())return;
  $('.loading-center').classList.remove('minimal');
  $('.loading-center').innerHTML=`<img class="info-paw" src="ui/paw.svg" alt=""><h2>形象还没加载好</h2><p>请检查网络，再试一次。</p><button class="primary" data-do="again">重新加载</button><button class="subtle" data-do="stop">返回选图</button>`;
 }finally{clearTimeout(timer)}
}
function stopTransform(){
 if(!passage)return;
 cancel();passage.wake?.();passage=null;transforming=false;renderUI();goTop()
}
function setPhoto(im,sample,local=''){
 galleryPositions.clear();
 if(photoURL)URL.revokeObjectURL(photoURL);
 photoURL=local;rawPhoto=im;state={...R.defaults,sample:sample||'exotic',step:1,source:sample?'reference':'photo'};
 drafts=[];undoList=[];tool=0;isCustom=false;clearResults();busy=false;error='';
 renderUI();pop($('.photo-stage'));
 if(sample)fetchAssets(sample).catch(()=>{});
}
async function useReference(step=1,sample='exotic'){
 if(!R.samples.some(p=>p.id===sample))return;
 if(route!=='studio')mode();
 const job=++token;busy=true;
 $('.photo-stage')?.classList.add('waiting');
 try{
  const im=await loadImage(sourceURL(sample));
  if(job!==token)return;
  setPhoto(im,sample);
  if(step===2)navigate(2);
 }catch(e){if(job===token){busy=false;$('.photo-stage')?.classList.remove('waiting');toast('样例照片加载失败，请重试')}}
}
$('#upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 if(file.size>15*1024*1024){toast('请选择 15 MB 以内的图片');return}
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){toast('请选择 JPG、PNG 或 WebP 图片');return}
 const job=++token,url=URL.createObjectURL(file);busy=true;$('.photo-stage')?.classList.add('waiting');
 try{
  const im=await loadImage(url);
  if(im.width*im.height>24000000)throw Error('请使用 2400 万像素以内的图片');
  const sizes={'/sample-exotic/exotic-cat-warm.jpg':63951,'/sample-exotic/exotic-cat.jpg':148499,'/sample-bird/lovebird.jpg':2075560,'/sample-dog/border-dog.png':1437020,'/sample-photo/orange-cat.png':1037579};
  let sample='';
  for(const p of R.samples)for(const filePath of [p.photo,...(p.photoAliases||[])]){
   if(file.size!==sizes[filePath])continue;
   const response=await fetch('../miniprogram'+filePath);
   if(!response.ok)continue;
   const a=new Uint8Array(await file.arrayBuffer()),b=new Uint8Array(await response.arrayBuffer());
   if(a.length===b.length&&a.every((v,i)=>b[i]===v))sample=p.id
  }
  if(job!==token){URL.revokeObjectURL(url);return}
  setPhoto(im,sample,url);
 }catch(err){
  URL.revokeObjectURL(url);if(job===token){busy=false;$('.photo-stage')?.classList.remove('waiting');toast(err.message||'照片读取失败，请重试')}
 }
};
function bindDrag(){
 const c=$('#main');let drag=null;
 const position=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*512/r.width,(e.clientY-r.top)*512/r.height]};
 c.onpointerdown=e=>{
  if(!bounds||busy||drag)return;
  const [x,y]=position(e),dx=x-bounds.x,dy=y-bounds.y,cos=Math.cos(bounds.angle),sin=Math.sin(bounds.angle);
  if(Math.abs(dx*cos+dy*sin)>bounds.width/2+15||Math.abs(-dx*sin+dy*cos)>bounds.height/2+15)return;
  drag={x,y,sx:bounds.x/5.12,sy:bounds.y/5.12,id:e.pointerId};c.setPointerCapture(e.pointerId);
 };
 c.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=position(e);
  if(!drag.started){if(Math.hypot(x-drag.x,y-drag.y)<4)return;remember();drag.started=true;state.moved=true;c.classList.add('dragging')}
  const tx=drag.sx+(x-drag.x)/5.12;
  state.textX=Math.abs(tx-50)<1.8?50:P.clamp(tx,0,100);state.textY=P.clamp(drag.sy+(y-drag.y)/5.12,0,100);
  c.parentElement.classList.toggle('snap',state.textX===50);draw()
 };
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>{drag=null;c.classList.remove('dragging');c.parentElement.classList.remove('snap')};
}
const galleryPositions=new Map();
function galleryKey(){return state.sample+'-'+tool}
function storeGallery(){
 const row=$('.pet-row');if(!row)return;
 const focused=row.querySelector('[aria-pressed=true]');
 const position=row.scrollLeft/Math.max(1,row.clientWidth);
 galleryPositions.set(galleryKey(),{position,chosen:focused?.getAttribute('aria-label')});
}
// Keep the active option visible without scrolling the editor or its page.
function showChoice(button,animate=false){
 const row=button.parentElement;
 const left=button.offsetLeft, w=button.offsetWidth, visible=row.clientWidth;
 const padding=w*.35;
 if(left-row.scrollLeft<padding||left+w-row.scrollLeft>visible-padding){
  row.scrollTo({left:left-(visible-w)/2,behavior:animate&&!reduce.matches?'smooth':'instant'});
 }
}
let galleryObserver;
function bindGallery(row){
 const indicator=row.nextElementSibling.firstElementChild;
 function updateTrack(){
  const max=Math.max(0,row.scrollWidth-row.clientWidth);
  const fraction=row.clientWidth/Math.max(1,row.scrollWidth);
  const x=Math.max(0,Math.min(max,row.scrollLeft));
  row.classList.toggle('more-left',x>2);
  row.classList.toggle('at-end',max-x<2);
  indicator.style.width=fraction*100+'%';
  indicator.style.transform='translateX('+(x/Math.max(1,row.clientWidth)*100)+'%)';
 }
 const saved=galleryPositions.get(galleryKey());
 const selected=row.querySelector('[aria-pressed=true]');
 if(saved?.chosen===selected.getAttribute('aria-label'))row.scrollLeft=saved.position*row.clientWidth;
 showChoice(selected);
 updateTrack();
 // Retain the horizontal position through phone rotation or a resized preview pane.
 let viewport=row.clientWidth, position=row.scrollLeft/Math.max(1,viewport);
 row.onscroll=()=>{
  if(viewport===row.clientWidth)position=row.scrollLeft/Math.max(1,viewport);
  updateTrack()
 };
 if(window.ResizeObserver){
  galleryObserver=new ResizeObserver(()=>{
   if(!row.isConnected||!row.clientWidth||row.clientWidth===viewport)return;
   viewport=row.clientWidth;
   row.scrollLeft=position*viewport;
   showChoice(row.querySelector('[aria-pressed=true]'));
   updateTrack()
  });
  galleryObserver.observe(row);
 }
 // Native momentum handles touch and trackpad scrolling. Drag with a mouse too.
 let drag;
 row.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,offset:row.scrollLeft,active:false};
 };
 row.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id||!(e.buttons&1))return;
  const delta=e.clientX-drag.x;
  if(!drag.active){
   if(Math.abs(delta)<5)return;
   drag.active=true;row.setPointerCapture(drag.id);
   row.classList.add('panning');
  }
  row.scrollLeft=drag.offset-delta;
 };
 row.onpointerup=row.onpointercancel=row.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.active)row.classList.remove('panning');
  drag=null;
 };
 row.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>0||!e.deltaY)return;
  const offset=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?row.clientWidth:1);
  const max=row.scrollWidth-row.clientWidth;
  if((offset<0&&row.scrollLeft<=0)||(offset>0&&row.scrollLeft>=max-1))return;
  e.preventDefault();
  row.scrollLeft+=offset;
 },{passive:false});
 row.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const choices=Array.from(row.children),i=choices.indexOf(e.target);
  const index=e.key==='Home'?0:e.key==='End'?choices.length-1:P.clamp(i+(e.key==='ArrowRight'?1:-1),0,choices.length-1);
  choices[index].focus({preventScroll:true});
  showChoice(choices[index],true)
 };
}
function bindPanel(){
 galleryObserver?.disconnect();
 const gallery=$('.pet-row');if(gallery)bindGallery(gallery);
 const caption=$('#caption');
 if(caption){
  caption.onfocus=()=>{caption.dataset.was=caption.value};
  caption.oninput=()=>{if(caption.dataset.was!==undefined){remember();delete caption.dataset.was}state.caption=Array.from(caption.value).slice(0,24).join('');isCustom=true;for(const b of many('[data-phrase]'))b.setAttribute('aria-pressed',b.dataset.phrase===state.caption);draw()};
  caption.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)caption.blur()}
 }
 for(const slider of many('[data-range]')){
  slider.oninput=()=>{if(!slider.dataset.sliding){remember();slider.dataset.sliding='true'}state[slider.dataset.range]=+slider.value;slider.nextElementSibling.textContent=slider.value+(slider.id==='angle'?'°':'');draw()};
  slider.onchange=()=>{delete slider.dataset.sliding}
 }
}
function chooseTool(next,animate=true){
 storeGallery();
 const before=tool;tool=next;
 $('.tools').style.setProperty('--tab',tool);
 for(const b of many('[data-tool]'))b.setAttribute('aria-selected',+b.dataset.tool===tool);
 const panel=$('#choices');panel.setAttribute('aria-labelledby','tab-'+tool);panel.innerHTML=panelUI();
 drawThumbs();
 if(animate&&before!==next)motion(panel,[{opacity:.25,transform:`translateX(${next>before?18:-18}px)`},{opacity:1,transform:'none'}],210);
 bindPanel();
}
function syncTray(){
 $('.tray').innerHTML=trayUI();drawThumbs();$('[data-do=generate] span').textContent=generateLabel();$('[data-do=add]').disabled=drafts.length>=6;
}
function add(){
 if(drafts.length>=6){toast('每组最多六张表情');return}
 const rect=$('#main').getBoundingClientRect();
 drafts.push(BG.snapshot(R,state));state.exportSet=true;syncTray();
 const c=many('[data-draft]').at(-1),to=c.getBoundingClientRect();
 if(!reduce.matches){
  const copy=canvas(180);copy.getContext('2d').drawImage($('#main'),0,0,180,180);
  copy.className='flying';copy.style.left=rect.left+rect.width/2-43+'px';copy.style.top=rect.top+rect.height/2-43+'px';
  document.body.append(copy);
  const anim=motion(copy,[{opacity:0,transform:'scale(1.2)'},{opacity:1,offset:.16},{opacity:1,transform:`translate(${to.left+to.width/2-rect.left-rect.width/2}px,${to.top+to.height/2-rect.top-rect.height/2}px) scale(.52) rotate(-5deg)`}],440);
  if(anim)anim.onfinish=()=>{copy.remove();pop(c)};else copy.remove()
 }
 const screen=$('.step-3');
 if(screen.scrollTop+screen.clientHeight<screen.scrollHeight-2)screen.scrollTo({top:screen.scrollHeight,behavior:reduce.matches?'instant':'smooth'})
}
function colorDialog(background){
 const initial=background?P.normalizeColor(state.background)||'#FFFCF4':state.color;
 const dialog=document.createElement('dialog');
 dialog.className='custom';dialog.setAttribute('aria-label',background?'自定义背景颜色':'自定义文字颜色');
 dialog.innerHTML=colorPickerUI(initial,background);
 document.body.append(dialog);bindColorPicker(dialog,initial,background);dialog.showModal();
}
function setBackground(color,photo=null){
 state.backdrop=photo;state.background=color;
 $('.artboard').classList.toggle('blank-grid',color==='transparent');
 draw();chooseTool(3,false)
}
$('#background-upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file||busy||state.step!==3)return;
 if(file.size>15*1024*1024){toast('请选择 15 MB 以内的背景图片');return}
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){toast('请选择 JPG、PNG 或 WebP 图片');return}
 const job=++token,url=URL.createObjectURL(file);busy=true;
 try{
  const im=await loadImage(url);
  if(job!==token||state.step!==3)return;
  if(im.naturalWidth*im.naturalHeight>24000000){toast('请使用 2400 万像素以内的图片');return}
  const photo=BG.crop(im,canvas(768));
  remember();setBackground('image',photo);sound?.play('pick')
 }catch(err){
  if(job===token)toast('背景图片读取失败，请换一张试试')
 }finally{
  if(job===token)busy=false;
  URL.revokeObjectURL(url)
 }
};
function syncHistory(){
 const saved=undoList.pop();if(!saved)return;
 state={...state,...saved.snap,moved:saved.moved,exportSet:state.exportSet,step:3};isCustom=saved.custom;renderUI();pop($('#main'))
}


async function generate(){
 if(busy||state.step!==3||!R.canCreate(state)||!currentAtlas()||!P.captionFontReady())return;
 const pending=[],items=state.exportSet&&drafts.length?[...drafts]:[BG.snapshot(R,state)];
 clearResults();
 const trip=beginPassage('to-results',packingUI(items.length));
 const waitForScene=trip.wait(1760);
 many('.portrait canvas').forEach((c,i)=>{
  const item=items[i];
  R.thumb(c.getContext('2d'),c.width,currentAtlas(item),item.style,item.pose,item.emotion,item.sample)
 });
 try{
  for(const item of items){
   const image=await loadAtlas(item.style,item.sample);if(!trip.current())return;
   const c=canvas(768);BG.render(R,c.getContext('2d'),768,item,image);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!trip.current())return;
   if(!blob)throw Error('Export failed');
   pending.push({blob,url:URL.createObjectURL(blob),caption:item.caption})
  }
  await waitForScene;
  if(!trip.current())return;
  $('.packing').classList.add('sealed');
  await trip.wait(510);
  if(!trip.current())return;
  results=pending;selected=new Set(results.map((r,i)=>i));
  trip.finish(4);sound?.play('success');
 }catch(e){
  if(trip.current()){stopTransform();toast('合成失败，请重试')}
 }finally{
  if(results!==pending)pending.forEach(r=>URL.revokeObjectURL(r.url))
 }
}
function feedback(b){
 const id=b.dataset.do;
 if(id==='sound')return;
 const tone=({character:state.step===3?'back':'next',edit:state.step===4?'back':'next',back:'back',home:'back',stop:'back',close:'back',add:'add',undo:'back',erase:'remove',generate:'next',download:'success',compare:'pick',again:'next'})[id]||
 (b.matches('[data-remove]')?'remove':b.matches('[data-mode]')?'next':b.matches('[data-step]')?'back':b.matches('[data-style],[data-sample],[data-phrase],[data-tool],[data-pose],[data-emotion],[data-background],[data-color],[data-result]')?'pick':'tap');
 sound?.play(tone)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const data=b.dataset,id=data.do;
 if(busy&&!['sound','skip','stop','again','back','about','close'].includes(id)&&!data.sample)return;
 if(busy&&data.sample&&!$('.photo-stage'))return;
 feedback(b);
 if(id==='sound'){
  if(window.PetCoverPlayer.unlockIfBlocked?.())return;
  sound?.toggle();window.PetCoverPlayer.updateSound();b.outerHTML=soundBtn();$('.sound').focus({preventScroll:true});return
 }
 if(id==='about'){$('#info').showModal();return}
 if(id==='close'){b.closest('dialog').close();return}
 if(id==='skip'){passInterlude();return}
 if(id==='stop'||id==='back'&&transforming){stopTransform();return}
 if(id==='again'){stopTransform();transformPhoto();return}
 if(data.mode){window.PetCoverPlayer.press(data.mode,mode);return}
 if(data.sample){
  if(route==='studio'&&state.step>1&&!R.canCreate(state)){useReference(2,data.sample);return}
  if(route==='studio'&&state.step!==1){mode()}
  useReference(1,data.sample);return
 }
 if(data.step){navigate(+data.step);return}
 if(id==='back'){if(busy)cancel();state.step===1?home():navigate(state.step-1);return}
 if(id==='home'){home();return}
 if(id==='upload'){$('#upload').click();return}
 if(id==='character'&&rawPhoto){navigate(2);return}
 if(id==='edit'){navigate(3);return}
 if(id==='compare'){
  compared=!compared;b.setAttribute('aria-pressed',compared);b.innerHTML=icon('swap')+(compared?'看卡通':'看原图');
  draw();changePet();return
 }
 if(id==='retry'){state.step=1;transformPhoto();return}
 if(data.style){
  state.style=data.style;compared=false;
  const compare=$('.compare');compare.innerHTML=icon('swap')+'看原图';compare.setAttribute('aria-pressed',false);
  for(const c of many('[data-style]'))c.setAttribute('aria-pressed',b===c);
  const style=R.styles.find(s=>s.id===state.style);
  $('#main').setAttribute('aria-label',style.name+'形象预览');draw();bindReady();changePet();pop(b.querySelector('canvas'));return
 }
 if(data.tool!==undefined){chooseTool(+data.tool);return}
 if(id==='write'){chooseTool(2);$('#caption').focus();return}
 if(id==='reset'){remember();resetEditor();renderUI();changePet();return}
 if(id==='undo'){syncHistory();return}
 if(id==='palette'||id==='bg-color'){colorDialog(id==='bg-color');return}
 if(id==='bg-upload'){$('#background-upload').click();return}
 if(id==='apply-color'){b.closest('dialog').close('apply');return}
 if(data.pose||data.emotion||data.phrase||data.color||data.background||id==='erase'){
  remember();
  if(data.pose){const old=state;state=R.selectPose(state,data.pose);if(old.moved){state.textX=old.textX;state.textY=old.textY}}
  if(data.emotion){state.emotion=data.emotion;if(!isCustom)state.caption=R.emotions.find(e=>e.id===data.emotion).phrases[0]}
  if(data.phrase||id==='erase'){state.caption=data.phrase||'';isCustom=true;$('#caption').value=state.caption}
  if(data.color)state.color=data.color;
  if(data.background){setBackground(data.background);return}
  for(const key of ['pose','emotion','phrase','color'])if(data[key]||key==='phrase'&&id==='erase'){
   many(`[data-${key}]`).forEach(c=>c.setAttribute('aria-pressed',c.dataset[key]===(key==='phrase'?state.caption:state[key])))
  }
  if(data.color)$('.palette').setAttribute('aria-pressed',false);
  draw();if(data.pose||data.emotion){showChoice(b,true);pop(b.querySelector('canvas'));changePet()}else if(data.phrase)pop($('#main'));
  if(id==='erase')$('#caption').focus();return
 }
 if(id==='add'){add();return}
 if(data.remove!==undefined){drafts.splice(+data.remove,1);if(!drafts.length)state.exportSet=false;syncTray();return}
 if(id==='generate'){generate();return}
 if(data.result!==undefined){
  const i=+data.result;selected.has(i)?selected.delete(i):selected.add(i);b.setAttribute('aria-pressed',selected.has(i));
  $('#count').textContent=`已选 ${selected.size} / ${results.length} 张`;
  $('[data-do=download]').disabled=!selected.size;
  $('[data-do=download] span').textContent=selected.size>1?'下载表情组（ZIP）':'下载 PNG 表情';
  pop(b);return
 }
 if(id==='download')download().catch(()=>toast('下载失败，请重试'))
},true);
document.addEventListener('change',e=>{
 const field=e.target;
 if(field.id==='outline'){remember();state.outline=field.checked;draw();sound?.play('pick')}
 if(field.id==='exportSet'){state.exportSet=field.checked;$('[data-do=generate] span').textContent=generateLabel();sound?.play('pick')}
});
document.addEventListener('keydown',e=>{
 if(transforming&&e.key==='Escape'&&!$('dialog[open]')){stopTransform();return}
 if(!e.target.closest('.tools')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();const i=e.key==='Home'?0:e.key==='End'?3:(tool+(e.key==='ArrowRight'?1:3))%4;
 const b=$(`[data-tool="${i}"]`);b.click();b.focus()
});
window.addEventListener('pagehide',()=>sound?.release());
renderUI();
const linkedSample=new URLSearchParams(location.search).get('sample');
if(R.samples.some(p=>p.id===linkedSample))useReference(2,linkedSample);
