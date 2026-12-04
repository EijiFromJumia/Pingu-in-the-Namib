"""Sources SVG des images du jeu. Rendu en PNG par tools/render_assets.py.
Vue de dessus, 128×128 (glaçon et KPS-Bot : 80×80), fond transparent."""

INK = '#1b120d'
TEAL, TEAL_D, TEAL_L = '#2a8a93', '#1d636a', '#5fc3cb'
KHAKI, KHAKI_D = '#dcbf83', '#a98a4f'


def svg(body, defs='', size=128):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">'
            f'<defs>{defs}</defs>{body}</svg>')


def shadow(cx=64, cy=114, rx=36, ry=8, o=.28):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#000" opacity="{o}"/>'


def noise(id_, freq, octaves, seed, slope, intercept=0, color='0 0 0'):
    """Bruit raccordable (stitchTiles) teinté, utilisable comme calque alpha."""
    r, g, b = color.split()
    return (f'<filter id="{id_}" x="0" y="0" width="100%" height="100%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="{octaves}" seed="{seed}" stitchTiles="stitch"/>'
            f'<feColorMatrix type="matrix" values="0 0 0 0 {r}  0 0 0 0 {g}  0 0 0 0 {b}  0 0 0 {slope} {intercept}"/>'
            f'</filter>')


def waves(ys, amp, period, color, width, op):
    """Rides de sable périodiques : raccord parfait gauche/droite."""
    out = ''
    for y in ys:
        d = f'M0 {y}'
        for i in range(1, 17):
            x = i * 8
            import math
            d += f' L{x} {y + amp * math.sin(2 * math.pi * x / period):.2f}'
        out += f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" opacity="{op}"/>'
    return out


# ---------------------------------------------------------------- Pingu

HELMET_DEFS = (
    f'<radialGradient id="hel" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f3dfae"/><stop offset="1" stop-color="{KHAKI_D}"/></radialGradient>'
    '<radialGradient id="body" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#3a4d63"/><stop offset=".6" stop-color="#1f2b3a"/><stop offset="1" stop-color="#121a24"/></radialGradient>'
    '<radialGradient id="belly" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e5dccb"/></radialGradient>'
    '<linearGradient id="beak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc04d"/><stop offset="1" stop-color="#e8821e"/></linearGradient>'
)


def helmet(cx=64, cy=36, back=False):
    band = f'<path d="M{cx-27} {cy+4} Q{cx} {cy+14} {cx+27} {cy+4} L{cx+27} {cy+10} Q{cx} {cy+20} {cx-27} {cy+10} Z" fill="{TEAL}"/>'
    return (f'<ellipse cx="{cx}" cy="{cy+8}" rx="40" ry="13" fill="{KHAKI_D}" stroke="{INK}" stroke-width="3"/>'
            f'<ellipse cx="{cx}" cy="{cy+6}" rx="38" ry="11" fill="{KHAKI}"/>'
            f'<path d="M{cx-27} {cy+8} C{cx-28} {cy-22} {cx+28} {cy-22} {cx+27} {cy+8} Q{cx} {cy+16} {cx-27} {cy+8} Z" fill="url(#hel)" stroke="{INK}" stroke-width="3"/>'
            + band +
            f'<ellipse cx="{cx-9}" cy="{cy-9}" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-20 {cx-9} {cy-9})"/>'
            + (f'<circle cx="{cx}" cy="{cy-14}" r="3.5" fill="{KHAKI_D}" stroke="{INK}" stroke-width="2"/>' if not back else ''))


def feet(y=108):
    return (f'<ellipse cx="49" cy="{y}" rx="11" ry="6" fill="#f39a2b" stroke="{INK}" stroke-width="3"/>'
            f'<ellipse cx="79" cy="{y}" rx="11" ry="6" fill="#f39a2b" stroke="{INK}" stroke-width="3"/>')


def pingu_bas():
    b = shadow(64, 112, 36, 9)
    b += feet()
    b += f'<ellipse cx="25" cy="78" rx="10" ry="21" fill="#1a2430" stroke="{INK}" stroke-width="3" transform="rotate(18 25 78)"/>'
    b += f'<ellipse cx="103" cy="78" rx="10" ry="21" fill="#1a2430" stroke="{INK}" stroke-width="3" transform="rotate(-18 103 78)"/>'
    b += f'<ellipse cx="64" cy="72" rx="37" ry="38" fill="url(#body)" stroke="{INK}" stroke-width="3"/>'
    b += '<path d="M40 70 C40 48 88 48 88 70 C92 96 80 106 64 106 C48 106 36 96 40 70 Z" fill="url(#belly)"/>'
    # yeux
    for x in (51, 77):
        b += f'<ellipse cx="{x}" cy="62" rx="8" ry="9" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
        b += f'<ellipse cx="{x+1}" cy="64" rx="4.5" ry="5.5" fill="{INK}"/><circle cx="{x+3}" cy="61" r="2" fill="#fff"/>'
    b += '<ellipse cx="43" cy="75" rx="6" ry="3.5" fill="#ff8a8a" opacity=".55"/><ellipse cx="85" cy="75" rx="6" ry="3.5" fill="#ff8a8a" opacity=".55"/>'
    b += f'<path d="M55 72 Q64 66 73 72 L64 84 Z" fill="url(#beak)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    b += helmet(64, 34)
    # goutte de sueur
    b += f'<path d="M103 44 C99 52 98 56 103 58 C108 56 107 52 103 44 Z" fill="#8ee6ff" stroke="#2b7fa0" stroke-width="1.5"/>'
    return svg(b, HELMET_DEFS)


