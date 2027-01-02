// 단계마다 쓰는 것. 고르는 법과 달리는 중의 조절은 living/lod.js 를 그대로 쓴다(기준을 두 벌 두지 않는다).
//   low = living 의 lite. 그림 읽기와 정점 셈을 줄인 셰이더를 처음부터 쓴다
//   taps 덮개가 읽는 무늬 수 · rings 잔물결 겹 · relief 눈 가장자리의 두께감 · runnel 벽을 타는 물줄기 · normals 천의 법선을 다시 구하는지(아니면 기울기만)
//   shelter 지붕 밑을 가리는 높이 그림 한 변(0 이면 없음) · fall 내리는 알갱이와 그 굵기(big. 적게 그리는 만큼 굵게) · smoke 연기 한 줄기의 장 수 · shadowSway 그림자도 흔들리는지 · env 비치는 하늘 그림 한 변(0 이면 그림 없이 하늘빛을 식으로 비춘다. 휴대폰에서 가장 비싼 것이 이 그림이었다)
export const SPEC = {
  low:    { taps: 1, rings: 1, relief: 0, runnel: 0, normals: 0, shelter: 128, fall: 520,  big: 1.9, smoke: 8,  shadowSway: 0, env: 0 },
  mobile: { taps: 2, rings: 2, relief: 0, runnel: 0, normals: 1, shelter: 256, fall: 1300, big: 1.35, smoke: 14, shadowSway: 0, env: 0 },
  high:   { taps: 2, rings: 3, relief: 1, runnel: 1, normals: 1, shelter: 512, fall: 4200, big: 1, smoke: 26, shadowSway: 1, env: 128 },
};
SPEC.ultra = { ...SPEC.high, fall: 6500, smoke: 34 };
export const nameOf = tier => tier === 'lite' ? 'low' : tier;      // living 의 이름을 이 모듈의 이름으로
export const tierOf = name => name === 'low' ? 'lite' : name;
// 달리는 중의 세기(living 의 level 0~3 과 같은 번호). fall 그리는 몫, rings 잔물결이 보이는 거리의 배수
export const LEVELS = [{ fall: 1, rings: 1 }, { fall: .65, rings: .7 }, { fall: .4, rings: .4 }, { fall: .22, rings: 0 }];
