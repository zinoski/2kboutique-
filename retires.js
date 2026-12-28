// Articles du catalogue retirés du site par la boutique depuis le CRM (vendus, par exemple). Lecture seule, clé publique.
// Un article est désigné par le nom de sa page : produits/<nom>.html. Base injoignable : rien ne change à l'écran.
const Retires = (() => {
  const BASE = 'https://uypjpahxwnjnjwsytrxh.supabase.co', CLE = 'sb_publishable_7Y-LhtLd0xAS5UK6u_rxFQ_3WJ1u34J';
  const MEMOIRE = 'maison2k-retires';   // dernière liste reçue : appliquée tout de suite à la visite suivante
  const propre = l => new Set((Array.isArray(l) ? l : []).map(x => x && x.cle).filter(c => /^[a-z0-9-]+$/.test(c)));
  function lire() { try { return propre(JSON.parse(localStorage.getItem(MEMOIRE))); } catch (e) { return new Set(); } }
  async function charger() {
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(`${BASE}/rest/v1/site_retires?select=cle&order=cle&limit=1000`, { headers: { apikey: CLE }, signal: stop.signal });
      if (!r.ok) return null;
      const l = await r.json();
      try { localStorage.setItem(MEMOIRE, JSON.stringify(l)); } catch (e) {}
      return propre(l);
    } catch (e) { return null; } finally { clearTimeout(minuteur); }
  }
  // Pages univers, marques et fiches (l'accueil a sa propre liste, voir index.html)
  function appliquer(retires) {
    const page = a => (a.getAttribute('href').match(/([a-z0-9-]+)\.html$/) || [])[1];
    document.querySelectorAll('.produit').forEach(c => { const a = c.querySelector('a.produit-lien'); if (a) c.hidden = retires.has(page(a)); });
    const ajout = document.getElementById('ajout'), ici = (location.pathname.match(/\/produits\/([a-z0-9-]+)(?:\.html)?$/) || [])[1];
    if (!ajout || !ici || ici === 'article') return;
    const parti = retires.has(ici), prix = ajout.parentElement.querySelector('a.btn');
    let avis = document.getElementById('avis-retire');
    if (!avis) { avis = document.createElement('p'); avis.id = 'avis-retire'; avis.className = 'fiche-avis'; avis.textContent = 'Cet article n\'est plus disponible à la boutique.'; ajout.parentElement.before(avis); prix.dataset.lien = prix.href; }
    avis.hidden = !parti; ajout.hidden = parti;
    prix.textContent = parti ? 'Demander un article proche' : 'Demander le prix';
    prix.href = parti ? prix.dataset.lien.replace(/text=.*/, 'text=' + encodeURIComponent('Bonjour Maison 2K, je cherche un article proche de celui-ci : ' + document.title.split(' | ')[0])) : prix.dataset.lien;
    if (typeof Stock !== 'undefined') Stock.appliquer();   // le bouton d'un article dont le prix est affiché
  }
  if (document.querySelector('main.page-univers')) { appliquer(lire()); charger().then(r => r && appliquer(r)); }
  return { lire, charger };
})();