def pingu_haut():
    b = shadow(64, 112, 36, 9)
    b += feet(110)
    b += f'<ellipse cx="25" cy="76" rx="10" ry="21" fill="#1a2430" stroke="{INK}" stroke-width="3" transform="rotate(18 25 76)"/>'
    b += f'<ellipse cx="103" cy="76" rx="10" ry="21" fill="#1a2430" stroke="{INK}" stroke-width="3" transform="rotate(-18 103 76)"/>'
    b += f'<path d="M56 100 L64 114 L72 100 Z" fill="#1a2430" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<ellipse cx="64" cy="72" rx="37" ry="38" fill="url(#body)" stroke="{INK}" stroke-width="3"/>'
    # sac à dos d'expédition
    b += f'<path d="M45 56 L45 96 M83 56 L83 96" stroke="{KHAKI_D}" stroke-width="5"/>'
    b += f'<rect x="44" y="64" width="40" height="34" rx="9" fill="{TEAL}" stroke="{INK}" stroke-width="3"/>'
    b += f'<rect x="50" y="70" width="28" height="12" rx="4" fill="{TEAL_D}"/>'
    b += f'<rect x="50" y="86" width="28" height="7" rx="3" fill="{TEAL_L}" opacity=".7"/>'
    b += f'<rect x="84" y="70" width="10" height="20" rx="4" fill="#b7c2c9" stroke="{INK}" stroke-width="2.5"/>'  # gourde
    b += helmet(64, 34, back=True)
    return svg(b, HELMET_DEFS)


def pingu_droite():
    b = shadow(62, 112, 34, 9)
    b += f'<ellipse cx="72" cy="108" rx="13" ry="6" fill="#f39a2b" stroke="{INK}" stroke-width="3"/>'
    b += f'<ellipse cx="54" cy="110" rx="11" ry="5.5" fill="#e0861e" stroke="{INK}" stroke-width="3"/>'
    b += f'<ellipse cx="60" cy="72" rx="33" ry="38" fill="url(#body)" stroke="{INK}" stroke-width="3"/>'
    b += '<path d="M70 46 C92 52 94 84 86 98 C80 106 70 106 66 100 C74 84 74 62 70 46 Z" fill="url(#belly)"/>'
    b += f'<path d="M36 60 C24 74 28 94 42 100 C46 88 46 72 36 60 Z" fill="#162029" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<ellipse cx="78" cy="60" rx="7" ry="8.5" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
    b += f'<ellipse cx="80" cy="62" rx="4" ry="5" fill="{INK}"/><circle cx="81.5" cy="59.5" r="1.8" fill="#fff"/>'
    b += '<ellipse cx="80" cy="74" rx="5" ry="3" fill="#ff8a8a" opacity=".55"/>'
    b += f'<path d="M86 66 L106 72 L86 78 Z" fill="url(#beak)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    b += helmet(60, 34)
    return svg(b, HELMET_DEFS)


def pingu_gauche():
    s = pingu_droite()
    inner = s[s.index('</defs>') + 7:s.rindex('</svg>')]
    return svg(f'<g transform="translate(128 0) scale(-1 1)">{inner}</g>', HELMET_DEFS)


