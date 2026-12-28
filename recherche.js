// Recherche d'articles, sur toutes les pages : le tiroir (loupe, menu, bouton du catalogue) et la règle qui trouve les articles.
// L'accueil a déjà sa liste (PRODUITS, dans index.html). Les autres pages la chargent à l'ouverture du tiroir : catalogue.js, créé par outils/generer-fiches.py.
const Recherche = (() => {
  const RACINE = new URL('.', document.currentScript.src).href;   // adresse du site, quelle que soit la page
  const WHATSAPP = '213559809072';
  const LIBELLES = { parfums: 'Parfum', montres: 'Montre', lunettes: 'Lunettes', bijoux: 'Bijou', sacs: 'Sac' };
  const UNIVERS = { parfums: 'Parfums', montres: 'Montres', lunettes: 'Lunettes', sacs: 'Sacs', bijoux: 'Bijoux' };
  const ok = s => s && !/^\[/.test(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Trouver ----------
  // Sans accents, majuscules ni ponctuation ; les lettres arabes sont gardées, sans l'article « al »
  const plat = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0621-\u064a]+/g, ' ')
    .replace(/(^| )ال(?=[\u0621-\u064a]{3})/g, '$1').trim();
  const simple = m => m.length > 3 ? m.replace(/[sx]$/, '') : m;   // pluriels
  const mots = s => plat(s).split(' ').filter(Boolean).map(simple);
  // Ce que tapent les clients (abréviations, anglais, arabe) -> le mot du catalogue
  const AUTREMENT = Object.entries({
    lv: 'louis vuitton', ysl: 'yves saint laurent', 'saint laurent': 'yves saint laurent', 'd g': 'dolce gabbana', dg: 'dolce gabbana', jpg: 'jean paul gaultier', mk: 'michael kors', ck: 'calvin klein', viton: 'vuitton', luis: 'louis', bulgari: 'bvlgari',
    'paco rabanne': 'rabanne', paco: 'rabanne', 'giorgio armani': 'armani', giorgio: 'armani', 'callisto paris': 'callisto', 'initio parfums prives': 'initio', 'one million': '1 million', 'j adore': 'jadore',
   
    tf: 'tom ford', mfk: 'maison francis kurkdjian', pdm: 'marly', 'numero 5': 'n 5', 'no 5': 'n 5', no5: 'n 5', n5: 'n 5', channel: 'chanel', guci: 'gucci',
    'sac a main': 'sac', sacoche: 'sac', 'lunettes solaires': 'lunettes soleil', 'eau de parfum': 'parfum', 'eau de toilette': 'parfum', 'porte monnaie': 'portefeuille', or: 'dore',
    watch: 'montre', watches: 'montre', bag: 'sac', sunglasses: 'lunettes', glasses: 'lunettes', wallet: 'portefeuille', belt: 'ceinture', perfume: 'parfum', jewelry: 'bijou',
    women: 'femme', woman: 'femme', men: 'homme', man: 'homme', unisexe: 'mixte', unisex: 'mixte', gift: 'coffret', cadeau: 'coffret',
    'عطر': 'parfum', 'عطور': 'parfum', 'ساعة': 'montre', 'ساعات': 'montre', 'نظارة': 'lunettes', 'نظارات': 'lunettes', 'حقيبة': 'sac', 'حقائب': 'sac', 'شنطة': 'sac', 'محفظة': 'portefeuille', 'حزام': 'ceinture',
    'مجوهرات': 'bijou', 'ذهب': 'dore', 'هدية': 'coffret', 'نساء': 'femme', 'نسائي': 'femme', 'رجال': 'homme', 'رجالي': 'homme', 'عود': 'oud', 'فانيليا': 'vanille', 'مسك': 'musc', 'عنبر': 'ambre', 'ورد': 'rose', 'ياسمين': 'jasmin',
    'ديور': 'dior', 'شانيل': 'chanel', 'غوتشي': 'gucci', 'قوتشي': 'gucci', 'جوتشي': 'gucci', 'كارتييه': 'cartier', 'كارتير': 'cartier', 'رولكس': 'rolex', 'برادا': 'prada', 'سيلين': 'celine', 'بربري': 'burberry',
    'لويس فيتون': 'louis vuitton', 'لويس فويتون': 'louis vuitton', 'توم فورد': 'tom ford', 'ايف سان لوران': 'yves saint laurent', 'سان لوران': 'yves saint laurent', 'كيليان': 'kilian', 'كريد': 'creed',
    'جيفنشي': 'givenchy', 'غيرلان': 'guerlain', 'فالنتينو': 'valentino', 'لانكوم': 'lancome', 'مايكل كورس': 'michael kors',
    'هرمس': 'hermes', 'هيرميس': 'hermes', 'امواج': 'amouage', 'زيرجوف': 'xerjoff', 'فيرساتشي': 'versace', 'فرساتشي': 'versace', 'بولغاري': 'bvlgari', 'ارماني': 'armani',
  });
  // Modèles souvent demandés -> leur maison : sans photo sur le site, la recherche propose au moins les autres articles de la maison
  const MODELES = { dior: 'sauvage jadore', rolex: 'submariner daytona datejust', 'louis vuitton': 'speedy neverfull keepall', hermes: 'birkin kelly', 'yves saint laurent': 'libre opium',
    'maison francis kurkdjian': 'baccarat', rabanne: 'invictus', versace: 'eros', marly: 'delina layton', xerjoff: 'erba naxos', 'tom ford': 'tobacco' };
  const REGLES = [...AUTREMENT, ...Object.entries(MODELES).flatMap(([maison, l]) => l.split(' ').map(m => [m, `${maison} ${m}`]))]
    .map(r => r.map(x => mots(x).join(' '))).sort((a, b) => b[0].length - a[0].length);   // « saint laurent » avant un mot seul
  const VIDES = new Set('a au aux avec avez bonjour cherche chez combien d de des dispo disponible du en et je l la le les marque ou pour prix salam slm sur svp un une vous'.split(' '));
  const HORS_TEXTE = new Set(mots('sauvage boutique exacte confirmee version demander whatsapp'));   // « mûre sauvage » n'est pas une réponse à « Dior Sauvage »
  const GENRES = { femme: 'femme', homme: 'homme', mixte: 'mixte' };
  const MOTS_CAT = { parfums: 'parfum', montres: 'montre', lunettes: 'lunettes', bijoux: 'bijou', sacs: 'maroquinerie' };
  const MOTS_COLL = { floraux: 'floral', frais: 'frais fruite', boises: 'boise oud', ambres: 'ambre vanille', coffrets: 'coffret' };
  // « lunettes » montre des lunettes, pas les montres dont la description parle d'une lunette
  const CATEGORIES = new Set(mots('parfum montre lunettes bijou sac maroquinerie portefeuille porte cartes ceinture cles pochette'));

  const index = new WeakMap();
  let notes = {};   // notes complètes des parfums (catalogue.js) ; sans elles, la description suffit
  function reperes(p) {
    let r = index.get(p);
    if (!r || r.notes !== notes) index.set(p, r = { notes, marque: mots(ok(p.marque) ? p.marque : ''), nom: mots(ok(p.nom) ? p.nom : '').filter(m => !VIDES.has(m)),
      sorte: mots([p.type, MOTS_CAT[p.cat], p.cat === 'sacs' && (!p.type || p.type === 'Pochette') ? 'sac' : '', p.cat === 'lunettes' && !/\bvue\b/i.test(p.nom + p.desc) ? 'soleil' : '', ...(p.coll || []).map(c => MOTS_COLL[c])].join(' ')),
      texte: mots(`${p.desc || ''} ${notes[fichier(p)] || ''}`).filter(m => !HORS_TEXTE.has(m)), colle: plat([p.marque, p.nom].filter(ok).join(' ')).replace(/ /g, '') });
    return r;
  }
  // Points d'un mot dans un article : la marque et le nom comptent plus que la description ; 0 = absent
  function points(m, r) {
    const dans = (l, entier, debut) => l.includes(m) ? entier : l.some(x => x.startsWith(m)) ? debut : 0;
    if (CATEGORIES.has(m)) return r.sorte.includes(m) ? 8 : r.nom.includes(m) ? 6 : 0;
    return Math.max(dans(r.marque, 12, 9), dans(r.nom, 11, 8), dans(r.sorte, 7, 5), m.length > 2 ? dans(r.texte, 4, 3) : 0, m.length > 3 && r.colle.includes(m) ? 5 : 0);
  }
  // Nombre de lettres à corriger pour passer d'un mot à l'autre ; deux lettres inversées comptent pour une
  function ecart(a, b) {
    let avant = [], d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(d[j] + 1, c[j - 1] + 1, d[j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], avant[j - 2] + 1);
      }
      avant = d; d = c;
    }
    return d[b.length];
  }
  // Un mot absent de tout le catalogue est rapproché du plus ressemblant (« guerlin » -> Guerlain), d'abord parmi les marques et les noms.
  // Mot de quatre lettres : seulement deux lettres inversées ou une oubliée (« doir » -> Dior, « luis » -> Louis), sinon « boss » deviendrait « bois »
  function corriger(m, ...listes) {
    const max = m.length > 7 ? 2 : m.length > 3 ? 1 : 0, court = m.length === 4;
    if (max) for (const l of listes) {
      let mieux = max + 1, choix = [];
      for (const x of l) {
        if (court && x.length !== 5 && [...x].sort().join() !== [...m].sort().join()) continue;
        const e = Math.min(ecart(m, x), !court && x.length > m.length ? ecart(m, x.slice(0, m.length)) : 9);
        if (e < mieux) { mieux = e; choix = [x]; } else if (e === mieux && e <= max) choix.push(x);
      }
      if (choix.length) return choix;
    }
    return [];
  }
  // Marques de la boutique qui n'ont pas encore d'article en photo (catalogue.js)
  const autres = () => typeof MARQUES === 'undefined' ? [] : MARQUES.map(nom => ({ nom, mots: mots(nom).filter(m => !CATEGORIES.has(m) && !VIDES.has(m) && m.length > 1) }));
  // -> { articles : du plus au moins proche, exact : tous les mots y sont, sur : par la marque ou le nom, pas seulement la description,
  //      corrige : un mot a été rapproché d'un autre, marque : marque de la boutique encore sans photo, vide : rien à chercher }
  function trouver(liste, demande) {
    let t = ` ${mots(demande).join(' ')} `;
    for (const [a, b] of REGLES) if (!(b.includes(a) && t.includes(` ${b} `))) t = t.replace(` ${a} `, ` ${b} `);
    const l = [...new Set(t.split(' ').filter(m => m && !VIDES.has(m)))];
    if (!l.length) return { articles: [], vide: true };
    const R = liste.map(p => [p, reperes(p)]), M = autres();
    const genre = l.map(m => GENRES[m]).find(Boolean), reste = l.filter(m => !GENRES[m]);
    let noms, textes;
    const choix = reste.map(m => {
      if (R.some(([, r]) => points(m, r)) || M.some(b => b.mots.includes(m))) return [m];
      noms = noms || new Set([...R.flatMap(([, r]) => [...r.marque, ...r.nom, ...r.sorte]), ...M.flatMap(b => b.mots)]);
      textes = textes || new Set(R.flatMap(([, r]) => r.texte));
      return corriger(m, noms, textes);
    });
    const noter = choix => R.map(([p, r]) => {
      const n = choix.map(c => Math.max(0, ...c.map(m => points(m, r))));
      // seuls les parfums ont un genre : « montre homme » montre toutes les montres, « parfum homme » les parfums pour homme puis les mixtes
      const g = !genre || (p.cat !== 'parfums' && reste.length) ? 1 : p.genre === genre ? 6 : p.genre === 'mixte' ? 2 : 0;
      return { p, tous: g > 0 && n.every(Boolean), eus: g > 0 ? n.filter(x => x > 4).length : 0, total: g + n.reduce((a, b) => a + b, 0) };
    });
    const exacts = noter(choix).filter(x => x.tous).sort((a, b) => b.total - a.total);
    if (exacts.length) return { articles: exacts.map(x => x.p), exact: true, sur: exacts[0].eus === reste.length, corrige: choix.some((c, i) => c[0] !== reste[i]) };
    // rien d'exact : une marque de la boutique encore sans photo ? puis les articles qui ont au moins un des autres mots
    const cherches = choix.filter(c => !CATEGORIES.has(c[0])), dans = (c, b) => c.some(m => b.mots.includes(m));
    const marque = cherches.length && M.find(b => cherches.every(c => dans(c, b)) || b.mots.every(m => cherches.some(c => c.includes(m))));
    const utiles = choix.filter((c, i) => c[0] && c[0].length > 1 && !(marque && (c[0] !== reste[i] || dans(c, marque))));
    const articles = noter(utiles).filter(x => x.eus).sort((a, b) => b.eus - a.eus || b.total - a.total).map(x => x.p);
    return { articles, exact: false, marque: marque ? marque.nom : '' };
  }

  // ---------- Liste des articles ----------
  const accueil = () => typeof VISIBLES !== 'undefined';
  const fichier = p => p.page || (accueil() ? slug(p) : '');   // nom de la page de l'article, sans .html
  const lien = p => RACINE + 'produits/' + (p.distant ? 'article.html?id=' + p.distant : fichier(p) + '.html');
  const vignette = p => p.distant ? p.photo : `${RACINE}images/${p.photo.replace(/\.\w+$/, '-480.webp')}`;
  const script = nom => new Promise((oui, non) => { const s = document.createElement('script'); s.src = RACINE + nom; s.onload = oui; s.onerror = () => { s.remove(); non(); }; document.head.append(s); });
  let liste = [], attente = null, complet = false;
  // même règle que l'accueil : les articles du CRM en tête, sans ceux que la boutique a retirés
  function assembler(ajouts, retires) {
    const fixes = CATALOGUE.filter(p => !retires.has(p.page));
    liste = [...ajouts.filter((a, n) => ![...fixes, ...ajouts.slice(0, n)].some(p => p.cat === a.cat && p.marque === a.marque && p.nom === a.nom)), ...fixes];
  }
  function charger() {
    return attente = attente || (async () => {
      if (typeof CATALOGUE === 'undefined') await script('catalogue.js');
      if (!accueil()) {
        await Promise.all([typeof Nouveautes === 'undefined' && script('nouveautes.js'), typeof Retires === 'undefined' && script('retires.js'),
          typeof Stock === 'undefined' && script('stock.js').catch(() => {})]);   // sans le stock, la recherche marche quand même
        assembler(Nouveautes.lire(), Retires.lire());
        Promise.all([Nouveautes.charger(), Retires.charger()]).then(([a, r]) => { assembler(a || Nouveautes.lire(), r || Retires.lire()); montrer(true); });
        if (typeof Stock !== 'undefined') Stock.charger().then(r => { if (r) montrer(true); });
      }
      notes = Object.fromEntries(CATALOGUE.map(p => [p.page, p.notes || '']));
      complet = true;
    })().catch(() => { attente = null; });   // réseau perdu : nouvel essai à la prochaine ouverture
  }
  const articles = () => accueil() ? VISIBLES : liste;

  // ---------- Tiroir ----------
  let dlg, champ, corps, effacer, etat, retour;
  const TRAIT = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const LOUPE = TRAIT('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'), CROIX = TRAIT('<path d="M6 6l12 12M18 6L6 18"/>');
  const demander = q => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(q ? `Bonjour Maison 2K, je cherche : ${q}. L'avez-vous, et à quel prix ?` : 'Bonjour Maison 2K, ')}`;
  function construire() {
    document.body.insertAdjacentHTML('beforeend', `<dialog class="panier recherche" aria-label="Rechercher un article">
      <div class="panier-tete">
        <form class="recherche-champ" role="search">${LOUPE}<input type="search" name="q" aria-label="Marque, article ou note de parfum" placeholder="Dior, vanille, sac noir" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="80"><button type="button" class="recherche-effacer" aria-label="Effacer" hidden>${CROIX}</button></form>
        <button type="button" class="panier-fermer" aria-label="Fermer la recherche">${CROIX}</button>
      </div>
      <p class="recherche-etat" role="status"></p>
      <div class="recherche-corps"></div>
    </dialog>`);
    dlg = document.body.lastElementChild; champ = dlg.querySelector('input'); corps = dlg.querySelector('.recherche-corps');
    effacer = dlg.querySelector('.recherche-effacer'); etat = dlg.querySelector('.recherche-etat');
    dlg.querySelector('.panier-fermer').addEventListener('click', () => dlg.close());
    let depart = null;   // appuyer dans le tiroir puis glisser sur le fond ne le ferme pas
    dlg.addEventListener('pointerdown', e => { depart = e.target; });
    dlg.addEventListener('click', e => { if (e.target === dlg && depart === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('panier-ouvert'); if (retour) retour.focus({ preventScroll: true }); });   // Safari ne le fait pas seul
    let attendre;
    champ.addEventListener('input', () => { effacer.hidden = !champ.value; clearTimeout(attendre); attendre = setTimeout(montrer, 100); });
    champ.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); dlg.close(); } });   // sinon, un premier appui ne fait que vider le champ
    effacer.addEventListener('click', () => { champ.value = ''; champ.focus(); montrer(); });
    corps.addEventListener('touchmove', () => champ.blur(), { passive: true });   // faire défiler les réponses range le clavier du téléphone
    corps.addEventListener('click', e => {
      const a = e.target.closest('a[data-choix]');
      if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && surPlace(Object.fromEntries(new URL(a.href).searchParams))) e.preventDefault();
    });
    dlg.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); montrer();
      const q = champ.value.trim(), r = trouver(articles(), q);
      if (!r.exact || (r.articles.length === 1 && !r.sur)) champ.blur();   // la réponse est déjà dessous : le clavier se range
      else if (r.articles.length === 1) location.href = lien(r.articles[0]);
      else if (!surPlace({ q })) location.href = catalogue({ q });
    });
    // clavier du téléphone ouvert : le tiroir s'arrête au-dessus, la dernière réponse reste visible
    const vue = window.visualViewport;
    if (vue) vue.addEventListener('resize', () => dlg.style.setProperty('--vue', Math.round(vue.height * vue.scale) + 'px'));
  }
  const catalogue = f => `${RACINE}index.html?${new URLSearchParams(f)}#catalogue`;
  // l'accueil filtre sa liste sans recharger la page (il répond à l'événement « catalogue ») ; ailleurs, le lien y mène
  function surPlace(filtre) {
    const pris = !document.dispatchEvent(new CustomEvent('catalogue', { detail: filtre, cancelable: true }));
    if (pris) dlg.close();
    return pris;
  }
  const nombre = n => n + (n > 1 ? ' articles' : ' article');
  const stock = p => { const m = typeof Stock !== 'undefined' && Stock.mot(p.distant || fichier(p)); const n = typeof Stock !== 'undefined' && Stock.prix && Stock.prix(p.distant || fichier(p)); return (n ? `<span class="prix">${Stock.da(n)}</span>` : '') + (m ? `<span class="stock">${m}</span>` : ''); };   // Disponible, Sur commande ou Épuisé, noté dans le CRM
  const ligne = p => `<li><a class="recherche-article" href="${esc(lien(p))}"><img src="${esc(vignette(p))}" alt="" width="64" height="80" loading="lazy" decoding="async">
    <span><span class="produit-marque">${esc(ok(p.marque) && ok(p.nom) ? p.marque : p.type || LIBELLES[p.cat])}</span><b>${esc(ok(p.nom) ? p.nom : p.marque)}</b>${stock(p)}</span></a></li>`;
  // garder : la boutique a répondu pendant la lecture, la liste reste à la même hauteur
  function montrer(garder) {
    if (!dlg || !dlg.open) return;
    const haut = garder === true ? corps.scrollTop : 0;
    const q = champ.value.trim(), tous = articles();
    effacer.hidden = !champ.value;
    if (!tous.length) {   // autre page que l'accueil : la liste arrive
      etat.textContent = attente ? 'Chargement du catalogue…' : 'Le catalogue ne se charge pas. Vérifiez votre connexion, ou demandez-nous.';
      corps.innerHTML = attente ? '' : `<a class="btn" target="_blank" rel="noopener" href="${esc(demander(q))}">Demander sur WhatsApp</a>`;
      return;
    }
    const choix = (f, t) => `<a class="recherche-choix" data-choix href="${esc(catalogue(f))}">${esc(t)}</a>`;
    const { articles: l, exact, corrige, marque, vide } = trouver(tous, q);
    if (vide) {
      const n = {}; tous.forEach(p => { if (ok(p.marque)) n[p.marque] = (n[p.marque] || 0) + 1; });
      etat.textContent = '';
      corps.innerHTML = `<h3>Marques</h3><p>${Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 10).map(m => choix({ marque: m }, m)).join('')}</p>
        <h3>Univers</h3><p>${Object.keys(UNIVERS).filter(c => tous.some(p => p.cat === c)).map(c => choix({ cat: c }, UNIVERS[c])).join('')}</p>`;
      return;
    }
    etat.textContent = exact ? `${nombre(l.length)}${corrige ? ` proche${l.length > 1 ? 's' : ''} de « ${q} »` : ''}` : marque ? `Pas encore d'article ${marque} en photo` : `Pas d'article en photo pour « ${q} »`;
    corps.innerHTML = exact
      ? `<ul>${l.slice(0, 20).map(ligne).join('')}</ul>${l.length > 1 ? `<a class="btn" data-choix href="${esc(catalogue({ q }))}">Voir ${l.length > 2 ? `les ${l.length}` : 'ces deux'} articles en grand</a>` : ''}
        <p class="recherche-autre">Un autre modèle ? <a target="_blank" rel="noopener" href="${esc(demander(q))}">Demandez-le sur WhatsApp</a></p>`
      : `<p class="recherche-autre">${marque ? 'La boutique propose cette marque : demandez-nous les modèles disponibles.' : "La boutique l'a peut-être : demandez-nous."}</p><a class="btn" target="_blank" rel="noopener" href="${esc(demander(q))}">Demander sur WhatsApp</a>
        ${l.length ? `<h3>Articles proches</h3><ul>${l.slice(0, 6).map(ligne).join('')}</ul>` : ''}`;
    corps.scrollTop = haut;
  }
  function ouvrir(q) {
    if (!dlg) construire();
    if (q) champ.value = q;
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('panier-ouvert'); }
    champ.focus(); champ.select();   // dans le même geste que l'appui : sans cela, l'iPhone n'ouvre pas son clavier
    const c = charger(); montrer(); c.then(() => montrer(true));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-recherche]'); if (!b) return;
    const menu = document.getElementById('menu-btn'), dansMenu = b.closest('.nav');
    if (dansMenu && menu.getAttribute('aria-expanded') === 'true') menu.click();   // le menu du téléphone se referme derrière
    retour = dansMenu ? menu : b;
    ouvrir(b.dataset.recherche);
  });

  return { trouver, charger, ouvrir, revoir: () => montrer(true), complet: () => complet };
})();
