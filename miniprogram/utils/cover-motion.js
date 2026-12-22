/* Runtime compositing for the approved cover. Shared by native Canvas 2D and preview.
 * Raster originals remain intact; all motion is clipped rendering at runtime. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PetCover=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const W=864,H=1821,READY=4100,END=4500;
 const regions={title:[140,303,568,215],slogan:[84,525,721,70],bubble:[368,137,154,143],static:[69,1407,351,339]};
 const entryRect=[132,1473,600,194];
 const hitboxes={static:{left:entryRect[0]/W*100,top:entryRect[1]/H*100,width:entryRect[2]/W*100,height:entryRect[3]/H*100}};
 const cat=[['M',157,913],['L',196,921],['L',251,905],['Q',271,852,284,876],['L',302,931],['Q',330,947,321,980],['L',304,1007],['L',325,1098],['L',301,1120],['L',271,1103],['L',263,1051],['L',211,1122],['L',218,1157],['L',190,1156],['L',174,1136],['L',139,1149],['L',114,1139],['L',80,1171],['L',67,1138],['L',67,1074],['Q',19,1041,32,985],['Q',71,925,111,940],['Q',133,958,117,977],['Q',67,1008,108,1036],['L',145,1010],['L',158,974],['Z']];
 const dog=[['M',339,897],['L',429,839],['L',479,810],['L',501,858],['L',534,872],['L',570,888],['Q',595,915,607,959],['Q',616,996,588,1003],['L',568,982],['L',556,1013],['Q',581,1029,574,1054],['L',547,1090],['L',520,1105],['L',502,1159],['L',397,1134],['L',414,1083],['L',366,1109],['L',333,1106],['L',355,1046],['L',386,990],['L',408,951],['L',400,925],['Q',352,940,339,923],['Z']];
 const rabbit=[['M',618,876],['L',637,846],['Q',635,810,652,801],['Q',672,791,685,815],['Q',713,799,725,832],['L',721,860],['Q',712,889,685,887],['L',660,887],['L',664,958],['L',686,937],['L',711,950],['Q',765,878,803,845],['Q',835,826,844,852],['Q',851,877,790,942],['Q',836,942,845,975],['Q',853,1010,846,1044],['Q',842,1072,827,1065],['L',799,1005],['L',786,1011],['L',789,1048],['L',764,1066],['L',780,1137],['Q',788,1186,769,1197],['L',740,1187],['L',722,1173],['L',718,1128],['L',702,1134],['L',685,1144],['L',681,1129],['L',591,1120],['L',620,1066],['L',645,1035],['L',625,982],['L',617,918],['Z']];
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const ease=p=>1-Math.pow(1-clamp(p),3);
 function region(c,img,r){c.drawImage(img,r[0]/W*img.width,r[1]/H*img.height,r[2]/W*img.width,r[3]/H*img.height,...r);}
 function path(c,points){c.beginPath();for(const [op,...v] of points){if(op==='M')c.moveTo(...v);if(op==='L')c.lineTo(...v);if(op==='Q')c.quadraticCurveTo(...v);if(op==='Z')c.closePath();}}
 function sprite(c,img,shape,pivot,dx,dy,angle,alpha){c.save();c.globalAlpha=alpha;c.translate(pivot[0]+dx,pivot[1]+dy);c.rotate(angle);c.translate(-pivot[0],-pivot[1]);path(c,shape);c.clip();c.drawImage(img,0,0,W,H);c.restore();}
 function enter(c,img,r,t,start,duration){const p=clamp((t-start)/duration);if(!p)return;c.save();c.globalAlpha=clamp(p*3);const y=-90*(1-p)*(1-p)+Math.sin(p*Math.PI*2.5)*13*(1-p);c.translate(0,y);region(c,img,r);c.restore();}
 function accents(c,t,titleVisible){c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle='#FBC47D';
  if(titleVisible){c.save();c.translate(745,322);c.rotate(Math.sin(t/390)*.075);c.lineWidth=19;for(const p of [[-26,-2,-12,-35],[-1,18,27,0]]){c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[2],p[3]);c.stroke();}c.restore();}
  c.restore();}
 function cleanDecor(c,source){
  // Blank neighboring pixels retain the same paper/card texture without editing files.
  const patch=(sx,sy,sw,sh,dx,dy,dw,dh)=>c.drawImage(source,sx/W*source.width,sy/H*source.height,sw/W*source.width,sh/H*source.height,dx,dy,dw,dh);
  patch(800,290,60,100,703,289,95,106);
 }
 function tile(c,entry,t,press,reduced){if(!entry)return;const r=entryRect,p=reduced?1:clamp((t-3950)/400);if(!p)return;c.save();c.globalAlpha=clamp(p*3);const cx=W/2,cy=r[1]+r[3]/2;let angle=0,scale=.94+.06*ease(p),dy=(1-ease(p))*35;if(press){const progress=clamp(press.elapsed/230);angle=-Math.sin(progress*Math.PI)*.035;scale*=1-Math.sin(progress*Math.PI)*.025;}c.translate(cx,cy+dy);c.rotate(angle);c.scale(scale,scale);c.drawImage(entry,-r[2]/2,-r[3]/2,r[2],r[3]);c.restore();}
 function draw(c,width,height,source,plate,elapsed,options={}){const reduced=!!options.reduced,t=reduced?END:Math.max(0,elapsed);c.clearRect(0,0,width,height);c.save();c.scale(width/W,height/H);c.drawImage(plate,0,0,W,H);
  if(t>=3900){c.drawImage(source,0,0,W,H);cleanDecor(c,source);c.drawImage(plate,0,1400/H*plate.height,plate.width,(H-1400)/H*plate.height,0,1400,W,H-1400);}
  else{
   
   const p=clamp((t-900)/3000),alpha=clamp(p*8),envelope=Math.sin(p*Math.PI),wave=Math.sin(p*Math.PI*8);
   if(p>0){sprite(c,source,dog,[473,1103],wave*2*envelope,-Math.abs(Math.sin(p*Math.PI*6))*8*envelope,Math.sin(p*Math.PI*6)*.019*envelope,alpha);
    sprite(c,source,cat,[198,1105],Math.sin(p*Math.PI*10)*3*envelope,Math.sin(p*Math.PI*10)*2*envelope,Math.sin(p*Math.PI*10)*.024*envelope,alpha);
    sprite(c,source,rabbit,[711,1145],Math.sin(p*Math.PI*6)*3*envelope,-Math.abs(wave)*7*envelope,Math.sin(p*Math.PI*6)*.026*envelope,alpha);
    if(p<.91){c.save();c.strokeStyle='#FBC47D';c.globalAlpha=envelope*.75;c.lineWidth=5;c.lineCap='round';for(let i=0;i<3;i++){const x=311+i*268,y=866-(i===1?94:0);c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y-14-wave*4);c.stroke();}c.restore();}
   }
  }
  // Move the complete brand group up 24 artwork pixels (about 11 phone pixels).
  c.drawImage(plate,0,0,plate.width,620/H*plate.height,0,0,W,620);
  c.save();c.translate(0,-24);
  enter(c,source,regions.title,t,0,700);enter(c,source,regions.slogan,t,310,650);
   const bp=clamp((t-900)/450);if(bp){c.save();const r=regions.bubble,cx=r[0]+r[2]/2,cy=r[1]+r[3]/2;const scale=.6+.4*ease(bp)+Math.sin(bp*Math.PI)*.10;c.globalAlpha=clamp(bp*3);c.translate(cx,cy);c.scale(scale,scale);c.translate(-cx,-cy);region(c,source,r);c.restore();}
  c.restore();
  if(t>700||reduced)accents(c,reduced?0:t,true);
  tile(c,options.entry,t,options.press,reduced);c.restore();
  return {ready:reduced||t>=READY,settled:reduced||t>=END,petProgress:clamp((t-900)/3000)};
 }
 return {W,H,READY,END,hitboxes,regions,entryRect,draw};
});
