/* Noctiloom Studio – kit PWA. À inclure dans index.html du jeu :
   <script src="noctiloom-pwa.js" defer></script>
   Le bouton « Installer » de la boutique ouvre le jeu avec ?install=1 : le bouton « Installer le jeu »
   s'affiche alors toujours (invite native si le navigateur la propose, sinon explication). */
(function () {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  var deferred = null;
  var button = null;
  var wantsInstall = /[?&]install=1/.test(location.search);
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;

  function help() {
    if (standalone) {
      // Fenêtre d'une appli déjà installée (souvent la boutique), pas forcément celle de ce jeu.
      alert('Cette fenêtre est celle d’une appli déjà installée (souvent la boutique Noctiloom Studio), pas celle de ce jeu. ' +
        'Ouvrez le menu ⋮ puis « Ouvrir dans Chrome », et cliquez sur « Installer le jeu » dans l’onglet.');
    } else if (ios) {
      alert('Pour installer : touchez le bouton Partager, puis « Sur l’écran d’accueil ».');
    } else {
      alert('Pour installer : ouvrez le menu de votre navigateur et choisissez « Installer l’application » ' +
        'ou « Ajouter à l’écran d’accueil ». Si l’option est absente, rechargez la page puis réessayez.');
    }
  }

  function makeButton() {
    if (button) return;
    button = document.createElement('button');
    button.textContent = 'Installer le jeu';
    button.setAttribute('style',
      'position:fixed;right:16px;bottom:16px;z-index:99999;padding:10px 16px;' +
      'border:0;border-radius:10px;background:#7c6cff;color:#fff;font:600 14px system-ui;' +
      'cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4)');
    button.onclick = function () {
      if (!deferred) { help(); return; }
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; removeButton(); });
    };
    document.body.appendChild(button);
  }

  function removeButton() {
    if (button) { button.remove(); button = null; }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    makeButton();
  });
  window.addEventListener('appinstalled', removeButton);

  // Arrivée depuis le bouton « Installer » de la boutique : le bouton est proposé même sans invite native.
  if (wantsInstall) {
    if (document.body) makeButton();
    else document.addEventListener('DOMContentLoaded', makeButton);
  }
})();
