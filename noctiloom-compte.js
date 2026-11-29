/* Noctiloom Studio – compte en ligne (facultatif). Connexion Google et synchronisation du profil et des succès.
   Le compte est un plus : sans lui, tout reste sur l'appareil (module noctiloom-profil.js).
   Les bibliothèques Firebase ne sont chargées qu'au moment de se connecter, ou au démarrage si le joueur
   est déjà connecté : la boutique reste légère et utilisable hors connexion.

   Données en ligne (voir firestore.rules) :
     profils/{uid}  -> pseudo, cle (pseudo en minuscules), couleur, photo, cree, maj   (lisible par les membres connectés)
     pseudos/{cle}  -> { uid }                                                       (un pseudo = un membre)
     succes/{uid}   -> { jeux: { jeu: { succes: horodatage } }, maj }                (visible par son propriétaire seul)
   La configuration web ci-dessous n'est pas un secret : la sécurité repose sur les règles de la base et sur
   la liste des domaines autorisés dans la console Firebase. Aucune clé privée ne doit jamais figurer ici.

   Événement envoyé sur window : « noctiloom:compte » (connexion, déconnexion, fin de synchronisation). */
(function (global) {
  'use strict';

  var CONFIG = {
    apiKey: 'AIzaSyDpWJTWRfi8AaWjuVPij80T2pFRw4G9dB8',
    authDomain: 'noctiloom-studio.firebaseapp.com',
    projectId: 'noctiloom-studio',
    storageBucket: 'noctiloom-studio.firebasestorage.app',
    messagingSenderId: '700434807824',
    appId: '1:700434807824:web:9347eb6ef0eea3365a5e95'
  };
  var BASE = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var CLE_ETAT = 'noctiloom:compte';   // « 1 » : le joueur s'est connecté sur cet appareil

  var P = global.NoctiloomProfil;
  var sdk = null, utilisateur = null, pret = false;
  var etat = { connecte: false, synchro: 'inactive', derniere: 0, erreur: '', besoinProfil: false };
  var minuterie = null, enCours = null;

  function prevenir() { try { global.dispatchEvent(new CustomEvent('noctiloom:compte')); } catch (e) { /* ignoré */ } }
  function marquer(v) { try { if (v) localStorage.setItem(CLE_ETAT, '1'); else localStorage.removeItem(CLE_ETAT); } catch (e) { /* ignoré */ } }
  function marque() { try { return localStorage.getItem(CLE_ETAT) === '1'; } catch (e) { return false; } }

  // Charge Firebase à la demande (une seule fois).
  function charger() {
    if (sdk) return sdk;
    sdk = Promise.all([
      import(BASE + 'firebase-app.js'),
      import(BASE + 'firebase-auth.js'),
      import(BASE + 'firebase-firestore.js')
    ]).then(function (m) {
      var app = m[0].initializeApp(CONFIG);
      var r = { a: m[1], f: m[2], auth: m[1].getAuth(app), db: m[2].getFirestore(app) };
      r.a.onAuthStateChanged(r.auth, function (u) {
        utilisateur = u || null;
        etat.connecte = !!u;
        if (u) { marquer(true); planifier(300); } else { etat.synchro = 'inactive'; etat.besoinProfil = false; }
        pret = true;
        prevenir();
      });
      return r;
    }).catch(function (e) { sdk = null; throw e; });
    return sdk;
  }

  function init() { if (marque()) charger().catch(function () { /* hors connexion : on réessaiera */ }); }

  function connecter() {
    return charger().then(function (s) {
      return s.a.signInWithPopup(s.auth, new s.a.GoogleAuthProvider());
    }).then(function () { return { ok: true }; }).catch(function (e) {
      var c = (e && e.code) || '';
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return { ok: false, raison: 'annule' };
      if (c === 'auth/popup-blocked') return { ok: false, raison: 'bloque' };
      if (c === 'auth/unauthorized-domain') return { ok: false, raison: 'domaine' };
      return { ok: false, raison: 'erreur', code: c };
    });
  }

  function deconnecter() {
    return charger().then(function (s) { return s.a.signOut(s.auth); }).then(function () {
      marquer(false); utilisateur = null; etat.connecte = false; etat.synchro = 'inactive'; prevenir(); return { ok: true };
    }).catch(function () { return { ok: false }; });
  }

  // Planifie une synchronisation (regroupe les changements rapprochés).
  function planifier(delai) {
    if (!utilisateur) return;
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { synchroniser(); }, delai == null ? 2500 : delai);
  }

  // Synchronise le profil (le plus récent gagne) et les succès (fusion). Renvoie { ok, raison }.
  function synchroniser() {
    if (enCours) return enCours;
    if (!utilisateur) return Promise.resolve({ ok: false, raison: 'non-connecte' });
    etat.synchro = 'en-cours'; etat.erreur = ''; prevenir();
    enCours = charger().then(function (s) {
      var f = s.f, uid = utilisateur.uid;
      var refP = f.doc(s.db, 'profils', uid), refS = f.doc(s.db, 'succes', uid);
      return Promise.all([f.getDoc(refP), f.getDoc(refS)]).then(function (r) {
        var dist = r[0].exists() ? r[0].data() : null;
        var distSucces = r[1].exists() ? (r[1].data().jeux || {}) : {};
        // Succès : fusion dans les deux sens.
        var fusion = P.fusionner(distSucces, true) || P.tous();
        // Profil : le plus récent gagne.
        var local = P.obtenir();
        var suite = Promise.resolve();
        var raison = '';
        if (dist && (!local || (Number(dist.maj) || 0) > local.maj)) {
          P.enregistrer({ pseudo: dist.pseudo, couleur: dist.couleur, photo: dist.photo || '', cree: dist.cree }, { silencieux: true, maj: dist.maj });
          local = P.obtenir();
        } else if (local && (!dist || local.maj > (Number(dist.maj) || 0) || dist.cle !== local.pseudo.toLowerCase())) {
          var cle = local.pseudo.toLowerCase();
          var lot = f.writeBatch(s.db);
          if (!dist || dist.cle !== cle) {
            lot.set(f.doc(s.db, 'pseudos', cle), { uid: uid });
            if (dist && dist.cle) lot.delete(f.doc(s.db, 'pseudos', dist.cle));
          }
          lot.set(refP, { pseudo: local.pseudo, cle: cle, couleur: local.couleur, photo: local.photo || '', cree: local.cree, maj: local.maj || Date.now() });
          suite = lot.commit().catch(function (e) {
            raison = (e && e.code === 'permission-denied') ? 'pseudo-pris' : 'erreur';
          });
        }
        etat.besoinProfil = !dist && !local;
        return suite.then(function () {
          return f.setDoc(refS, { jeux: fusion, maj: Date.now() });
        }).then(function () { return raison ? { ok: false, raison: raison } : { ok: true }; });
      });
    }).then(function (res) {
      etat.synchro = res.ok ? 'ok' : 'erreur';
      etat.erreur = res.raison || '';
      if (res.ok) etat.derniere = Date.now();
      return res;
    }).catch(function (e) {
      etat.synchro = 'erreur'; etat.erreur = (e && e.code) || 'erreur';
      return { ok: false, raison: 'erreur' };
    }).then(function (res) { enCours = null; prevenir(); return res; });
    return enCours;
  }

  // Supprime le compte : données en ligne, puis connexion Google associée. Les données locales restent sur l'appareil.
  function supprimerCompte() {
    if (!utilisateur) return Promise.resolve({ ok: false, raison: 'non-connecte' });
    return charger().then(function (s) {
      var f = s.f, uid = utilisateur.uid;
      return f.getDoc(f.doc(s.db, 'profils', uid)).then(function (d) {
        var lot = f.writeBatch(s.db);
        lot.delete(f.doc(s.db, 'profils', uid));
        lot.delete(f.doc(s.db, 'succes', uid));
        if (d.exists() && d.data().cle) lot.delete(f.doc(s.db, 'pseudos', d.data().cle));
        return lot.commit();
      }).then(function () {
        return s.a.deleteUser(s.auth.currentUser).catch(function (e) {
          if (e && e.code === 'auth/requires-recent-login') {
            return s.a.reauthenticateWithPopup(s.auth.currentUser, new s.a.GoogleAuthProvider()).then(function () { return s.a.deleteUser(s.auth.currentUser); });
          }
          throw e;
        });
      });
    }).then(function () {
      marquer(false); utilisateur = null; etat.connecte = false; etat.synchro = 'inactive'; prevenir(); return { ok: true };
    }).catch(function (e) { return { ok: false, raison: (e && e.code) || 'erreur' }; });
  }

  // Une modification locale déclenche une synchronisation (si connecté).
  global.addEventListener('noctiloom:succes', function () { planifier(); });
  global.addEventListener('noctiloom:profil', function () { planifier(); });
  global.addEventListener('online', function () { planifier(1000); });

  global.NoctiloomCompte = {
    init: init,
    connecter: connecter,
    deconnecter: deconnecter,
    synchroniser: synchroniser,
    supprimerCompte: supprimerCompte,
    etat: function () { return { connecte: etat.connecte, synchro: etat.synchro, derniere: etat.derniere, erreur: etat.erreur, besoinProfil: etat.besoinProfil, pret: pret || !marque() }; }
  };
})(window);
