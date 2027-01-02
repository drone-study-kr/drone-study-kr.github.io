/* One Earth 박물관 · 모형 짓기 (모듈). 중앙 전시의 museum-lobby/exhibit-build.js 를 그대로 쓰고 근현대 랜드마크 12점만 더 읽어 들인다
   그래서 museum-lobby/ 는 고치지 않는다. 작업자를 쓰면 model-worker.js 가, 못 쓰면 models.js 가 이 파일을 부른다 */
import { job } from '../museum-lobby/exhibit-build.js?v=1';
import '../assets/monuments/aaa/usn-aaa-sites-modern.js?v=1.0.0';
export { job };
