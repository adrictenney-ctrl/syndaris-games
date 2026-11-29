// luckynumbers on the table — see table-casino.js.
import * as C from './casino-games.js?v=139';
import { casinoTable } from './table-casino.js?v=139';

export default casinoTable(C.luckynumbers, { id: 'luckynumbers' });
