/* The computer thinks here, beside the page, so the table keeps moving. */
import { Bot, LEVELS } from './ai.js?v=d591861d';
import { replay } from './engine.js?v=d591861d';
onmessage = ({ data: d }) => { try { const b = new Bot(LEVELS[d.level]); b.seen = d.seen; postMessage({ n: d.n, a: b.pick(replay(d.cfg, d.log)) }); } catch (e) { postMessage({ n: d.n, bad: String(e) }); } };
