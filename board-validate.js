// Проверка структуры поля. Работает и в Node (require), и в браузере (window.BoardValidate).
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.BoardValidate = f(); })(this, function () {
  const OWN_GROUPS = { brown: 2, lb: 3, pk: 3, or: 3, rd: 3, yl: 3, gn: 3, db: 2 };
  const SPECIAL = ['go', 'jail', 'fp', 'gj', 'cc', 'ch', 'tax', 'rr', 'ut'];
  const CORNERS = { 0: 'go', 10: 'jail', 20: 'fp', 30: 'gj' };
  return function validate(data) {
    const e = [], cells = data && data.cells;
    if (!Array.isArray(cells) || cells.length !== 40) return ['На поле должно быть ровно 40 клеток'];
    const cnt = {};
    cells.forEach((c, i) => {
      const w = 'Клетка ' + i + ': ';
      if (!c.name || typeof c.name !== 'string' || c.name.length > 34) e.push(w + 'название пустое или длиннее 34 знаков');
      const own = c.type in OWN_GROUPS;
      if (!own && !SPECIAL.includes(c.type)) return e.push(w + 'неизвестный тип «' + c.type + '»');
      if (own && !data.groups[c.type]) e.push(w + 'нет описания группы');
      if (!own && !data.types[c.type]) e.push(w + 'нет описания типа');
      cnt[c.type] = (cnt[c.type] || 0) + 1;
      if ((own || c.type === 'rr' || c.type === 'ut' || c.type === 'tax') && !(c.price > 0)) e.push(w + 'нет цены');
      if (own && !(c.rent > 0)) e.push(w + 'нет ренты');
      if (CORNERS[i] && c.type !== CORNERS[i]) e.push(w + 'на углу должен быть тип ' + CORNERS[i]);
      if (!CORNERS[i] && ['go', 'jail', 'fp', 'gj'].includes(c.type)) e.push(w + 'угловой тип не на углу');
    });
    for (const g in OWN_GROUPS) if (cnt[g] !== OWN_GROUPS[g]) e.push('Группа ' + g + ': ожидалось ' + OWN_GROUPS[g] + ', найдено ' + (cnt[g] || 0));
    if (cnt.rr !== 4 || cnt.ut !== 2 || cnt.cc !== 3 || cnt.ch !== 3 || cnt.tax !== 2) e.push('Неверное число дорог, предприятий, карт или налогов');
    return e;
  };
});
