"""Recrée les fiches produits/*.html et les grilles de univers/parfums.html et univers/sacs-et-bagagerie.html à partir de la liste PRODUITS de index.html.
À lancer après chaque ajout ou modification d'article : python outils/generer-fiches.py"""
import html, json, re, unicodedata
from pathlib import Path
from urllib.parse import quote

SITE = Path(__file__).resolve().parent.parent
WA = 'https://wa.me/213559809072?text='
BASE = 'https://zinoski.github.io/2kboutique-/'   # adresse publique du site, à changer avec le nom de domaine (aussi dans index.html, guides/, marques/ et univers/)
CAT = {'parfums': ('Parfum', 'parfums', 'Parfums'), 'montres': ('Montre', 'montres', 'Montres'), 'lunettes': ('Lunettes', 'lunettes', 'Lunettes'),
       'bijoux': ('Bijou', 'bijoux', 'Bijoux'), 'sacs': ('Sac', 'sacs-et-bagagerie', 'Sacs et bagagerie')}
COLL = {'floraux': 'Floraux', 'frais': 'Frais et fruités', 'boises': 'Boisés et oud', 'ambres': 'Ambrés et vanillés', 'coffrets': 'Coffrets'}
e = html.escape
ok = lambda s: bool(s) and not s.startswith('[')

def lire():
    src = (SITE / 'index.html').read_text(encoding='utf-8')
    bloc = src[src.index('const PRODUITS = ['):]; bloc = bloc[:bloc.index('\n];')]
    out = []
    for l in re.findall(r'^  \{.*\},?$', bloc, re.M):
        p = {k: v.replace("\\'", "'") for k, v in re.findall(r"(\w+):\s*'((?:\\.|[^'\\])*)'", l)}
        c = re.search(r'coll: \[([^\]]*)\]', l); p['coll'] = re.findall(r"'([^']+)'", c[1]) if c else []
        if p.get('photo'): out.append(p)
    return out

def nom(p): return ' '.join(x for x in (p['marque'], p['nom']) if ok(x))
def slug(p):   # même règle que slug() dans index.html
    s = ''.join(c for c in unicodedata.normalize('NFD', nom(p)) if not '\u0300' <= c <= '\u036f').lower().replace('œ', 'oe')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or p['cat'] + '-' + re.sub(r'^p-(mp-)?|\.\w+$', '', p['photo'])

def carte(p, prefixe, desc=True):
    t = f'<p class="produit-marque">{e(p["marque"])}</p><h3>{e(p["nom"])}</h3>' if ok(p['marque']) and ok(p['nom']) else f'<h3>{e(nom(p))}</h3>'
    d = f'<p class="produit-desc">{e(p["desc"], quote=False)}</p>' if desc and p.get('desc') else ''
    return (f'<article class="produit"><a class="produit-lien" href="{prefixe}{slug(p)}.html"><div class="ph produit-photo"><img src="../images/{e(p["photo"])}" '
            f'alt="{e(nom(p))} : {CAT[p["cat"]][0].lower()} en vente chez Maison 2K, Hydra" loading="lazy" decoding="async"></div>{t}{d}</a></article>')

def proches(p, tous):
    pts = lambda q: 3 * bool(set(q['coll']) & set(p['coll'])) + 2 * (q['marque'] == p['marque'] and ok(p['marque'])) + (bool(p.get('genre')) and q.get('genre') == p['genre'])
    return sorted((q for q in tous if q is not p and q['cat'] == p['cat']), key=pts, reverse=True)[:4]

