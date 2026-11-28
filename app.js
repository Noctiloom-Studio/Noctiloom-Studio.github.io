/* Noctiloom Studio – boutique.
   Une seule page, plusieurs vues choisies par l'adresse (#/, #/jeu/<id>, #/bibliotheque…).
   Les données viennent de catalog.json ; la bibliothèque (favoris, récents) reste dans le navigateur. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const main = $('#contenu');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Les effets d'apparition ne s'activent que si ce script tourne (sinon tout reste visible).
  document.documentElement.classList.add('js');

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
  let timer = null;        // minuteur du carrousel
  let revealer = null;     // observateur des apparitions au défilement

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 14.500 3 8.500C3 5.500 5.300 4 7.500 4c1.700 0 3.400 1 4.500 2.700C13.100 5 14.800 4 16.500 4 18.700 4 21 5.500 21 8.500 21 14.500 12 21 12 21z"/></svg>';

  /* ---------- Données et utilitaires ---------- */
  const gameUrl = (g) => `https://${cat.org.toLowerCase()}.github.io/${g.repo}/`;
  const byId = (id) => cat.games.find((g) => g.id === id);
  const liveGames = () => cat.games.filter((g) => !g.soon);
  const soonGames = () => cat.games.filter((g) => g.soon);
  const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const favs = () => store.get('favoris', []);
  const isFav = (id) => favs().includes(id);
  const recents = () => store.get('recents', []);

  // Couleurs propres à un jeu, appliquées en variables CSS sur son bloc.
  const themeVars = (g) => `--ac:${esc(g.accent || '#8b7bff')};--ac2:${esc(g.accent2 || '#38d9c9')};--on-ac:${esc(g.onAccent || '#ffffff')}`;

  // Teinte l'ambiance de toute la page (aurore, halos) avec les couleurs d'un jeu.
  function setAmbient(accent, accent2) {
    const s = document.body.style;
    if (accent) { s.setProperty('--ambient', accent); s.setProperty('--ambient2', accent2 || accent); }
    else { s.removeProperty('--ambient'); s.removeProperty('--ambient2'); }
  }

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

  function cardHtml(g, i) {
    return `<article class="card${g.soon ? ' soon' : ''}" style="${themeVars(g)};--i:${i || 0}">
      <a class="card-link" href="#/jeu/${esc(g.id)}" aria-label="${esc(g.name)} : voir la fiche">
        <div class="card-art">
          <img src="${esc(g.banner)}" alt="" loading="lazy" style="object-position:${esc(g.focus || '50% 50%')}">
          <span class="pill">${esc(g.status)}</span>
          ${g.soon ? '<span class="soon-label">Bientôt disponible</span><span class="price soon-price">À VENIR</span>' : '<span class="price">GRATUIT</span>'}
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
    const featured = live.filter((g) => g.featured);
    const hero = featured.length ? featured : live;
    const slides = hero.map((g, i, all) => `
      <div class="slide${i === 0 ? ' on' : ''}" role="group" aria-roledescription="diapositive" aria-label="${i + 1} sur ${all.length}"
           data-ac="${esc(g.accent || '')}" data-ac2="${esc(g.accent2 || '')}" style="${themeVars(g)}">
        <img class="slide-art" src="${esc(g.banner)}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} style="object-position:${esc(g.focus || '50% 50%')}">
        <div class="slide-body">
          <span class="eyebrow">À la une · Gratuit</span>
          <h2>${esc(g.name)}</h2>
          <span class="sub">${esc(g.subtitle || '')}</span>
          <p>${esc(g.tagline)}</p>
          <div class="slide-actions">
            <a class="btn primary big" href="${esc(gameUrl(g))}" target="_blank" rel="noopener" data-play="${esc(g.id)}">▶ Jouer</a>
            <a class="btn big" href="#/jeu/${esc(g.id)}">Voir la fiche</a>
          </div>
        </div>
      </div>`).join('');
    const multi = hero.length > 1;
    const allTags = [...new Set(live.flatMap((g) => g.tags))].sort((a, b) => a.localeCompare(b, 'fr'));

    return `
      <section class="hero" aria-roledescription="carrousel" aria-label="Jeux à la une" id="hero">
        ${slides}
        ${multi ? `<button class="hero-nav hero-prev" type="button" aria-label="Jeu précédent">‹</button>
        <button class="hero-nav hero-next" type="button" aria-label="Jeu suivant">›</button>
        <div class="dots" id="dots"></div>` : ''}
      </section>

      <section class="section reveal" aria-labelledby="t-jeux">
        <div class="section-head">
          <h2 id="t-jeux">Nos jeux</h2>
          <span class="count" id="count" aria-live="polite"></span>
        </div>
        <div class="chips" id="chips" role="group" aria-label="Filtrer par étiquette" style="margin-bottom:18px">
          <button class="chip" type="button" data-tag="" aria-pressed="${tagFilter === ''}">Tous</button>
          ${allTags.map((t) => `<button class="chip" type="button" data-tag="${esc(t)}" aria-pressed="${tagFilter === t}">${esc(t)}</button>`).join('')}
        </div>
        <div class="grid" id="grid"></div>
      </section>

      <section class="section reveal" id="soon-section" aria-labelledby="t-soon" hidden>
        <div class="section-head"><h2 id="t-soon">Prochainement</h2></div>
        <div class="grid" id="soon-grid"></div>
      </section>

      <section class="section reveal" aria-labelledby="t-news">
        <div class="section-head">
          <h2 id="t-news">Dernières nouveautés</h2>
          <a href="#/nouveautes" class="count">Tout voir →</a>
        </div>
        ${newsHtml(cat.news.slice(0, 3))}
      </section>`;
  }

  function updateGrid() {
    const grid = $('#grid');
    if (!grid) return;
    const list = filtered(liveGames());
    grid.innerHTML = list.length
      ? list.map(cardHtml).join('')
      : `<div class="empty" style="grid-column:1/-1"><strong>Aucun jeu trouvé</strong>Essayez un autre mot ou retirez le filtre.</div>`;
    const c = $('#count');
    if (c) c.textContent = `${list.length} jeu${list.length > 1 ? 'x' : ''}`;
    $$('#chips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tag === tagFilter)));

    // Section « Prochainement » : même recherche, sans le filtre d'étiquettes des jeux jouables.
    const q = query.trim().toLowerCase();
    const soon = soonGames().filter((g) => !q || [g.name, g.subtitle, g.tagline, ...g.tags].join(' ').toLowerCase().includes(q));
    const sec = $('#soon-section');
    if (sec) { sec.hidden = !soon.length; $('#soon-grid').innerHTML = soon.map(cardHtml).join(''); }
  }

  function viewGame(id) {
    const g = byId(id);
    if (!g) return viewMissing();
    const shots = g.screenshots || [];
    const news = cat.news.filter((n) => n.game === g.id);
    document.title = `${g.name} · Noctiloom Studio`;

    const buy = g.soon ? `
        <div class="row"><span class="gratuit">Bientôt</span><span class="pill" style="position:static">${esc(g.status)}</span></div>
        <p class="soon-note">Ce jeu n'est pas encore disponible. Suivez-le pour le retrouver facilement dans votre bibliothèque dès sa sortie.</p>
        <button class="btn primary big fav-btn" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav(g.id)}">${HEART}<span>Suivre ce jeu</span></button>
        <a class="btn" href="#/nouveautes">Voir les nouveautés</a>` : `
        ${g.poster ? `<div class="poster"><img src="${esc(g.poster)}" alt="Affiche de ${esc(g.name)}"></div>` : ''}
        <div class="row"><span class="gratuit">Gratuit</span><span class="pill" style="position:static">${esc(g.status)}</span></div>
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
          ${shots.length ? `<section class="block shots reveal" aria-label="Images" data-shots>
            <button class="shot-main" type="button" id="shot-main" aria-label="Agrandir l'image"><img src="${esc(shots[0].src)}" alt="${esc(shots[0].alt)}"></button>
            ${shots.length > 1 ? `<div class="thumbs">${shots.map((s, i) => `<button class="shot-thumb" type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Image ${i + 1} sur ${shots.length}"><img src="${esc(s.src)}" alt=""></button>`).join('')}</div>` : ''}
          </section>` : ''}

          <section class="block reveal"><h2>À propos de ce jeu</h2><p>${esc(g.description)}</p>${tagsHtml(g)}</section>

          <section class="block reveal"><h2>Points forts</h2>
            <ul class="features">${(g.features || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          </section>

          ${news.length ? `<section class="block reveal"><h2>Journal des mises à jour</h2>${newsHtml(news)}</section>` : ''}
        </div>

        <aside class="side" aria-label="${g.soon ? 'Suivre le jeu' : 'Jouer et informations'}">
          <div class="block buy">${buy}</div>
          <div class="block"><h2>Informations</h2>
            <dl class="facts">
              <div><dt>Éditeur</dt><dd>Noctiloom Studio</dd></div>
              <div><dt>Plateforme</dt><dd>Navigateur · Installable</dd></div>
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
      ${emptyAll ? `<div class="empty"><strong>Votre bibliothèque est vide</strong>Ajoutez un jeu en favori avec le cœur, ou lancez-en un depuis la <a href="#/" style="color:var(--ambient2)">boutique</a>.</div>` : ''}
      ${fl.length ? `<section class="section" style="margin-top:0"><div class="section-head"><h2>Favoris et suivis</h2></div><div class="grid">${fl.map(cardHtml).join('')}</div></section>` : ''}
      ${rl.length ? `<section class="section"><div class="section-head"><h2>Joués récemment</h2></div><div class="grid">${rl.map(cardHtml).join('')}</div></section>` : ''}`;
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
      <section class="section reveal"><div class="section-head"><h2>Installer un jeu</h2></div>
        <div class="steps">
          <div class="block"><h3>Ordinateur et Android</h3><p>Dans Chrome ou Edge, ouvrez le jeu puis cliquez sur le bouton « Installer le jeu » en bas à droite de l'écran.</p></div>
          <div class="block"><h3>iPhone et iPad</h3><p>Dans Safari, ouvrez le jeu, touchez le bouton Partager, puis « Sur l'écran d'accueil ».</p></div>
          <div class="block"><h3>La boutique aussi</h3><p>Le bouton « Installer la boutique » de la barre latérale ajoute cette boutique à votre appareil.</p></div>
        </div>
      </section>`;
  }

  function viewMissing() {
    document.title = 'Introuvable · Noctiloom Studio';
    return `<div class="empty"><strong>Page introuvable</strong><a href="#/" style="color:var(--ambient2)">Retour à la boutique</a></div>`;
  }

  /* ---------- Carrousel ---------- */
  function initHero() {
    const hero = $('#hero');
    if (!hero) return;
    const slides = $$('.slide', hero);
    const dots = $('#dots');
    let i = 0;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      if (dots) $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
      setAmbient(slides[i].dataset.ac, slides[i].dataset.ac2);   // l'ambiance suit le jeu affiché
    };
    show(0);
    if (dots) {
      dots.innerHTML = slides.map((_, k) => `<button type="button" aria-label="Aller au jeu ${k + 1}" aria-current="${k === 0}"></button>`).join('');
      $$('button', dots).forEach((d, k) => d.addEventListener('click', () => show(k)));
    }
    const prev = $('.hero-prev', hero), next = $('.hero-next', hero);
    if (prev) prev.addEventListener('click', () => show(i - 1));
    if (next) next.addEventListener('click', () => show(i + 1));

    // Léger effet de profondeur : l'image suit le pointeur.
    if (finePointer && !reduceMotion) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        hero.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
      hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
    }

    if (slides.length < 2 || reduceMotion) return;
    // Défilement automatique, mis en pause au survol et à la navigation au clavier.
    const start = () => { stop(); timer = setInterval(() => show(i + 1), 8000); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    hero.addEventListener('mouseenter', stop); hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', stop); hero.addEventListener('focusout', start);
    start();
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

  /* ---------- Apparition des blocs au défilement ---------- */
  function observeReveals() {
    if (revealer) revealer.disconnect();
    const els = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    revealer = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); }
    }), { threshold: 0.08 });
    els.forEach((e) => revealer.observe(e));
  }

  /* ---------- Ciel étoilé ---------- */
  function initStars() {
    const cv = $('#stars');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const tints = ['#ffffff', '#cfd8ff', '#ffe9cf', '#d9ccff'];
    let W = 0, H = 0, dpr = 1, stars = [], last = 0;

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = Math.round(innerWidth * dpr);
      H = cv.height = Math.round(innerHeight * dpr);
      const n = Math.min(260, Math.round((innerWidth * innerHeight) / 8500));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, z: Math.random(),          // z : profondeur (0 loin, 1 près)
        r: (Math.random() * 1.1 + 0.35) * dpr, p: Math.random() * 6.283, s: Math.random() * 0.9 + 0.3,
        c: tints[(Math.random() * tints.length) | 0]
      }));
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      const sy = window.scrollY * dpr;
      for (const s of stars) {
        const x = (s.x + t * 0.004 * (0.3 + s.z) * dpr) % W;                       // lente dérive
        const y = (((s.y - sy * 0.12 * s.z) % H) + H) % H;                         // parallaxe au défilement
        const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.0012 * s.s + s.p));    // scintillement
        ctx.globalAlpha = a * (0.45 + 0.55 * s.z);
        ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(x, y, s.r * (0.6 + 0.6 * s.z), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const loop = (t) => {
      if (!document.hidden && t - last > 33) { draw(t); last = t; }              // environ 30 images par seconde
      requestAnimationFrame(loop);
    };
    build();
    window.addEventListener('resize', () => { build(); if (reduceMotion) draw(0); });
    if (reduceMotion) draw(0); else requestAnimationFrame(loop);
  }

  /* ---------- Routage ---------- */
  function route() {
    if (timer) { clearInterval(timer); timer = null; }
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
    const name = parts[0] || 'accueil';
    let html, current = name, game = null;
    document.title = 'Noctiloom Studio';
    setAmbient(null);   // ambiance par défaut ; le carrousel ou la fiche d'un jeu la teinte ensuite
    if (name === 'accueil') html = viewHome();
    else if (name === 'jeu') { game = byId(parts[1]); html = viewGame(parts[1]); current = 'accueil'; }
    else if (name === 'bibliotheque') html = viewLibrary();
    else if (name === 'nouveautes') html = viewNews();
    else if (name === 'a-propos') html = viewAbout();
    else html = viewMissing();

    main.innerHTML = html;
    // Relance l'animation d'entrée de la page.
    main.classList.remove('view-in'); void main.offsetWidth; main.classList.add('view-in');
    $$('#nav a').forEach((a) => {
      if (a.dataset.route === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (name === 'accueil') { updateGrid(); initHero(); }
    if (game) { setAmbient(game.accent, game.accent2); initGallery(game); }
    observeReveals();
    window.scrollTo({ top: 0, behavior: 'instant' });   // pas d'animation lors d'un changement de page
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

  // Inclinaison des cartes sous le pointeur, avec un reflet de lumière.
  if (finePointer && !reduceMotion) {
    let tilted = null;
    const reset = (c) => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); };
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest ? e.target.closest('.card') : null;
      if (tilted && tilted !== c) { reset(tilted); tilted = null; }
      if (!c) return;
      tilted = c;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    document.addEventListener('pointerout', (e) => { if (!e.relatedTarget && tilted) { reset(tilted); tilted = null; } });
  }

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
  initStars();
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
