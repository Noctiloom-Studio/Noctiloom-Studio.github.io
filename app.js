/* Noctiloom Studio – boutique.
   Une seule page, plusieurs vues choisies par l'adresse (#/, #/jeu/<id>, #/bibliotheque…).
   Les données viennent de catalog.json ; la bibliothèque (favoris, récents) reste dans le navigateur.
   Interface sobre : aucune animation. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const main = $('#contenu');

  // En dessous de ce nombre de jeux jouables, on n'affiche ni carrousel ni filtres : ils n'apporteraient rien.
  const SEUIL_CATALOGUE = 4;

  // Échappe le texte venant du catalogue avant de l'insérer dans la page.
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Stockage local protégé : le navigateur peut le refuser (navigation privée, etc.).
  const store = {
    get(key, def) { try { const v = localStorage.getItem('noctiloom:' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(key, val) { try { localStorage.setItem('noctiloom:' + key, JSON.stringify(val)); } catch (e) { /* ignoré */ } }
  };

  let cat = null;          // catalogue chargé
  let query = '';          // texte de la recherche
  let tagFilter = '';      // étiquette sélectionnée

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 14.500 3 8.500C3 5.500 5.300 4 7.500 4c1.700 0 3.400 1 4.500 2.700C13.100 5 14.800 4 16.500 4 18.700 4 21 5.500 21 8.500 21 14.500 12 21 12 21z"/></svg>';

  /* ---------- Données et utilitaires ---------- */
  const gameUrl = (g) => `https://${cat.org.toLowerCase()}.github.io/${g.repo}/`;
  const byId = (id) => cat.games.find((g) => g.id === id);
  const liveGames = () => cat.games.filter((g) => !g.soon);
  const soonGames = () => cat.games.filter((g) => g.soon);
  const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const favs = () => store.get('favoris', []);
  const isFav = (id) => favs().includes(id);
  const recents = () => store.get('recents', []);

  // Couleur propre à un jeu, appliquée en variable CSS sur sa carte ou sa fiche.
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
  const favButton = (g) => {
    const label = g.soon ? `Suivre ${g.name}` : `Ajouter ${g.name} aux favoris`;
    return `<button class="fav" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}" aria-label="${esc(label)}" title="${g.soon ? 'Suivre' : 'Favori'}">${HEART}</button>`;
  };

  // Carte d'un jeu. { row: true } : version en largeur, utilisée pour « Prochainement ».
  function cardHtml(g, opts) {
    const row = opts && opts.row;
    return `<article class="card${g.soon ? ' soon' : ''}${row ? ' row' : ''}" style="${themeVars(g)}">
      <a class="card-link" href="#/jeu/${esc(g.id)}" aria-label="${esc(g.name)} : voir la fiche">
        <div class="card-art">
          <img src="${esc(g.banner)}" alt="" loading="lazy" style="object-position:${esc(g.focus || '50% 50%')}">
          ${g.soon ? '<span class="soon-label">Bientôt disponible</span>' : '<span class="price">Gratuit</span>'}
        </div>
        <div class="card-body">
          <h3>${esc(g.name)}</h3>
          <p>${esc(g.tagline)}</p>
          ${tagsHtml(g)}
        </div>
      </a>
      ${favButton(g)}
    </article>`;
  }

  function newsHtml(list) {
    return `<div class="news">${list.map((n) => {
      const g = n.game ? byId(n.game) : null;
      return `<article class="news-item">
        <div class="news-date">${esc(fmtDate(n.date))}</div>
        <div>
          ${g ? `<a class="news-game" href="#/jeu/${esc(g.id)}">${esc(g.name)}</a>` : '<span class="news-game">Noctiloom Studio</span>'}
          <div class="news-title">${esc(n.title)}</div>
          <p>${esc(n.text)}</p>
        </div>
      </article>`;
    }).join('')}</div>`;
  }

  // Filtre une liste de jeux selon la recherche et l'étiquette choisie.
  function filtered(list) {
    const q = query.trim().toLowerCase();
    return list.filter((g) => {
      if (tagFilter && !g.tags.includes(tagFilter)) return false;
      if (!q) return true;
      return [g.name, g.subtitle, g.tagline, g.description, ...g.tags].join(' ').toLowerCase().includes(q);
    });
  }

  /* ---------- Vues ---------- */
  function viewHome() {
    const live = liveGames();
    const bigCatalogue = live.length >= SEUIL_CATALOGUE;
    const featured = live.filter((g) => g.featured);
    // Peu de jeux : un seul jeu à la une, sans carrousel. Beaucoup de jeux : carrousel des jeux à la une.
    const hero = bigCatalogue && featured.length > 1 ? featured : [featured[0] || live[0]].filter(Boolean);
    const multi = hero.length > 1;
    const slides = hero.map((g, i, all) => `
      <div class="slide${i === 0 ? ' on' : ''}" role="group" aria-roledescription="diapositive" aria-label="${i + 1} sur ${all.length}" style="${themeVars(g)}">
        <img class="slide-art" src="${esc(g.banner)}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} style="object-position:${esc(g.focus || '50% 50%')}">
        <div class="slide-body">
          <span class="eyebrow">À la une</span>
          <h2>${esc(g.name)}</h2>
          <span class="sub">${esc(g.subtitle || '')}</span>
          <p>${esc(g.tagline)}</p>
          <div class="slide-actions">
            <a class="btn primary big" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer</a>
            <a class="btn big" href="#/jeu/${esc(g.id)}">Voir la fiche</a>
          </div>
        </div>
      </div>`).join('');
    const allTags = [...new Set(live.flatMap((g) => g.tags))].sort((a, b) => a.localeCompare(b, 'fr'));

    return `
      ${hero.length ? `<section class="hero${multi ? ' has-controls' : ''}" ${multi ? 'aria-roledescription="carrousel"' : ''} aria-label="Jeu à la une" id="hero">
        ${slides}
        ${multi ? `<div class="hero-controls">
          <button class="hero-nav hero-prev" type="button" aria-label="Jeu précédent">‹</button>
          <div class="dots" id="dots"></div>
          <button class="hero-nav hero-next" type="button" aria-label="Jeu suivant">›</button>
        </div>` : ''}
      </section>` : ''}

      <section class="section" aria-labelledby="t-jeux">
        <div class="section-head">
          <h2 id="t-jeux">Nos jeux</h2>
          <span class="count" id="count" aria-live="polite"></span>
        </div>
        ${bigCatalogue ? `<div class="chips" id="chips" role="group" aria-label="Filtrer par étiquette" style="margin-bottom:18px">
          <button class="chip" type="button" data-tag="" aria-pressed="${tagFilter === ''}">Tous</button>
          ${allTags.map((t) => `<button class="chip" type="button" data-tag="${esc(t)}" aria-pressed="${tagFilter === t}">${esc(t)}</button>`).join('')}
        </div>` : ''}
        <div class="grid" id="grid"></div>
      </section>

      <section class="section" id="soon-section" aria-labelledby="t-soon" hidden>
        <div class="section-head"><h2 id="t-soon">Prochainement</h2></div>
        <div class="grid one" id="soon-grid"></div>
      </section>

      <section class="section" aria-labelledby="t-news">
        <div class="section-head">
          <h2 id="t-news">Dernières nouveautés</h2>
          <a href="#/nouveautes" class="count">Tout voir</a>
        </div>
        ${newsHtml(cat.news.slice(0, 3))}
      </section>`;
  }

  function updateGrid() {
    const grid = $('#grid');
    if (!grid) return;
    const list = filtered(liveGames());
    grid.innerHTML = list.length
      ? list.map((g) => cardHtml(g)).join('')
      : `<div class="empty" style="grid-column:1/-1"><strong>Aucun jeu trouvé</strong>Essayez un autre mot ou retirez le filtre.</div>`;
    const c = $('#count');
    if (c) c.textContent = `${list.length} jeu${list.length > 1 ? 'x' : ''}`;
    $$('#chips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tag === tagFilter)));

    // Section « Prochainement » : même recherche, sans le filtre d'étiquettes des jeux jouables.
    const q = query.trim().toLowerCase();
    const soon = soonGames().filter((g) => !q || [g.name, g.subtitle, g.tagline, ...g.tags].join(' ').toLowerCase().includes(q));
    const sec = $('#soon-section');
    if (sec) { sec.hidden = !soon.length; $('#soon-grid').innerHTML = soon.map((g) => cardHtml(g, { row: true })).join(''); }
  }

  function viewGame(id) {
    const g = byId(id);
    if (!g) return viewMissing();
    const shots = g.screenshots || [];   // uniquement de vraies captures du jeu : sans capture, pas de galerie
    const news = cat.news.filter((n) => n.game === g.id);
    document.title = `${g.name} · Noctiloom Studio`;

    const buy = g.soon ? `
        <span class="gratuit">Bientôt disponible</span>
        <p class="soon-note">Ce jeu n'est pas encore sorti. Suivez-le pour le retrouver facilement dans votre bibliothèque dès sa sortie.</p>
        <button class="btn primary big fav-btn" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}">${HEART}<span>Suivre ce jeu</span></button>
        <a class="btn" href="#/nouveautes">Voir les nouveautés</a>` : `
        ${g.poster ? `<div class="poster"><img src="${esc(g.poster)}" alt="Affiche de ${esc(g.name)}"></div>` : ''}
        <span class="gratuit">Gratuit</span>
        <a class="btn primary big" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer maintenant</a>
        <a class="btn" href="${esc(gameUrl(g))}?install=1" target="_blank" rel="noopener" data-play="${esc(g.id)}">Installer sur cet appareil</a>
        <button class="btn fav-btn" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}">${HEART}<span>Favori</span></button>`;

    return `
      <div class="gp" style="${themeVars(g)}">
      <div class="crumbs"><a href="#/">Boutique</a> › ${esc(g.name)}</div>
      <section class="game-hero" aria-label="${esc(g.name)}">
        <img src="${esc(g.banner)}" alt="" style="object-position:${esc(g.focus || '50% 50%')}">
        <div class="in">
          <h1>${esc(g.name)}</h1>
          <div class="sub">${esc(g.subtitle || '')}</div>
        </div>
      </section>

      <div class="game-layout">
        <div>
          ${shots.length ? `<section class="block shots" aria-label="Captures d'écran" data-shots>
            <button class="shot-main" type="button" id="shot-main" aria-label="Agrandir l'image"><img src="${esc(shots[0].src)}" alt="${esc(shots[0].alt)}"></button>
            ${shots.length > 1 ? `<div class="thumbs">${shots.map((s, i) => `<button class="shot-thumb" type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Image ${i + 1} sur ${shots.length}"><img src="${esc(s.src)}" alt=""></button>`).join('')}</div>` : ''}
          </section>` : ''}

          <section class="block"><h2>À propos de ce jeu</h2><p>${esc(g.description)}</p>${tagsHtml(g)}</section>

          <section class="block"><h2>Points forts</h2>
            <ul class="features">${(g.features || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          </section>

          ${news.length ? `<section class="block"><h2>Journal des mises à jour</h2>${newsHtml(news)}</section>` : ''}
        </div>

        <aside class="side" aria-label="${g.soon ? 'Suivre le jeu' : 'Jouer et informations'}">
          <div class="block buy">${buy}</div>
          <div class="block"><h2>Informations</h2>
            <dl class="facts">
              <div><dt>Éditeur</dt><dd>Noctiloom Studio</dd></div>
              <div><dt>Plateforme</dt><dd>Navigateur, installable</dd></div>
              <div><dt>Langue</dt><dd>Français</dd></div>
              <div><dt>Prix</dt><dd>Gratuit, sans compte</dd></div>
              <div><dt>Mises à jour</dt><dd>Automatiques</dd></div>
            </dl>
          </div>
        </aside>
      </div>
      </div>`;
  }

  function viewLibrary() {
    document.title = 'Bibliothèque · Noctiloom Studio';
    const fl = favs().map(byId).filter(Boolean);
    const rl = recents().map((r) => byId(r.id)).filter(Boolean);
    const emptyAll = !fl.length && !rl.length;
    return `
      <h1 class="page-title">Bibliothèque</h1>
      <p class="page-lead">Vos jeux favoris, ceux que vous suivez et ceux auxquels vous avez joué récemment. Ces listes restent sur cet appareil : rien n'est envoyé à un serveur.</p>
      ${emptyAll ? `<div class="empty"><strong>Votre bibliothèque est vide</strong>Ajoutez un jeu en favori avec le cœur, ou lancez-en un depuis la <a href="#/" style="text-decoration:underline">boutique</a>.</div>` : ''}
      ${fl.length ? `<section class="section" style="margin-top:0"><div class="section-head"><h2>Favoris et suivis</h2></div><div class="grid">${fl.map((g) => cardHtml(g)).join('')}</div></section>` : ''}
      ${rl.length ? `<section class="section"><div class="section-head"><h2>Joués récemment</h2></div><div class="grid">${rl.map((g) => cardHtml(g)).join('')}</div></section>` : ''}`;
  }

  function viewNews() {
    document.title = 'Nouveautés · Noctiloom Studio';
    return `<h1 class="page-title">Nouveautés</h1>
      <p class="page-lead">Les dernières mises à jour de nos jeux et du studio.</p>
      ${newsHtml(cat.news)}`;
  }

  function viewAbout() {
    document.title = 'À propos · Noctiloom Studio';
    return `<div class="prose">
        <h1>À propos de Noctiloom Studio</h1>
        <p>Noctiloom Studio est un studio de jeux indépendants. Nos jeux sont <strong>gratuits</strong>, jouables <strong>sans compte</strong> directement dans le navigateur, et installables pour y jouer comme dans une vraie application, même sans connexion une fois le jeu ouvert au moins une fois.</p>
        <p>Les mises à jour sont automatiques : vous jouez toujours à la dernière version.</p>
      </div>
      <section class="section"><div class="section-head"><h2>Installer un jeu</h2></div>
        <div class="steps">
          <div class="block"><h3>Ordinateur et Android</h3><p>Dans Chrome ou Edge, ouvrez le jeu puis cliquez sur le bouton « Installer le jeu » en bas à droite de l'écran.</p></div>
          <div class="block"><h3>iPhone et iPad</h3><p>Dans Safari, ouvrez le jeu, touchez le bouton Partager, puis « Sur l'écran d'accueil ».</p></div>
          <div class="block"><h3>La boutique aussi</h3><p>Le bouton « Installer la boutique » de la barre latérale ajoute cette boutique à votre appareil.</p></div>
        </div>
      </section>`;
  }

  function viewMissing() {
    document.title = 'Introuvable · Noctiloom Studio';
    return `<div class="empty"><strong>Page introuvable</strong><a href="#/" style="text-decoration:underline">Retour à la boutique</a></div>`;
  }

  /* ---------- Carrousel (changement manuel, sans défilement automatique) ---------- */
  function initHero() {
    const hero = $('#hero');
    if (!hero) return;
    const slides = $$('.slide', hero);
    const dots = $('#dots');
    if (slides.length < 2 || !dots) return;   // un seul jeu à la une : rien à piloter
    let i = 0;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    };
    dots.innerHTML = slides.map((_, k) => `<button type="button" aria-label="Aller au jeu ${k + 1}" aria-current="${k === 0}"></button>`).join('');
    $$('button', dots).forEach((d, k) => d.addEventListener('click', () => show(k)));
    $('.hero-prev', hero).addEventListener('click', () => show(i - 1));
    $('.hero-next', hero).addEventListener('click', () => show(i + 1));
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
  function initGallery(g) {
    const box = $('[data-shots]');
    if (!box || !g) return;
    const shots = g.screenshots;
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

  /* ---------- Routage ---------- */
  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
    const name = parts[0] || 'accueil';
    let html, current = name, game = null;
    document.title = 'Noctiloom Studio';
    if (name === 'accueil') html = viewHome();
    else if (name === 'jeu') { game = byId(parts[1]); html = viewGame(parts[1]); current = 'accueil'; }
    else if (name === 'bibliotheque') html = viewLibrary();
    else if (name === 'nouveautes') html = viewNews();
    else if (name === 'a-propos') html = viewAbout();
    else html = viewMissing();

    main.innerHTML = html;
    $$('#nav a').forEach((a) => {
      if (a.dataset.route === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (name === 'accueil') { updateGrid(); initHero(); }
    if (game) initGallery(game);
    window.scrollTo(0, 0);
  }

  /* ---------- Événements globaux ---------- */
  document.addEventListener('click', (e) => {
    const play = e.target.closest('[data-play]');
    if (play) pushRecent(play.dataset.play);

    const fav = e.target.closest('[data-fav]');
    if (fav) {
      toggleFav(fav.dataset.fav);
      const on = isFav(fav.dataset.fav);
      $$(`[data-fav="${fav.dataset.fav}"]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
      if ((location.hash || '').startsWith('#/bibliotheque')) route();
    }

    const chip = e.target.closest('#chips .chip');
    if (chip) { tagFilter = chip.dataset.tag; updateGrid(); }
  });

  const searchInput = $('#search');
  $('#search-form').addEventListener('submit', (e) => e.preventDefault());
  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    if ($('#grid')) updateGrid();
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
      if (cat.discord) { const d = $('#discord-link'); d.href = cat.discord; d.hidden = false; }
      window.addEventListener('hashchange', route);
      route();
    })
    .catch(() => {
      main.innerHTML = '<div class="empty"><strong>Impossible de charger le catalogue.</strong>Vérifiez votre connexion puis rechargez la page.</div>';
    });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