def fiche(p, tous, notes, tete, pied):
    n, (lib, univ, univ_nom) = nom(p), CAT[p['cat']]
    complet = ok(p['nom'])
    titre = e(p['nom'] if complet else p['marque'])
    desc = p.get('desc') or (f'{lib} en vente à la boutique de Hydra.' if complet else 'Modèle à préciser : écrivez-nous, la boutique vous répond sur WhatsApp.')
    lignes = []
    if p.get('genre'): lignes.append(('Pour', {'femme': 'Femme', 'homme': 'Homme', 'mixte': 'Femme et homme'}[p['genre']]))
    if p['coll']: lignes.append(('Collection', ', '.join(COLL[c] for c in p['coll'])))
    for k, t in (('tete', 'Notes de tête'), ('coeur', 'Notes de cœur'), ('fond', 'Notes de fond'), ('notes', 'Notes')):
        v = notes.get(p['photo'], {}).get(k)
        if v: v = ', '.join(v); lignes.append((t, v[0].upper() + v[1:]))
    infos = '<dl class="fiche-infos">' + ''.join(f'<div><dt>{a}</dt><dd>{e(b, quote=False)}</dd></div>' for a, b in lignes) + '</dl>' if lignes else ''
    meta = f'{n} chez Maison 2K, Hydra, Alger. {desc}'
    ld = {'@context': 'https://schema.org', '@type': 'Product', 'name': n, 'category': lib, 'description': desc, 'image': BASE + 'images/' + p['photo']}
    if ok(p['marque']): ld['brand'] = {'@type': 'Brand', 'name': p['marque']}
    h = re.sub(r'<title>.*?</title>', lambda m: f'<title>{e(n)} | Maison 2K, Hydra</title>', tete, flags=re.S)
    h = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m[1] + e(meta), h)
    h = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m[1] + e(n) + ' | Maison 2K', h)
    h = re.sub(r'\s*<!-- \[À COMPLÉTER\].*?-->', '', h, flags=re.S)
    h, k = re.subn(r'(<link rel="canonical" href=")[^"]*', lambda m: f'{m[1]}{BASE}produits/{slug(p)}.html', h)
    assert k == 1, 'adresse canonique absente du modèle univers/parfums.html'   # sinon la fiche garderait celle de Parfums
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>', h, flags=re.S)
    h = h.replace('  <meta property="og:title"', f'  <meta property="og:url" content="{BASE}produits/{slug(p)}.html">\n  <meta property="og:image" content="{BASE}images/partage/{slug(p)}.jpg">\n  <meta property="og:image:width" content="600">\n  <meta property="og:image:height" content="600">\n  <meta property="og:title"', 1)
    if not complet: h = h.replace('content="index,follow', 'content="noindex,follow')
    sac = ('<a class="panier-btn" href="../index.html#panier" aria-label="Voir le panier"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z"/>'
           '<path d="M9 10V6.5a3 3 0 0 1 6 0V10"/></svg><span class="panier-nb" id="panier-nb" hidden>0</span></a>\n    ')
    h = h.replace('<a class="btn btn-petit"', sac + '<a class="btn btn-petit"', 1)
    cle = '|'.join((p['cat'], p['marque'], p['nom']))
    mise = '<p class="fiche-retrait">Visuel de mise en scène : le flacon et l\'étiquette peuvent varier selon l\'édition.</p>' if p['photo'].startswith('parfums/') else '<p class="fiche-retrait">Visuel de mise en scène : l\'article peut varier selon l\'édition.</p>' if '/' in p['photo'] else ''
    marque = f'<p class="produit-marque">{e(p["marque"])}</p>' if complet and ok(p['marque']) else ''
    corps = f'''<main class="page-univers page-fiche">
    <nav class="fil" aria-label="Fil d'Ariane"><a href="../index.html">Accueil</a> <span aria-hidden="true">/</span> <a href="../index.html?cat={p['cat']}#catalogue">{univ_nom}</a> <span aria-hidden="true">/</span> <span>{titre}</span></nav>
    <div class="fiche">
      <div class="fiche-photo"><img src="../images/{e(p['photo'])}" alt="{e(n)} : {lib.lower()} en vente chez Maison 2K, Hydra" width="900" height="1125"></div>
      <div class="fiche-texte">
        {marque}
        <h1>{titre}</h1>
        <p class="fiche-desc">{e(desc, quote=False)}</p>
        {infos}
        <div class="fiche-actions">
          <button type="button" class="btn" id="ajout" data-cle="{e(cle)}">Ajouter au panier</button>
          <a class="btn btn-trait" target="_blank" rel="noopener" href="{WA}{quote('Bonjour Maison 2K, cet article est-il disponible ? ' + n)}"><span class="long">Demander sur&nbsp;</span>WhatsApp</a>
        </div>
        <p class="fiche-retrait">Retrait à la boutique, 47 Bd Mohamed Saïd Hamdine, Hydra, Alger.</p>
        {mise}
      </div>
    </div>
    <section class="fiche-suite"><h2>À voir aussi</h2><div class="produits">{''.join(carte(q, '', False) for q in proches(p, tous))}</div></section>
  '''
    js = '''<script>
// Même panier que l'accueil (localStorage)
(function () {
  const CLE = 'maison2k-panier', b = document.getElementById('ajout'), nb = document.getElementById('panier-nb');
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { return []; } };
  const compter = () => { const n = lire().reduce((s, i) => s + i.q, 0); nb.textContent = n; nb.hidden = !n; };
  b.addEventListener('click', () => {
    if (b.dataset.fait) { location.href = '../index.html#panier'; return; }
    const l = lire(), it = l.find(i => i.cle === b.dataset.cle);
    if (it) it.q++; else l.push({ cle: b.dataset.cle, q: 1 });
    try { localStorage.setItem(CLE, JSON.stringify(l)); } catch (e) {}
    compter(); b.dataset.fait = 1; b.textContent = 'Voir le panier';
  });
  addEventListener('pageshow', () => { compter(); delete b.dataset.fait; b.textContent = 'Ajouter au panier'; });
})();
</script>
</body>'''
    return h + corps + pied.replace('</body>', js)

