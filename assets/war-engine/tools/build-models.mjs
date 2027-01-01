/* node tools/build-models.mjs [이름...] → models/*.bin */
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../models/', import.meta.url)), want = process.argv.slice(2);
const mods = ['tanks', 'planes', 'ships', 'land', 'men', 'gi']; for (const m of mods) { let M; try { M = await import('./models/' + m + '.mjs'); } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND' && String(e.message).includes('/' + m + '.mjs')) { continue; } throw e; } for (const [n, f] of Object.entries(M)) if (f.build !== false && n !== 'resample' && (!want.length || want.includes(n))) f(out); }
