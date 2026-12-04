// Проверка единого источника данных поля.
const assert = require('assert'), S = require('../board'), validate = require('../data/board-validate.js'), data = require('../data/board.json');
assert.deepStrictEqual(validate(data), [], 'board.json должен быть корректен');
assert.strictEqual(S.length, 40);
assert.deepStrictEqual(S.map(r => r[0]), data.cells.map(c => c.name), 'сервер читает тот же порядок клеток');
const bad = (f) => { const d = JSON.parse(JSON.stringify(data)); f(d); return validate(d).length > 0; };
assert(bad(d => d.cells.pop()), '39 клеток — ошибка');
assert(bad(d => { d.cells[1].type = 'zzz'; }), 'неизвестный тип — ошибка');
assert(bad(d => { delete d.cells[1].price; }), 'нет цены — ошибка');
assert(bad(d => { d.cells[10].type = 'cc'; }), 'угол не на месте — ошибка');
assert(bad(d => { d.cells[3].type = 'lb'; }), 'неверный размер группы — ошибка');
const longest = Math.max(...data.cells.map(c => c.name.length));
console.log('board.test: OK, клеток', S.length, ', самое длинное название', longest, 'знаков');
