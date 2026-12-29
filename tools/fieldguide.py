"""Build the two journal editions from paired text, numeric tables and original artwork."""
from pathlib import Path
from html import escape
from zipfile import ZipFile
import json
import math
import shutil

HERE = Path(__file__).parent
TITLE = 'Hades’ Star 玩家指南'
BY = '普通的玩家 · 2026 年 7 月 17 日'
INTRO = '每天缺氢，先把哪几颗星球的中继调低？进了暗红，运输舰该什么时候出门？'
COPY = {
    TITLE: 'A Player’s Guide to Hades’ Star',
    '/ '+TITLE: '/ A Player’s Guide to Hades’ Star',
    TITLE+' · 红色太阳 | Hades’ Star': 'A Player’s Guide to Hades’ Star · Sol Ruber',
    INTRO: 'Short on hydrogen? Which relays would you turn down first? And when is it safe to send transports into a Dark Red Star?',
    BY: '普通的玩家 · July 17, 2026',
    '普通的玩家': '普通的玩家',
}

def entry():
    return f'''<article class="journal-entry"><p class="event-date">{BY}</p>
<h2><a href="handbook.html">{TITLE}</a></h2><p>{INTRO}</p>
<a class="underlink" href="handbook.html">阅读全文</a></article>'''

def assets(out):
    dest = out/'assets'/'guide'
    dest.mkdir(exist_ok=True)
    for name in ('handbook.css','handbook.js'):
        shutil.copyfile(HERE/name,(out if name.endswith('.css') else dest)/name)
    with ZipFile(HERE/'guide-art.zip') as archive:
        for name in archive.namelist():
            if Path(name).name != name or Path(name).suffix not in {'.png','.webp','.jpeg'}:
                raise ValueError(name)
            (dest/name).write_bytes(archive.read(name))

def scans(en):
    # Axial hex coordinates, starting with the home sector south of the star.
    steps = [(0,1),(-1,2),(-2,2),(-2,1),(-2,0),(-1,-1),(0,-2),(1,-2),(2,-2),(1,1),(2,0),(0,2)]
    cells = {(q,r) for q in range(-3,4) for r in range(-3,4) if abs(q+r)<=3}
    known = {(0,0),steps[0]}
    parts = ['<div class="fg-maps">']
    for i,(u,v) in enumerate(steps):
        assert (u,v) in known
        added = {(q,r) for q,r in cells-known if max(abs(q-u),abs(r-v),abs(q+r-u-v))==1}
        n = len(known|added)
        label = f'Step {i+1}, {n} sectors' if en else f'第 {i+1} 步，已开 {n} 个星区'
        parts.append(f'<div><b>{i+1:02}</b><svg viewBox="-70 -70 140 140" role="img" aria-label="{label}">')
        for q,r in sorted(cells):
            cell = (q,r)
            x,y = q*16.5, math.sqrt(3)*11*(r+q/2)
            color = '#57e5ac' if cell in added else '#31b8ed' if cell in known else '#14233a'
            parts.append(f'<g transform="translate({x} {y:.3f})"><path d="M11 0 5.5 9.526H-5.5L-11 0 -5.5 -9.526H5.5Z" stroke="#536886" stroke-width=".55" fill="{color}"/>')
            if cell==(0,0) or cell in steps[:i+1]:
                dot = '#ffde5e' if cell==(0,0) else '#50ff9e' if cell==(u,v) else '#1846a1'
                parts.append(f'<circle r="3.4" fill="{dot}" stroke="#08496e" stroke-width=".65"/>')
            parts.append('</g>')
        known.update(added)
        parts.append(f'</svg><small>+{len(added)}　{n}/37</small></div>')
    assert known == cells
    return ''.join(parts)+'</div>'

def article(en=False):
    data = json.loads((HERE/'guide-data.json').read_text())
    catalog = json.loads((HERE/'skill-vectors.json').read_text())['modules']
    vectors = {k:v for group in catalog.values() for k,v in group.items()}
    sections, parts = [], []
    append = parts.append
    def pick(pair):
        return pair.split('|')[int(en)] if '|' in pair else pair
    def photo(names, caption):
        files=names.split(',')
        append(f'<figure class="fg-photos"><div style="--pics:{min(3,len(files))}">')
        for name in files:
            file=name if '.' in name else name+'.png'
            url='assets/guide/'+file
            w,h=data['sizes'][file]
            append(f'<a href="{url}" target="_blank" rel="noopener"><img width="{w}" height="{h}" loading="lazy" src="{url}" alt="{escape(caption)}"></a>')
        append(f'</div><figcaption>{caption}</figcaption></figure>')
    def table(line):
        ids,labels=line.split(' ',1)
        cols=[data['stats'][k] for k in ids.split(',')]
        header=pick(labels).split('/')
        assert len(header)==len(cols)+1 and len(set(map(len,cols)))==1, header
        append('<div class="fg-table" tabindex="0"><table><thead><tr>')
        append(''.join(f'<th scope="col">{v}</th>' for v in header)+'</tr></thead><tbody>')
        for i,row in enumerate(zip(*cols),1):
            append(f'<tr><th scope="row">{i}</th>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>')
        append('</tbody></table></div>')
    notes=iter(data['modules'])
    for line in (HERE/'handbook.txt').read_text().splitlines():
        if not line: continue
        tag,_,raw=line.partition(' ')
        text=pick(raw)
        if tag=='#':
            if sections: append('</section>')
            key,title=text.split(' ',1)
            sections.append((key,title))
            append(f'<section id="{key}"><h2><span>{len(sections):02}</span>{title}</h2>')
        elif tag=='##': append(f'<h3>{text}</h3>')
        elif tag=='@':
            files,caption=raw.split(' ',1)
            caption=pick(caption)
            photo(files,caption)
        elif tag=='=': table(raw)
        elif tag=='~': append(scans(en))
        elif tag=='>': append(f'<aside class="fg-note">{text}</aside>')
        elif tag=='+': append(f'<details><summary>{text}</summary>')
        elif tag=='-': append('</details>')
        elif tag=='%':
            color,key,title=text.split(' ',2)
            append(f'<h3 id="{key}" class="fg-type" style="--type:#{color}">{title}</h3>')
        elif tag=='*':
            name,zh,level,unlock,*counts=next(notes)
            w,h,path=vectors[name]
            label=name if en else zh
            meta=f'Starts at Lv. {level}　·　Artifact Lv. {unlock}' if en else f'初始等级 {level}　·　解锁神器等级 {unlock}'
            if counts:
                count=counts[0].replace('.',',')
                meta+='　·　'+(count+' blueprints' if en else count+' 张蓝图')
            body,advice=text.split(' / ')
            append(f'''<div class="fg-mod"><div class="fg-mod-title"><svg aria-hidden="true" viewBox="0 0 {w} {h}"><path fill="#{color}" fill-rule="evenodd" d="{path}"/></svg><div><h4>{label}</h4><small>{meta}</small></div></div><p>{body}</p><strong>{advice}</strong></div>''')
        elif tag=='p': append(f'<p>{text}</p>')
        else: raise ValueError(line)
    assert not list(notes)
    append('</section>')
    links=''.join(f'<a href="#{k}"><span>{i:02}</span>{title}</a>' for i,(k,title) in enumerate(sections,1))
    toc=pick('本文目录|Contents')
    return f'''<div class="wrap fg-layout">
<nav class="fg-toc" aria-label="{toc}"><button type="button" aria-controls="fg-links" aria-expanded="false">{toc}<span></span></button><div id="fg-links">{links}</div></nav>
<article class="fg-body">{''.join(parts)}</article></div>'''