def pingu_glisse():
    """À plat ventre sur la dune, vu de dessus, tête vers le bas, ailes écartées."""
    b = shadow(64, 66, 40, 50, .2)
    for i, x in enumerate((36, 50, 78, 92)):  # traînées de sable soulevé
        b += f'<path d="M{x} 2 Q{x + (5 if i % 2 else -5)} 12 {x} 22" stroke="#fff3d8" stroke-width="4" stroke-linecap="round" opacity=".75" fill="none"/>'
    b += f'<ellipse cx="52" cy="20" rx="8" ry="10" fill="#f39a2b" stroke="{INK}" stroke-width="3" transform="rotate(20 52 20)"/>'
    b += f'<ellipse cx="76" cy="20" rx="8" ry="10" fill="#f39a2b" stroke="{INK}" stroke-width="3" transform="rotate(-20 76 20)"/>'
    b += f'<path d="M36 58 C16 56 4 66 4 74 C16 78 30 74 38 70 Z" fill="#1a2430" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<path d="M92 58 C112 56 124 66 124 74 C112 78 98 74 90 70 Z" fill="#1a2430" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<ellipse cx="64" cy="58" rx="30" ry="36" fill="url(#body)" stroke="{INK}" stroke-width="3"/>'
    b += f'<rect x="49" y="36" width="30" height="26" rx="8" fill="{TEAL}" stroke="{INK}" stroke-width="3"/>'
    b += f'<rect x="54" y="41" width="20" height="8" rx="3" fill="{TEAL_D}"/>'
    b += f'<rect x="54" y="52" width="20" height="5" rx="2" fill="{TEAL_L}" opacity=".7"/>'
    # tête (vue du dessus : le casque) et le bec qui dépasse vers l'avant
    b += f'<path d="M58 112 L64 124 L70 112 Z" fill="url(#beak)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    b += f'<circle cx="64" cy="96" r="21" fill="#1a2430" stroke="{INK}" stroke-width="3"/>'
    b += f'<circle cx="64" cy="96" r="25" fill="{KHAKI}" stroke="{INK}" stroke-width="3"/>'
    b += f'<circle cx="64" cy="96" r="17" fill="url(#hel)" stroke="{INK}" stroke-width="2.5"/>'
    b += f'<circle cx="64" cy="96" r="17" fill="none" stroke="{TEAL}" stroke-width="4" opacity=".9"/>'
    b += f'<circle cx="64" cy="96" r="3.5" fill="{KHAKI_D}" stroke="{INK}" stroke-width="2"/>'
    b += '<ellipse cx="58" cy="90" rx="6" ry="3.5" fill="#fff" opacity=".45" transform="rotate(-30 58 90)"/>'
    return svg(b, HELMET_DEFS)


# ---------------------------------------------------------------- Terrain (raccordable)

def sable():
    d = noise('n1', '.045', 3, 4, 1.4, -.55, '.45 .22 .05') + noise('n2', '.9', 1, 9, 2.2, -1.25, '1 .95 .85')
    b = '<rect width="128" height="128" fill="#e6bb7e"/>'
    b += '<rect width="128" height="128" filter="url(#n1)" opacity=".55"/>'
    b += waves((20, 58, 98), 3.2, 64, '#fbe3b6', 2.2, .55)
    b += waves((23, 61, 101), 3.2, 64, '#b9824a', 1.6, .28)
    b += '<rect width="128" height="128" filter="url(#n2)" opacity=".5"/>'
    return svg(b, d)


def dune():
    d = noise('n1', '.03 .06', 3, 2, 1.6, -.6, '.5 .2 .02') + noise('n2', '.9', 1, 5, 2.2, -1.3, '1 .9 .75')
    b = '<rect width="128" height="128" fill="#dc9550"/>'
    b += '<rect width="128" height="128" filter="url(#n1)" opacity=".6"/>'
    b += waves((10, 42, 74, 106), 5, 128, '#f6c98b', 4, .7)
    b += waves((15, 47, 79, 111), 5, 128, '#a85d26', 3, .45)
    b += '<rect width="128" height="128" filter="url(#n2)" opacity=".45"/>'
    return svg(b, d)


def roche():
    d = ('<filter id="rel" x="0" y="0" width="100%" height="100%">'
         '<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="11" stitchTiles="stitch" result="t"/>'
         '<feDiffuseLighting in="t" surfaceScale="5" lighting-color="#ffe6cc" result="l"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>'
         '<feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0"/></filter>')
    b = '<rect width="128" height="128" fill="#7a4a33" filter="url(#rel)"/>'
    for path in ('M20 30 L34 40 L30 56', 'M80 18 L92 34 L112 38', 'M60 80 L74 92 L70 108 M74 92 L92 96', 'M14 96 L26 104'):
        b += f'<path d="{path}" stroke="#2b160c" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>'
        b += f'<path d="{path}" stroke="#c48a66" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".35" transform="translate(1 1.5)"/>'
    return svg(b, d)


def crevasse():
    d = (noise('n1', '.02 .08', 3, 7, 1.8, -.7, '.2 .1 .06') +
         '<radialGradient id="glow" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#2a140b"/></radialGradient>')
    b = '<rect width="128" height="128" fill="#140906"/>'
    b += '<rect width="128" height="128" filter="url(#n1)" opacity=".9"/>'
    b += waves((30, 70, 104), 4, 128, '#3b1f12', 6, .55)
    b += waves((36, 76, 110), 4, 128, '#000', 5, .45)
    # petites braises de roche qui tombent dans le vide
    for x, y, r in ((24, 50, 1.6), (90, 20, 1.2), (70, 92, 1.4), (110, 64, 1)):
        b += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#7a4a33" opacity=".6"/>'
    return svg(b, d)


# ---------------------------------------------------------------- Objets

WOOD = ('<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79a55"/><stop offset="1" stop-color="#a8692c"/></linearGradient>'
        '<linearGradient id="woodv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d79a55"/><stop offset="1" stop-color="#a8692c"/></linearGradient>')


