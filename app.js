/* Noctiloom Studio – boutique.
   Principe : chaque page tient exactement dans l'écran. Le contenu est découpé en onglets et en pages
   (flèches précédent / suivant) au lieu de défiler ; le nombre d'éléments par page se calcule d'après la
   place réellement disponible. Si un texte ne tient vraiment pas, seul son panneau défile.
   Les données viennent de catalog.json ; la bibliothèque (favoris, récents) reste dans le navigateur.
   Interface sobre : aucune animation. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const main = $('#contenu');
  const titre = $('#titre');

  // En dessous de ce nombre de jeux jouables : pas de filtre.
  const SEUIL_CATALOGUE = 4;

  // Échappe le texte venant du catalogue avant de l'insérer dans la page.
  const artImg = (g, cls, attrs) => (g.banner ? `<img${cls ? ` class="${cls}"` : ''} src="${esc(g.banner)}" alt="" ${attrs || ''} style="object-position:${esc(g.focus || '50% 50%')}">` : '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Stockage local protégé : le navigateur peut le refuser (navigation privée, etc.).
  const store = {
    get(key, def) { try { const v = localStorage.getItem('noctiloom:' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(key, val) { try { localStorage.setItem('noctiloom:' + key, JSON.stringify(val)); } catch (e) { /* ignoré */ } }
  };

  let cat = null;                       // catalogue chargé
  let query = '';                       // texte de la recherche
  let tagFilter = '';                   // étiquette choisie dans le filtre
  const state = { accueil: 'jeux', biblio: 'favoris', biblioJeu: '', apropos: 'studio', profil: 'profil', fiche: 'apercu', ficheJeu: '' };
  let pageIdx = 0;                      // page courante de la liste affichée
  let paged = null;                     // liste paginée affichée : { panel, pager, kind, items, vide }
  let observer = null;                  // surveille la taille du panneau pour recalculer les pages
  let vue = '';                         // vue affichée : accueil, jeu, bibliotheque, nouveautes, a-propos
  let recalcul = false;                 // évite de recalculer la liste en boucle

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 14.500 3 8.500C3 5.500 5.300 4 7.500 4c1.700 0 3.400 1 4.500 2.700C13.100 5 14.800 4 16.500 4 18.700 4 21 5.500 21 8.500 21 14.500 12 21 12 21z"/></svg>';

  /* ---------- Données et utilitaires ---------- */
  const gameUrl = (g) => `https://${cat.org.toLowerCase()}.github.io/${g.repo}/`;
  const byId = (id) => cat.games.find((g) => g.id === id);
  const liveGames = () => cat.games.filter((g) => !g.soon);
  const soonGames = () => cat.games.filter((g) => g.soon);
  // N'accepte que des liens https (les liens du catalogue ne doivent jamais pouvoir exécuter du code).
  const lienSur = (u) => typeof u === 'string' && /^https:\/\//.test(u);
  const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const favs = () => store.get('favoris', []);
  const isFav = (id) => favs().includes(id);
  const recents = () => store.get('recents', []);

  // Couleur propre à un jeu, appliquée en variable CSS sur sa carte, son héros ou sa fiche.
  const themeVars = (g) => `--ac:${esc(g.accent || '#8b7bff')};--on-ac:${esc(g.onAccent || '#ffffff')}`;

  function toggleFav(id) {
    const list = favs();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    store.set('favoris', list);
  }
  function pushRecent(id) {
    const list = recents().filter((r) => r.id !== id);
    list.unshift({ id, t: Date.now() });
    store.set('recents', list.slice(0, 12));
  }

  /* ---------- Morceaux d'interface ---------- */
  const tagsHtml = (g) => `<div class="tags">${g.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;

  function cardHtml(g) {
    const label = g.soon ? `Suivre ${g.name}` : `Ajouter ${g.name} aux favoris`;
    return `<article class="card${g.soon ? ' soon' : ''}" style="${themeVars(g)}">
      <a class="card-link" href="#/jeu/${esc(g.id)}" aria-label="${esc(g.name)} : voir la fiche">
        <div class="art">
          ${artImg(g, '', 'loading="lazy"')}
        </div>
        <div class="tx">
          <div class="tt"><h3>${esc(g.name)}</h3><p>${esc(g.tagline)}</p></div>
          <span class="prix${g.soon ? ' soon' : ''}">${g.soon ? 'Bientôt' : 'Gratuit'}</span>
        </div>
      </a>
      <button class="fav" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}" aria-label="${esc(label)}" title="${g.soon ? 'Suivre' : 'Favori'}">${HEART}</button>
    </article>`;
  }

  function newsItemHtml(n) {
    const g = n.game ? byId(n.game) : null;
    return `<article class="ni">
      <div class="d">${esc(fmtDate(n.date))}</div>
      <div>
        ${g ? `<a class="jeu" href="#/jeu/${esc(g.id)}">${esc(g.name)}</a>` : '<span class="jeu">Noctiloom Studio</span>'}
        <b>${esc(n.title)}</b>
        <p>${esc(n.text)}</p>
      </div>
    </article>`;
  }

  const tabsHtml = (list, current) => list.map(([k, l]) => `<button class="tab" type="button" role="tab" data-tab="${k}" aria-selected="${current === k}">${l}</button>`).join('');
  const matches = (g, q) => [g.name, g.subtitle, g.tagline, g.description, ...g.tags].join(' ').toLowerCase().includes(q);

  /* ---------- Listes paginées ---------- */
  // Combien de cartes tiennent dans le panneau : colonnes d'après la largeur, lignes d'après la hauteur.
  function dispositionCartes(w, h) {
    const gap = 12, minL = 230, minH = 190;
    return {
      cols: Math.max(1, Math.min(4, Math.floor((w + gap) / (minL + gap)))),
      rows: Math.max(1, Math.min(2, Math.floor((h + gap) / (minH + gap))))
    };
  }

  function renderPaged() {
    if (!paged) return;
    const { panel, pager, kind, items, vide } = paged;
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    if (!items.length) { panel.innerHTML = vide; pager.innerHTML = ''; return; }

    let par, dispo = null;
    if (kind === 'news') par = Math.max(1, Math.floor((h + 8) / 94));
    else { dispo = dispositionCartes(w, h); par = dispo.cols * dispo.rows; }

    let pages, tranche;
    for (;;) {
      pages = Math.max(1, Math.ceil(items.length / par));
      pageIdx = Math.min(pageIdx, pages - 1);
      tranche = items.slice(pageIdx * par, pageIdx * par + par);
      if (kind === 'news') {
        panel.innerHTML = `<div class="news">${tranche.map(newsItemHtml).join('')}</div>`;
        // Si les nouveautés dépassent du panneau (texte qui passe sur plusieurs lignes), on en affiche moins par page.
        if (par > 1 && panel.scrollHeight > panel.clientHeight + 1) { par--; continue; }
        // Même avec une seule nouveauté, si elle ne tient pas : seul le panneau défile (jamais la page).
        panel.classList.toggle('scroll', panel.scrollHeight > panel.clientHeight + 1);
      } else {
        panel.classList.remove('scroll');
        const cols = Math.min(dispo.cols, tranche.length);
        const lignes = Math.min(dispo.rows, Math.ceil(tranche.length / cols));
        panel.innerHTML = `<div class="cards" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${lignes},minmax(0,1fr));${tranche.length === 1 ? 'max-width:520px' : ''}">${tranche.map(cardHtml).join('')}</div>`;
      }
      break;
    }

    pager.innerHTML = pages > 1
      ? `<button type="button" id="pp" aria-label="Page précédente" ${pageIdx === 0 ? 'disabled' : ''}>‹</button><span aria-live="polite">${pageIdx + 1} / ${pages}</span><button type="button" id="pn" aria-label="Page suivante" ${pageIdx === pages - 1 ? 'disabled' : ''}>›</button>`
      : '';
    if (pages > 1) {
      $('#pp', pager).addEventListener('click', () => { pageIdx--; renderPaged(); });
      $('#pn', pager).addEventListener('click', () => { pageIdx++; renderPaged(); });
    }
    // L'apparition ou la disparition de la pagination peut changer la hauteur de la rangée d'onglets (retour à
    // la ligne) et donc la taille du panneau : on recalcule tout de suite, une seule fois.
    if (!recalcul && (panel.clientHeight !== h || panel.clientWidth !== w)) { recalcul = true; renderPaged(); recalcul = false; }
  }

  // Affiche une liste dans un panneau et la recalcule quand la taille du panneau change.
  function monterListe(cfg) {
    paged = cfg;
    pageIdx = 0;
    if (observer) observer.disconnect();
    renderPaged();
    if ('ResizeObserver' in window) { observer = new ResizeObserver(() => renderPaged()); observer.observe(cfg.panel); }
  }

  // Navigation clavier entre onglets : flèches gauche et droite.
  function clavierOnglets(liste) {
    liste.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = $$('.tab', liste);
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus(); next.click();
    });
  }

  /* ---------- Accueil ---------- */
  function viewAccueil() {
    document.title = 'Noctiloom Studio';
    titre.innerHTML = '<h1>Boutique</h1>';
    const live = liveGames();
    const grand = live.length >= SEUIL_CATALOGUE;
    const selection = creerSelectionVitrine(cat.games);
    const principal = selection.principal;
    const autres = selection.suivants();

    const onglets = [['jeux', 'Nos jeux']];
    if (soonGames().length) onglets.push(['bientot', 'Bientôt']);
    onglets.push(['actus', 'Nouveautés']);
    if (!onglets.some(([k]) => k === state.accueil)) state.accueil = 'jeux';
    const tags = [...new Set(live.flatMap((g) => g.tags))].sort((a, b) => a.localeCompare(b, 'fr'));

    main.innerHTML = `<div class="page">
      ${principal ? `<div class="vitrine${autres.length ? ' multi' : ''}">
        ${banniereVitrine(principal)}
        ${autres.length ? `<aside class="decouvertes" aria-label="Autres jeux">
          <div class="decouvertes-entete"><span>À découvrir</span>${selection.rotation ? '<button class="rotation-vitrine" type="button" aria-label="Afficher une autre sélection" title="Autres jeux">↻</button>' : ''}</div>
          <ul class="decouvertes-liste" aria-live="polite">${autres.map(carteVitrine).join('')}</ul>
        </aside>` : ''}
      </div>` : '<div></div>'}
      <div class="below">
        <div class="tabs" role="tablist" id="tabs">
          ${tabsHtml(onglets, state.accueil)}
          <div class="tools">
            ${grand ? `<select class="filtre" id="filtre" aria-label="Filtrer par étiquette"><option value="">Toutes</option>${tags.map((t) => `<option value="${esc(t)}"${t === tagFilter ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
            <div class="pager" id="pager"></div>
          </div>
        </div>
        <div class="panel" id="panel"></div>
      </div>
    </div>`;

    $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => { state.accueil = b.dataset.tab; majOngletsAccueil(); majListeAccueil(); }));
    clavierOnglets($('#tabs'));
    const f = $('#filtre');
    if (f) f.addEventListener('change', () => { tagFilter = f.value; majListeAccueil(); });
    const rotation = $('.rotation-vitrine');
    if (rotation) rotation.addEventListener('click', () => {
      $('.decouvertes-liste').innerHTML = selection.suivants().map(carteVitrine).join('');
    });
    majOngletsAccueil();
    majListeAccueil();
  }

  // Pendant une recherche, les résultats s'affichent dans l'onglet « Nos jeux ».
  function majOngletsAccueil() {
    const actif = query.trim() ? 'jeux' : state.accueil;
    $$('#tabs .tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === actif)));
    const f = $('#filtre'); if (f) f.hidden = !!query.trim() || actif !== 'jeux';
  }

  function majListeAccueil() {
    const q = query.trim().toLowerCase();
    let kind = 'cards', items, vide;
    if (q) {
      items = cat.games.filter((g) => matches(g, q));
      vide = '<div class="empty"><strong>Aucun jeu trouvé</strong>Essayez un autre mot.</div>';
    } else if (state.accueil === 'actus') {
      kind = 'news'; items = cat.news; vide = '<div class="empty">Aucune nouveauté pour le moment.</div>';
    } else if (state.accueil === 'bientot') {
      items = soonGames(); vide = '<div class="empty">Aucun jeu à venir pour le moment.</div>';
    } else {
      items = liveGames().filter((g) => !tagFilter || g.tags.includes(tagFilter));
      vide = '<div class="empty"><strong>Aucun jeu trouvé</strong>Essayez une autre étiquette.</div>';
    }
    monterListe({ panel: $('#panel'), pager: $('#pager'), kind, items, vide });
  }

  /* ---------- Sélection de la vitrine ---------- */
  function creerSelectionVitrine(jeux, alea = Math.random) {
    const disponibles = jeux.filter(g => !g.soon);
    const principal = disponibles.find(g => g.featured) || disponibles[0] || jeux[0];
    const melanger = liste => {
      const copie = [...liste];
      for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(alea() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
      }
      return copie;
    };
    const autres = jeux.filter(g => g.id !== principal?.id);
    const jouables = melanger(autres.filter(g => !g.soon));
    const futurs = melanger(autres.filter(g => g.soon));
    const nbJouables = Math.min(2, jouables.length);
    const nbFuturs = Math.min(2 - nbJouables, futurs.length);
    const rotation = jouables.length > nbJouables || (nbFuturs > 0 && futurs.length > nbFuturs);
    let indexJouables = 0, indexFuturs = 0;
    const prendre = (liste, debut, nombre) => Array.from({ length: nombre }, (_, i) => liste[(debut + i) % liste.length]);
    return {
      principal,
      rotation,
      suivants() {
        const cartes = [...prendre(jouables, indexJouables, nbJouables), ...prendre(futurs, indexFuturs, nbFuturs)];
        if (jouables.length) indexJouables = (indexJouables + nbJouables) % jouables.length;
        if (futurs.length) indexFuturs = (indexFuturs + nbFuturs) % futurs.length;
        return cartes;
      }
    };
  }

  function carteVitrine(g) {
    return `<li><a class="decouverte${g.banner ? ' avec-visuel' : ''}" href="#/jeu/${esc(g.id)}" style="${themeVars(g)}" aria-label="${esc(g.name)} : ${g.soon ? 'Bientôt' : 'Disponible'}, voir la fiche">
      ${artImg(g, 'decouverte-art', 'loading="lazy"')}
      <span class="decouverte-txt"><strong>${esc(g.name)}</strong><small>${g.soon ? 'Bientôt' : 'Disponible · Gratuit'}</small></span>
    </a></li>`;
  }

  function banniereVitrine(g) {
    return `<section class="hero" aria-label="Jeu à la une" id="hero" style="${themeVars(g)}">
      ${artImg(g, 'art', 'fetchpriority="high"')}
      <div class="in">
        <span class="eb">${g.soon ? 'Bientôt' : 'À la une'}</span>
        <h2>${esc(g.name)}</h2>
        <span class="sub">${esc(g.subtitle || '')}</span>
        <p>${esc(g.tagline)}</p>
        <div class="acts">
          ${g.soon ? '' : `<a class="btn primary" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer</a>`}
          <a class="btn" href="#/jeu/${esc(g.id)}">Voir la fiche</a>
        </div>
      </div>
    </section>`;
  }

  /* Sauvegarde Last Signal : état privé, lu sur le serveur, jamais déduit du stockage local. */
  let lectureSauvegarde = 0;
  function sauvegardeHtml(g) {
    return g.id === 'last-signal' && !g.soon
      ? '<div class="box"><h4>Sauvegarde du compte</h4><p id="last-signal-cloud-status" role="status" aria-live="polite">Vérification du compte…</p><p class="dim">Pour lier ou reprendre votre partie : Last Signal, Options → Sauvegarde → Gérer.</p><button class="btn" type="button" data-cloud-refresh>Actualiser</button></div>'
      : '';
  }
  async function rafraichirSauvegarde() {
    const cible = $('#last-signal-cloud-status');
    if (!cible) return;
    const numero = ++lectureSauvegarde;
    const actuel = () => numero === lectureSauvegarde && cible.isConnected;
    const afficher = texte => { if (actuel()) cible.textContent = texte; };
    if (!NC?.partie?.lireSure) { afficher('Service de sauvegarde indisponible.'); return; }
    const e = NC.etat();
    if (!e.connecte) {
      afficher(e.pret ? 'Connectez-vous à Noctiloom pour vérifier votre sauvegarde.' : 'Vérification de la connexion…');
      return;
    }
    const i = NC.partie.identite();
    if (!i) { afficher('Vérification de la connexion…'); return; }
    afficher('Vérification de la sauvegarde en ligne…');
    try {
      const r = await NC.partie.lireSure('last-signal');
      const apres = NC.partie.identite();
      if (!actuel() || !apres || apres.uid !== i.uid || apres.session !== i.session) return;
      if (!r?.ok) {
        afficher(r?.raison === 'permission-denied' ? 'Firebase refuse la lecture de cette sauvegarde.' : 'Impossible de vérifier la sauvegarde en ligne. Réessayez.');
        return;
      }
      if (r.uid !== i.uid || r.session !== i.session) return;
      afficher(r.existe ? 'Sauvegarde présente sur votre compte · dernier enregistrement : ' + new Date(r.maj).toLocaleString('fr-FR') + '.' : 'Aucune sauvegarde en ligne pour ce compte. Liez votre partie dans le jeu.');
    } catch { afficher('Impossible de vérifier la sauvegarde en ligne. Réessayez.'); }
  }

  /* ---------- Fiche d'un jeu ---------- */
  function viewJeu(id) {
    const g = byId(id);
    if (!g) return viewIntrouvable();
    document.title = `${g.name} · Noctiloom Studio`;
    titre.innerHTML = '<a class="back" href="#/">‹ Boutique</a>';
    if (state.ficheJeu !== id) { state.ficheJeu = id; state.fiche = 'apercu'; }
    // On change d'onglet : l'ancienne liste paginée (si elle existait) n'est plus affichée.
    if (observer) { observer.disconnect(); observer = null; }
    paged = null;

    const actus = cat.news.filter((n) => n.game === g.id);
    // Médias : la bannière, les vraies captures du jeu, puis l'affiche s'il y en a une.
    const medias = [...(g.banner ? [{ src: g.banner, alt: `Bannière de ${g.name}` }] : []), ...(g.screenshots || []),
      ...(g.poster && !g.soon ? [{ src: g.poster, alt: `Affiche de ${g.name}` }] : [])];
    const onglets = [['apercu', 'Aperçu']];
    if (actus.length) onglets.push(['actus', 'Nouveautés']);
    if (!onglets.some(([k]) => k === state.fiche)) state.fiche = 'apercu';

    const favLabel = g.soon ? 'Suivre ce jeu' : 'Favori';
    const favBtn = `<button class="btn fav-btn${g.soon ? ' primary' : ''}" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}" aria-label="${g.soon ? 'Suivre ce jeu' : 'Ajouter aux favoris'}">${HEART}<span class="lbl">${favLabel}</span></button>`;
    const actions = g.soon ? favBtn : `
      <a class="btn primary" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer</a>
      <a class="btn" href="${esc(gameUrl(g))}?install=1" target="_blank" rel="noopener" data-play="${esc(g.id)}" data-install-manifest="${esc(gameUrl(g))}manifest.webmanifest" data-install-id="/${esc(g.repo)}/" title="Ouvre le jeu avec le bouton « Installer le jeu » sur l'écran d'accueil">Installer</a>
      ${favBtn}`;

    let contenu = '';
    if (state.fiche === 'apercu') {
      contenu = `<div class="steam">
        <div class="media" data-shots>
          ${medias.length ? `<button class="shot-main" type="button" id="shot-main" aria-label="Agrandir l'image"><img src="${esc(medias[0].src)}" alt="${esc(medias[0].alt)}"></button>` : '<div></div>'}
          ${medias.length > 1 ? `<div class="thumbs">${medias.map((s, i) => `<button class="shot-thumb" type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Image ${i + 1} sur ${medias.length}"><img src="${esc(s.src)}" alt=""></button>`).join('')}</div>` : '<div></div>'}
        </div>
        <div class="cote">
          <p class="desc">${esc(g.description)}</p>
          <dl class="facts">
            <div><dt>Développeur</dt><dd>Noctiloom Studio</dd></div>
            <div><dt>Éditeur</dt><dd>Noctiloom Studio</dd></div>
            <div><dt>Plateforme</dt><dd>${esc(g.plateforme || (g.soon ? 'Navigateur' : 'Navigateur, installable'))}</dd></div>
            <div><dt>Prix</dt><dd>${esc(g.prix || (g.soon ? 'À préciser' : 'Gratuit, sans compte'))}</dd></div>
            <div><dt>Mises à jour</dt><dd>Automatiques</dd></div>
          </dl>
          <ul class="feat">${(g.features || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          ${tagsHtml(g)}
          ${sauvegardeHtml(g)}
        </div>
      </div>`;
    }

    main.innerHTML = `<div class="fiche${onglets.length > 1 ? '' : ' sans-onglets'}" style="${themeVars(g)}">
      <header class="f-tete" aria-label="${esc(g.name)}">
        ${artImg(g, 'art')}
        <div class="t"><h2>${esc(g.name)}</h2><span class="sub">${esc(g.subtitle || '')}</span></div>
        <div class="achat"><span class="prix${g.soon ? ' soon' : ''}">${g.soon ? 'Bientôt' : 'Gratuit'}</span><div class="acts">${actions}</div></div>
      </header>
      ${onglets.length > 1 ? `<div class="tabs" role="tablist" id="tabs">${tabsHtml(onglets, state.fiche)}<div class="tools"><div class="pager" id="pager"></div></div></div>` : ''}
      <div class="panel${state.fiche === 'actus' ? '' : ' scroll'}" id="panel">${contenu}</div>
    </div>`;

    $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => { state.fiche = b.dataset.tab; viewJeu(id); }));
    if ($('#tabs')) clavierOnglets($('#tabs'));
    initGalerie(medias);
    void rafraichirSauvegarde();
    if (state.fiche === 'actus') monterListe({ panel: $('#panel'), pager: $('#pager'), kind: 'news', items: actus, vide: '<div class="empty">Aucune nouveauté pour ce jeu.</div>' });
  }

  /* ---------- Galerie et visionneuse ---------- */
  const lb = $('#lightbox');
  let lbList = [], lbIndex = 0;
  function lbShow(n) {
    lbIndex = (n + lbList.length) % lbList.length;
    const s = lbList[lbIndex];
    $('#lb-img').src = s.src; $('#lb-img').alt = s.alt;
    const multi = lbList.length > 1;
    $('#lb-prev').hidden = !multi; $('#lb-next').hidden = !multi;
  }
  function initGalerie(shots) {
    const box = $('[data-shots]');
    if (!box || !shots || !shots.length) return;
    let cur = 0;
    const setMain = (n) => {
      cur = n;
      const img = $('#shot-main img');
      img.src = shots[n].src; img.alt = shots[n].alt;
      $$('.shot-thumb', box).forEach((t, k) => t.setAttribute('aria-pressed', String(k === n)));
    };
    $$('.shot-thumb', box).forEach((t) => t.addEventListener('click', () => setMain(Number(t.dataset.i))));
    $('#shot-main').addEventListener('click', () => { lbList = shots; lbShow(cur); lb.showModal(); });
  }
  $('#lb-close').addEventListener('click', () => lb.close());
  $('#lb-prev').addEventListener('click', () => lbShow(lbIndex - 1));
  $('#lb-next').addEventListener('click', () => lbShow(lbIndex + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
    if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
  });

  /* ---------- Bibliothèque : liste à gauche, détail du jeu choisi à droite ---------- */
  let biblioRefresh = null;   // redessine la bibliothèque (après un ajout ou un retrait de favori)

  function viewBibliotheque() {
    document.title = 'Bibliothèque · Noctiloom Studio';
    titre.innerHTML = '<h1>Bibliothèque</h1>';
    main.innerHTML = `<div class="page list"><div class="below">
      <div class="tabs" role="tablist" id="tabs">
        ${tabsHtml([['favoris', 'Favoris et suivis'], ['recents', 'Joués récemment']], state.biblio)}
      </div>
      <div class="panel" id="panel"></div>
    </div></div>`;
    const etroit = () => window.matchMedia('(max-width:860px)').matches;

    const montrer = () => {
      const panel = $('#panel');
      const recent = state.biblio === 'recents';
      const liste = recent ? recents() : favs().map((id) => ({ id }));
      const items = liste.map((r) => ({ g: byId(r.id), t: r.t })).filter((x) => x.g);
      if (!items.length) {
        panel.innerHTML = recent
          ? '<div class="empty"><strong>Aucun jeu lancé pour le moment</strong>Les jeux auxquels vous jouez depuis la boutique apparaîtront ici.</div>'
          : '<div class="empty"><strong>Aucun favori pour le moment</strong>Ajoutez un jeu avec le cœur, ou suivez un jeu à venir. Ces listes restent sur cet appareil : rien n\'est envoyé à un serveur.</div>';
        return;
      }
      if (!items.some((x) => x.g.id === state.biblioJeu)) state.biblioJeu = items[0].g.id;
      const sous = (x) => (recent && x.t ? `Joué le ${new Date(x.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : (x.g.soon ? 'Bientôt disponible' : 'Gratuit'));
      const lignes = items.map((x) => `<li><button type="button" class="row" data-id="${esc(x.g.id)}" aria-current="${x.g.id === state.biblioJeu}" style="${themeVars(x.g)}">
          ${artImg(x.g, '', 'loading="lazy"')}
          <span class="nm"><b>${esc(x.g.name)}</b><small>${esc(sous(x))}</small></span></button></li>`).join('');
      panel.innerHTML = `<div class="biblio"><ul class="bl" aria-label="Mes jeux">${lignes}</ul><div id="detail"></div></div>`;
      $$('.row', panel).forEach((b) => b.addEventListener('click', () => {
        if (etroit()) { location.hash = '#/jeu/' + b.dataset.id; return; }
        state.biblioJeu = b.dataset.id;
        $$('.row', panel).forEach((x) => x.setAttribute('aria-current', String(x === b)));
        detail();
      }));
      detail();
    };

    const detail = () => {
      const g = byId(state.biblioJeu), box = $('#detail');
      if (!g || !box) return;
      let succes = '';
      if (NP && Array.isArray(g.succes) && g.succes.length) {
        const s = NP.succes(g.id), n = g.succes.filter((a) => s[a.id]).length;
        succes = `<div class="ach-tete"><strong>Succès</strong><span>${n} sur ${g.succes.length}</span><span class="barre"><i style="width:${Math.round(100 * n / g.succes.length)}%"></i></span></div>`;
      }
      const favBtn = `<button class="btn fav-btn" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}">${HEART}<span class="lbl">${g.soon ? 'Suivi' : 'Favori'}</span></button>`;
      box.innerHTML = `<article class="bd" style="${themeVars(g)}">
        ${artImg(g, 'bd-art')}
        <div class="bd-in">
          <h2>${esc(g.name)}</h2><span class="sub">${esc(g.subtitle || '')}</span>
          <div class="acts">
            ${g.soon ? '' : `<a class="btn primary" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer</a>`}
            <a class="btn" href="#/jeu/${esc(g.id)}">Voir la fiche</a>
            ${favBtn}
          </div>
          <p class="desc">${esc(g.description)}</p>
          ${tagsHtml(g)}
          ${succes}
          ${sauvegardeHtml(g)}
        </div>
      </article>`;
      void rafraichirSauvegarde();
    };

    biblioRefresh = montrer;
    $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => {
      state.biblio = b.dataset.tab;
      $$('#tabs .tab').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      montrer();
    }));
    clavierOnglets($('#tabs'));
    montrer();
  }

  function viewNouveautes() {
    document.title = 'Nouveautés · Noctiloom Studio';
    titre.innerHTML = '<h1>Nouveautés</h1>';
    main.innerHTML = `<div class="page list"><div class="below">
      <div class="tabs"><h2>Dernières mises à jour</h2><div class="tools"><div class="pager" id="pager"></div></div></div>
      <div class="panel" id="panel"></div>
    </div></div>`;
    monterListe({ panel: $('#panel'), pager: $('#pager'), kind: 'news', items: cat.news, vide: '<div class="empty">Aucune nouveauté pour le moment.</div>' });
  }

  /* ---------- Confidentialité et mentions légales (texte du 29 novembre 2026, à tenir à jour avec docs/CONFIDENTIALITE.md) ---------- */
  function confidentialiteHtml() {
    const contact = 'https://github.com/Noctiloom-Studio/Noctiloom-Studio.github.io/issues';
    return `<div class="prose box legal" style="height:auto">
      <p class="dim">Dernière mise à jour : 1 décembre 2026.</p>

      <h4>Qui sommes-nous ?</h4>
      <p>La boutique <strong>Noctiloom Studio</strong> présente des jeux indépendants gratuits créés par Noctiloom Studio, un projet personnel. Pour toute question sur vos données, écrivez-nous via la <a href="${contact}" target="_blank" rel="noopener noreferrer">page de contact du dépôt GitHub</a>. Cette page est publique : n'y publiez ni adresse e-mail ni information personnelle, indiquez seulement votre pseudo et votre demande.</p>

      <h4>Sans compte : tout reste sur votre appareil</h4>
      <p>Vous pouvez utiliser la boutique et jouer sans compte. Votre profil (pseudo, couleur, photo), vos succès, vos favoris et vos jeux récents sont alors enregistrés uniquement dans votre navigateur. Rien n'est envoyé à un serveur du studio. La boutique n'utilise ni cookie de suivi, ni publicité, ni mesure d'audience. Vous pouvez tout télécharger ou effacer dans <em>Profil &gt; Mes données</em>.</p>
      <p>La boutique est hébergée par GitHub Pages (GitHub, Inc., États-Unis), qui peut enregistrer des informations techniques de connexion comme l'adresse IP, selon sa propre politique. Certains jeux chargent des éléments extérieurs, par exemple des polices depuis Google Fonts pour Last Signal.</p>

      <h4>Avec un compte (facultatif)</h4>
      <p>Vous pouvez vous connecter avec Google pour retrouver votre profil et vos succès sur vos appareils, ajouter des amis et écrire à vos amis. Ce service repose sur Google Firebase, avec une base de données hébergée en Europe (Paris). Le studio utilise votre connexion Google uniquement pour vous identifier, jamais pour accéder à vos contacts, votre agenda ou vos autres données Google.</p>
      <ul class="legal-liste">
        <li><strong>Adresse e-mail Google et identifiant technique</strong> : pour vous reconnaître. Jamais montrés aux autres membres.</li>
        <li><strong>Pseudo, couleur, photo, déclaration d'avoir 16 ans ou plus</strong> : visibles par un membre connecté qui connaît votre pseudo exact. Il n'existe aucune liste publique des membres.</li>
        <li><strong>Succès</strong> : visibles par vous seul, et par vos amis si vous activez « Mes amis peuvent voir mes succès » (désactivé par défaut).</li>
        <li><strong>Parties de jeu</strong> (facultatif, par exemple la progression d'Aetherium ou de Last Signal) : le fichier de sauvegarde du jeu est copié dans votre compte pour reprendre votre partie sur un autre appareil. Visible par vous seul, jamais par vos amis ; supprimé avec votre compte.</li>
        <li><strong>Amitiés, demandes et membres bloqués</strong> : visibles par les deux membres concernés (la liste des bloqués : par vous seul).</li>
        <li><strong>Messages</strong> : visibles par les deux amis concernés. Il n'existe pas de salle ouverte à tous. Pour limiter les abus, un compteur privé garde l'heure de votre dernier message et le nombre de messages du jour (2 secondes minimum entre deux messages, 300 par jour). Ces compteurs, qui ne contiennent que des nombres et une heure, ne sont pas supprimés avec le compte : ils restent rattachés à un identifiant qui n'existe plus.</li>
        <li><strong>Demandes d'amis</strong> : de la même façon, un compteur privé limite l'envoi à une demande toutes les 3 secondes et 50 par jour.</li>
      </ul>
      <p>Le propriétaire du projet a, par construction technique, accès à la base de données. Le studio ne lit pas les conversations et ne s'en sert pas à d'autres fins. Il n'y a ni publicité, ni revente de données, ni profilage.</p>

      <h4>Combien de temps ?</h4>
      <p>Les messages sont effacés automatiquement après 7 jours. Le profil, les succès et les amitiés sont conservés tant que vous ne supprimez pas votre compte : il n'y a pas de suppression automatique des comptes inactifs. Si vous supprimez votre compte, vos messages encore présents disparaissent au plus tard sous 7 jours.</p>

      <h4>Vos droits</h4>
      <ul class="legal-liste">
        <li><strong>Récupérer vos données</strong> : « Télécharger ma sauvegarde » (profil et succès), dans <em>Profil &gt; Mes données</em>.</li>
        <li><strong>Corriger votre profil</strong> : « Modifier mon profil ».</li>
        <li><strong>Supprimer votre compte en ligne</strong> : <em>Profil &gt; Mes données &gt; Supprimer mon compte en ligne</em>. Cela supprime votre profil, votre pseudo, vos succès, vos amitiés, vos blocages et votre connexion Google associée.</li>
        <li><strong>Effacer les données de votre appareil</strong> : « Effacer mes données ».</li>
        <li><strong>Autres demandes</strong> (opposition, limitation, retrait de l'accord) : via la page de contact ci-dessus. Vous pouvez aussi saisir la CNIL (cnil.fr).</li>
      </ul>

      <h4>Mineurs</h4>
      <p>Le tchat est réservé aux personnes de 16 ans ou plus, sur simple déclaration : le studio ne peut pas vérifier l'âge. Si vous avez moins de 15 ans, demandez l'accord d'un parent ou d'un représentant légal avant de créer un compte. Si vous êtes parent et pensez qu'un mineur a utilisé le service sans accord, contactez-nous et nous supprimerons le compte.</p>

      <h4>Sécurité</h4>
      <p>Les échanges sont chiffrés (HTTPS). Des règles d'accès limitent chaque membre à ses propres données et à celles qu'on partage avec lui. Les comptes du studio sont protégés par une double authentification. Aucun système n'est parfaitement sûr : en cas de problème touchant vos données, nous vous préviendrons.</p>
      <p>Google peut traiter certaines informations de connexion hors de l'Union européenne, selon sa propre politique : <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">policies.google.com/privacy</a>.</p>

      <h4>Mentions légales</h4>
      <p><strong>Éditeur</strong> : Noctiloom Studio, projet personnel. <strong>Directeur de la publication</strong> : le responsable de Noctiloom Studio. <strong>Hébergement du site</strong> : GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. <strong>Base de données et connexion</strong> : Google LLC (Firebase), Mountain View, CA 94043, États-Unis, données hébergées en Europe (Paris).</p>
      <p>Le code, le design, les illustrations et les textes de la boutique et des jeux sont protégés : tous droits réservés (voir le fichier LICENSE de chaque dépôt).</p>
    </div>`;
  }

  function viewAPropos() {
    document.title = 'À propos · Noctiloom Studio';
    titre.innerHTML = '<h1>À propos</h1>';
    // L'onglet « Communauté » n'existe que si un lien Ko-fi ou Discord est renseigné dans le catalogue.
    // Il est aussi le seul endroit où ces liens sont accessibles sur téléphone (pas de barre latérale).
    const communaute = lienSur(cat.kofi) || lienSur(cat.discord);
    const onglets = [['studio', 'Le studio'], ['installer', 'Installer un jeu']];
    if (communaute) onglets.push(['communaute', 'Communauté']);
    onglets.push(['confidentialite', 'Confidentialité']);
    if (!onglets.some(([k]) => k === state.apropos)) state.apropos = 'studio';
    main.innerHTML = `<div class="page list"><div class="below">
      <div class="tabs" role="tablist" id="tabs">${tabsHtml(onglets, state.apropos)}</div>
      <div class="panel scroll" id="panel"></div>
    </div></div>`;
    const montrer = () => {
      if (state.apropos === 'studio') {
        $('#panel').innerHTML = `<div class="prose box" style="height:100%">
            <p>Noctiloom Studio est un studio de jeux indépendants. Nos jeux sont <strong>gratuits</strong>, jouables <strong>sans compte</strong> directement dans le navigateur, et installables pour y jouer comme dans une vraie application, même sans connexion une fois le jeu ouvert au moins une fois.</p>
            <p>Les mises à jour sont automatiques : vous jouez toujours à la dernière version.</p>
            <p class="dim">© ${new Date().getFullYear()} Noctiloom Studio</p>
          </div>`;
      } else if (state.apropos === 'confidentialite') {
        $('#panel').innerHTML = confidentialiteHtml();
      } else if (state.apropos === 'communaute') {
        $('#panel').innerHTML = `<div class="steps">
            ${lienSur(cat.kofi) ? `<div class="box"><h4>Soutenir le studio</h4><p>Nos jeux sont gratuits. Un don est libre et facultatif : il nous aide à continuer.</p><p style="margin-top:10px"><a class="btn primary" href="${esc(cat.kofi)}" target="_blank" rel="noopener noreferrer">Soutenir sur Ko-fi</a></p></div>` : ''}
            ${lienSur(cat.discord) ? `<div class="box"><h4>Rejoindre la communauté</h4><p>Discutez avec nous et avec les autres joueurs, et suivez les nouveautés sur notre Discord.</p><p style="margin-top:10px"><a class="btn" href="${esc(cat.discord)}" target="_blank" rel="noopener noreferrer">Rejoindre le Discord</a></p></div>` : ''}
          </div>`;
      } else {
        $('#panel').innerHTML = `<div class="steps">
            <div class="box"><h4>Ordinateur et Android</h4><p>Dans Chrome ou Edge, ouvrez le jeu puis cliquez sur le bouton « Installer le jeu » en bas à droite de l'écran.</p></div>
            <div class="box"><h4>iPhone et iPad</h4><p>Dans Safari, ouvrez le jeu, touchez le bouton Partager, puis « Sur l'écran d'accueil ».</p></div>
            <div class="box"><h4>La boutique aussi</h4><p>Le bouton « Installer la boutique » de la barre latérale ajoute cette boutique à votre appareil.</p></div>
          </div>`;
      }
    };
    $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => {
      state.apropos = b.dataset.tab;
      $$('#tabs .tab').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      montrer();
    }));
    clavierOnglets($('#tabs'));
    montrer();
  }

  /* ---------- Profil et succès (stockés sur l'appareil, partagés avec les jeux) ---------- */
  const NP = window.NoctiloomProfil;
  const fmtJour = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  // Avatar rond : la photo du profil si elle existe (image JPEG validée par le module), sinon l'initiale sur la couleur choisie.
  const avatarHtml = (p, grand) => `<span class="avatar${grand ? ' grand' : ''}" style="--av:${esc(p.couleur)}" aria-hidden="true">${p.photo && NP.photoValide(p.photo) ? `<img src="${p.photo}" alt="">` : esc([...p.pseudo][0].toUpperCase())}</span>`;

  // Réduit une photo choisie par le visiteur : carré centré de 192 px en JPEG (quelques Ko), tout se passe dans le navigateur.
  function reduirePhoto(fichier) {
    return new Promise((ok, ko) => {
      if (!fichier || !/^image\/(jpeg|png|webp|gif)$/.test(fichier.type) || fichier.size > 12e6) { ko(new Error('format')); return; }
      const url = URL.createObjectURL(fichier);
      const im = new Image();
      im.onload = () => {
        const c = Math.min(im.naturalWidth, im.naturalHeight);
        const cv = document.createElement('canvas'); cv.width = cv.height = 192;
        const cx = cv.getContext('2d');
        cx.fillStyle = '#0a2236'; cx.fillRect(0, 0, 192, 192);
        cx.drawImage(im, (im.naturalWidth - c) / 2, (im.naturalHeight - c) / 2, c, c, 0, 0, 192, 192);
        URL.revokeObjectURL(url);
        ok(cv.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = () => { URL.revokeObjectURL(url); ko(new Error('lecture')); };
      im.src = url;
    });
  }

  /* ---------- Cercle du profil en haut à droite et son menu ---------- */
  let demandeEdition = false;   // le menu demande directement le formulaire de modification
  const menuP = $('#menu-profil');
  const pastilleVide = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM4 20c0-3.900 3.600-6.500 8-6.500s8 2.600 8 6.500v.500H4z"/></svg>';

  function majAvatar() {
    if (!NP) return;
    const p = NP.obtenir();
    ['#av-desk', '#av-mob'].forEach((sel) => {
      const b = $(sel); if (!b) return;
      b.innerHTML = p ? avatarHtml(p, false) : pastilleVide;
      b.classList.toggle('vide', !p);
      b.setAttribute('aria-label', p ? `Profil de ${p.pseudo}` : 'Profil : créer mon profil');
    });
    if (!menuP.hidden) ouvrirMenuProfil(null);
  }

  function fermerMenuProfil() {
    menuP.hidden = true;
    ['#av-desk', '#av-mob'].forEach((s) => { const b = $(s); if (b) b.setAttribute('aria-expanded', 'false'); });
  }

  function ouvrirMenuProfil(bouton) {
    const p = NP.obtenir();
    const lien = (onglet, titre, edit) => `<a role="menuitem" href="#/profil" data-go="${onglet}"${edit ? ' data-edit="1"' : ''}>${titre}</a>`;
    const C = window.NoctiloomCompte;
    const en = C ? C.etat().connecte : false;
    const compte = C ? (en ? '<button type="button" role="menuitem" data-act="deconnecter">Se déconnecter</button>' : '<button type="button" role="menuitem" data-act="connecter">Se connecter avec Google</button>') : '';
    menuP.innerHTML = p
      ? `<div class="mp-tete">${avatarHtml(p, false)}<div><strong>${esc(p.pseudo)}</strong><small>${en ? 'Compte en ligne connecté' : 'Profil sur cet appareil'}</small></div></div>
         ${lien('profil', 'Modifier mon profil', true)}${lien('succes', 'Mes succès')}${lien('amis', 'Amis')}${lien('tchat', 'Tchat')}${lien('donnees', 'Mes données')}${compte}`
      : `<div class="mp-tete"><div><strong>Pas encore de profil</strong><small>Facultatif et gratuit</small></div></div>
         ${lien('profil', 'Créer mon profil')}${lien('succes', 'Mes succès')}${compte}`;
    if (bouton) {
      const r = bouton.getBoundingClientRect();
      menuP.style.top = Math.round(r.bottom + 8) + 'px';
      menuP.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
      menuP.dataset.pour = bouton.id;
    }
    menuP.hidden = false;
    const b = $('#' + (menuP.dataset.pour || 'av-desk')); if (b) b.setAttribute('aria-expanded', 'true');
  }

  ['#av-desk', '#av-mob'].forEach((sel) => {
    const b = $(sel);
    if (!b) return;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!menuP.hidden && menuP.dataset.pour === b.id) { fermerMenuProfil(); return; }
      ouvrirMenuProfil(b);
      const premier = $('a', menuP); if (premier) premier.focus();
    });
  });
  menuP.addEventListener('click', (e) => {
    if (e.target.closest('[data-act]')) { fermerMenuProfil(); return; }   // l'action elle-même est traitée plus bas
    const a = e.target.closest('[data-go]');
    if (!a) return;
    state.profil = a.dataset.go; demandeEdition = !!a.dataset.edit;
    fermerMenuProfil();
    if ((location.hash || '') === '#/profil') route();   // déjà sur la page : on la redessine sur le bon onglet
  });
  document.addEventListener('click', (e) => { if (!menuP.hidden && !menuP.contains(e.target)) fermerMenuProfil(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menuP.hidden) { const b = $('#' + menuP.dataset.pour); fermerMenuProfil(); if (b) b.focus(); }
  });
  // Sur téléphone, la barre d'adresse qui se cache change la hauteur : on ne ferme le menu que si la largeur change.
  let largeurMenu = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== largeurMenu) { largeurMenu = window.innerWidth; fermerMenuProfil(); } });
  window.addEventListener('noctiloom:succes', majAvatar);
  window.addEventListener('noctiloom:profil', majAvatar);

  /* ---------- Compte en ligne (connexion Google facultative) ---------- */
  const NC = window.NoctiloomCompte;
  let messageCompte = '';          // dernier message (erreur de connexion, de pseudo…) affiché dans le bloc « Compte en ligne »
  let profilRafraichir = null;     // redessine la page Profil quand l'état du compte change
  let tchatStop = null;            // arrête l'écoute de la conversation ouverte
  let invitationFaite = false;     // on ne propose la création du profil qu'une fois par visite

  const raisons = {
    'pseudo-pris': 'Ce pseudo est déjà pris par un autre membre : choisissez-en un autre dans « Modifier le profil ». Vos données restent sur cet appareil en attendant.',
    bloque: 'La fenêtre de connexion a été bloquée par le navigateur. Autorisez les fenêtres surgissantes pour ce site puis réessayez.',
    domaine: 'Ce site n\'est pas autorisé pour la connexion Google. Prévenez le studio.',
    'trop-vite': 'Doucement : un message toutes les 2 secondes au maximum.',
    'limite-jour': 'Limite atteinte : 300 messages par jour. Revenez demain.',
    vide: 'Le message est vide.',
    erreur: 'La connexion ou la synchronisation a échoué. Vérifiez votre connexion internet puis réessayez.'
  };

  function compteHtml() {
    if (!NC) return '<div class="box"><h4>Compte en ligne</h4><p>Indisponible pour le moment.</p></div>';
    const e = NC.etat();
    const msg = messageCompte ? `<p class="err" role="alert">${esc(messageCompte)}</p>` : '';
    if (!e.connecte) {
      return `<div class="box compte"><h4>Compte en ligne</h4>
        <p>Facultatif et gratuit. Connectez-vous avec Google pour retrouver votre profil et vos succès sur tous vos appareils. Votre adresse e-mail est conservée par le service de connexion pour reconnaître votre compte ; elle n'est jamais montrée aux autres membres.</p>
        <p class="act"><button class="btn primary" type="button" data-act="connecter">Se connecter avec Google</button></p><p class="dim"><a href="#/a-propos" data-apropos="confidentialite">Données et confidentialité</a></p>${msg}</div>`;
    }
    const etatTxt = e.synchro === 'en-cours' ? 'Synchronisation en cours…'
      : e.synchro === 'ok' ? `Synchronisé à ${new Date(e.derniere).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
      : e.synchro === 'erreur' ? 'Dernière synchronisation en échec' : '';
    const err = e.erreur && raisons[e.erreur] ? `<p class="err" role="alert">${esc(raisons[e.erreur])}</p>` : msg;
    return `<div class="box compte"><h4>Compte en ligne</h4>
      <p>Connecté. Votre profil et vos succès se synchronisent avec votre compte. <span class="dim">${esc(etatTxt)}</span></p>
      <p class="dim">À la déconnexion, votre profil et vos succès quittent cet appareil (ils restent dans votre compte), pour qu'un autre compte puisse se connecter sans les reprendre.</p>
      <p class="act"><button class="btn" type="button" data-act="sync">Synchroniser maintenant</button> <button class="btn" type="button" data-act="deconnecter">Se déconnecter</button></p>${err}</div>`;
  }

  // Liens « Données et confidentialité » : ouvrent l'onglet Confidentialité de « À propos ».
  document.addEventListener('click', (ev) => {
    const l = ev.target.closest('[data-apropos]');
    if (!l) return;
    state.apropos = l.dataset.apropos;
    if ((location.hash || '') === '#/a-propos') { ev.preventDefault(); route(); }
  });

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b || !NC) return;
    const act = b.dataset.act;
    if (act === 'connecter') {
      messageCompte = '';
      NC.connecter().then((r) => {
        if (!r.ok && r.raison !== 'annule') {
          messageCompte = raisons[r.raison] || raisons.erreur;
          state.profil = 'profil'; if ((location.hash || '') !== '#/profil') location.hash = '#/profil'; else if (profilRafraichir) profilRafraichir();
        }
      });
    } else if (act === 'deconnecter') {
      messageCompte = ''; NC.deconnecter();
    } else if (act === 'sync') {
      messageCompte = ''; NC.synchroniser();
    }
  });

  window.addEventListener('noctiloom:compte', () => {
    if (!NC) return;
    majAvatar();
    const e = NC.etat();
    void rafraichirSauvegarde();
    // Première connexion sans profil ni sur l'appareil ni en ligne : on propose d'en créer un.
    if (e.connecte && e.besoinProfil && !NP.obtenir() && !invitationFaite) {
      invitationFaite = true; state.profil = 'profil'; demandeEdition = true;
      if ((location.hash || '') === '#/profil') route(); else location.hash = '#/profil';
      return;
    }
    if (profilRafraichir && (location.hash || '') === '#/profil' && !$('#form-profil')) profilRafraichir();
  });
  // Jeux qui déclarent des succès dans le catalogue.
  const jeuxAvecSucces = () => cat.games.filter((g) => Array.isArray(g.succes) && g.succes.length);
  const totalSucces = () => {
    let fait = 0, tot = 0;
    jeuxAvecSucces().forEach((g) => { const s = NP.succes(g.id); g.succes.forEach((a) => { tot++; if (s[a.id]) fait++; }); });
    return { fait, tot };
  };

  function formProfilHtml(p) {
    const cur = p ? p.couleur : NP.COULEURS[0];
    return `<form class="form" id="form-profil" novalidate>
      <div class="photo-ligne">
        <span id="apercu-photo">${p ? avatarHtml(p, true) : `<span class="avatar grand vide">${pastilleVide}</span>`}</span>
        <div class="photo-actions">
          <label class="btn" for="photo">Choisir une photo</label>
          <input id="photo" type="file" accept="image/*" class="sr">
          <button class="btn" type="button" id="retirer-photo"${p && p.photo ? '' : ' hidden'}>Retirer la photo</button>
          <small class="dim">Facultative. Recadrée en carré et gardée sur cet appareil.</small>
        </div>
      </div>
      <label for="pseudo">Pseudo <small>(2 à 20 signes : lettres, chiffres, espaces, tiret, point)</small></label>
      <input id="pseudo" name="pseudo" type="text" maxlength="20" autocomplete="nickname" value="${p ? esc(p.pseudo) : ''}" required>
      <fieldset class="couleurs"><legend>Couleur</legend>
        ${NP.COULEURS.map((c, i) => `<label class="sw" style="--av:${c}"><input type="radio" name="couleur" value="${c}" ${c === cur ? 'checked' : ''}><span class="sr">Couleur ${i + 1}</span></label>`).join('')}
      </fieldset>
      <p class="err" id="err" role="alert"></p>
      <div class="acts"><button class="btn primary" type="submit">${p ? 'Enregistrer' : 'Créer mon profil'}</button>${p ? '<button class="btn" type="button" id="annuler">Annuler</button>' : ''}</div>
    </form>`;
  }

  function viewProfil() {
    document.title = 'Profil · Noctiloom Studio';
    titre.innerHTML = '<h1>Profil</h1>';
    const onglets = [['profil', 'Mon profil'], ['succes', 'Succès'], ['amis', 'Amis'], ['tchat', 'Tchat'], ['donnees', 'Mes données']];
    if (!onglets.some(([k]) => k === state.profil)) state.profil = 'profil';
    main.innerHTML = `<div class="page list"><div class="below">
      <div class="tabs" role="tablist" id="tabs">${tabsHtml(onglets, state.profil)}<div class="tools" id="outils"></div></div>
      <div class="panel scroll" id="panel"></div>
    </div></div>`;
    let edition = demandeEdition; demandeEdition = false;
    // L'onglet Amis n'est redessiné que si l'état de connexion change (sinon on perdrait la recherche en cours).
    let amisConnecte = null;
    profilRafraichir = () => {
      if ($('#form-profil')) return;
      if ((state.profil === 'amis' || state.profil === 'tchat') && amisConnecte === (NC ? NC.etat().connecte : false)) return;
      montrer();
    };
    let jeuSucces = '';

    const montrer = () => {
      const panel = $('#panel'), outils = $('#outils');
      outils.innerHTML = '';
      if (tchatStop) { tchatStop(); tchatStop = null; }
      if (!NP) { panel.innerHTML = '<div class="empty"><strong>Profil indisponible</strong>Rechargez la page.</div>'; return; }
      const p = NP.obtenir();
      if (state.profil === 'profil') montrerProfil(panel, p);
      else if (state.profil === 'succes') montrerSucces(panel, outils, p);
      else if (state.profil === 'amis') montrerAmis(panel, p)
      else if (state.profil === 'tchat') montrerTchat(panel, p)
      else montrerDonnees(panel);
    };

    const montrerProfil = (panel, p) => {
      if (!p || edition) {
        panel.innerHTML = `<div class="box formbox"><h4>${p ? 'Modifier mon profil' : 'Créer mon profil'}</h4>
          ${p ? '' : '<p>Le profil est <strong>facultatif</strong> et gratuit. Il signe vos succès et reste sur cet appareil : rien n\'est envoyé à un serveur.</p>'}
          ${formProfilHtml(p)}</div>`;
        const form = $('#form-profil'), err = $('#err');
        let photo;   // undefined : inchangée ; '' : retirée ; sinon nouvelle image réduite
        const apercu = () => {
          const cour = photo === undefined ? (p ? p.photo : '') : photo;
          const fictif = { pseudo: form.pseudo.value.trim() || '?', couleur: form.couleur.value, photo: cour };
          $('#apercu-photo').innerHTML = cour || form.pseudo.value.trim() ? avatarHtml(fictif, true) : `<span class="avatar grand vide">${pastilleVide}</span>`;
          $('#retirer-photo').hidden = !cour;
        };
        $('#photo').addEventListener('change', (e) => {
          const f = e.target.files[0]; if (!f) return;
          reduirePhoto(f).then((d) => { photo = d; err.textContent = ''; apercu(); })
            .catch(() => { err.textContent = 'Image refusée : choisissez une photo JPEG, PNG, WebP ou GIF de moins de 12 Mo.'; });
        });
        $('#retirer-photo').addEventListener('click', () => { photo = ''; apercu(); });
        form.pseudo.addEventListener('input', apercu);
        form.addEventListener('change', (e) => { if (e.target.name === 'couleur') apercu(); });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const champs = { pseudo: form.pseudo.value, couleur: form.couleur.value };
          if (photo !== undefined) champs.photo = photo;
          const v = NP.enregistrer(champs);
          if (!v) { err.textContent = 'Enregistrement refusé : pseudo de 2 à 20 signes (lettres, chiffres, espaces, tiret, point).'; form.pseudo.focus(); return; }
          edition = false; majAvatar(); montrer();
        });
        const an = $('#annuler'); if (an) an.addEventListener('click', () => { edition = false; montrer(); });
        return;
      }
      const s = totalSucces();
      panel.innerHTML = `<div class="box profil">
          <div class="profil-tete">${avatarHtml(p, true)}
            <div><h3>${esc(p.pseudo)}</h3><span class="dim">Sur cet appareil depuis le ${esc(fmtJour(p.cree))}</span></div>
          </div>
          <div class="stats">
            <div><strong>${s.tot ? `${s.fait} / ${s.tot}` : s.fait}</strong><span>Succès</span></div>
            <div><strong>${recents().length}</strong><span>Jeux lancés</span></div>
            <div><strong>${favs().length}</strong><span>Favoris et suivis</span></div>
          </div>
          <div class="acts"><button class="btn" type="button" id="modifier">Modifier le profil</button></div>
        </div>
        ${compteHtml()}`;
      $('#modifier').addEventListener('click', () => { edition = true; montrer(); });
    };

    const montrerSucces = (panel, outils, p) => {
      const jeux = jeuxAvecSucces();
      const note = p ? '' : '<p class="dim note">Vous n\'avez pas de profil : vos succès sont gardés sur cet appareil. <a href="#/profil" id="creer">Créer mon profil</a>.</p>';
      if (!jeux.length) {
        panel.innerHTML = `<div class="empty"><strong>Les succès arrivent bientôt</strong>Chaque jeu dévoilera ici ses succès, avec votre progression.</div>`;
        return;
      }
      if (!jeux.some((g) => g.id === jeuSucces)) jeuSucces = jeux[0].id;
      outils.innerHTML = `<select class="filtre" id="choix-jeu" aria-label="Jeu">${jeux.map((g) => {
        const s = NP.succes(g.id); const n = g.succes.filter((a) => s[a.id]).length;
        return `<option value="${esc(g.id)}"${g.id === jeuSucces ? ' selected' : ''}>${esc(g.name)} (${n}/${g.succes.length})</option>`;
      }).join('')}</select>`;
      $('#choix-jeu').addEventListener('change', (e) => { jeuSucces = e.target.value; montrer(); });
      const g = byId(jeuSucces), s = NP.succes(g.id);
      const n = g.succes.filter((a) => s[a.id]).length;
      panel.innerHTML = `${note}<div class="ach-tete" style="${themeVars(g)}"><strong>${esc(g.name)}</strong><span>${n} sur ${g.succes.length} débloqués</span>
          <span class="barre" role="progressbar" aria-valuemin="0" aria-valuemax="${g.succes.length}" aria-valuenow="${n}"><i style="width:${Math.round(100 * n / g.succes.length)}%"></i></span></div>
        <ul class="ach" style="${themeVars(g)}">${g.succes.map((a) => {
          const t = s[a.id];
          const cache = a.secret && !t;
          return `<li class="${t ? 'ok' : ''}"><span class="pastille" aria-hidden="true">${t ? '✓' : '·'}</span>
            <div><b>${cache ? 'Succès secret' : esc(a.titre)}</b><span>${cache ? 'À découvrir en jouant.' : esc(a.description || '')}</span></div>
            <time>${t ? esc(fmtJour(t)) : 'Verrouillé'}</time></li>`;
        }).join('')}</ul>`;
    };

    // Amis et tchat : ils demandent un compte en ligne, pas encore ouvert. On l'annonce honnêtement, sans fausse liste.
    const montrerBientot = (panel, p, titre, texte) => {
      panel.innerHTML = `<div class="box formbox"><h4>${esc(titre)} : bientôt</h4>
        <p>${esc(texte)}</p>
        <p style="margin-top:8px">Cette fonction arrive bientôt et demandera de vous <strong>connecter avec Google</strong> (compte en ligne gratuit et facultatif). ${p ? 'Vous pouvez déjà vous connecter depuis « Mon profil » : votre profil et vos succès seront alors gardés en ligne.' : 'Vous pouvez déjà créer votre profil, puis vous connecter.'}</p>
        ${p ? '' : '<p class="act"><button class="btn primary" type="button" id="aller-profil">Créer mon profil</button></p>'}
      </div>`;
      const a = $('#aller-profil'); if (a) a.addEventListener('click', () => { state.profil = 'profil'; montrer(); $$('#tabs .tab').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.tab === 'profil'))); });
    };

    /* ----- Amis : recherche par pseudo exact, demandes, liste, partage des succès ----- */
    const montrerAmis = (panel, p) => {
      if (!NC || !NC.etat().connecte) {
        amisConnecte = false;
        panel.innerHTML = `<div class="box formbox"><h4>Amis</h4><p>Pour ajouter des amis, connectez-vous avec votre compte Google (gratuit et facultatif).</p>
          <p class="act"><button class="btn primary" type="button" data-act="connecter">Se connecter avec Google</button></p></div>`;
        return;
      }
      if (!p) {
        panel.innerHTML = `<div class="box formbox"><h4>Amis</h4><p>Créez d'abord votre profil : vos amis vous reconnaîtront grâce à votre pseudo et à votre photo.</p>
          <p class="act"><button class="btn primary" type="button" id="aller-profil">Créer mon profil</button></p></div>`;
        $('#aller-profil').addEventListener('click', () => { state.profil = 'profil'; demandeEdition = true; route(); });
        return;
      }
      amisConnecte = true;
      const messages = { 'trop-vite-demande': 'Doucement : une demande toutes les 3 secondes au maximum.', 'limite-jour-demande': 'Limite atteinte : 50 demandes par jour.', refuse: 'Action impossible pour ce membre.', erreur: 'Une erreur est survenue. Réessayez dans un instant.', 'non-connecte': 'Vous n\'êtes plus connecté.' };
      const ligne = (m, actions, detail) => `<li class="ami" data-uid="${esc(m.uid)}">${avatarHtml(m, false)}<span class="nom"><b>${esc(m.pseudo)}</b></span><span class="acts-ami">${actions}</span>${detail ? '<div class="detail-ami" hidden></div>' : ''}</li>`;
      const btn = (act, uid, texte, primaire) => `<button type="button" class="btn${primaire ? ' primary' : ''}" data-ami="${act}" data-uid="${esc(uid)}">${texte}</button>`;
      const section = (titre, liste, fabrique) => liste.length ? `<h4 class="sec-ami">${titre} (${liste.length})</h4><ul class="amis-liste">${liste.map(fabrique).join('')}</ul>` : '';

      panel.innerHTML = `<div class="steps">
          <div class="box"><h4>Ajouter un ami</h4>
            <form class="form" id="form-ami" novalidate><label for="q-ami">Pseudo exact du membre</label>
              <input id="q-ami" type="text" maxlength="20" autocomplete="off">
              <div class="acts"><button class="btn primary" type="submit">Rechercher</button></div></form>
            <div id="res-ami" role="status" class="resultat-ami"></div></div>
          <div class="box"><h4>Confidentialité</h4>
            <label class="coche"><input type="checkbox" id="partage" disabled> Mes amis peuvent voir mes succès</label>
            <p class="dim" id="msg-partage">Par défaut, vos succès restent privés.</p></div>
        </div>
        <div class="box" id="bloc-liste" style="margin-top:10px"><p class="dim">Chargement…</p></div>`;

      const chargerListes = () => NC.amis.lister().then((r) => {
        const bloc = $('#bloc-liste'); if (!bloc) return;
        if (!r.ok) { bloc.innerHTML = `<p class="err">${esc((messages[r.raison] || messages.erreur) + (r.code ? ' (' + r.code + ')' : ''))}</p>`; return; }
        const vide = !r.amis.length && !r.recues.length && !r.envoyees.length && !r.bloques.length;
        bloc.innerHTML = vide
          ? '<p class="dim">Aucun ami pour le moment. Cherchez un membre par son pseudo exact.</p>'
          : section('Demandes reçues', r.recues, (m) => ligne(m, btn('accepter', m.uid, 'Accepter', true) + btn('retirer', m.uid, 'Refuser') + btn('bloquer', m.uid, 'Bloquer')))
            + section('Mes amis', r.amis, (m) => ligne(m, btn('succes', m.uid, 'Succès') + btn('retirer', m.uid, 'Retirer') + btn('bloquer', m.uid, 'Bloquer'), true))
            + section('Demandes envoyées', r.envoyees, (m) => ligne(m, btn('retirer', m.uid, 'Annuler')))
            + section('Membres bloqués', r.bloques, (m) => ligne(m, btn('debloquer', m.uid, 'Débloquer')));
      });
      chargerListes();
      NC.amis.partage().then((r) => { const c = $('#partage'); if (!c) return; if (r.ok) { c.checked = r.actif; c.disabled = false; } else $('#msg-partage').textContent = 'Réglage indisponible pour le moment.'; });
      $('#partage').addEventListener('change', (e) => {
        const c = e.target; c.disabled = true;
        NC.amis.definirPartage(c.checked).then((r) => {
          c.disabled = false;
          $('#msg-partage').textContent = r.ok ? (c.checked ? 'Vos amis peuvent voir vos succès.' : 'Vos succès sont privés.') : 'Le réglage n\'a pas pu être enregistré.';
          if (!r.ok) c.checked = !c.checked;
        });
      });

      const resultat = (r) => {
        const z = $('#res-ami'); if (!z) return;
        if (!r.ok) { z.innerHTML = `<p class="err">${esc((messages[r.raison] || messages.erreur) + (r.code ? ' (' + r.code + ')' : ''))}</p>`; return; }
        if (!r.trouve) { z.innerHTML = '<p class="dim">Aucun membre avec ce pseudo exact.</p>'; return; }
        if (r.moi) { z.innerHTML = '<p class="dim">C\'est votre propre pseudo.</p>'; return; }
        const m = r.profil;
        const action = r.relation === 'amis' ? '<span class="dim">Déjà amis</span>'
          : r.relation === 'envoyee' ? '<span class="dim">Demande envoyée</span>'
          : r.relation === 'recue' ? btn('demander', m.uid, 'Accepter sa demande', true)
          : btn('demander', m.uid, 'Ajouter en ami', true);
        z.innerHTML = `<ul class="amis-liste">${ligne(m, action)}</ul>`;
      };
      $('#form-ami').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = $('#q-ami').value;
        if (!NP.pseudoValide(q)) { $('#res-ami').innerHTML = '<p class="err">Pseudo invalide : 2 à 20 signes.</p>'; return; }
        $('#res-ami').innerHTML = '<p class="dim">Recherche…</p>';
        NC.amis.rechercher(q).then(resultat);
      });

      panel.onclick = (ev) => {
        const b = ev.target.closest('[data-ami]'); if (!b) return;
        const act = b.dataset.ami, uid = b.dataset.uid;
        if (act === 'succes') {
          const li = b.closest('.ami'), d = $('.detail-ami', li);
          if (!d.hidden) { d.hidden = true; return; }
          d.hidden = false; d.innerHTML = '<span class="dim">Chargement…</span>';
          NC.amis.succesAmi(uid).then((r) => {
            if (!r.ok) { d.textContent = messages[r.raison] || messages.erreur; return; }
            if (r.prive) { d.textContent = 'Cet ami garde ses succès privés.'; return; }
            const parJeu = jeuxAvecSucces().map((g) => {
              const s = r.jeux[g.id] || {}; return `${esc(g.name)} : ${g.succes.filter((a) => s[a.id]).length} sur ${g.succes.length}`;
            });
            const total = Object.keys(r.jeux).reduce((n, j) => n + Object.keys(r.jeux[j]).length, 0);
            d.innerHTML = parJeu.length ? parJeu.join('<br>') : `${total} succès débloqués`;
          });
          return;
        }
        // Retirer et bloquer : un second appui confirme.
        if ((act === 'bloquer' || (act === 'retirer' && b.textContent === 'Retirer')) && b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Confirmer'; return; }
        b.disabled = true;
        const fin = (r) => {
          if (!r.ok) { const z = $('#res-ami'); if (z) z.innerHTML = `<p class="err">${esc((messages[r.raison] || messages.erreur) + (r.code ? ' (' + r.code + ')' : ''))}</p>`; }
          else if (act === 'demander') { const z = $('#res-ami'); if (z) z.innerHTML = `<p class="dim">${r.accepte ? 'Vous êtes maintenant amis.' : r.deja ? 'Une demande existe déjà.' : 'Demande envoyée.'}</p>`; }
          chargerListes();
        };
        const fn = act === 'demander' ? NC.amis.demander : NC.amis[act];
        fn(uid).then(fin);
      };
    };

    /* ----- Tchat : messages privés entre amis, 16 ans et plus, effacés après 7 jours ----- */
    const montrerTchat = (panel, p) => {
      const boite = (titre, corps) => { panel.innerHTML = `<div class="box formbox"><h4>${titre}</h4>${corps}</div>`; };
      if (!NC || !NC.etat().connecte) {
        amisConnecte = false;
        boite('Tchat', '<p>Le tchat permet d\'écrire en privé à vos amis. Connectez-vous avec Google pour l\'utiliser.</p><p class="act"><button class="btn primary" type="button" data-act="connecter">Se connecter avec Google</button></p>');
        return;
      }
      if (!p) {
        boite('Tchat', '<p>Créez d\'abord votre profil : vos amis vous reconnaîtront grâce à votre pseudo.</p><p class="act"><button class="btn primary" type="button" id="aller-profil">Créer mon profil</button></p>');
        $('#aller-profil').addEventListener('click', () => { state.profil = 'profil'; demandeEdition = true; route(); });
        return;
      }
      amisConnecte = true;
      boite('Tchat', '<p class="dim">Chargement…</p>');
      NC.tchat.age16().then((r) => {
        if (state.profil !== 'tchat' || !$('#panel')) return;
        if (!r.ok) { boite('Tchat', `<p class="err">${esc((raisons[r.raison] || raisons.erreur) + (r.code ? ' (' + r.code + ')' : ''))}</p>`); return; }
        if (!r.existe) { boite('Tchat', '<p>Votre profil n\'est pas encore enregistré en ligne. Patientez un instant puis rouvrez cet onglet.</p><p class="act"><button class="btn" type="button" data-act="sync">Synchroniser maintenant</button></p>'); return; }
        if (!r.actif) {
          boite('Tchat', `<p>Le tchat est réservé aux personnes de <strong>16 ans ou plus</strong>. Vous écrivez en privé à vos amis seulement : il n'y a pas de salle ouverte à tous.</p>
            <p class="dim">Les messages sont effacés automatiquement après 7 jours. Le studio ne lit pas les conversations, mais le propriétaire de la base de données y a techniquement accès. Vous pouvez supprimer vos propres messages, retirer ou bloquer un ami à tout moment.</p>
            <p class="dim"><a href="#/a-propos" data-apropos="confidentialite">Données et confidentialité</a></p>
            <label class="coche"><input type="checkbox" id="age16"> Je confirme avoir au moins 16 ans.</label>
            <p class="act"><button class="btn primary" type="button" id="ouvrir-tchat" disabled>Accéder au tchat</button></p><p class="err" id="err-tchat" role="alert"></p>`);
          $('#age16').addEventListener('change', (e) => { $('#ouvrir-tchat').disabled = !e.target.checked; });
          $('#ouvrir-tchat').addEventListener('click', () => {
            $('#ouvrir-tchat').disabled = true;
            NC.tchat.declarerAge16().then((x) => { if (x.ok) montrerTchat(panel, p); else { $('#ouvrir-tchat').disabled = false; $('#err-tchat').textContent = (raisons[x.raison] || raisons.erreur) + (x.code ? ' (' + x.code + ')' : ''); } });
          });
          return;
        }
        ouvrirTchat(panel);
      });
    };

    let tchatAmi = '';
    const ouvrirTchat = (panel) => {
      panel.innerHTML = `<div class="tchat">
        <aside class="tchat-amis"><ul class="amis-liste" id="t-liste" aria-label="Mes amis"><li class="dim">Chargement…</li></ul></aside>
        <section class="tchat-fil" aria-label="Conversation">
          <div class="t-tete" id="t-tete">Choisissez un ami pour commencer.</div>
          <div class="t-messages" id="t-messages" aria-live="polite"></div>
          <form class="t-form" id="t-form" novalidate><label class="sr" for="t-texte">Votre message</label>
            <input id="t-texte" type="text" maxlength="500" autocomplete="off" placeholder="Votre message…" disabled>
            <button class="btn primary" type="submit" disabled>Envoyer</button></form>
          <p class="dim t-note" id="t-note">Messages privés, effacés après 7 jours.</p>
        </section></div>`;
      const zone = $('#t-messages');
      const jour = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      const rendre = (liste) => {
        const bas = zone.scrollHeight - zone.scrollTop - zone.clientHeight < 60;
        let dernier = '';
        zone.innerHTML = liste.length ? liste.map((m) => {
          const j = jour(m.cree), sep = j !== dernier ? `<div class="jour">${esc(j)}</div>` : ''; dernier = j;
          return `${sep}<div class="bulle${m.moi ? ' moi' : ''}"><span class="t-texte">${esc(m.texte)}</span><time>${esc(heure(m.cree))}</time>${m.moi ? `<button type="button" class="t-sup" data-del="${esc(m.id)}" aria-label="Supprimer ce message" title="Supprimer">×</button>` : ''}</div>`;
        }).join('') : '<p class="dim">Aucun message pour le moment. Dites bonjour !</p>';
        if (bas || liste.length < 2) zone.scrollTop = zone.scrollHeight;
      };
      const choisir = (uid, nom) => {
        if (tchatStop) { tchatStop(); tchatStop = null; }
        tchatAmi = uid;
        $$('#t-liste .row-ami').forEach((b) => b.setAttribute('aria-current', String(b.dataset.uid === uid)));
        $('#t-tete').textContent = 'Conversation avec ' + nom;
        $('#t-texte').disabled = false; $('#t-form button').disabled = false;
        zone.innerHTML = '<p class="dim">Chargement…</p>';
        tchatStop = NC.tchat.ouvrir(uid, rendre, (code) => { zone.innerHTML = `<p class="err">Conversation indisponible (${esc(code)}). Vous n'êtes peut-être plus amis.</p>`; });
      };
      NC.amis.lister().then((r) => {
        const ul = $('#t-liste'); if (!ul) return;
        if (!r.ok || !r.amis.length) { ul.innerHTML = '<li class="dim">Aucun ami pour le moment. Ajoutez-en depuis l\'onglet Amis.</li>'; return; }
        ul.innerHTML = r.amis.map((m) => `<li><button type="button" class="row-ami" data-uid="${esc(m.uid)}" data-nom="${esc(m.pseudo)}" aria-current="false">${avatarHtml(m, false)}<span>${esc(m.pseudo)}</span></button></li>`).join('');
        $$('#t-liste .row-ami').forEach((b) => b.addEventListener('click', () => choisir(b.dataset.uid, b.dataset.nom)));
        if (tchatAmi && r.amis.some((m) => m.uid === tchatAmi)) { const b = $(`#t-liste .row-ami[data-uid="${CSS.escape(tchatAmi)}"]`); if (b) choisir(b.dataset.uid, b.dataset.nom); }
      });
      $('#t-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const champ = $('#t-texte'), texte = champ.value.trim();
        if (!texte || !tchatAmi) return;
        champ.value = '';
        NC.tchat.envoyer(tchatAmi, texte).then((r) => { if (!r.ok) { champ.value = texte; $('#t-note').textContent = 'Message non envoyé : ' + (raisons[r.raison] || raisons.erreur) + (r.code ? ' (' + r.code + ')' : ''); } else $('#t-note').textContent = 'Messages privés, effacés après 7 jours.'; });
      });
      zone.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-del]'); if (!b) return;
        NC.tchat.supprimer(tchatAmi, b.dataset.del);
      });
    };

    const montrerDonnees = (panel) => {
      panel.innerHTML = `<div class="steps">
        <div class="box"><h4>Sauvegarder</h4><p>Téléchargez un fichier avec votre profil et vos succès, pour les garder ou les copier sur un autre appareil.</p>
          <p class="act"><button class="btn" type="button" id="exp">Télécharger ma sauvegarde</button></p></div>
        <div class="box"><h4>Restaurer</h4><p>Choisissez une sauvegarde téléchargée plus tôt. Les succès sont ajoutés à ceux de cet appareil.</p>
          <p class="act"><label class="btn" for="imp">Choisir un fichier</label><input type="file" id="imp" accept="application/json,.json" class="sr"></p>
          <p class="msg" id="msg" role="status"></p></div>
        <div class="box"><h4>Tout effacer</h4><p>Supprime le profil et les succès de cet appareil. Cette action est définitive ; les favoris de la bibliothèque ne sont pas touchés.</p>
          <p class="act"><button class="btn" type="button" id="eff">Effacer mes données</button></p></div>
        ${compteHtml()}
        ${NC && NC.etat().connecte ? `<div class="box"><h4>Supprimer mon compte en ligne</h4><p>Supprime votre profil, votre pseudo et vos succès en ligne, puis votre connexion Google associée. Les données de cet appareil sont conservées. Cette action est définitive.</p>
          <p class="act"><button class="btn" type="button" id="sup-compte">Supprimer mon compte en ligne</button></p><p class="msg" id="msg-sup" role="status"></p></div>` : ''}
      </div>`;
      const sup = $('#sup-compte');
      if (sup) sup.addEventListener('click', () => {
        if (sup.dataset.sur !== '1') { sup.dataset.sur = '1'; sup.textContent = 'Confirmer : supprimer mon compte'; return; }
        sup.disabled = true;
        NC.supprimerCompte().then((r) => {
          if (r.ok) { messageCompte = ''; montrer(); $('#panel').insertAdjacentHTML('afterbegin', '<p class="msg">Compte en ligne supprimé.</p>'); }
          else { sup.disabled = false; $('#msg-sup').textContent = 'La suppression a échoué (' + (r.raison || 'erreur') + '). Reconnectez-vous puis réessayez.'; }
        });
      });
      const msg = $('#msg');
      $('#exp').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(NP.exporter(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'noctiloom-sauvegarde.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      $('#imp').addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 200000) { msg.textContent = 'Fichier trop volumineux : ce n\'est pas une sauvegarde Noctiloom.'; return; }
        f.text().then((t) => {
          let d = null; try { d = JSON.parse(t); } catch (x) { /* refusé ci-dessous */ }
          const n = NP.importer(d);
          msg.textContent = n < 0 ? 'Fichier refusé : ce n\'est pas une sauvegarde Noctiloom valide.' : `Sauvegarde restaurée (${n} succès).`;
        });
      });
      const eff = $('#eff');
      eff.addEventListener('click', () => {
        if (eff.dataset.sur !== '1') { eff.dataset.sur = '1'; eff.textContent = 'Confirmer : tout effacer'; return; }
        // Connecté, l'effacement local serait aussitôt refait depuis le compte : on se déconnecte d'abord.
        const fin = () => {
          NP.supprimerTout(); edition = false; montrer();
          $('#panel').insertAdjacentHTML('afterbegin', '<p class="msg">Données de cet appareil effacées.</p>');
        };
        if (NC && NC.etat().connecte) NC.deconnecter().then(fin); else fin();
      });
    };

    $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => {
      state.profil = b.dataset.tab; edition = false;
      $$('#tabs .tab').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      montrer();
    }));
    clavierOnglets($('#tabs'));
    montrer();
  }

  function viewIntrouvable() {
    document.title = 'Introuvable · Noctiloom Studio';
    titre.innerHTML = '<a class="back" href="#/">‹ Boutique</a>';
    main.innerHTML = '<div class="page list"><div class="empty"><strong>Page introuvable</strong><a href="#/" style="text-decoration:underline">Retour à la boutique</a></div></div>';
  }

  /* ---------- Routage ---------- */
  function route() {
    if (tchatStop) { tchatStop(); tchatStop = null; }
    if (observer) { observer.disconnect(); observer = null; }
    paged = null; pageIdx = 0;
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
    const nom = parts[0] || 'accueil';
    vue = nom;
    let courant = nom;
    if (nom === 'accueil') viewAccueil();
    else if (nom === 'jeu') { viewJeu(parts[1]); courant = 'accueil'; }
    else if (nom === 'bibliotheque') viewBibliotheque();
    else if (nom === 'nouveautes') viewNouveautes();
    else if (nom === 'profil') viewProfil();
    else if (nom === 'a-propos') viewAPropos();
    else viewIntrouvable();
    $$('#nav a').forEach((a) => {
      if (a.dataset.route === courant) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- Événements globaux ---------- */
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void rafraichirSauvegarde(); });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cloud-refresh]')) void rafraichirSauvegarde();
    const play = e.target.closest('[data-play]');
    if (play) pushRecent(play.dataset.play);

    // Installation directe (API Web Install, encore expérimentale) : seulement si le navigateur la propose ;
    // sinon, ou en cas d'échec, le lien ouvre le jeu avec son bouton « Installer le jeu ».
    const inst = e.target.closest('[data-install-manifest]');
    if (inst && typeof navigator.install === 'function') {
      e.preventDefault();
      navigator.install({ manifest: inst.dataset.installManifest, manifestId: inst.dataset.installId })
        .catch((err) => { if (!err || err.name !== 'AbortError') window.open(inst.href, '_blank', 'noopener'); });
    }

    const fav = e.target.closest('[data-fav]');
    if (fav) {
      toggleFav(fav.dataset.fav);
      const on = isFav(fav.dataset.fav);
      $$(`[data-fav="${fav.dataset.fav}"]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
      // Dans « Favoris et suivis », retirer un jeu le fait disparaître de la liste.
      if ((location.hash || '').startsWith('#/bibliotheque') && state.biblio === 'favoris') renderListeBiblio();
    }
  });
  function renderListeBiblio() { if (biblioRefresh) biblioRefresh(); }

  const searchInput = $('#search');
  $('#search-form').addEventListener('submit', (e) => e.preventDefault());
  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    if (vue === 'accueil') { majOngletsAccueil(); majListeAccueil(); }
    else location.hash = '#/';   // la recherche se fait sur la page d'accueil
  });

  // Installation de la boutique elle-même (PWA).
  let deferred = null;
  const installBtn = $('#install-store');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; installBtn.hidden = false; });
  installBtn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt(); await deferred.userChoice; deferred = null; installBtn.hidden = true;
  });

  /* ---------- Démarrage ---------- */
  $('#year').textContent = new Date().getFullYear();
  fetch('catalog.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then((data) => {
      cat = data;
      if (NC) NC.init();
      majAvatar();
      if (lienSur(cat.discord)) { const d = $('#discord-link'); d.href = cat.discord; d.hidden = false; }
      if (lienSur(cat.kofi)) { const k = $('#kofi-link'); k.href = cat.kofi; k.hidden = false; }
      window.addEventListener('hashchange', route);
      route();
    })
    .catch(() => {
      main.innerHTML = '<div class="page list"><div class="empty"><strong>Impossible de charger le catalogue.</strong>Vérifiez votre connexion puis rechargez la page.</div></div>';
    });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
