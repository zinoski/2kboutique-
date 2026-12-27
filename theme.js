// Commun à toutes les pages : la version claire ou sombre, le passage d'une page à l'autre, puis les réactions des boutons (en bas).
// Version claire ou sombre : suit le réglage du téléphone, puis le choix du visiteur (gardé dans son navigateur).
// Se charge dans l'en-tête de chaque page, avant l'affichage : la page s'ouvre tout de suite dans la bonne version.
// Les couleurs sont dans style.css (partie « Version claire »).
if (location.protocol === 'http:' && /(^|\.)maison-2k\.com$/.test(location.hostname)) location.replace('https' + location.href.slice(4));   // adresse tapée sans https : le partage et la copie d'un lien ne marchent qu'en https
(() => {
  const CLE = 'maison2k-theme', racine = document.documentElement, clairDemande = matchMedia('(prefers-color-scheme: light)');
  const reglage = () => clairDemande.matches ? 'clair' : 'sombre';
  const lire = () => { try { return localStorage.getItem(CLE); } catch (e) { return null; } };   // navigation privée : le choix vaut pour la page
  let choix = lire();

  function appliquer() {
    const theme = choix === 'clair' || choix === 'sombre' ? choix : reglage(), clair = theme === 'clair';
    const change = racine.dataset.theme && racine.dataset.theme !== theme;
    racine.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = clair ? '#F3EFE7' : '#111111';
    document.querySelectorAll('source[data-clair]').forEach(s => { s.media = clair ? 'all' : 'not all'; });
    document.querySelectorAll('.theme-btn').forEach(b => {
      b.title = 'Passer en version ' + (clair ? 'sombre' : 'claire');
      b.setAttribute('aria-label', b.title);
    });
    if (change) document.dispatchEvent(new Event('theme'));   // écouté par les vitrines 3D de l'accueil
  }

  function basculer() {
    const voulu = racine.dataset.theme === 'clair' ? 'sombre' : 'clair';
    choix = voulu === reglage() ? null : voulu;   // revenu au réglage du téléphone : le site le suit de nouveau
    try { if (choix) localStorage.setItem(CLE, choix); else localStorage.removeItem(CLE); } catch (e) {}
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(appliquer);
    else appliquer();
  }

  appliquer();
  document.addEventListener('DOMContentLoaded', () => {
    appliquer();
    document.querySelectorAll('.theme-btn').forEach(b => b.addEventListener('click', basculer));
  });
  clairDemande.addEventListener('change', appliquer);
  addEventListener('storage', e => { if (e.key === CLE || e.key === null) { choix = lire(); appliquer(); } });   // changé dans un autre onglet
  addEventListener('pageshow', e => { if (e.persisted) { choix = lire(); appliquer(); } });   // page retrouvée avec le bouton Retour
})();

// D'une page à l'autre : la photo de l'article glisse de la liste à sa fiche, et inversement (durées dans style.css).
// Un navigateur ancien, ou réglé sur « moins d'animations », change simplement de page.
(() => {
  // posée et lue ici : dans style.css, Chrome la découvre parfois après le premier affichage, et saute le passage
  const regle = document.createElement('style');
  regle.textContent = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}';
  document.head.append(regle); getComputedStyle(document.documentElement).color;
  const vue = i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  function lier(passage, adresse) {
    const carte = passage && adresse && [...document.querySelectorAll('a.produit-lien')].find(a => a.href === adresse), img = carte && carte.querySelector('img');
    if (!img || !vue(img)) return;
    const fiche = document.querySelector('.fiche-photo'), noter = (a, b) => { img.style.viewTransitionName = a; if (fiche) fiche.style.viewTransitionName = b; };
    noter('photo-article', 'none');   // un seul élément peut porter ce nom
    const fin = () => noter('', ''); passage.finished.then(fin, fin); passage.ready.catch(() => {});
  }
  // à l'aller, la photo part de la carte touchée ; au retour, elle rejoint la carte de l'article qu'on quitte
  addEventListener('pageswap', e => { const a = e.activation; if (a && a.navigationType !== 'traverse') lier(e.viewTransition, a.entry && a.entry.url); });
  addEventListener('pagereveal', e => { const a = window.navigation && navigation.activation; if (a && a.navigationType === 'traverse') lier(e.viewTransition, a.from && a.from.url); });
  // la page d'un article (5 Ko, sans ses photos) se prépare dès que le doigt ou la souris la vise
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const s = document.createElement('script'); s.type = 'speculationrules';
    s.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: 'a.produit-lien, a.recherche-article' }, eagerness: 'conservative' }] });
    document.head.append(s);
  }
})();

// Boutons
document.addEventListener('DOMContentLoaded', () => {
  // Safari sur iPhone n'affiche l'enfoncement d'un bouton (:active) que si la page écoute le doigt
  document.body.addEventListener('touchstart', () => {}, { passive: true });

  // Bouton WhatsApp flottant (téléphones et tablettes) : il s'efface là où un bouton équivalent est déjà à l'écran
  const wa = document.querySelector('.wa-float'), vus = new Set();
  if (!wa || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? vus.add(e.target) : vus.delete(e.target));
    wa.classList.toggle('efface', vus.size > 0);
  }, { rootMargin: `-${document.querySelector('.header').offsetHeight}px 0px -16px` });   // caché derrière l'en-tête = pas à l'écran
  document.querySelectorAll('.hero-actions, .marques-phares, #catalogue .outils, #produits, main .btn[href*="wa.me"]').forEach(el => io.observe(el));
});
