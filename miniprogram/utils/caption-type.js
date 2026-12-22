/* The same bundled glyph outlines are used in native Canvas, preview and PNGs. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('../vendor/opentype'));else root.PetCaptionType=factory(root.opentype);})(typeof globalThis!=='undefined'?globalThis:this,function(opentype){
 let face=null;
 function load(bytes){face=opentype.parse(bytes);return true;}
 function advance(c,ch,size){return face.charToGlyphIndex(ch)?face.getAdvanceWidth(ch,size):c.measureText(ch).width;}
 function measure(c,text,size){return Array.from(text).reduce((w,ch)=>w+advance(c,ch,size),0);}
 function path(c,commands){c.beginPath();for(const p of commands){if(p.type==='M')c.moveTo(p.x,p.y);else if(p.type==='L')c.lineTo(p.x,p.y);else if(p.type==='Q')c.quadraticCurveTo(p.x1,p.y1,p.x,p.y);else if(p.type==='C')c.bezierCurveTo(p.x1,p.y1,p.x2,p.y2,p.x,p.y);else if(p.type==='Z')c.closePath();}}
 function draw(c,text,size,y,color,outline){let x=-measure(c,text,size)/2;const commands=[],fallback=[];for(const ch of Array.from(text)){if(face.charToGlyphIndex(ch))commands.push(...face.getPath(ch,x,y+size*.36,size).commands);else fallback.push([ch,x]);x+=advance(c,ch,size);}path(c,commands);c.lineJoin='round';c.lineCap='round';if(outline){c.strokeStyle='#FFFFFF';c.lineWidth=8;c.stroke();}c.fillStyle=color;c.fill();c.strokeStyle=color;c.lineWidth=size*.025;c.stroke();c.textAlign='left';c.textBaseline='alphabetic';for(const [ch,dx] of fallback){if(outline){c.strokeStyle='#FFFFFF';c.lineWidth=7;c.strokeText(ch,dx,y+size*.36);}c.fillText(ch,dx,y+size*.36);}}
 return {load,ready:()=>!!face,measure,draw};
});
