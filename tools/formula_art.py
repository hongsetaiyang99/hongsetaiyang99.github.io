"""Refresh the optional vector cache for trusted, reviewed display equations.
Requires pdfLaTeX and PyMuPDF locally. CI retains native MathML for new equations.
"""
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import re
import subprocess
import fitz

root = Path(__file__).resolve().parents[1]
art = root / 'assets' / 'art'
art.mkdir(exist_ok=True)

def export(tex):
    name = 'display-' + sha256(tex.encode()).hexdigest()[:16]
    source = r'''\documentclass{article}
\pagestyle{empty}
\begin{document}
\[''' + tex + r'''\]
\end{document}
'''
    with TemporaryDirectory() as work:
        (Path(work)/'equation.tex').write_text(source)
        subprocess.run(['pdflatex','-no-shell-escape','-halt-on-error','-interaction=batchmode','equation.tex'], cwd=work,check=True)
        with fitz.open(Path(work)/'equation.pdf') as pdf:
            page=pdf[0]
            box=fitz.Rect()
            for kind, bounds in page.get_bboxlog():
                box |= fitz.Rect(bounds)
            page.set_cropbox(box + (-0.5,-0.5,0.5,0.5))
            svg=page.get_svg_image(text_as_path=True)
    svg=re.sub(' data-text="[^"]*"', '', svg).replace('clip_',name+'_clip_').replace('font_',name+'_').replace('#000000','currentColor')
    svg=svg.replace('<svg ', '<svg aria-hidden="true" fill="currentColor" ')
    # Preserve the em scale across displays, including different fraction heights.
    svg=re.sub(r'width="([.\d]+)" height="[.\d]+"',lambda m:f'style="width:{float(m[1])*72.27/720:.4f}em"',svg,count=1)
    (art/(name+'.svg')).write_text(svg)

for path in [root/'content'/'notices.html', *(root/'content'/'journal').glob('*.html')]:
    for expr in re.findall(r'\\\[(.*?)\\\]',path.read_text(),re.S):
        export(expr.strip())
