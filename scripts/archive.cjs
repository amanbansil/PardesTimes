const fs = require('node:fs');
const check = require('../public/admin/date.js');
const files = require('../backup-hostinger/inventory.json');
const issues = new Map();
for (const [original, bytes] of Object.entries(files)) {
  // Preserve historical download URLs, even for names with extra punctuation.
  const { iso, name } = check(original.replace(/[. ]+\.pdf$/i, '.pdf'));
  if (!iso || issues.has(iso) || !Number.isSafeInteger(bytes) || bytes <= 0)
    throw new Error('Review this archive entry before importing: ' + original);
  issues.set(iso, {iso, name, original, bytes});
}
const entries = [...issues.values()].sort((a,b) => b.iso.localeCompare(a.iso));
fs.writeFileSync('backup-hostinger/archive.json', JSON.stringify(entries,null,2));
console.log(entries.length, 'distinct issues from',entries.at(-1).iso,'to',entries[0].iso);