def caisse():
    d = WOOD + noise('grain', '.02 .35', 2, 3, 1.5, -.5, '.3 .15 .05')
    b = shadow(66, 116, 54, 9)
    b += f'<rect x="8" y="8" width="112" height="106" rx="8" fill="url(#wood)" stroke="{INK}" stroke-width="4"/>'
    b += '<rect x="8" y="8" width="112" height="106" rx="8" filter="url(#grain)" opacity=".35"/>'
    for y in (40, 74):
        b += f'<line x1="12" y1="{y}" x2="116" y2="{y}" stroke="#6e3f17" stroke-width="3"/>'
    b += f'<rect x="8" y="8" width="112" height="106" rx="8" fill="none" stroke="#6e3f17" stroke-width="11" opacity=".9"/>'
    b += f'<rect x="8" y="8" width="112" height="106" rx="8" fill="none" stroke="{INK}" stroke-width="4"/>'
    for x, y in ((16, 16), (112, 16), (16, 106), (112, 106)):
        b += f'<circle cx="{x}" cy="{y}" r="3.5" fill="#cfd6db" stroke="{INK}" stroke-width="1.5"/>'
    # pochoir goutte d'eau
    b += '<path d="M64 34 C52 54 46 62 46 72 A18 18 0 0 0 82 72 C82 62 76 54 64 34 Z" fill="#2f9fd6" stroke="#0f4c6e" stroke-width="3"/>'
    b += '<path d="M56 70 A9 9 0 0 0 62 82" stroke="#bfeaff" stroke-width="4" fill="none" stroke-linecap="round"/>'
    b += '<rect x="20" y="96" width="88" height="10" rx="3" fill="#2f9fd6" opacity=".85"/>'
    b += '<rect x="20" y="96" width="30" height="10" rx="3" fill="#fff" opacity=".35"/>'
    return svg(b, d)


def rocher():
    d = ('<radialGradient id="boul" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#c3ab92"/><stop offset=".55" stop-color="#7d6553"/><stop offset="1" stop-color="#4a372b"/></radialGradient>'
         '<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6ecef"/><stop offset="1" stop-color="#6d7a82"/></linearGradient>')
    b = shadow(64, 112, 50, 11)
    b += f'<path d="M14 78 C8 46 30 16 62 14 C96 12 120 40 116 74 C114 100 90 112 62 112 C36 112 18 102 14 78 Z" fill="url(#boul)" stroke="{INK}" stroke-width="4"/>'
    b += '<path d="M30 40 C40 26 58 22 70 24" stroke="#e2d2c0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>'
    b += '<path d="M78 60 L90 72 L86 90 M50 84 L60 94" stroke="#3a2a20" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'
    # ancrage : plaque, pitons et chaîne
    b += f'<rect x="44" y="50" width="40" height="28" rx="6" fill="url(#steel)" stroke="{INK}" stroke-width="3"/>'
    for x in (51, 77):
        b += f'<circle cx="{x}" cy="57" r="3.5" fill="#55626a" stroke="{INK}" stroke-width="1.5"/><path d="M{x-2} 57 L{x+2} 57" stroke="#cfd6db" stroke-width="1.2"/>'
    b += f'<circle cx="64" cy="70" r="9" fill="none" stroke="{INK}" stroke-width="6"/><circle cx="64" cy="70" r="9" fill="none" stroke="#d8a23a" stroke-width="3.5"/>'
    for i, (x, y) in enumerate(((64, 86), (60, 98), (66, 108))):
        b += f'<ellipse cx="{x}" cy="{y}" rx="{4 if i % 2 else 6}" ry="{6 if i % 2 else 4}" fill="none" stroke="{INK}" stroke-width="5"/>'
        b += f'<ellipse cx="{x}" cy="{y}" rx="{4 if i % 2 else 6}" ry="{6 if i % 2 else 4}" fill="none" stroke="#b9c4ca" stroke-width="2.5"/>'
    return svg(b, d)


def epave():
    """Segment de coque échouée, raccord gauche/droite (repeat-x)."""
    d = noise('grain', '.01 .3', 2, 6, 1.6, -.55, '.15 .08 .03')
    b = '<rect width="128" height="128" fill="#7b4f33"/>'
    cols = ('#8a5a3c', '#7a4c31', '#93623f', '#6f4429', '#865638', '#7d5034')
    for i, c in enumerate(cols):
        y = 14 + i * 17
        b += f'<rect x="0" y="{y}" width="128" height="16" fill="{c}"/>'
        b += f'<line x1="0" y1="{y}" x2="128" y2="{y}" stroke="#3a2214" stroke-width="2"/>'
    b += '<rect width="128" height="128" filter="url(#grain)" opacity=".5"/>'
    # plat-bord (haut) et quille ensablée (bas)
    b += '<rect x="0" y="0" width="128" height="14" fill="#4a2d1b"/><rect x="0" y="10" width="128" height="4" fill="#2c180d"/>'
    b += '<rect x="0" y="116" width="128" height="12" fill="#4a2d1b"/>'
    b += '<path d="M0 124 Q32 114 64 122 T128 124 L128 128 L0 128 Z" fill="#e6bb7e"/>'
    # membrure au centre, clous rouillés
    b += '<rect x="56" y="10" width="16" height="110" fill="#5a3926" stroke="#2c180d" stroke-width="2"/>'
    for y in (22, 40, 57, 74, 91, 108):
        b += f'<circle cx="64" cy="{y}" r="2.6" fill="#b5652e" stroke="#3a2214" stroke-width="1"/>'
    # planche brisée laissant voir l'intérieur sombre + sable entré
    b += '<path d="M14 48 L40 46 L36 62 L18 63 Z" fill="#1c0f08"/>'
    b += '<path d="M18 63 Q26 56 36 62 Z" fill="#d8a96c"/>'
    b += '<path d="M90 82 L116 80 L112 94 L94 96 Z" fill="#1c0f08"/>'
    b += '<path d="M2 30 Q6 34 4 40" stroke="#c7d1a0" stroke-width="2" fill="none" opacity=".5"/>'  # lichen
    return svg(b, d)


