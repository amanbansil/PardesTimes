function editionDate(filename, selected = '') {
  if (!/\.pdf$/i.test(filename)) return { error: 'Choose a PDF file.' };
  const parts = selected
    ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(selected)
    : /^(\d{4})\.(\d{1,2})\.(\d{1,2})\.pdf$/i.exec(filename);
  if (!parts) return { error: 'Use a name like 2026.12.18.pdf or select the issue date below.' };
  const [, y, m, d] = parts;
  const iso = [y, m.padStart(2, '0'), d.padStart(2, '0')].join('-');
  const date = new Date(iso + 'T00:00:00Z');
  if (+y === 0 || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== iso)
    return { error: 'That date does not exist. Select the correct issue date below.' };
  return { iso, name: iso.replaceAll('-', '.') + '.pdf' };
}
if (typeof module !== 'undefined') module.exports = editionDate;
