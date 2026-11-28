/* Noctiloom Studio – profil et succès (module commun à la boutique et aux jeux).
   Tous les jeux et la boutique sont servis depuis la même adresse (noctiloom-studio.github.io) :
   ils partagent donc le même stockage local du navigateur. Un profil créé dans la boutique est
   immédiatement connu des jeux, et un succès débloqué dans un jeu apparaît dans la boutique.
   Aucune donnée ne quitte l'appareil. Une sauvegarde en ligne (facultative) viendra plus tard :
   ce module en sera la seule porte d'entrée, les jeux n'auront pas à changer.

   Contrat de stockage (version 1) :
     noctiloom:profil  -> { v: 1, pseudo, couleur, cree, photo }     (cree : horodatage en millisecondes ;
                                                                      photo : petite image JPEG en « data: », facultative)
     noctiloom:succes  -> { "<id-du-jeu>": { "<id-du-succes>": horodatage } }

   Utilisation dans un jeu :
     <script src="noctiloom-profil.js"></script>
     NoctiloomProfil.debloquer('aetherium', 'premiere-victoire');   // true si c'est la première fois
   Les identifiants du jeu et des succès : minuscules, chiffres, tirets (« a-z 0-9 - _ »), 48 signes au plus.
   Le titre et la description de chaque succès sont déclarés dans catalog.json (champ « succes » du jeu). */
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
  function prevenir() { try { global.dispatchEvent(new CustomEvent('noctiloom:succes')); } catch (e) { /* ignoré */ } }

  // 2 à 20 signes : lettres, chiffres, espaces, tiret, tiret bas, point, apostrophe.
  function pseudoValide(p) {
    return typeof p === 'string' && /^[\p{L}\p{N} ._'-]{2,20}$/u.test(p.trim());
  }

  // Photo de profil : uniquement une petite image JPEG déjà réduite par la boutique (carré de 192 px), 60 000 signes au plus.
  function photoValide(p) {
    return typeof p === 'string' && p.length <= 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p);
  }

  function obtenir() {
    var p = lire(CLE_PROFIL);
    if (!p || p.v !== 1 || !pseudoValide(p.pseudo)) return null;
    return { pseudo: p.pseudo.trim(), couleur: COULEURS.indexOf(p.couleur) >= 0 ? p.couleur : COULEURS[0], cree: Number(p.cree) || Date.now(), photo: photoValide(p.photo) ? p.photo : '' };
  }

  // Crée ou modifie le profil. Renvoie null si le pseudo est refusé.
  function enregistrer(champs) {
    if (!champs || !pseudoValide(champs.pseudo)) return null;
    var ancien = obtenir();
    var p = {
      v: 1,
      pseudo: champs.pseudo.trim().replace(/\s+/g, ' '),
      couleur: COULEURS.indexOf(champs.couleur) >= 0 ? champs.couleur : COULEURS[0],
      cree: ancien ? ancien.cree : Date.now(),
      // photo : absente = on garde l'ancienne ; chaîne vide = on la retire ; sinon image JPEG réduite (voir photoValide)
      photo: champs.photo === undefined ? (ancien ? ancien.photo : '') : (photoValide(champs.photo) ? champs.photo : '')
    };
    return ecrire(CLE_PROFIL, p) ? p : null;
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

  function supprimerProfil() { effacer(CLE_PROFIL); }
  function supprimerTout() { effacer(CLE_PROFIL); effacer(CLE_SUCCES); prevenir(); }

  // Sauvegarde sous forme d'objet (la boutique en fait un fichier à télécharger).
  function exporter() {
    return { noctiloom: 'profil', v: 1, profil: obtenir(), succes: tous() };
  }

  // Restaure une sauvegarde après contrôle strict. Renvoie le nombre de succès retenus, ou -1 si le fichier est refusé.
  function importer(donnees) {
    if (!donnees || donnees.noctiloom !== 'profil' || donnees.v !== 1) return -1;
    var propre = {}, n = 0, jeux = 0;
    var brut = donnees.succes && typeof donnees.succes === 'object' ? donnees.succes : {};
    Object.keys(brut).forEach(function (j) {
      if (!ID.test(j) || jeux >= 50 || !brut[j] || typeof brut[j] !== 'object') return;
      var liste = {}, k = 0;
      Object.keys(brut[j]).forEach(function (id) {
        var t = Number(brut[j][id]);
        if (ID.test(id) && t > 0 && isFinite(t) && k < 500) { liste[id] = t; k++; }
      });
      if (k) { propre[j] = liste; n += k; jeux++; }
    });
    if (donnees.profil && !enregistrer(donnees.profil)) return -1;
    // Fusion : on garde la date la plus ancienne si un succès existe déjà.
    var actuel = tous();
    Object.keys(propre).forEach(function (j) {
      actuel[j] = actuel[j] || {};
      Object.keys(propre[j]).forEach(function (id) {
        actuel[j][id] = actuel[j][id] ? Math.min(actuel[j][id], propre[j][id]) : propre[j][id];
      });
    });
    if (!ecrire(CLE_SUCCES, actuel)) return -1;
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
    supprimerProfil: supprimerProfil,
    supprimerTout: supprimerTout,
    exporter: exporter,
    importer: importer
  };
})(window);