def mot(engraved=False):
    """Bloc de grès pour une lettre (la lettre est dessinée par le jeu)."""
    if not engraved:
        d = ('<linearGradient id="sst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5dca9"/><stop offset="1" stop-color="#dcae6c"/></linearGradient>'
             + noise('n', '.02 .2', 3, 14, 1.6, -.6, '.5 .28 .1'))
        b = '<rect width="128" height="128" fill="url(#sst)"/>'
        b += '<rect width="128" height="128" filter="url(#n)" opacity=".55"/>'
        for y, o in ((34, .25), (70, .18), (100, .22)):
            b += f'<path d="M3 {y} Q40 {y-4} 70 {y+2} T125 {y-1}" stroke="#b07a3f" stroke-width="2" fill="none" opacity="{o}"/>'
        b += '<rect x="2" y="2" width="124" height="124" rx="10" fill="none" stroke="#fff3d6" stroke-width="4" opacity=".55"/>'
        b += '<rect x="2" y="2" width="124" height="124" rx="10" fill="none" stroke="#8a5a2c" stroke-width="3" opacity=".5" transform="translate(0 2)"/>'
        b += '<path d="M10 124 L118 124" stroke="#7a4a1f" stroke-width="6" opacity=".35" stroke-linecap="round"/>'
        return svg(b, d)
    d = ('<linearGradient id="sst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8704a"/><stop offset="1" stop-color="#6f4329"/></linearGradient>'
         + noise('n', '.03 .15', 3, 21, 1.7, -.6, '.15 .07 .03'))
    b = '<rect width="128" height="128" fill="url(#sst)"/>'
    b += '<rect width="128" height="128" filter="url(#n)" opacity=".6"/>'
    # cartouche gravé en creux
    b += '<rect x="18" y="18" width="92" height="92" rx="12" fill="#55301c" opacity=".55"/>'
    b += '<path d="M18 30 Q18 18 30 18 L98 18 Q110 18 110 30" stroke="#2a150b" stroke-width="4" fill="none" opacity=".6"/>'
    b += '<path d="M110 98 Q110 110 98 110 L30 110 Q18 110 18 98" stroke="#d9a77c" stroke-width="3" fill="none" opacity=".5"/>'
    # rivets d'ancrage aux coins
    for x, y in ((9, 9), (119, 9), (9, 119), (119, 119)):
        b += f'<circle cx="{x}" cy="{y}" r="5" fill="#8e9aa1" stroke="#20140c" stroke-width="2"/><circle cx="{x-1.5}" cy="{y-1.5}" r="1.6" fill="#eef3f5"/>'
    b += '<rect x="2" y="2" width="124" height="124" rx="8" fill="none" stroke="#2a150b" stroke-width="4" opacity=".55"/>'
    return svg(b, d)


def tente(open_=False):
    d = (f'<linearGradient id="can" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{TEAL_L}"/><stop offset="1" stop-color="{TEAL_D}"/></linearGradient>'
         f'<linearGradient id="can2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{TEAL}"/><stop offset="1" stop-color="#174d53"/></linearGradient>')
    b = shadow(66, 116, 56, 9)
    # cordes et piquets
    for x1, y1, x2, y2 in ((10, 10, 2, 2), (118, 10, 126, 2), (10, 112, 2, 122), (118, 112, 126, 122)):
        b += f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#e07a2a" stroke-width="2.5"/><circle cx="{x2}" cy="{y2}" r="2.5" fill="#6d7a82"/>'
    # toit vu de dessus : quatre pans
    b += f'<path d="M10 10 L118 10 L64 60 Z" fill="url(#can)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<path d="M118 10 L118 112 L64 60 Z" fill="url(#can2)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    b += f'<path d="M10 10 L10 112 L64 60 Z" fill="{TEAL}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    if not open_:
        b += f'<path d="M10 112 L118 112 L64 60 Z" fill="#23757d" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        b += '<path d="M64 62 L64 110" stroke="#f2c14e" stroke-width="3" stroke-dasharray="4 3"/>'  # fermeture éclair
        b += f'<circle cx="64" cy="104" r="4" fill="#f2c14e" stroke="{INK}" stroke-width="1.5"/>'
    else:
        b += f'<path d="M10 112 L118 112 L64 60 Z" fill="#0d1a1c" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        b += '<path d="M40 112 L64 82 L88 112 Z" fill="#f6e7cc" opacity=".18"/>'  # lumière à l'intérieur
        # rabats roulés de chaque côté
        b += f'<path d="M64 60 L22 112 L12 112 Z" fill="#2f9aa3" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        b += f'<path d="M64 60 L106 112 L116 112 Z" fill="#2f9aa3" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        b += f'<rect x="16" y="104" width="16" height="10" rx="5" fill="#e07a2a" stroke="{INK}" stroke-width="2"/>'
        b += f'<rect x="96" y="104" width="16" height="10" rx="5" fill="#e07a2a" stroke="{INK}" stroke-width="2"/>'
    b += f'<circle cx="64" cy="60" r="6" fill="#e07a2a" stroke="{INK}" stroke-width="2.5"/>'  # mât
    b += '<path d="M24 20 L54 20" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/>'
    return svg(b, d)


