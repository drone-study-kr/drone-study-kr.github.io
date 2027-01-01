/* 지도 마커 모형을 임시 폴더에 굽는다: node tools/build-markers.mjs <폴더/> . 그 뒤 tools/bake-units.html 로 아틀라스 그림을 찍는다 */
import { markers } from './models/markers.mjs'; import { infantryM } from './models/men.mjs'; markers(process.argv[2]); infantryM(process.argv[2]);
