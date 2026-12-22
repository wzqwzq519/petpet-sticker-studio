#!/usr/bin/env python3
"""从当前源码生成离线 HTML。只需要 Python 3 标准库。按原格式保留所有资源。"""
from pathlib import Path
import base64,html,json,re
base=Path(__file__).resolve().parent
web=base/'preview'
mp=base/'miniprogram'
out=Path(__file__).resolve().parent/'Petpet-离线体验版.html'
read=lambda f:f.read_text(encoding='utf-8')
escape=lambda x:html.escape(x,quote=False)
def single(s,old,new):
    assert s.count(old)==1,old
    return s.replace(old,new)

mime={'.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.wav':'audio/wav','.svg':'image/svg+xml'}
assets=['assets/cover.png','assets/entry-static.png','assets/cover-static.png','assets/photo-heading.png','assets/style-heading.png','cover-art/assets/cover-room.png','caption-font/rounded.woff']
assets.extend(f'{sample}-{style}/atlas.png' for sample in ['style','dog','bird','exotic'] for style in ['illustration','crayon','pixel','flat'])
assets.extend(str(f.relative_to(mp)) for f in sorted(mp.glob('sample-*/*')) if f.is_file() and f.suffix in {'.png','.jpg'})
files={k:mp/k for k in assets}
files.update({'ui/'+f.name:f for f in sorted((web/'ui').iterdir()) if f.suffix in mime})
assert len(assets)==28 and len(files)==35,files.keys()
data={k:[mime[f.suffix],base64.b64encode(f.read_bytes()).decode('ascii')] for k,f in files.items()}
def uri(k):
    return 'data:'+data[k][0]+';base64,'+data[k][1]

runtime="""const PetpetFiles=(()=>{
const files="""+json.dumps(data,separators=(',',':'))+""";
const urls=new Map();
function bytes(k){
  if (!Object.prototype.hasOwnProperty.call(files,k)) throw new Error('Missing embedded asset '+k);
  const b64=files[k][1];
  if (typeof Uint8Array.fromBase64==='function') return Uint8Array.fromBase64(b64);
  const str=atob(b64), arr=new Uint8Array(str.length);
  for(let i=0;i<str.length;++i) arr[i]=str.charCodeAt(i);
  return arr;
}
function src(k){
  if (!urls.has(k)) urls.set(k,URL.createObjectURL(new Blob([bytes(k)],{type:files[k][0]})));
  return urls.get(k);
}
return Object.freeze({bytes,src});
})();"""
def srcref(m):
    k=m.group(1).split('?')[0].replace('../miniprogram/','')
    if k=='ui/${id}.webp':
        return """src="${PetpetFiles.src('ui/'+id+'.webp')}\""""
    assert k in data,k
    return """src="${PetpetFiles.src('"""+k+"""')}\""""
def embed(m):
    name=m.group(1)
    js=read(web/name)
    js=re.sub(r'(?m)^//[#@]\s*sourceMappingURL=.+$','',js)
    if name=='cover-player.js':
        js,n=re.subn(r"load\('\.\./miniprogram/([^?']+)\?v=\d+'\)",r"load(PetpetFiles.src('\1'))",js)
        assert n==3
    if name=='app.js':
        js=single(js,"`../miniprogram/${R.atlasKey(style,sample)}/atlas.png`","PetpetFiles.src(R.atlasKey(style,sample)+'/atlas.png')")
        js=single(js,"'../miniprogram'+R.sampleInfo(sample).photo","PetpetFiles.src(R.sampleInfo(sample).photo.slice(1))")
        js=single(js,"fetch('../miniprogram/caption-font/rounded.woff').then(r=>{if(!r.ok)throw Error('Font unavailable');return r.arrayBuffer();})","Promise.resolve().then(()=>PetpetFiles.bytes('caption-font/rounded.woff').buffer)")
        js=single(js,"const response=await fetch('../miniprogram'+filePath);\n   if(!response.ok)continue;\n   const a=new Uint8Array(await file.arrayBuffer()),b=new Uint8Array(await response.arrayBuffer());","const a=new Uint8Array(await file.arrayBuffer()),b=PetpetFiles.bytes(filePath.slice(1));")
    if name in {'studio-ui.js','app.js'}:
        js,n=re.subn(r'src="((?:\.\./miniprogram/|ui/)[^"]+)"',srcref,js)
        assert n==({'app.js':3,'studio-ui.js':5}[name]),(name,n)
    assert not re.search(r'</script|fetch\(|\.\./miniprogram/|src="ui/',js,re.I),name
    return '<script>\n'+js+'\n</script>'

doc=read(web/'index.html')
doc=single(doc,'<link rel="stylesheet" href="style.css">','<style>\n'+read(web/'style.css')+'\n</style>')
doc=single(doc,'<title>Petpet · 宠物表情工坊</title>','<title>Petpet · 离线体验版</title>')
doc=re.sub(r'(src|href)="(ui/[^"]+)"',lambda m:m.group(1)+'="'+uri(m.group(2))+'"',doc)
doc,n=re.subn(r'<script src="([^"]+)"></script>',embed,doc)
assert n==15
doc=doc.replace('<script>','<script>\n'+runtime+'\n</script>\n<script>',1)
license_text='\n\n'.join(read(f) for f in (mp/'vendor/opentype-LICENSE.txt',mp/'caption-font/OFL.txt',web/'JSZip-LICENSE.md'))
doc=single(doc,'</body>','<aside id="licenses" hidden><pre>'+escape(license_text)+'</pre></aside>\n</body>')
assert '<script src=' not in doc and '<link rel="stylesheet"' not in doc and doc.count('<script>')==16
assert not re.search(r'src="(?:ui/|\.\./)|href="(?:ui/|\.\./)|fetch\(|\.\./miniprogram/',doc)
with out.open('x',encoding='utf-8',newline='\n') as output:
    output.write(doc)
embedded=json.loads(read(out).split('const files=',1)[1].split(';\n',1)[0])
for k,(kind,b64) in embedded.items():
    assert kind==mime[files[k].suffix] and base64.b64decode(b64,validate=True)==files[k].read_bytes(),k
print('Verified',len(embedded),'binary assets,',n,'application scripts and 3 licenses.',out,out.stat().st_size,'bytes')
