// 2단계에 채울 자리. 1단계에서는 모두 비어 있고, 비어 있으면 지금 움직임과 계산이 완전히 같다.
//   anatomy(horse, state)                    몸통·목의 뼈를 놓은 뒤, 다리를 풀기 전. 어깨뼈와 등의 해부학 보정
//   hoof(horse, n, target, roll, state)      발 하나의 목표 자리(Vector3)를 고치고 발목 각(roll)을 돌려준다. n = 0 뒤왼, 1 앞왼, 2 뒤오른, 3 앞오른. 발굽 IK
//   hair(horse, dt, t)                       갈기와 꼬리. 채우면 springs.js 의 stepSprings 를 대신한다
export const SLOTS = ['anatomy', 'hoof', 'hair'];
export function fill(given) {
  const s = Object.fromEntries(SLOTS.map(k => [k, null]));
  for (const k in given || {}) { if (!SLOTS.includes(k) || typeof given[k] !== 'function') throw new Error('cavalry slots: ' + k); s[k] = given[k]; }
  return s;
}
