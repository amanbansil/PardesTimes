const test = require('node:test');
const assert = require('node:assert/strict');
const check = require('../public/admin/date.js');
test('normalizes single digits and accepts leap day', () => {
  assert.equal(check('2024.2.9.PDF').name, '2024.02.09.pdf');
  assert.equal(check('2024.2.29.pdf').iso, '2024-02-29');
});
test('requires correction for impossible or ambiguous dates', () => {
  for (const file of ['2026.02.29.pdf','2026.4.31.pdf','2026.13.01.pdf','2026.00.01.pdf','2026.12.0.pdf','2026.11.01 .pdf','2026.11.01..pdf','12.11.2026.pdf','issue.pdf'])
    assert.ok(check(file).error, file);
});
test('manual date can correct a filename but cannot bypass extension or calendar checks', () => {
  assert.equal(check('issue.pdf','2026-12-18').name,'2026.12.18.pdf');
  assert.ok(check('issue.pdf','2026-02-29').error);
  assert.ok(check('issue.jpg','2026-12-18').error);
});