def toile():
    d = noise('n', '.5', 2, 3, 1.4, -.5, '.4 .3 .15')
    b = '<rect width="128" height="128" fill="#ecdcb8"/>'
    for i in range(0, 128, 6):
        b += f'<line x1="{i}" y1="0" x2="{i}" y2="128" stroke="#d6c294" stroke-width="2" opacity=".6"/>'
        b += f'<line x1="0" y1="{i+3}" x2="128" y2="{i+3}" stroke="#fff6e0" stroke-width="1.5" opacity=".5"/>'
    b += '<rect width="128" height="128" filter="url(#n)" opacity=".35"/>'
    b += '<rect x="6" y="6" width="116" height="116" fill="none" stroke="#a9865a" stroke-width="2.5" stroke-dasharray="7 5"/>'
    for x, y in ((12, 12), (116, 12), (12, 116), (116, 116)):
        b += f'<circle cx="{x}" cy="{y}" r="4.5" fill="#cfd6db" stroke="#5c4a33" stroke-width="2"/><circle cx="{x}" cy="{y}" r="1.8" fill="#5c4a33"/>'
    return svg(b, d)


def pont():
    """Planches de pont suspendu (traversée horizontale) ; le vide se voit entre les planches."""
    d = WOOD + noise('grain', '.02 .4', 2, 8, 1.5, -.5, '.3 .15 .05')
    b = ''
    for i, x in enumerate((2, 34, 66, 98)):
        dy = (-2, 1, -1, 2)[i]
        b += f'<rect x="{x}" y="{14+dy}" width="28" height="100" rx="4" fill="url(#woodv)" stroke="{INK}" stroke-width="3"/>'
        b += f'<rect x="{x}" y="{14+dy}" width="28" height="100" rx="4" filter="url(#grain)" opacity=".4"/>'
        b += f'<circle cx="{x+14}" cy="{24+dy}" r="2.4" fill="#5c4a3a"/><circle cx="{x+14}" cy="{104+dy}" r="2.4" fill="#5c4a3a"/>'
    for y in (20, 108):  # cordes continues
        b += f'<path d="M0 {y} Q32 {y+3} 64 {y} T128 {y}" stroke="{INK}" stroke-width="7" fill="none"/>'
        b += f'<path d="M0 {y} Q32 {y+3} 64 {y} T128 {y}" stroke="#d9b779" stroke-width="4" fill="none" stroke-dasharray="5 3"/>'
    return svg(b, d)


def planche():
    """Plancher d'échafaudage (traversée verticale), tubes métalliques sur les côtés."""
    d = WOOD + noise('grain', '.35 .02', 2, 12, 1.5, -.5, '.3 .15 .05') + \
        '<linearGradient id="tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6970"/><stop offset=".4" stop-color="#e3e9ec"/><stop offset="1" stop-color="#4b565c"/></linearGradient>'
    b = '<rect width="128" height="128" fill="#3b2a1d"/>'
    for i, y in enumerate((2, 44, 86)):
        b += f'<rect x="12" y="{y}" width="104" height="40" rx="3" fill="url(#wood)" stroke="{INK}" stroke-width="2.5"/>'
        b += f'<rect x="12" y="{y}" width="104" height="40" rx="3" filter="url(#grain)" opacity=".45"/>'
        b += f'<line x1="18" y1="{y+20}" x2="110" y2="{y+20}" stroke="#8a5a2c" stroke-width="1.5" opacity=".5"/>'
    b += '<rect x="0" y="0" width="12" height="128" fill="url(#tube)"/><rect x="116" y="0" width="12" height="128" fill="url(#tube)"/>'
    for x in (6, 122):  # colliers de serrage
        b += f'<rect x="{x-8}" y="56" width="16" height="16" rx="3" fill="#9aa5ab" stroke="{INK}" stroke-width="2"/><circle cx="{x}" cy="64" r="2.5" fill="{INK}"/>'
    return svg(b, d)


