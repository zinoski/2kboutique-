// Stock noté par la boutique depuis le CRM : disponible, sur commande ou épuisé, jamais une quantité. Lecture seule, clé publique.
// Un article est désigné par le nom de sa page (produits/<nom>.html), ou par son identifiant s'il vient du CRM (article.html?id=…).
// Rien de noté, ou base injoignable : aucun mot à l'écran.
const Stock = (() => {
  const BASE = 'https://uypjpahxwnjnjwsytrxh.supabase.co', CLE = 'sb_publishable_7Y-LhtLd0xAS5UK6u_rxFQ_3WJ1u34J';
  const MEMOIRE = 'maison2k-stock', JOUR = 864e5;   // dernière liste reçue : montrée tout de suite à la visite suivante, un jour au plus
  const MOTS = { disponible: 'Disponible', sur_commande: 'Sur commande', epuise: 'Épuisé' };
  const ranger = l => new Map((Array.isArray(l) ? l : []).filter(x => x && typeof MOTS[x.etat] === 'string').map(x => [x.cle, MOTS[x.etat]]));
  let mots = new Map();
  try { const m = JSON.parse(localStorage.getItem(MEMOIRE)); if (Date.now() - m.le < JOUR) mots = ranger(m.liste); } catch (e) {}
  const mot = cle => mots.get(cle) || '';
  // vrai si la base a répondu
  async function charger() {
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(`${BASE}/rest/v1/site_stock?select=cle,etat&order=cle&limit=1000`, { headers: { apikey: CLE }, signal: stop.signal });
      if (!r.ok) return false;
      const liste = await r.json(); mots = ranger(liste);
      try { localStorage.setItem(MEMOIRE, JSON.stringify({ le: Date.now(), liste })); } catch (e) {}
      return true;
    } catch (e) { return false; } finally { clearTimeout(minuteur); }
  }
  // Le mot est posé juste après l'élément : sous le texte d'une carte, sous le nom d'une fiche
  function poser(el, adresse) {
    const m = mot((adresse.match(/[?&]id=([0-9a-f-]{36})/) || adresse.match(/([a-z0-9-]+)(?:\.html)?(?:[?#]|$)/) || [])[1]);
    if (el.nextElementSibling && el.nextElementSibling.matches('.stock')) el.nextElementSibling.remove();
    if (m) el.insertAdjacentHTML('afterend', `<p class="stock">${m}</p>`);
  }
  function appliquer() {
    document.querySelectorAll('a.produit-lien').forEach(a => poser(a, a.getAttribute('href')));
    const nom = document.querySelector('.fiche h1'); if (nom) poser(nom, location.pathname + location.search);
  }
  // l'accueil redessine sa liste lui-même, voir index.html
  if (document.querySelector('main.page-univers')) { appliquer(); charger().then(r => r && appliquer()); }
  return { mot, charger, appliquer };
})();
