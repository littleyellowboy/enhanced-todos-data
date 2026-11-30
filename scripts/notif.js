// Prépare le texte de la notification GitHub (ticket) : nouvelle base publiée, échec de la construction, ou test.
// Usage :
//   node scripts/notif.js nouveau <dossier data> <ancien cards.json ou ""> <propriétaire> <dossier de sortie>
//   node scripts/notif.js echec <n° de run> <propriétaire> <dossier de sortie>
//   node scripts/notif.js test <propriétaire> <dossier de sortie>
// Écrit titre.txt et corps.txt. Le texte vient en partie des sources (noms d'extensions) : il est nettoyé
// (lettres, chiffres, espaces et ponctuation simple seulement, longueur bornée) pour qu'aucun lien, mention,
// balise, adresse (point collé) ni entité HTML ne passe dans le ticket. Rien n'est exécuté.
const fs = require('fs'), path = require('path');

const propre = (s, max = 60) => String(s == null ? '' : s).normalize('NFC')
  .replace(/[^\p{L}\p{N}\p{M} '’.,&()-]/gu, ' ').replace(/\.(?=[\p{L}\p{N}])/gu, '. ').replace(/&(?=[#\p{L}\p{N}])/gu, '& ')
  .replace(/\s+/g, ' ').trim().slice(0, max).trim();
const nb = n => Number.isInteger(n) && n >= 0 && n < 1e7 ? n : 0;
const fr = n => String(nb(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const jour = s => /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
const mention = o => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(o || '') ? '@' + o + ' ' : '';
const lire = f => { try { return f ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; } catch (e) { return null; } };

function nouveau(dataDir, ancien, owner) {
  const M = lire(path.join(dataDir, 'manifest.json')) || {}, C = lire(path.join(dataDir, 'cards.json')) || {}, A = lire(ancien);
  const c = M.counts || {}, l = M.latest || {};
  const cle = s => Array.isArray(s) ? s[0] + '|' + s[2] : '';
  const vus = new Set(A && Array.isArray(A.sets) ? A.sets.map(cle) : []);
  const neufs = A && Array.isArray(C.sets) ? C.sets.filter(s => Array.isArray(s) && !vus.has(cle(s))).map(s => propre(s[0])).filter(Boolean) : [];
  const diff = A && Array.isArray(A.cards) ? nb(c.cards) - A.cards.length : null;
  const titre = `Nouvelle base : ${fr(c.cards)} cartes, ${fr(c.sets)} extensions`;
  const lignes = [
    `${mention(owner)}Nouvelle base des cartes Pokémon publiée${jour(M.built) ? ` (construction du ${M.built})` : ''}.`, '',
    `- ${fr(c.cards)} cartes${diff ? ` (${diff > 0 ? '+' : '−'}${fr(Math.abs(diff))})` : ''}, ${fr(c.sets)} extensions, ${fr(c.species)} Pokémon`,
    `- Dernière extension : ${propre(l.name) || '?'}${jour(l.date) ? ` (${l.date})` : ''}`];
  if (neufs.length) lignes.push(`- Nouvelles extensions : ${neufs.slice(0, 10).join(', ')}${neufs.length > 10 ? ` et ${neufs.length - 10} autres` : ''}`);
  lignes.push('', 'Pour l\'installer : Quests > Paramètres > Bases de données > « Mettre à jour ».');
  return { titre, corps: lignes.join('\n') + '\n' };
}

function echec(run, owner) {
  const r = /^\d{1,9}$/.test(run || '') ? run : '?';
  return { titre: `Échec de la construction des bases (run ${r})`,
    corps: `${mention(owner)}La reconstruction des bases a échoué (run ${r}). Les bases publiées restent celles d'avant ; l'appli n'est pas touchée.\n\nJournal : branche ci-log du repo.\n` };
}

function test(owner) {
  return { titre: 'Test de notification des bases',
    corps: `${mention(owner)}Test : si tu lis ceci en notification, tu seras prévenu à chaque nouvelle base (et en cas d'échec de la construction). Tu peux fermer ce ticket.\n` };
}

if (require.main === module) {
  const [mode, ...a] = process.argv.slice(2);
  const r = mode === 'nouveau' ? nouveau(a[0], a[1], a[2]) : mode === 'echec' ? echec(a[0], a[1]) : mode === 'test' ? test(a[0]) : null;
  if (!r) { console.error('mode inconnu'); process.exit(1); }
  const out = a[a.length - 1];
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'titre.txt'), r.titre.slice(0, 200));
  fs.writeFileSync(path.join(out, 'corps.txt'), r.corps.slice(0, 4000));
  console.log(r.titre);
}

module.exports = { propre, mention, nouveau, echec, test };
