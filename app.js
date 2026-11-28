(async function () {
  document.getElementById('year').textContent = new Date().getFullYear();
  const grid = document.getElementById('games');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  try {
    const res = await fetch('catalog.json', { cache: 'no-cache' });
    const cat = await res.json();
    const base = (g) => `https://${cat.org.toLowerCase()}.github.io/${g.repo}/`;

    if (cat.discord) {
      const d = document.getElementById('discord-link');
      d.href = cat.discord; d.hidden = false;
    }

    grid.innerHTML = cat.games.map((g) => `
      <article class="card">
        <div class="cover" style="background-image:url('${esc(g.cover)}')" role="img" aria-label="${esc(g.name)}"></div>
        <div class="body">
          <h2>${esc(g.name)}</h2>
          <p class="tagline">${esc(g.tagline)}</p>
          <p class="desc">${esc(g.description)}</p>
          <div class="tags">${g.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
          <div class="meta">v${esc(g.version)} · ${esc(g.status)}</div>
          <div class="actions">
            <a class="btn primary" href="${base(g)}" target="_blank" rel="noopener">Jouer</a>
            <a class="btn" href="${base(g)}?install=1" target="_blank" rel="noopener">Installer</a>
          </div>
        </div>
      </article>`).join('');
  } catch (e) {
    document.getElementById('error').hidden = false;
  }

  // Installation de la boutique elle-même (PWA)
  let deferred;
  const btn = document.getElementById('install-store');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; btn.hidden = false; });
  btn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; btn.hidden = true; });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
