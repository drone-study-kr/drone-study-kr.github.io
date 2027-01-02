// 호로관 60초: 시간축 하나, 시점 여덟 가지
import { film } from '../engine/src/film.js'; import { script } from './hulao-script.js'; import { cuts, VIEWS } from './hulao-cuts.js'; import { land } from './hulao-land.js';
export async function start({ base = './', files = null, data = null, version = '' } = {}) {
  data = data || await (await fetch(base + 'data/hulao.json' + (version ? '?v=' + version : ''))).json();
  return film({ script, cuts, land, views: VIEWS, data, base, files, version, marksKey: 'usannote_hulao_marks_v1' });
}
