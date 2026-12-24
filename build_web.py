#!/usr/bin/env python3
"""从网页源码和共享素材生成可在静态网站上部署的 dist 文件夹。"""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile

root = Path(__file__).resolve().parent
target = root / 'dist'
web = root / 'preview'
mini = root / 'miniprogram'
sources = [
    'assets/cover.png', 'assets/cover-static.png', 'assets/entry-static.png',
    'assets/petpet-mark.png',
    'cover-art/assets/cover-room.png', 'caption-font/rounded.woff', 'caption-font/OFL.txt',
    'vendor/opentype.js', 'vendor/opentype-LICENSE.txt'
]
sources.extend('utils/' + name + '.js' for name in [
    'caption-type', 'cover-motion', 'studio', 'pet-atlas', 'atlas-data',
    'exotic-atlas-data', 'dog-atlas-data', 'bird-atlas-data'
])
sources.extend(f'{pet}-{style}/atlas.png' for pet in ['style', 'dog', 'bird', 'exotic']
               for style in ['illustration', 'pixel', 'crayon', 'flat'])
sources.extend(str(p.relative_to(mini)) for p in sorted(mini.glob('sample-*/*'))
               if p.suffix in {'.jpg', '.png'})
files = [p for p in web.rglob('*') if p.is_file() and p.suffix in
         {'.html', '.js', '.css', '.md', '.svg', '.wav', '.webp'} and not p.name.startswith('.')]
if target.exists():
    raise SystemExit('dist 已存在。请先将该文件夹改名或移走，再运行此脚本。')
for filename in sources:
    if not (mini / filename).is_file():
        raise FileNotFoundError(filename)
target.mkdir()
for src in files:
    dest = target / src.relative_to(web)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if src.suffix in {'.html', '.js', '.css'}:
        dest.write_bytes(src.read_bytes().replace(b'../miniprogram', b'./miniprogram'))
    else:
        copyfile(src, dest)
for filename in sources:
    dest = target / 'miniprogram' / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    copyfile(mini / filename, dest)
# Use fresh UI assets even if the in-app browser cached the previous version.
index = target / "index.html"
markup = index.read_text(encoding="utf-8")
for asset in ("style.css", "studio-ui.js"):
    version = sha256((target / asset).read_bytes()).hexdigest()[:12]
    markup = markup.replace(f'"{asset}"', f'"{asset}?v={version}"')
index.write_text(markup, encoding="utf-8")
print('静态网页已生成', target)
