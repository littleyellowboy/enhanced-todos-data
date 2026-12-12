// Base des communes de France (calcul du coût d'un trajet hors ligne dans l'appli, demande du 12/12/2026).
// Source : API Découpage administratif d'Etalab (geo.api.gouv.fr/communes, licence ouverte), téléchargée en JSON par le workflow
// et seulement lue comme du texte (aucun code de la source exécuté).
// Usage : node sources/communes.js <communes.json téléchargé> <sortie communes.json>
// Sortie : { schema: 1, n: [noms], cp: [code postal (entier, 1000–99999)], la: [latitude × 1000], lo: [longitude × 1000] }
// en colonnes (plus compact), triées par population décroissante (les grandes villes d'abord dans les suggestions).
// Précision des coordonnées : 0,001° (~100 m), assez pour une estimation à vol d'oiseau.
const fs = require('fs');
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('Usage : node sources/communes.js <source.json> <sortie.json>'); process.exit(2); }
const raw = JSON.parse(fs.readFileSync(src, 'utf8'));
if (!Array.isArray(raw)) { console.error('source : liste attendue'); process.exit(1); }
const L = [];
let ign = 0;
for (const c of raw) {
  const nom = c && typeof c.nom === 'string' ? c.nom.replace(/\s+/g, ' ').trim() : '';
  const co = c && c.centre && Array.isArray(c.centre.coordinates) ? c.centre.coordinates : null;
  const cps = c && Array.isArray(c.codesPostaux) ? c.codesPostaux.filter(x => typeof x === 'string' && /^\d{5}$/.test(x)).sort() : [];
  if (!nom || nom.length > 60 || /[<>"\\]/.test(nom) || !co || co.length < 2 || !cps.length) { ign++; continue; }
  const lo = Math.round(co[0] * 1000), la = Math.round(co[1] * 1000);
  if (!Number.isInteger(la) || !Number.isInteger(lo) || Math.abs(la) > 90000 || Math.abs(lo) > 180000) { ign++; continue; }
  const pop = Number.isInteger(c.population) && c.population >= 0 ? c.population : 0;
  L.push({ nom, cp: +cps[0], la, lo, pop });
}
L.sort((a, b) => b.pop - a.pop || (a.nom < b.nom ? -1 : a.nom > b.nom ? 1 : a.cp - b.cp));
const o = { schema: 1, n: L.map(x => x.nom), cp: L.map(x => x.cp), la: L.map(x => x.la), lo: L.map(x => x.lo) };
fs.writeFileSync(out, JSON.stringify(o));
console.log(`Communes : ${L.length} gardées, ${ign} ignorées, ${fs.statSync(out).size} octets`);
