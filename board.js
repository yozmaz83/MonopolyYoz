// Единый источник данных поля — data/board.json. Сервер и браузер читают один и тот же файл.
// S[i] = [название, тип, цена, рента] — прежний формат строк, чтобы не менять игровую логику.
const data = require('./data/board.json'), validate = require('./data/board-validate.js');
const errors = validate(data);
if (errors.length) throw new Error('data/board.json некорректен:\n' + errors.join('\n'));
const S = data.cells.map(c => [c.name, c.type, c.price, c.rent]);
module.exports = S; module.exports.data = data; module.exports.validate = validate;
