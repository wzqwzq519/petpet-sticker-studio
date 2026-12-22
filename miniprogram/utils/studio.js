/* Shared renderer: works in the browser preview and WeChat Canvas 2D. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./caption-type'));else root.PetStudio=factory(root.PetCaptionType);})(typeof globalThis!=='undefined'?globalThis:this,function(Type){
  const INK='#596069',CREAM='#FFFCF4',ORANGE='#EF7324',GREEN='#38894C',YELLOW='#FBC47D';
  const defaults={mode:'static',caption:'收到！',fontSize:62,textX:52,textY:20,angle:0,color:INK,outline:true,background:CREAM};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function wrap(c,text,width,size){let lines=[],line='';for(const ch of Array.from(text)){if(line&&Type.measure(c,line+ch,size)>width){lines.push(line);line=ch;}else line+=ch;}if(line)lines.push(line);return lines;}
  function caption(c,s){
    const text=Array.from(String(s.caption||'')).slice(0,24).join('');if(!text)return null;
    if(!Type.ready())return null;
    let size=clamp(Number(s.fontSize)||62,28,86),lines;
    do{c.font=`800 ${size}px sans-serif`;lines=wrap(c,text,430,size);if(lines.length<=2&&!(lines.length===2&&/^[，。！？、,.!?…]+$/.test(lines[1])))break;size-=2;}while(size>16);
    const width=Math.max(...lines.map(t=>Type.measure(c,t,size)));const height=lines.length*size*1.2;
    const a=clamp(Number(s.angle)||0,-25,25)*Math.PI/180;
    const hw=(Math.abs(width*Math.cos(a))+Math.abs(height*Math.sin(a)))/2+8;
    const hh=(Math.abs(width*Math.sin(a))+Math.abs(height*Math.cos(a)))/2+8;
    const x=clamp(Number(s.textX)*5.12,hw,512-hw),y=clamp(Number(s.textY)*5.12,hh,512-hh);
    c.save();c.translate(x,y);c.rotate(a);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.fillStyle=s.color||INK;c.strokeStyle='#FFFFFF';c.lineWidth=7;
    lines.forEach((t,i)=>{const y=(i-(lines.length-1)/2)*size*1.2;Type.draw(c,t,size,y,s.color||INK,s.outline);});c.restore();return {x,y,width:width+16,height:height+16,angle:a};
  }
  function normalizeColor(value){let hex=String(value||'').trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(hex))hex=hex.split('').map(c=>c+c).join('');return /^[0-9a-f]{6}$/i.test(hex)?'#'+hex.toUpperCase():null;}
  function hsvToHex(h,s,v){h=((Number(h)%360)+360)%360;s=clamp(Number(s),0,100)/100;v=clamp(Number(v),0,100)/100;const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c,a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+a.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();}
  function hexToHsv(hex){hex=normalizeColor(hex)||INK;const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=d===0?0:max===r?60*((g-b)/d%6):max===g?60*((b-r)/d+2):60*((r-g)/d+4);return {h:(h+360)%360,s:max?d/max*100:0,v:max*100};}
  return {INK,CREAM,ORANGE,GREEN,YELLOW,defaults,clamp,caption,loadCaptionFont:Type.load,captionFontReady:Type.ready,normalizeColor,hsvToHex,hexToHsv};
});
