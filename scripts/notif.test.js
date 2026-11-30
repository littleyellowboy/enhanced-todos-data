// Tests du texte des notifications (node --test scripts/notif.test.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const N = require('./notif.js');

const PIEGE = 'Évo <img src=x onerror=alert(1)> [lien](https://evil.com) @quelquun `code` #12 **gras** evil.com &lt;b&gt;';

test('nettoyage : ni balise, ni lien, ni mention, ni mise en forme, ni entité', () => {
  const p = N.propre(PIEGE, 200);
  for (const m of ['<', '>', '[', ']', '@', '`', '#', '*', '://', 'evil.com', '&lt;']) assert.ok(!p.includes(m), `${m} dans « ${p} »`);
  assert.ok(p.startsWith('Évo '));
  assert.strictEqual(N.propre("30ᵉ Anniversaire"), '30ᵉ Anniversaire');
  assert.strictEqual(N.propre('Écarlate et Violet – Évolutions Prismatiques'), 'Écarlate et Violet Évolutions Prismatiques');
  assert.strictEqual(N.propre('x'.repeat(100)).length, 60);
});

test('mention seulement pour un nom de compte GitHub valide', () => {
  assert.strictEqual(N.mention('littleyellowboy'), '@littleyellowboy ');
  for (const o of ['', 'a b', 'x@y', '-a', 'a'.repeat(40), 'a\n@b', undefined]) assert.strictEqual(N.mention(o), '');
});

test('nouvelle base : compte, écart, nouvelles extensions nettoyées', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'notif-'));
  const vieux = { sets: [['A', 0, '2026-01-01']], cards: Array(10).fill([]) };
  const neuf = { built: '2026-11-30', sets: [['A', 0, '2026-01-01'], [PIEGE, 0, '2026-11-20']], cards: Array(12).fill([]) };
  fs.writeFileSync(path.join(d, 'cards.json'), JSON.stringify(neuf));
  fs.writeFileSync(path.join(d, 'manifest.json'), JSON.stringify({ built: '2026-11-30', counts: { cards: 12, sets: 2, species: 1025 },
    latest: { name: PIEGE, date: '2026-11-20' } }));
  fs.writeFileSync(path.join(d, 'vieux.json'), JSON.stringify(vieux));
  const r = N.nouveau(d, path.join(d, 'vieux.json'), 'littleyellowboy');
  assert.strictEqual(r.titre, 'Nouvelle base : 12 cartes, 2 extensions');
  assert.ok(r.corps.startsWith('@littleyellowboy Nouvelle base'));
  assert.ok(r.corps.includes('12 cartes (+2), 2 extensions, 1 025 Pokémon'));
  assert.ok(r.corps.includes('Nouvelles extensions : Évo'));
  // Une seule mention (la nôtre), aucune balise ni lien venus des sources.
  assert.strictEqual(r.corps.split('@').length, 2);
  for (const m of ['<', '[', '`', '://', 'evil.com']) assert.ok(!r.corps.includes(m), m);
  // Sans ancienne base : pas d'écart ni de liste.
  const r2 = N.nouveau(d, '', '');
  assert.ok(!r2.corps.includes('(+') && !r2.corps.includes('Nouvelles extensions') && !r2.corps.includes('@'));
});

test('échec et test : numéro de run vérifié', () => {
  assert.strictEqual(N.echec('42', 'littleyellowboy').titre, 'Échec de la construction des bases (run 42)');
  assert.ok(N.echec('1; rm -rf /', 'x').titre.endsWith('(run ?)'));
  assert.ok(N.test('littleyellowboy').corps.startsWith('@littleyellowboy Test'));
});
