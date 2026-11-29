/* Noctiloom Studio – profil et succès (module commun à la boutique et aux jeux).
   Tous les jeux et la boutique sont servis depuis la même adresse (noctiloom-studio.github.io) :
   ils partagent donc le même stockage local du navigateur. Un profil créé dans la boutique est
   immédiatement connu des jeux, et un succès débloqué dans un jeu apparaît dans la boutique.
   Les données restent sur l'appareil. Si le joueur se connecte (module noctiloom-compte.js, facultatif),
   ce même module les synchronise avec son compte en ligne : les jeux n'ont rien à changer.

   Contrat de stockage (version 1) :
     noctiloom:profil  -> { v: 1, pseudo, couleur, cree, maj, photo }  (cree et maj : horodatages en millisecondes ;
                                                                        photo : petite image JPEG en « data: », facultative)
     noctiloom:succes  -> { "<id-du-jeu>": { "<id-du-succes>": horodatage } }

   Utilisation dans un jeu :
     <script src="noctiloom-profil.js"></script>
     NoctiloomProfil.debloquer('aetherium', 'premiere-victoire');   // true si c'est la première fois
   Les identifiants du jeu et des succès : minuscules, chiffres, tirets (« a-z 0-9 - _ »), 48 signes au plus.
   Le titre et la description de chaque succès sont déclarés dans catalog.json (champ « succes » du jeu).

   Événements envoyés sur window : « noctiloom:succes » (succès modifiés) et « noctiloom:profil » (profil modifié). */
