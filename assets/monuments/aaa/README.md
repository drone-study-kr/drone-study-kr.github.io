# 세계 10대 유적 3D 에셋 팩 v1.0.0

모양은 전부 코드로 짓고, 재질은 캔버스에 그려서 만든다. 외부 이미지·모델 파일은 0개다.
`assets/monuments/`의 기존 파일(`monuments.js`, `monuments-gl.js`, `monuments-models.js`, `data/`)과는 서로 부르지 않는다. 지도에는 아직 연결하지 않았다.

| 파일 | 하는 일 |
|---|---|
| `usn-aaa-core.js` | 모양 짓기, 재질 그리기, 접지 AO·횃불 격자, 셰이더, 조명 프리셋, LOD |
| `usn-aaa-parts.js` | 기둥·주두·조각상·석수·난간·공포 등 공용 부재 |
| `usn-aaa-sites-west.js` | `colosseum` `giza` `parthenon` |
| `usn-aaa-sites-east.js` | `greatwall` `taihe` `geunjeong` `angkor` |
| `usn-aaa-sites-world.js` | `machu` `petra` `notredame` |
| `../gallery.html` | 쇼케이스. `?m=유적&light=golden\|noon\|night&view=front\|close\|spin&lod=auto\|0\|1\|2&lang=&perf=1&clean=1` |
| `tools/capture.py` | 캡처 10장과 `captures/stats.json` |
| `tools/build_standalone.py` | 갤러리를 파일 하나로 묶기 |

## 쓰는 법

Three.js는 부르는 쪽이 넘긴다. 저장소의 `assets/vendor/three-r170.iife.min.js`와 `assets/usan-world/vendor/three-r188/three.js`에서 확인했다. WebGL 2가 있어야 한다.

```js
var pack = USAN_AAA.create(THREE, { quality: 'mobile' });
var rig  = pack.rig(scene, renderer);          // 해·하늘빛·환경광·하늘. { sky: false } 면 배경을 그리지 않는다
var m    = pack.build('geunjeong');            // { base: false } 면 전시대 없이 유적만
scene.add(m.object);                           // 크기 단위는 m. object.scale 로 줄여도 된다
rig.fit(m); rig.set('golden');                 // 'golden' | 'noon' | 'night'
rig.update(초);                                // 매 프레임: 불꽃 흔들림
m.info;                                        // [{ tris, draws }, …] 근경 · 중경 · 원경
m.dispose();
```

- 그림자 지도는 조명이나 유적을 바꿀 때 한 번만 그린다. 유적을 움직였으면 `renderer.shadowMap.needsUpdate = true`.
- 횃불과 바닥 조명은 3D 텍스처에 미리 셈해 두므로 개수가 늘어도 화면 그리는 값은 같다.
- LOD 거리는 전시대 반지름의 3.4배와 7배다. 유적마다 `lod: [가까움, 멂]`으로 바꾼다.

## 재현 기준

모식 재현이다. 큰 치수는 알려진 실제 크기를 따르되 다음은 전시대에 맞게 줄이거나 단순하게 했다.

- 기자: 스핑크스와 피라미드의 거리를 좁혔다. 단 수는 68단이다(실제 약 200단).
- 만리장성: 특정 구간이 아니라 베이징 근교 산성 구간의 생김새를 합친 것이다.
- 태화전: 3층 월대 가운데 태화전 둘레만 잘라 담았다.
- 앙코르와트: 회랑의 앞뒤 길이를 줄이고 해자를 뺐다.
- 마추픽추: 1 = 약 3m이고 집의 수와 자리를 줄였다.

## 360° 밀폐(W04)

- 모든 단계(근경·중경·원경)에서 뒷면이 막혀 있어야 한다. 모형을 고치면 `python3 scripts/solid_qa.py --only oe: --shots <폴더>`로 앞·뒤·왼쪽·오른쪽·위 그림을 본다. 자홍색이 뚫린 곳이다.
- 드러난 끝은 `g.plug(점, x, y, z)`로 바깥쪽을 정해 막는다. `g.extrude`와 `g.sdf`는 뒷면까지 스스로 막는다.
- 전시대의 옆면 재질(`cut`, `plinth`, `brass`)은 `ao: 0`이다. 그늘 격자 밖에 있어 값을 읽으면 새까매지고 구멍처럼 보인다.
- 페트라의 절벽은 앞뒤 약 41m인 꽉 찬 사암 덩어리다.
- 고치기 전과 후의 그림은 `one-earth/captures/solid/`에 있다.

## 삼각형 수 (전시대·나무 포함)

| 유적 | 근경 | 중경 | 원경 | 그리기 호출(근경) | 불빛 |
|---|---:|---:|---:|---:|---:|
| 콜로세움 | 225,464 | 74,020 | 28,828 | 11 | 190 |
| 기자 대피라미드·스핑크스 | 223,786 | 35,198 | 6,316 | 10 | 9 |
| 파르테논 신전 | 181,200 | 52,558 | 12,684 | 9 | 46 |
| 만리장성 | 94,274 | 23,042 | 8,576 | 12 | 55 |
| 자금성 태화전 | 246,756 | 71,266 | 12,400 | 16 | 74 |
| 경복궁 근정전 | 182,288 | 56,708 | 14,628 | 18 | 41 |
| 앙코르와트 | 254,774 | 60,316 | 20,324 | 11 | 136 |
| 마추픽추 | 108,456 | 20,298 | 5,004 | 12 | 38 |
| 페트라 알카즈네 | 209,448 | 45,310 | 12,642 | 8 | 42 |
| 노트르담 대성당 | 187,154 | 85,456 | 18,244 | 15 | 126 |
