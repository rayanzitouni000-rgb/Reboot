import os, json, base64

root = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(root, 'src')
files = sorted(f for f in os.listdir(src) if f.endswith('.js'))
code = '\n'.join(open(os.path.join(src, f)).read() for f in files)
code = code.replace("if (typeof module !== 'undefined') module.exports = { generateLevel, TILE, LH, WORLD_ABIL };", "")

# Fontsource fonts (SIL OFL 1.1), embedded so the game works offline from one file
FONTS = [
    ('Orbitron', 700, 'orbitron-latin-700-normal.woff2'),
    ('Orbitron', 900, 'orbitron-latin-900-normal.woff2'),
    ('Rajdhani', 600, 'rajdhani-latin-600-normal.woff2'),
    ('Rajdhani', 700, 'rajdhani-latin-700-normal.woff2'),
    ('Share Tech Mono', 400, 'share-tech-mono-latin-400-normal.woff2'),
]
css = ''
for fam, wt, fn in FONTS:
    b64 = base64.b64encode(open(os.path.join(root, 'fonts', fn), 'rb').read()).decode()
    css += "@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (fam, wt, b64)

# Japanese radio voice clips (voice/clips/<key>.mp3), embedded as data URIs
vdir = os.path.join(root, 'voice', 'clips'); voice = {}
if os.path.isdir(vdir):
    for fn in sorted(os.listdir(vdir)):
        if fn.endswith('.mp3'): voice[fn[:-4]] = 'data:audio/mpeg;base64,' + base64.b64encode(open(os.path.join(vdir, fn), 'rb').read()).decode()
code = 'window.REBOOT_VOICE = ' + json.dumps(voice) + ';\n' + code

tpl = open(os.path.join(root, 'index_template.html')).read()
for name, cfg in [('demo', {'full': False, 'buyUrl': 'https://gamesffun.itch.io/reboot'}), ('full', {'full': True, 'buyUrl': 'https://gamesffun.itch.io/reboot'})]:
    out = os.path.join(root, 'build', name)
    os.makedirs(out, exist_ok=True)
    html = tpl.replace('__FONTS__', css).replace('__CONFIG__', json.dumps(cfg)).replace('__CODE__', code)
    open(os.path.join(out, 'index.html'), 'w').write(html)
print('built', len(code))