def console():
    d = ('<linearGradient id="met" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5d66"/><stop offset="1" stop-color="#232d33"/></linearGradient>'
         '<radialGradient id="scr" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#4dffa0"/><stop offset="1" stop-color="#0f6b3b"/></radialGradient>'
         '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>')
    b = shadow(64, 116, 56, 9)
    b += f'<rect x="8" y="10" width="112" height="104" rx="12" fill="url(#met)" stroke="{INK}" stroke-width="4"/>'
    b += f'<rect x="8" y="10" width="112" height="10" rx="5" fill="{TEAL}"/>'
    b += '<rect x="22" y="28" width="84" height="44" rx="6" fill="#4dffa0" filter="url(#glow)" opacity=".55"/>'
    b += f'<rect x="22" y="28" width="84" height="44" rx="6" fill="url(#scr)" stroke="{INK}" stroke-width="3"/>'
    b += '<path d="M28 58 L40 58 L46 42 L54 66 L62 48 L68 58 L100 58" stroke="#e7fff1" stroke-width="2.5" fill="none" stroke-linejoin="round"/>'
    for y in (34, 40):
        b += f'<line x1="28" y1="{y}" x2="{y+30}" y2="{y}" stroke="#c9ffe1" stroke-width="2" opacity=".6"/>'
    for i, c in enumerate(('#ff5a4a', '#ffd84a', '#3dfc8f')):
        b += f'<circle cx="{32 + i*20}" cy="92" r="7" fill="{c}" stroke="{INK}" stroke-width="2.5"/><circle cx="{30 + i*20}" cy="90" r="2" fill="#fff" opacity=".7"/>'
    b += f'<rect x="88" y="84" width="20" height="18" rx="4" fill="#1a2227" stroke="{INK}" stroke-width="2"/>'
    b += f'<rect x="94" y="86" width="8" height="10" rx="2" fill="#cfd6db" stroke="{INK}" stroke-width="1.5"/>'
    return svg(b, d)


def capteur(on=False):
    led, led_d = ('#3dfc8f', '#0f6b3b') if on else ('#ff5a4a', '#5a1a14')
    d = (f'<radialGradient id="led" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="{led}"/><stop offset="1" stop-color="{led_d}"/></radialGradient>'
         '<radialGradient id="cas" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#7e8c94"/><stop offset="1" stop-color="#2c3439"/></radialGradient>'
         '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>')
    b = shadow(64, 114, 44, 8)
    if on:
        for r, o in ((60, .25), (48, .4)):
            b += f'<circle cx="64" cy="62" r="{r}" fill="none" stroke="#3dfc8f" stroke-width="3" opacity="{o}"/>'
    b += f'<circle cx="64" cy="62" r="44" fill="url(#cas)" stroke="{INK}" stroke-width="4"/>'
    for a in range(0, 360, 45):
        b += f'<rect x="61" y="20" width="6" height="10" rx="2" fill="#1d2428" transform="rotate({a} 64 62)"/>'
    b += f'<circle cx="64" cy="62" r="30" fill="#1d2428" stroke="{TEAL}" stroke-width="4"/>'
    if on:
        b += f'<circle cx="64" cy="62" r="22" fill="{led}" filter="url(#glow)" opacity=".9"/>'
    b += f'<circle cx="64" cy="62" r="18" fill="url(#led)" stroke="{INK}" stroke-width="2.5" opacity="{1 if on else .8}"/>'
    if on:
        b += '<path d="M64 62 L64 44 A18 18 0 0 1 80 54 Z" fill="#e7fff1" opacity=".5"/>'
    return svg(b, d)


def piste():
    d = ('<radialGradient id="pad" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#4c5a62"/><stop offset="1" stop-color="#2a3237"/></radialGradient>'
         '<linearGradient id="dr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f7f8"/><stop offset="1" stop-color="#a8b4ba"/></linearGradient>'
         '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>')
    b = shadow(64, 118, 54, 7, .25)
    b += f'<circle cx="64" cy="64" r="58" fill="url(#pad)" stroke="{INK}" stroke-width="4"/>'
    b += '<circle cx="64" cy="64" r="49" fill="none" stroke="#ffb84d" stroke-width="5" stroke-dasharray="12 7"/>'
    for a in range(0, 360, 45):  # balises lumineuses
        b += f'<circle cx="64" cy="10" r="4" fill="#ffd84a" filter="url(#glow)" transform="rotate({a} 64 64)"/><circle cx="64" cy="10" r="2.5" fill="#fff6c8" transform="rotate({a} 64 64)"/>'
    # H de l'héliport
    b += '<path d="M44 38 h10 v20 h20 v-20 h10 v52 h-10 v-22 h-20 v22 h-10 Z" fill="#f6e7cc" opacity=".9"/>'
    # drone posé sur la piste
    b += '<ellipse cx="64" cy="70" rx="30" ry="6" fill="#000" opacity=".3"/>'
    for x, y in ((40, 42), (88, 42), (40, 90), (88, 90)):
        b += f'<line x1="64" y1="64" x2="{x}" y2="{y}" stroke="{INK}" stroke-width="7"/><line x1="64" y1="64" x2="{x}" y2="{y}" stroke="#cfd6db" stroke-width="3"/>'
        b += f'<circle cx="{x}" cy="{y}" r="14" fill="#dff6f8" opacity=".35" stroke="{INK}" stroke-width="2"/>'
        b += f'<path d="M{x-12} {y} L{x+12} {y}" stroke="{INK}" stroke-width="3" opacity=".7"/>'
        b += f'<circle cx="{x}" cy="{y}" r="3.5" fill="{TEAL}" stroke="{INK}" stroke-width="1.5"/>'
    b += f'<rect x="50" y="52" width="28" height="24" rx="8" fill="url(#dr)" stroke="{INK}" stroke-width="3"/>'
    b += f'<rect x="56" y="57" width="16" height="8" rx="3" fill="{TEAL}"/>'
    b += '<circle cx="64" cy="70" r="2.5" fill="#3dfc8f"/>'
    return svg(b, d)


