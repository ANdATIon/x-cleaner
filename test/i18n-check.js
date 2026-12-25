// Çeviri denetimi: node test/i18n-check.js
// Koddaki her T`…` yazısının tabloda karşılığı olmalı; her dilde aynı yer tutucular bulunmalı.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.join(__dirname, '..', 'x-cleaner');

const sandbox = { window: {}, localStorage: { getItem: () => null }, navigator: { languages: ['tr'] } };
vm.runInNewContext(fs.readFileSync(path.join(dir, 'i18n.js'), 'utf8'), sandbox);
const { ROWS, LANGS } = sandbox.window.XT.i18n;
const known = new Set(ROWS.map((row) => row[0]));

// T`…` içindeki ${…} parçalarını (iç içe T`…` dahil) ayıklar.
function scan(src, used) {
  for (let i = src.indexOf('T`'); i >= 0; i = src.indexOf('T`', i + 2)) {
    if (/[\w$]/.test(src[i - 1] || '')) continue;
    let key = '';
    let n = 0;
    for (let j = i + 2; j < src.length && src[j] !== '`'; j++) {
      if (src[j] === '\\') key += src[++j];
      else if (src[j] === '$' && src[j + 1] === '{') {
        for (let depth = 1, k = j + 2; ; k++) {
          if (src[k] === '{') depth++;
          if (src[k] === '}' && !--depth) {
            j = k;
            break;
          }
        }
        key += `{${n++}}`;
      } else key += src[j];
    }
    used.add(key);
  }
}

const used = new Set();
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'i18n.js')) {
  scan(fs.readFileSync(path.join(dir, file), 'utf8'), used);
}
const holes = (s) => (s.match(/\{\d+\}/g) || []).sort().join();
const problems = [
  ...[...used].filter((key) => !known.has(key)).map((key) => `çevirisi yok: ${key}`),
  ...[...known].filter((key) => !used.has(key)).map((key) => `kullanılmıyor: ${key}`),
  ...ROWS.filter((row) => row.length !== LANGS.length || row.some((s) => !s || holes(s) !== holes(row[0]))).map(
    (row) => `eksik sütun ya da yer tutucu: ${row[0]}`,
  ),
  ...(known.size !== ROWS.length ? ['aynı anahtar iki kez yazılmış'] : []),
];
console.log(problems.join('\n') || `Tamam: ${used.size} yazı, ${LANGS.length} dil.`);
process.exit(problems.length ? 1 : 0);
