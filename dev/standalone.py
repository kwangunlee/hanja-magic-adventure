"""Run python3 dev/standalone.py /path/to/demo.html to make the isolated preview."""
import base64
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]


def data(name, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode((root / name).read_bytes()).decode()


def script(match):
    code = (root / match[1]).read_text()
    code = code.replace('images/bridge.png', bridge).replace('</script>', r'<\/script>')
    for path in ('images/pond.webp', 'images/mates.webp', 'images/habitats.webp', 'images/home-biomes.webp',
                 'images/parcel.webp', 'images/arrival.webp', 'images/bakery.webp', 'images/bench.webp', 'images/hearth.webp'):
        if path in code:
            code = code.replace(path, data(path, 'image/webp'))
    for key in ['hanja-gfx', 'hanja-menu']:
        code = code.replace(key, 'preview-95-' + key)
    return '<script>\n' + code + '\n</script>'


html = (root / 'index.html').read_text()
bridge = data('images/bridge.png', 'image/png')
css = (root / 'adventure.css').read_text().replace('url(images/stream.png)', 'var(--stream)')
# Multi-megabyte values exceed browser limits for CSS custom properties.
stream = base64.b64encode((root / 'images/stream.png').read_bytes()).decode()
html = html.replace('</head>', """<script>
(() => {
  const bytes = Uint8Array.from(atob('""" + stream + """'), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], {type:'image/png'}));
  document.documentElement.style.setProperty('--stream','url(' + url + ')');
})();
</script></head>""")
for path, mime in [('lib/jua.woff2', 'font/woff2'), ('lib/hanja.woff', 'font/woff'), ('lib/mountain.woff','font/woff'), ('lib/idiom.woff','font/woff')]:
    css = css.replace(path, data(path, mime))
html = re.sub('<link rel="preload" [^>]*>', '', html)
html = html.replace('<link rel="stylesheet" href="adventure.css">', '<style>' + css + '</style>')
html = html.replace('</head>', '<script>window.ADVENTURE_PREVIEW=true;window.HANJA_STROKES=' +
                    (root / 'chars.json').read_text() + ';</script></head>')
html = re.sub('<script src="([^"]+)"></script>', script, html)
notices = [f.read_text() for f in sorted((root / 'lib').glob('*LICENSE*'))]
html = html.replace('</body>', '<script type="text/plain" id="licenses">' + '\n'.join(notices) + '</script></body>')
Path(sys.argv[1]).write_text(html)
