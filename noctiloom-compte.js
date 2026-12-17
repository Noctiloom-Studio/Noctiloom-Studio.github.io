/* Noctiloom Studio – compte en ligne (facultatif). Connexion Google et synchronisation du profil et des succès.
   Le compte est un plus : sans lui, tout reste sur l'appareil (module noctiloom-profil.js).
   Les bibliothèques Firebase ne sont chargées qu'au moment de se connecter, ou au démarrage si le joueur
   est déjà connecté : la boutique reste légère et utilisable hors connexion.

   Données en ligne (voir firestore.rules) :
     profils/{uid}  -> pseudo, cle (pseudo en minuscules), couleur, photo, cree, maj   (lisible par les membres connectés)
     pseudos/{cle}  -> { uid }                                                       (un pseudo = un membre)
     succes/{uid}   -> { jeux: { jeu: { succes: horodatage } }, maj, partage }       (propriétaire ; amis seulement si « partage »)
     amities/{a_b}  -> { membres, etat (attente ou amis), demandeur, cree }          (visible par les deux membres)
     bloques/{uid}/liste/{cible} -> { cree }                                         (privé)
     conversations/{a_b}/messages/{id} -> { de, texte, cree, expire }                (messages privés entre amis, 7 jours)
     limites/{uid}  -> { t, jour, n, idMsg }                                         (compteur anti-abus des messages, privé)
     limitesAmis/{uid} -> { t, jour, n, idPair }                                     (compteur anti-abus des demandes d'amis, privé)
     parties/{uid}/jeux/{jeu} -> { contenu, maj }                                    (sauvegarde d'un jeu, propriétaire seul)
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
  var CLE_RECAPTCHA = '6LeDojguAAAAALXqOjEsmqpdzq-dqNgxRCG5jZf_';   // clé de SITE Fraud Defense / reCAPTCHA Enterprise (publique) ; aucune clé secrète n'est nécessaire
  var APP_CHECK = false;   // App Check désactivé le 29 nov. 2026 (erreur 403 non résolue) ; passer à true pour le réactiver
  var CLE_ETAT = 'noctiloom:compte';   // « 1 » : le joueur s'est connecté sur cet appareil
  var CLE_UID = 'noctiloom:compte-uid';   // compte auquel appartiennent les données locales (évite de mélanger deux comptes sur un appareil)

  var P = global.NoctiloomProfil;
  var sdk = null, utilisateur = null, pret = false;
  var generationPartie = 0;
  var etat = { connecte: false, synchro: 'inactive', derniere: 0, erreur: '', besoinProfil: false };
  var minuterie = null, enCours = null;

  function prevenir() { try { global.dispatchEvent(new CustomEvent('noctiloom:compte')); } catch (e) { /* ignoré */ } }
  function marquer(v) { try { if (v) localStorage.setItem(CLE_ETAT, '1'); else localStorage.removeItem(CLE_ETAT); } catch (e) { /* ignoré */ } }
  function lireUid() { try { return localStorage.getItem(CLE_UID) || ''; } catch (e) { return ''; } }
  function ecrireUid(v) { try { if (v) localStorage.setItem(CLE_UID, v); else localStorage.removeItem(CLE_UID); } catch (e) { /* ignoré */ } }
  // Google propose toujours le choix du compte (sans cela, le navigateur reprend silencieusement le dernier).
  function fournisseur(s) { var p = new s.a.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; }
  function marque() { try { return localStorage.getItem(CLE_ETAT) === '1'; } catch (e) { return false; } }

  // Charge Firebase à la demande (une seule fois).
  function charger() {
    if (sdk) return sdk;
    sdk = Promise.all([
      import(BASE + 'firebase-app.js'),
      import(BASE + 'firebase-auth.js'),
      import(BASE + 'firebase-firestore.js'),
      // App Check (Fraud Defense, ex-reCAPTCHA Enterprise) : prouve que les requêtes viennent bien de la boutique. S'il ne se charge pas, on continue sans.
      APP_CHECK ? import(BASE + 'firebase-app-check.js').catch(function () { return null; }) : Promise.resolve(null)
    ]).then(function (m) {
      var app = m[0].initializeApp(CONFIG);
      if (m[3]) {
        try { m[3].initializeAppCheck(app, { provider: new m[3].ReCaptchaEnterpriseProvider(CLE_RECAPTCHA), isTokenAutoRefreshEnabled: true }); } catch (e) { /* sans App Check */ }
      }
      var r = { a: m[1], f: m[2], auth: m[1].getAuth(app), db: m[2].getFirestore(app) };
      r.a.onAuthStateChanged(r.auth, function (u) {
        generationPartie++;
        if (u) {
          // Les données locales d'un autre compte ne doivent jamais être envoyées vers celui-ci.
          var prec = lireUid();
          if (prec && prec !== u.uid) { P.supprimerTout(); cacheProfils = {}; }
          ecrireUid(u.uid);
        }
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
      return s.a.signInWithPopup(s.auth, fournisseur(s));
    }).then(function () { return { ok: true }; }).catch(function (e) {
      var c = (e && e.code) || '';
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return { ok: false, raison: 'annule' };
      if (c === 'auth/popup-blocked') return { ok: false, raison: 'bloque' };
      if (c === 'auth/unauthorized-domain') return { ok: false, raison: 'domaine' };
      return { ok: false, raison: 'erreur', code: c };
    });
  }

  // Déconnexion : dernière synchronisation, puis le profil et les succès du compte quittent cet appareil
  // (ils restent dans le compte). Ainsi, le compte suivant ne reprend jamais les données du précédent.
  function deconnecter() {
    var derniere = utilisateur
      ? Promise.race([synchroniser(), new Promise(function (r) { setTimeout(r, 6000); })]).catch(function () { /* hors connexion : tant pis */ })
      : Promise.resolve();
    return derniere.then(function () { return charger(); }).then(function (s) { return s.a.signOut(s.auth); }).then(function () {
      generationPartie++; utilisateur = null; etat.connecte = false; etat.synchro = 'inactive'; etat.besoinProfil = false;
      marquer(false); ecrireUid(''); cacheProfils = {};
      P.supprimerTout();
      prevenir(); return { ok: true };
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
          // « merge » : garde les champs ajoutés ailleurs (déclaration d'âge pour le tchat)
          lot.set(refP, { pseudo: local.pseudo, cle: cle, couleur: local.couleur, photo: local.photo || '', cree: local.cree, maj: local.maj || Date.now() }, { merge: true });
          suite = lot.commit().catch(function (e) {
            raison = (e && e.code === 'permission-denied') ? 'pseudo-pris' : 'erreur';
          });
        }
        etat.besoinProfil = !dist && !local;
        return suite.then(function () {
          return f.setDoc(refS, { jeux: fusion, maj: Date.now() }, { merge: true });   // « merge » : garde le réglage de partage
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
      return Promise.all([
        f.getDoc(f.doc(s.db, 'profils', uid)),
        f.getDocs(f.query(f.collection(s.db, 'amities'), f.where('membres', 'array-contains', uid))),
        f.getDocs(f.collection(s.db, 'bloques', uid, 'liste')),
        f.getDocs(f.collection(s.db, 'parties', uid, 'jeux'))
      ]).then(function (r) {
        var d = r[0], lot = f.writeBatch(s.db);
        lot.delete(f.doc(s.db, 'profils', uid));
        lot.delete(f.doc(s.db, 'succes', uid));
        // Les compteurs « limites » et « limitesAmis » ne se suppriment pas (sinon on pourrait les remettre à zéro) : ils ne contiennent
        // qu'une heure et des nombres, rattachés à un identifiant qui n'existe plus.
        if (d.exists() && d.data().cle) lot.delete(f.doc(s.db, 'pseudos', d.data().cle));
        r[1].forEach(function (a) { lot.delete(a.ref); });   // amitiés et demandes
        r[2].forEach(function (b) { lot.delete(b.ref); });   // membres bloqués
        r[3].forEach(function (p) { lot.delete(p.ref); });   // parties de jeu
        return lot.commit();
      }).then(function () {
        return s.a.deleteUser(s.auth.currentUser).catch(function (e) {
          if (e && e.code === 'auth/requires-recent-login') {
            return s.a.reauthenticateWithPopup(s.auth.currentUser, fournisseur(s)).then(function () { return s.a.deleteUser(s.auth.currentUser); });
          }
          throw e;
        });
      });
    }).then(function () {
      marquer(false); ecrireUid(''); cacheProfils = {}; utilisateur = null; etat.connecte = false; etat.synchro = 'inactive'; prevenir(); return { ok: true };
    }).catch(function (e) { return { ok: false, raison: (e && e.code) || 'erreur' }; });
  }

  /* ---------- Amis ----------
     Une amitié est un document « amities/{uidA_uidB} » (identifiants triés) : état « attente » puis « amis ».
     La recherche se fait par pseudo exact seulement : il n'existe aucune liste publique des membres. */
  var LIMITE_DEMANDES = 50;   // demandes d'amis par jour et par membre (appliqué aussi par les règles de sécurité)
  var cacheProfils = {};
  function pairId(a, b) { return a < b ? a + '_' + b : b + '_' + a; }
  function publique(uid, d) {
    return {
      uid: uid,
      pseudo: String(d.pseudo || '?').slice(0, 20),
      couleur: P.COULEURS.indexOf(d.couleur) >= 0 ? d.couleur : P.COULEURS[0],
      photo: P.photoValide(d.photo) ? d.photo : ''   // la photo d'un autre membre est contrôlée avant affichage
    };
  }
  function profilDe(s, uid) {
    if (cacheProfils[uid]) return Promise.resolve(cacheProfils[uid]);
    return s.f.getDoc(s.f.doc(s.db, 'profils', uid)).then(function (d) {
      var p = d.exists() ? publique(uid, d.data()) : { uid: uid, pseudo: 'Membre inconnu', couleur: P.COULEURS[7], photo: '' };
      cacheProfils[uid] = p; return p;
    });
  }
  // Toute opération sur les amis demande d'être connecté ; les erreurs deviennent { ok: false, raison }.
  function opAmi(fn) {
    if (!utilisateur) return Promise.resolve({ ok: false, raison: 'non-connecte' });
    return charger().then(function (s) { return fn(s, utilisateur.uid); }).catch(function (e) {
      return { ok: false, raison: (e && e.code === 'permission-denied') ? 'refuse' : 'erreur', code: (e && e.code) || '' };
    });
  }
  var amis = {
    // Cherche un membre par son pseudo exact.
    rechercher: function (pseudo) {
      return opAmi(function (s, moi) {
        if (!P.pseudoValide(pseudo)) return { ok: true, trouve: false };
        var cle = String(pseudo).trim().replace(/\s+/g, ' ').toLowerCase();
        return s.f.getDoc(s.f.doc(s.db, 'pseudos', cle)).then(function (d) {
          if (!d.exists()) return { ok: true, trouve: false };
          var uid = d.data().uid;
          if (uid === moi) return { ok: true, trouve: true, moi: true };
          return profilDe(s, uid).then(function (p) {
            // état actuel de la relation, pour proposer le bon bouton
            return s.f.getDoc(s.f.doc(s.db, 'amities', pairId(moi, uid))).then(function (a) {
              var etat = '';
              if (a.exists()) etat = a.data().etat === 'amis' ? 'amis' : (a.data().demandeur === moi ? 'envoyee' : 'recue');
              return { ok: true, trouve: true, profil: p, relation: etat };
            });
          });
        });
      });
    },
    // Amis, demandes reçues, demandes envoyées et membres bloqués.
    lister: function () {
      return opAmi(function (s, moi) {
        var f = s.f;
        return Promise.all([
          f.getDocs(f.query(f.collection(s.db, 'amities'), f.where('membres', 'array-contains', moi))),
          f.getDocs(f.collection(s.db, 'bloques', moi, 'liste'))
        ]).then(function (r) {
          var items = [];
          r[0].forEach(function (d) {
            var x = d.data(), autre = x.membres[0] === moi ? x.membres[1] : x.membres[0];
            items.push({ uid: autre, genre: x.etat === 'amis' ? 'amis' : (x.demandeur === moi ? 'envoyees' : 'recues') });
          });
          r[1].forEach(function (d) { items.push({ uid: d.id, genre: 'bloques' }); });
          return Promise.all(items.map(function (it) { return profilDe(s, it.uid); })).then(function (profils) {
            var out = { ok: true, amis: [], recues: [], envoyees: [], bloques: [] };
            items.forEach(function (it, i) { out[it.genre].push(profils[i]); });
            ['amis', 'recues', 'envoyees', 'bloques'].forEach(function (k) { out[k].sort(function (a, b) { return a.pseudo.localeCompare(b.pseudo, 'fr'); }); });
            return out;
          });
        });
      });
    },
    // Envoie une demande ; si l'autre membre en avait déjà envoyé une, elle est acceptée.
    demander: function (uid) {
      return opAmi(function (s, moi) {
        var f = s.f, ref = f.doc(s.db, 'amities', pairId(moi, uid));
        return f.getDoc(ref).then(function (d) {
          if (d.exists()) {
            if (d.data().etat === 'attente' && d.data().demandeur !== moi) return f.updateDoc(ref, { etat: 'amis' }).then(function () { return { ok: true, accepte: true }; });
            return { ok: true, deja: true };
          }
          // Limitation (appliquée par les règles de sécurité) : 3 secondes entre deux demandes, 50 par jour.
          var refL = f.doc(s.db, 'limitesAmis', moi), m = moi < uid ? [moi, uid] : [uid, moi];
          return f.getDoc(refL).then(function (l) {
            var jour = Math.floor(Date.now() / 864e5), n = 1;
            if (l.exists()) {
              var x = l.data(), dernier = x.t && x.t.toMillis ? x.t.toMillis() : 0;
              if (Date.now() - dernier < 3000) return { ok: false, raison: 'trop-vite-demande' };
              if (x.jour === jour) { if (x.n >= LIMITE_DEMANDES) return { ok: false, raison: 'limite-jour-demande' }; n = x.n + 1; }
            }
            var lot = f.writeBatch(s.db);
            lot.set(refL, { t: f.serverTimestamp(), jour: jour, n: n, idPair: ref.id });
            lot.set(ref, { membres: m, etat: 'attente', demandeur: moi, cree: Date.now() });
            return lot.commit().then(function () { return { ok: true }; });
          });
        });
      });
    },
    accepter: function (uid) {
      return opAmi(function (s, moi) {
        return s.f.updateDoc(s.f.doc(s.db, 'amities', pairId(moi, uid)), { etat: 'amis' }).then(function () { return { ok: true }; });
      });
    },
    // Refuser une demande, annuler la sienne ou retirer un ami : même opération.
    retirer: function (uid) {
      return opAmi(function (s, moi) {
        return s.f.deleteDoc(s.f.doc(s.db, 'amities', pairId(moi, uid))).then(function () { return { ok: true }; });
      });
    },
    bloquer: function (uid) {
      return opAmi(function (s, moi) {
        var f = s.f, ref = f.doc(s.db, 'amities', pairId(moi, uid));
        return f.getDoc(ref).then(function (d) {
          var lot = f.writeBatch(s.db);
          lot.set(f.doc(s.db, 'bloques', moi, 'liste', uid), { cree: Date.now() });
          if (d.exists()) lot.delete(ref);   // supprimer un document absent ferait refuser tout le lot
          return lot.commit();
        }).then(function () { return { ok: true }; });
      });
    },
    debloquer: function (uid) {
      return opAmi(function (s, moi) {
        return s.f.deleteDoc(s.f.doc(s.db, 'bloques', moi, 'liste', uid)).then(function () { return { ok: true }; });
      });
    },
    // Réglage : mes amis peuvent-ils voir mes succès ?
    partage: function () {
      return opAmi(function (s, moi) {
        return s.f.getDoc(s.f.doc(s.db, 'succes', moi)).then(function (d) { return { ok: true, actif: d.exists() && d.data().partage === true }; });
      });
    },
    definirPartage: function (actif) {
      return opAmi(function (s, moi) {
        return s.f.setDoc(s.f.doc(s.db, 'succes', moi), { jeux: P.tous(), maj: Date.now(), partage: !!actif }, { merge: true }).then(function () { return { ok: true }; });
      });
    },
    // Succès d'un ami (seulement s'il les partage).
    succesAmi: function (uid) {
      return opAmi(function (s) {
        return s.f.getDoc(s.f.doc(s.db, 'succes', uid)).then(function (d) {
          return { ok: true, jeux: d.exists() ? P.nettoyer(d.data().jeux) : {} };
        }).catch(function (e) {
          if (e && e.code === 'permission-denied') return { ok: true, prive: true };
          throw e;
        });
      });
    }
  };

  /* ---------- Tchat : messages privés entre amis (16 ans et plus, déclaré) ---------- */
  var JOURS = 7;   // durée de vie d'un message (suppression automatique par la base, voir firestore.rules)
  var LIMITE_JOUR = 300;   // messages par jour et par membre (appliqué aussi par les règles de sécurité)
  var tchat = {
    // Déclaration d'âge : stockée dans le profil en ligne, vérifiée par les règles de sécurité.
    age16: function () {
      return opAmi(function (s, moi) {
        return s.f.getDoc(s.f.doc(s.db, 'profils', moi)).then(function (d) {
          return { ok: true, existe: d.exists(), actif: d.exists() && d.data().age16 === true };
        });
      });
    },
    declarerAge16: function () {
      return opAmi(function (s, moi) {
        return s.f.updateDoc(s.f.doc(s.db, 'profils', moi), { age16: true }).then(function () { return { ok: true }; });
      });
    },
    // Écoute la conversation avec un ami : « rappel » reçoit la liste des messages (les plus anciens d'abord).
    // Renvoie une fonction qui arrête l'écoute (à appeler en quittant la conversation).
    ouvrir: function (uid, rappel, erreur) {
      if (!utilisateur) return function () {};
      var moi = utilisateur.uid, arret = function () {}, annule = false;
      charger().then(function (s) {
        if (annule) return;
        var f = s.f;
        var q = f.query(f.collection(s.db, 'conversations', pairId(moi, uid), 'messages'),
          f.where('cree', '>', Date.now() - JOURS * 864e5), f.orderBy('cree', 'asc'), f.limitToLast(200));
        arret = f.onSnapshot(q, function (snap) {
          var liste = [];
          snap.forEach(function (d) {
            var x = d.data();
            if (typeof x.texte === 'string' && typeof x.cree === 'number' && (x.de === moi || x.de === uid)) {
              liste.push({ id: d.id, de: x.de, texte: x.texte.slice(0, 500), cree: x.cree, moi: x.de === moi });
            }
          });
          rappel(liste);
        }, function (e) { if (erreur) erreur((e && e.code) || 'erreur'); });
      }).catch(function (e) { if (erreur) erreur((e && e.code) || 'erreur'); });
      return function () { annule = true; arret(); };
    },
    envoyer: function (uid, texte) {
      return opAmi(function (s, moi) {
        var t = String(texte || '').trim().slice(0, 500);
        if (!t) return { ok: false, raison: 'vide' };
        var f = s.f, refL = f.doc(s.db, 'limites', moi);
        // Limitation (appliquée par les règles de sécurité) : 2 secondes entre deux messages, 300 par jour.
        return f.getDoc(refL).then(function (l) {
          var jour = Math.floor(Date.now() / 864e5), n = 1;
          if (l.exists()) {
            var d = l.data();
            var dernier = d.t && d.t.toMillis ? d.t.toMillis() : 0;
            if (Date.now() - dernier < 2000) return { ok: false, raison: 'trop-vite' };
            if (d.jour === jour) { if (d.n >= LIMITE_JOUR) return { ok: false, raison: 'limite-jour' }; n = d.n + 1; }
          }
          var refM = f.doc(f.collection(s.db, 'conversations', pairId(moi, uid), 'messages'));
          var lot = f.writeBatch(s.db);
          lot.set(refL, { t: f.serverTimestamp(), jour: jour, n: n, idMsg: refM.id });
          lot.set(refM, { de: moi, texte: t, cree: Date.now(), expire: f.Timestamp.fromMillis(Date.now() + JOURS * 864e5) });
          return lot.commit().then(function () { return { ok: true }; });
        });
      });
    },
    supprimer: function (uid, id) {
      return opAmi(function (s, moi) {
        return s.f.deleteDoc(s.f.doc(s.db, 'conversations', pairId(moi, uid), 'messages', id)).then(function () { return { ok: true }; });
      });
    }
  };

  /* ---------- Parties de jeu ----------
     Un jeu peut déposer sa sauvegarde dans le compte du joueur (parties/{uid}/jeux/{jeu} -> { contenu, maj })
     pour la reprendre sur un autre appareil. Le module ne décide jamais seul : le jeu choisit quand lire,
     quand écrire et comment résoudre un conflit. Les identifiants de jeu suivent la règle « a-z 0-9 - _ ». */
  var ID_JEU = /^[a-z0-9_-]{1,48}$/;
  var partie = {
    lire: function (jeu) {
      if (!utilisateur) return Promise.resolve({ ok: false, raison: 'non-connecte' });
      if (!ID_JEU.test(String(jeu))) return Promise.resolve({ ok: false, raison: 'jeu' });
      return charger().then(function (s) {
        return s.f.getDoc(s.f.doc(s.db, 'parties', utilisateur.uid, 'jeux', jeu)).then(function (d) {
          if (!d.exists()) return { ok: true, existe: false, uid: utilisateur.uid };
          var v = d.data();
          return { ok: true, existe: true, uid: utilisateur.uid, contenu: String(v.contenu || ''), maj: Number(v.maj) || 0 };
        });
      }).catch(function (e) { return { ok: false, raison: (e && e.code) || 'erreur' }; });
    },
    ecrire: function (jeu, contenu) {
      if (!utilisateur) return Promise.resolve({ ok: false, raison: 'non-connecte' });
      if (!ID_JEU.test(String(jeu)) || typeof contenu !== 'string') return Promise.resolve({ ok: false, raison: 'jeu' });
      var maj = Date.now();
      return charger().then(function (s) {
        return s.f.setDoc(s.f.doc(s.db, 'parties', utilisateur.uid, 'jeux', jeu), { contenu: contenu, maj: maj }).then(function () {
          return { ok: true, uid: utilisateur.uid, maj: maj };
        });
      }).catch(function (e) { return { ok: false, raison: (e && e.code) || 'erreur' }; });
    }
  };

  // API additive pour Last Signal : lecture serveur et écriture transactionnelle.
  // Les méthodes historiques lire/ecrire restent inchangées pour les autres jeux.
  function identitePartie() {
    return utilisateur ? { uid: utilisateur.uid, session: generationPartie } : null;
  }
  function identiteValide(s, attendu) {
    var i = identitePartie();
    return !!(attendu && i && i.uid === attendu.uid && i.session === attendu.session &&
      s.auth.currentUser && s.auth.currentUser.uid === i.uid);
  }
  function documentPartie(d, i) {
    if (!d.exists()) return { ok: true, existe: false, uid: i.uid, session: i.session };
    var v = d.data();
    if (!v || typeof v.contenu !== 'string' || !Number.isSafeInteger(v.maj) || v.maj < 0 ||
        new TextEncoder().encode(v.contenu).length > 850000) throw Error('partie-invalide');
    return { ok: true, existe: true, uid: i.uid, session: i.session, contenu: v.contenu, maj: v.maj };
  }
  partie.identite = identitePartie;
  // Attendre la restauration de la session Google avant de conclure que le compte est absent.
  // Lecture seule : ne connecte pas le joueur et n'écrit aucune partie.
  partie.preparer = async function () {
    try {
      var s = await charger();
      if (!pret) await new Promise(function (resolve, reject) {
        var stop, fini = false;
        function terminer(erreur) {
          fini = true;
          if (typeof stop === 'function') stop();
          if (erreur) reject(erreur); else resolve();
        }
        stop = s.a.onAuthStateChanged(s.auth, function () { terminer(); }, terminer);
        if (fini && typeof stop === 'function') stop();
      });
      if (!pret) return { ok: false, raison: 'session' };
      return { ok: true, identite: identitePartie() };
    } catch (e) { return { ok: false, raison: e.code || 'connexion' }; }
  };
  partie.lireSure = async function (jeu) {
    var i = identitePartie();
    if (!i || !ID_JEU.test(String(jeu))) return { ok: false, raison: 'non-connecte-ou-jeu' };
    try {
      var s = await charger();
      if (!identiteValide(s, i)) return { ok: false, raison: 'compte-change' };
      var d = await s.f.getDocFromServer(s.f.doc(s.db, 'parties', i.uid, 'jeux', jeu));
      if (!identiteValide(s, i)) return { ok: false, raison: 'compte-change' };
      return documentPartie(d, i);
    } catch (e) { return { ok: false, raison: e.code || e.message || 'erreur' }; }
  };
  partie.ecrireSure = async function (jeu, contenu, attendu) {
    if (!ID_JEU.test(String(jeu)) || typeof contenu !== 'string' || !contenu ||
        new TextEncoder().encode(contenu).length > 850000 ||
        !attendu || attendu.ok !== true || typeof attendu.existe !== 'boolean') return { ok: false, raison: 'partie-invalide' };
    try {
      var s = await charger();
      if (!identiteValide(s, attendu)) return { ok: false, raison: 'compte-change' };
      var ref = s.f.doc(s.db, 'parties', attendu.uid, 'jeux', jeu);
      var maj = await s.f.runTransaction(s.db, async function (tx) {
        if (!identiteValide(s, attendu)) throw Error('compte-change');
        var d = await tx.get(ref);
        if (!identiteValide(s, attendu)) throw Error('compte-change');
        var courant = documentPartie(d, attendu);
        if (courant.existe !== attendu.existe || (courant.existe &&
            (courant.maj !== attendu.maj || courant.contenu !== attendu.contenu))) throw Error('conflit');
        var prochaine = Math.max(Date.now(), courant.existe ? courant.maj + 1 : 0);
        if (!Number.isSafeInteger(prochaine)) throw Error('partie-invalide');
        tx.set(ref, { contenu: contenu, maj: prochaine });
        return prochaine;
      });
      if (!identiteValide(s, attendu)) return { ok: false, raison: 'compte-change' };
      return { ok: true, uid: attendu.uid, session: attendu.session, maj: maj };
    } catch (e) { return { ok: false, raison: e.code || e.message || 'erreur' }; }
  };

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
    amis: amis,
    partie: partie,
    tchat: tchat,
    etat: function () { return { connecte: etat.connecte, synchro: etat.synchro, derniere: etat.derniere, erreur: etat.erreur, besoinProfil: etat.besoinProfil, pret: pret || !marque() }; }
  };
})(window);
