// Tests de la construction de la base des communes (node --test scripts/communes.test.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

test('communes : format en colonnes, tri par population, entrées piégées ou incomplètes ignorées', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'com-')), src = path.join(d, 's.json'), out = path.join(d, 'o.json');
  const P = (x, y) => ({ type: 'Point', coordinates: [x, y] });
  fs.writeFileSync(src, JSON.stringify([
    { nom: 'Bry-sur-Marne', codesPostaux: ['94360'], centre: P(2.5225, 48.8384), population: 18503 },
    { nom: 'Paris', codesPostaux: ['75020', '75001'], centre: P(2.347, 48.8589), population: 2133111 },
    { nom: 'Piège <img src=x onerror=alert(1)>', codesPostaux: ['11111'], centre: P(1, 1), population: 5 },
    { nom: 'Sans centre', codesPostaux: ['11111'], population: 1 },
    { nom: 'Sans code', codesPostaux: [], centre: P(1, 1) },
    { nom: 'Hors bornes', codesPostaux: ['11111'], centre: P(1, 95) },
    { nom: 'Ambérieu-en-Bugey', codesPostaux: ['01500'], centre: P(5.3725, 45.9631) },
    { nom: { __proto__: 'x' }, codesPostaux: ['11111'], centre: P(1, 1) },
  ]));
  execFileSync(process.execPath, [path.join(__dirname, '..', 'sources', 'communes.js'), src, out], { stdio: 'pipe' });
  const o = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.deepStrictEqual(o, { schema: 1, n: ['Paris', 'Bry-sur-Marne', 'Ambérieu-en-Bugey'], cp: [75001, 94360, 1500], la: [48859, 48838, 45963], lo: [2347, 2523, 5373] });
});