(function (global) {
  'use strict';

  var CLE_PROFIL = 'noctiloom:profil';
  var CLE_SUCCES = 'noctiloom:succes';
  var ID = /^[a-z0-9_-]{1,48}$/;
  var COULEURS = ['#35c6c9', '#3678a9', '#f8ebd6', '#e3b04b', '#f0845c', '#ff7aa8', '#b78cff', '#9aa8c7'];

  // Lecture et écriture protégées : le navigateur peut refuser le stockage (navigation privée…).
  function lire(cle) { try { var v = localStorage.getItem(cle); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function ecrire(cle, val) { try { localStorage.setItem(cle, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function effacer(cle) { try { localStorage.removeItem(cle); } catch (e) { /* ignoré */ } }
  function prevenir(nom) { try { global.dispatchEvent(new CustomEvent(nom || 'noctiloom:succes')); } catch (e) { /* ignoré */ } }

  // 2 à 20 signes : lettres, chiffres, espaces, tiret, tiret bas, point, apostrophe.
  // Refusés : un nom fait uniquement de points, ou de la forme « __nom__ » (réservés par la base en ligne).
  function pseudoValide(p) {
    if (typeof p !== 'string') return false;
    var t = p.trim();
    return /^[\p{L}\p{N} ._'-]{2,20}$/u.test(t) && !/^\.+$/.test(t) && !/^__.*__$/.test(t);
  }

  // Photo de profil : uniquement une petite image JPEG déjà réduite par la boutique (carré de 192 px), 60 000 signes au plus.
  function photoValide(p) {
    return typeof p === 'string' && p.length <= 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p);
  }

  function obtenir() {
    var p = lire(CLE_PROFIL);
    if (!p || p.v !== 1 || !pseudoValide(p.pseudo)) return null;
    return {
      pseudo: p.pseudo.trim().replace(/\s+/g, ' '),
      couleur: COULEURS.indexOf(p.couleur) >= 0 ? p.couleur : COULEURS[0],
      cree: Number(p.cree) || Date.now(),
      maj: Number(p.maj) || 0,
      photo: photoValide(p.photo) ? p.photo : ''
    };
  }

  // Crée ou modifie le profil. Renvoie null si le pseudo est refusé.
  // options.silencieux : n'envoie pas l'événement (utilisé par la synchronisation) ; options.maj : date à conserver.
  function enregistrer(champs, options) {
    if (!champs || !pseudoValide(champs.pseudo)) return null;
    options = options || {};
    var ancien = obtenir();
    var p = {
      v: 1,
      pseudo: champs.pseudo.trim().replace(/\s+/g, ' '),
      couleur: COULEURS.indexOf(champs.couleur) >= 0 ? champs.couleur : COULEURS[0],
      cree: Number(champs.cree) > 0 ? Number(champs.cree) : (ancien ? ancien.cree : Date.now()),
      maj: options.maj ? Number(options.maj) : Date.now(),
      // photo : absente = on garde l'ancienne ; chaîne vide = on la retire ; sinon image JPEG réduite (voir photoValide)
      photo: champs.photo === undefined ? (ancien ? ancien.photo : '') : (photoValide(champs.photo) ? champs.photo : '')
    };
    if (!ecrire(CLE_PROFIL, p)) return null;
    if (!options.silencieux) prevenir('noctiloom:profil');
    return p;
  }

  function tous() {
    var s = lire(CLE_SUCCES);
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  }
  function succes(jeu) { var s = tous()[jeu]; return s && typeof s === 'object' ? s : {}; }

  // Débloque un succès. Renvoie true seulement la première fois (pour afficher une notification).
  function debloquer(jeu, id) {
    if (!ID.test(jeu) || !ID.test(id)) return false;
    var s = tous();
    if (!s[jeu] || typeof s[jeu] !== 'object') s[jeu] = {};
    if (s[jeu][id]) return false;
    s[jeu][id] = Date.now();
    if (!ecrire(CLE_SUCCES, s)) return false;
    prevenir();
    return true;
  }

  function supprimerProfil() { effacer(CLE_PROFIL); prevenir('noctiloom:profil'); }
  function supprimerTout() { effacer(CLE_PROFIL); effacer(CLE_SUCCES); prevenir(); prevenir('noctiloom:profil'); }

  // Sauvegarde sous forme d'objet (la boutique en fait un fichier à télécharger).
  function exporter() {
    return { noctiloom: 'profil', v: 1, profil: obtenir(), succes: tous() };
  }

  // Contrôle strict d'un ensemble de succès venant de l'extérieur (fichier, compte en ligne).
  function nettoyer(brut) {
    var propre = {}, n = 0, jeux = 0;
    brut = brut && typeof brut === 'object' ? brut : {};
    Object.keys(brut).forEach(function (j) {
      if (!ID.test(j) || jeux >= 50 || !brut[j] || typeof brut[j] !== 'object') return;
      var liste = {}, k = 0;
      Object.keys(brut[j]).forEach(function (id) {
        var t = Number(brut[j][id]);
        if (ID.test(id) && t > 0 && isFinite(t) && k < 500) { liste[id] = t; k++; }
      });
      if (k) { propre[j] = liste; n += k; jeux++; }
    });
    return { donnees: propre, nombre: n };
  }

  // Fusionne des succès extérieurs avec les succès locaux (on garde la date la plus ancienne).
  // Renvoie l'ensemble fusionné, ou null si l'écriture a échoué. Sans événement si « silencieux ».
  function fusionner(exterieur, silencieux) {
    var propre = nettoyer(exterieur).donnees;
    var actuel = tous(), change = false;
    Object.keys(propre).forEach(function (j) {
      actuel[j] = actuel[j] || {};
      Object.keys(propre[j]).forEach(function (id) {
        var v = actuel[j][id] ? Math.min(actuel[j][id], propre[j][id]) : propre[j][id];
        if (actuel[j][id] !== v) { actuel[j][id] = v; change = true; }
      });
    });
    if (change && !ecrire(CLE_SUCCES, actuel)) return null;
    if (change && !silencieux) prevenir();
    return actuel;
  }

  // Restaure une sauvegarde après contrôle strict. Renvoie le nombre de succès retenus, ou -1 si le fichier est refusé.
  function importer(donnees) {
    if (!donnees || donnees.noctiloom !== 'profil' || donnees.v !== 1) return -1;
    var n = nettoyer(donnees.succes).nombre;
    if (donnees.profil && !enregistrer(donnees.profil)) return -1;
    if (fusionner(donnees.succes, true) === null) return -1;
    prevenir();
    return n;
  }

  global.NoctiloomProfil = {
    COULEURS: COULEURS,
    pseudoValide: pseudoValide,
    photoValide: photoValide,
    obtenir: obtenir,
    enregistrer: enregistrer,
    succes: succes,
    tous: tous,
    debloquer: debloquer,
    fusionner: fusionner,
    nettoyer: function (b) { return nettoyer(b).donnees; },
    supprimerProfil: supprimerProfil,
    supprimerTout: supprimerTout,
    exporter: exporter,
    importer: importer
  };
})(window);