def partage(p):
    """Image d'aperçu du lien : JPEG carré, car WhatsApp affiche mal le WebP."""
    from PIL import Image, ImageOps
    src, dst = SITE / 'images' / p['photo'], SITE / 'images/partage' / f'{slug(p)}.jpg'
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime: return
    dst.parent.mkdir(exist_ok=True)
    ImageOps.fit(Image.open(src).convert('RGB'), (600, 600), Image.LANCZOS, centering=(.5, .6)).save(dst, quality=80, optimize=True)

def main():
    tous = lire(); notes = json.loads((SITE / 'outils/notes-parfums.json').read_text(encoding='utf-8'))
    slugs = [slug(p) for p in tous]
    double = {s for s in slugs if slugs.count(s) > 1}
    if double: raise SystemExit(f'Deux articles ont la même adresse : {double}')
    pu = SITE / 'univers/parfums.html'; u = pu.read_text(encoding='utf-8')
    i, j = u.index('<main'), u.index('</main>')
    dossier = SITE / 'produits'; dossier.mkdir(exist_ok=True)
    for p in tous: partage(p)
    for p in tous: (dossier / f'{slug(p)}.html').write_text(fiche(p, tous, notes, u[:i], u[j:]), encoding='utf-8', newline='\n')
    for f in dossier.glob('*.html'):
        if f.stem not in slugs: print('Fiche sans article dans la liste, à supprimer si inutile :', f.name)
    for cat in ('parfums', 'sacs'):
        f = SITE / 'univers' / f'{CAT[cat][1]}.html'; h = f.read_text(encoding='utf-8')
        grille = '\n'.join(carte(p, '../produits/') for p in tous if p['cat'] == cat)
        h, k = re.subn(r'(<div class="produits">).*</article>(\s*</div>)', lambda m: m[1] + grille + m[2], h, flags=re.S)
        assert k == 1, f
        f.write_text(h, encoding='utf-8', newline='\n')
    print(len(tous), 'fiches créées')

main()
