// Articles publiés par la boutique depuis le CRM (photo, image et description), lus dans la base Supabase.
// Lecture seule : la clé ci-dessous est publique et ne donne accès qu'aux articles publiés.
// Si la base ne répond pas, le site montre son catalogue habituel, sans message d'erreur.
const Nouveautes = (() => {
  const BASE = 'https://uypjpahxwnjnjwsytrxh.supabase.co', CLE = 'sb_publishable_7Y-LhtLd0xAS5UK6u_rxFQ_3WJ1u34J';
  const MEMOIRE = 'maison2k-nouveautes';   // dernière liste reçue : affichée tout de suite à la visite suivante
  const CATS = { parfums: 'Parfums', montres: 'Montres', lunettes: 'Lunettes', bijoux: 'Bijoux', sacs: 'Sacs et maroquinerie' };
  // même forme que les lignes de PRODUITS (index.html) ; « distant » porte l'identifiant dans la base
  const propre = l => (Array.isArray(l) ? l : [])
    .filter(a => a && /^[0-9a-f-]{36}$/.test(a.id) && Object.keys(CATS).includes(a.categorie) && a.nom && /^[0-9a-f-]{36}\.(jpg|png)$/.test(a.image))
    .map(a => ({ distant: a.id, cat: a.categorie, marque: String(a.marque || ''), nom: String(a.nom), prix: '',
      photo: `${BASE}/storage/v1/object/public/articles-images/${a.image}`, coll: [], desc: String(a.description || '') }));
  function lire() { try { return propre(JSON.parse(localStorage.getItem(MEMOIRE))); } catch (e) { return []; } }
  // null : base injoignable, on garde ce qui est déjà affiché
  async function charger() {
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(`${BASE}/rest/v1/articles?select=id,marque,nom,categorie,description,image&statut=eq.publie&order=publie_le.desc&limit=200`,
        { headers: { apikey: CLE }, signal: stop.signal });
      if (!r.ok) return null;
      const l = await r.json();
      try { localStorage.setItem(MEMOIRE, JSON.stringify(l)); } catch (e) {}
      return propre(l);
    } catch (e) { return null; } finally { clearTimeout(minuteur); }
  }
  // Pages univers et marques : ces articles passent en tête de la grille (l'accueil a sa propre liste, voir index.html)
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const carte = a => `<article class="produit" data-crm><a class="produit-lien" href="../produits/article.html?id=${a.distant}"><div class="ph produit-photo"><img src="${esc(a.photo)}" alt="${esc([a.marque, a.nom].filter(Boolean).join(' '))} en vente chez Maison 2K, Hydra" loading="lazy" decoding="async"></div>${a.marque ? `<p class="produit-marque">${esc(a.marque)}</p>` : ''}<h3>${esc(a.nom)}</h3>${a.desc ? `<p class="produit-desc">${esc(a.desc).replace(/ (?=[:;?!»])/g, '\u00a0')}</p>` : ''}</a></article>`;
  function appliquer(l) {
    let grilles = [...document.querySelectorAll('.produits[data-cat]')];
    // page d'une marque : un rayon de plus pour une catégorie qui n'y est pas encore, les parfums Louis Vuitton par exemple
    const maison = grilles.length && grilles[0].dataset.marque;
    const manquent = maison ? Object.keys(CATS).filter(c => !grilles.some(g => g.dataset.cat === c) && l.some(a => a.marque === maison && a.cat === c)) : [];
    if (manquent.length) {
      const fin = grilles[grilles.length - 1];
      (fin.closest('.fiche-suite') || fin).insertAdjacentHTML('afterend', manquent.map(c => `<section class="fiche-suite"><h2>${CATS[c]} ${esc(maison)}</h2><div class="produits" data-cat="${c}" data-marque="${esc(maison)}"></div></section>`).join(''));
      grilles = [...document.querySelectorAll('.produits[data-cat]')];
    }
    grilles.forEach(grille => {
      const { cat, marque } = grille.dataset, texte = (c, s) => { const x = c.querySelector(s); return x ? x.textContent : ''; };
      grille.querySelectorAll('[data-crm]').forEach(c => c.remove());
      const deja = new Set([...grille.querySelectorAll('.produit')].map(c => texte(c, '.produit-marque') + '|' + texte(c, 'h3')));   // déjà au catalogue : une seule carte
      grille.insertAdjacentHTML('afterbegin', l.filter(a => a.cat === cat && (!marque || a.marque === marque) && !deja.has(a.marque + '|' + a.nom) && deja.add(a.marque + '|' + a.nom)).map(carte).join(''));
      // longue liste : 24 cartes, puis un bouton ; « ?tout » dans l'adresse garde la liste ouverte au retour d'une fiche
      if (grille.children.length > 32 && location.search !== '?tout' && !grille.classList.contains('abregee')) {
        grille.classList.add('abregee');
        grille.insertAdjacentHTML('afterend', '<p class="voir-tout"><button type="button" class="btn btn-trait">Voir toute la liste</button></p>');
        grille.nextElementSibling.firstChild.addEventListener('click', e => {
          grille.classList.remove('abregee'); e.target.parentElement.remove(); history.replaceState(null, '', '?tout');
          grille.children[24].querySelector('a').focus({ preventScroll: true });
        });
      }
    });
    if (grilles.length && typeof Stock !== 'undefined') Stock.appliquer();
    // liste des marques : une marque sans photo jusque-là mène maintenant à ses articles
    document.querySelectorAll('.marques-groupe[data-cat] .a-demander').forEach(x => {
      const cat = x.closest('[data-cat]').dataset.cat, marque = x.textContent;
      if (!l.some(a => a.cat === cat && a.marque === marque)) return;
      x.className = ''; x.removeAttribute('target'); x.href = `../index.html?${new URLSearchParams({ cat, marque })}#catalogue`;
    });
  }
  if (document.querySelector('.produits[data-cat], .marques-groupe[data-cat]')) { appliquer(lire()); charger().then(l => l && appliquer(l)); }
  return { lire, charger };
})();
