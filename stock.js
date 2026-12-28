// Stock noté par la boutique depuis le CRM : disponible, sur commande ou épuisé, jamais une quantité. Lecture seule, clé publique.
// Un article est désigné par le nom de sa page (produits/<nom>.html), ou par son identifiant s'il vient du CRM (article.html?id=…).
// Rien de noté, ou base injoignable : aucun mot à l'écran.
// Prix de vente noté dans le CRM : affiché au-dessus du mot. Sans prix noté, le site garde « Demander le prix ».
const Stock = (() => {
  const BASE = 'https://uypjpahxwnjnjwsytrxh.supabase.co', CLE = 'sb_publishable_7Y-LhtLd0xAS5UK6u_rxFQ_3WJ1u34J';
  const MEMOIRE = 'maison2k-stock', MEMOIRE_PRIX = 'maison2k-prix', JOUR = 864e5;   // dernière liste reçue : montrée tout de suite à la visite suivante, un jour au plus
  const MOTS = { disponible: 'Disponible', sur_commande: 'Sur commande', epuise: 'Épuisé' };
  const ranger = l => new Map((Array.isArray(l) ? l : []).filter(x => x && typeof MOTS[x.etat] === 'string').map(x => [x.cle, MOTS[x.etat]]));
  const rangerPrix = l => new Map((Array.isArray(l) ? l : []).filter(x => x && Number.isSafeInteger(x.prix_da) && x.prix_da > 0).map(x => [x.cle, x.prix_da]));
  const lire = (ou, f) => { try { const m = JSON.parse(localStorage.getItem(ou)); if (Date.now() - m.le < JOUR) return f(m.liste); } catch (e) {} return new Map(); };
  let mots = lire(MEMOIRE, ranger), tarifs = lire(MEMOIRE_PRIX, rangerPrix);
  const mot = cle => mots.get(cle) || '';
  const prix = cle => tarifs.get(cle) || null;   // en dinars
  const da = n => n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0DA';
  // la liste, ou null si la base n'a pas répondu
  async function demander(table, ou) {
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(`${BASE}/rest/v1/${table}&order=cle&limit=1000`, { headers: { apikey: CLE }, signal: stop.signal });
      if (!r.ok) return null;
      const liste = await r.json();
      try { localStorage.setItem(ou, JSON.stringify({ le: Date.now(), liste })); } catch (e) {}
      return liste;
    } catch (e) { return null; } finally { clearTimeout(minuteur); }
  }
  // vrai si la base a répondu
  async function charger() {
    const [s, p] = await Promise.all([demander('site_stock?select=cle,etat', MEMOIRE), demander('articles_prix?select=cle,prix_da', MEMOIRE_PRIX)]);
    if (s) mots = ranger(s);
    if (p) tarifs = rangerPrix(p);
    return !!(s || p);
  }
  const cleDe = adresse => (adresse.match(/[?&]id=([0-9a-f-]{36})/) || adresse.match(/([a-z0-9-]+)(?:\.html)?(?:[?#]|$)/) || [])[1];
  // Le prix et le mot sont posés juste après l'élément : sous le texte d'une carte, sous le nom d'une fiche
  function poser(el, adresse) {
    const cle = cleDe(adresse), m = mot(cle), n = prix(cle);
    while (el.nextElementSibling && el.nextElementSibling.matches('.stock, .prix')) el.nextElementSibling.remove();
    el.insertAdjacentHTML('afterend', (n ? `<p class="prix">${da(n)}</p>` : '') + (m ? `<p class="stock">${m}</p>` : ''));
  }
  function appliquer() {
    document.querySelectorAll('a.produit-lien').forEach(a => poser(a, a.getAttribute('href')));
    const nom = document.querySelector('.fiche h1'); if (nom) poser(nom, location.pathname + location.search);
    // fiche : le prix est écrit au-dessus, le bouton ne le demande plus
    const b = nom && nom.parentElement.querySelector('.fiche-actions a.btn'), sans = 'disponible%2C%20et%20%C3%A0%20quel%20prix%20%3F', avec = 'disponible%20%3F';
    if (!b || !/^(Demander le prix|WhatsApp)$/.test(b.textContent)) return;
    const n = prix(cleDe(location.pathname + location.search));
    b.textContent = n ? 'WhatsApp' : 'Demander le prix';
    b.href = n ? b.href.replace(sans, avec) : b.href.replace(avec, sans);
  }
  // l'accueil redessine sa liste lui-même, voir index.html
  if (document.querySelector('main.page-univers')) { appliquer(); charger().then(r => r && appliquer()); document.addEventListener('article', appliquer); }   // « article » : fiche venue du CRM, remplie après coup
  return { mot, prix, da, charger, appliquer };
})();