def glacon():
    d = ('<linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2fdff"/><stop offset=".5" stop-color="#a9e6f7"/><stop offset="1" stop-color="#5fb7dc"/></linearGradient>'
         '<linearGradient id="ice2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4f5ff"/><stop offset="1" stop-color="#7cc9e8"/></linearGradient>')
    b = shadow(40, 72, 26, 5, .22)
    b += '<path d="M14 24 L40 12 L66 24 L40 36 Z" fill="#f4feff" stroke="#2b7fa0" stroke-width="2.5" stroke-linejoin="round"/>'
    b += '<path d="M14 24 L40 36 L40 68 L14 56 Z" fill="url(#ice2)" stroke="#2b7fa0" stroke-width="2.5" stroke-linejoin="round"/>'
    b += '<path d="M66 24 L40 36 L40 68 L66 56 Z" fill="url(#ice)" stroke="#2b7fa0" stroke-width="2.5" stroke-linejoin="round"/>'
    b += '<path d="M20 30 L20 46" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>'
    b += '<path d="M26 22 L40 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'
    b += '<path d="M50 44 L58 40 M48 52 L54 49" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>'
    b += '<path d="M60 58 C58 64 58 66 61 67 C64 66 63 64 60 58 Z" fill="#a9e6f7" stroke="#2b7fa0" stroke-width="1.2"/>'  # goutte
    b += '<path d="M8 10 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 Z" fill="#fff"/>'  # étincelle
    return svg(b, d, 80)


def kps_bot():
    d = (f'<linearGradient id="head" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{TEAL_L}"/><stop offset="1" stop-color="{TEAL_D}"/></linearGradient>'
         '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.8"/></filter>')
    b = f'<line x1="40" y1="14" x2="40" y2="6" stroke="{INK}" stroke-width="3"/>'
    b += '<circle cx="40" cy="6" r="4" fill="#ffb84d" stroke="#1b120d" stroke-width="2"/>'
    b += f'<rect x="6" y="30" width="8" height="22" rx="4" fill="{TEAL_D}" stroke="{INK}" stroke-width="2.5"/>'
    b += f'<rect x="66" y="30" width="8" height="22" rx="4" fill="{TEAL_D}" stroke="{INK}" stroke-width="2.5"/>'
    b += f'<rect x="12" y="14" width="56" height="54" rx="16" fill="url(#head)" stroke="{INK}" stroke-width="3"/>'
    b += f'<rect x="19" y="24" width="42" height="30" rx="9" fill="#10252a" stroke="{INK}" stroke-width="2"/>'
    for x in (31, 49):
        b += f'<ellipse cx="{x}" cy="37" rx="5" ry="6" fill="#7dfcf0" filter="url(#glow)"/><ellipse cx="{x}" cy="37" rx="3.5" ry="4.5" fill="#d8fffb"/>'
    b += '<path d="M32 46 Q40 51 48 46" stroke="#7dfcf0" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    b += '<path d="M18 20 Q28 16 40 17" stroke="#fff" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"/>'
    for x in (24, 40, 56):
        b += f'<circle cx="{x}" cy="61" r="2.2" fill="#10252a"/>'
    return svg(b, d, 80)


ASSETS = {
    'pingu_haut': pingu_haut, 'pingu_bas': pingu_bas, 'pingu_gauche': pingu_gauche,
    'pingu_droite': pingu_droite, 'pingu_glisse': pingu_glisse,
    'sable': sable, 'dune': dune, 'roche': roche, 'crevasse': crevasse,
    'caisse': caisse, 'rocher': rocher, 'epave': epave,
    'mot': lambda: mot(False), 'mot_grave': lambda: mot(True),
    'tente': lambda: tente(False), 'tente_ouverte': lambda: tente(True),
    'toile': toile, 'pont': pont, 'planche': planche, 'console': console,
    'capteur': lambda: capteur(False), 'capteur_actif': lambda: capteur(True),
    'piste': piste, 'glacon': glacon, 'kps_bot': kps_bot,
}
