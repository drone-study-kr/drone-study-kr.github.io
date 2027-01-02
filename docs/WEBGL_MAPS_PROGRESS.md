# WebGL 지도 11편 · 진행 기록

가지 `feat/webgl-maps-batch`. `main`에는 올리지 않는다. 공개 화면도 아니다(시험 화면은 `noindex`, 사이트의 어느 쪽도 부르지 않음). 첫 공개는 사람이 승인한다.

범위는 **지도 위를 이동하는 역사**(전쟁 · 정복 · 교역 · 항해 · 제국 흥망)의 지도 11편이다. 과학 · 문학은 만들지 않는다(사람의 결정, 2027-01-02).

## 진행

공용 코어: 5f52024

| # | 편 | 상태 | 커밋 | 장면 · 길(이동체가 있는 길) | 삼각형 최대 모바일 / PC | 그래픽 메모리(셈) 모바일 / PC | 글 한 장 이동 · 떨림 | 또렷한 길 최대 | 캡처 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 알렉산드로스 | 완료 | 0c6ed41 | 8 · 35(35) | 440,232 / 914,274 | 26 / 82 MB | 25.0px · 0.36px | 3 | [모바일](webgl-maps/alexander-mobile.webp) · [PC](webgl-maps/alexander-pc.webp) |
| 2 | 로마 제국 | 완료 | 017f2b0 | 10 · 17(17) | 450,240 / 909,876 | 29 / 83 MB | 20.0px · 0.35px | 4 | [모바일](webgl-maps/roman-empire-mobile.webp) · [PC](webgl-maps/roman-empire-pc.webp) |
| 3 | 몽골 제국 | 완료 | 3528e66 | 10 · 44(44) | 424,042 / 847,218 | 24 / 75 MB | 25.0px · 0.36px | 4 | [모바일](webgl-maps/mongol-empire-mobile.webp) · [PC](webgl-maps/mongol-empire-pc.webp) |
| 4 | 십자군 | 완료 | 162c5f3 | 8 · 30(29) | 486,230 / 944,866 | 30 / 91 MB | 23.0px · 0.44px | 4 | [모바일](webgl-maps/crusades-mobile.webp) · [PC](webgl-maps/crusades-pc.webp) |
| 5 | 대항해시대 | 완료 | ed6df67 | 8 · 25(23) | 473,446 / 920,970 | 30 / 93 MB | 25.0px · 0.36px | 3 | [모바일](webgl-maps/exploration-mobile.webp) · [PC](webgl-maps/exploration-pc.webp) |
| 6 | 한국사 | 완료 | dea01f9 | 25 · 48(47) | 408,490 / 916,048 | 34 / 95 MB | 19.8px · 0.36px | 3 | [모바일](webgl-maps/history-mobile.webp) · [PC](webgl-maps/history-pc.webp) |
| 7 | 제1차 세계대전 | 완료 | 33838ce | 8 · 25(21) | 422,552 / 877,300 | 29 / 84 MB | 25.0px · 0.00px | 4 | [모바일](webgl-maps/ww1-mobile.webp) · [PC](webgl-maps/ww1-pc.webp) |
| 8 | 제2차 세계대전 | 완료 | 7b9c8da | 10 · 28(27) | 509,372 / 964,704 | 30 / 84 MB | 20.0px · 0.35px | 3 | [모바일](webgl-maps/ww2-mobile.webp) · [PC](webgl-maps/ww2-pc.webp) |
| 9 | 4대 문명 | 완료 | 36d03b4 | 8 · 4(4) | 385,288 / 821,324 | 24 / 71 MB | 20.0px · 0.00px | 3 | [모바일](webgl-maps/world-civ-mobile.webp) · [PC](webgl-maps/world-civ-pc.webp) |
| 10 | 성경 | 완료 | 7fe30ac | 8 · 13(13) | 397,234 / 883,340 | 27 / 86 MB | 20.0px · 0.00px | 2 | [모바일](webgl-maps/bible-mobile.webp) · [PC](webgl-maps/bible-pc.webp) |
| 11 | 돈의 권력 | 완료 | 4db3725 | 8 · 18(7) | 450,622 / 910,286 | 28 / 87 MB | 25.0px · 0.36px | 4 | [모바일](webgl-maps/money-power-mobile.webp) · [PC](webgl-maps/money-power-pc.webp) |

모든 편: 정적 오류 0 · 4xx 0 · 땅 위의 배 0 · 바다 위의 병사 0 · 이름표 겹침 0 · 5개국어 빈칸 0. 모든 장면을 초당 30장으로 처음부터 끝까지 걸어 보며 쟀다. 그래픽 메모리는 텍스처와 꼭짓점의 크기를 셈한 값이고, 그림판과 브라우저 몫은 빠져 있다.

**이어서 하는 법**: 표에서 `대기`인 첫 편부터 `python3 scripts/build_webgl_maps.py <편>` → `python3 scripts/webgl_maps_qa.py <편>` → `--capture <편>` → 이 표 갱신 → 커밋 → 푸시.

## 파일

| 파일 | 하는 일 |
|---|---|
| `assets/usan-world/webgl-map-core.js` | 공용 코어: 지형 메쉬, 바다, 해안선, 국경, 경로선, 카메라, 이름표, 끊김 복구, 훅 |
| `assets/usan-world/webgl-maps/units.js` | 이동체 16종(보병 · 기병 · 낙타 · 수레 · 전차 · 갤리선 · 범선 · 군함 · 항공기 …). 모두 코드로 빚음 |
| `assets/usan-world/webgl-maps/<편>.json` | 장면 시각표. `episodes/<편>/episode.json`에서 만든다. 글과 사실은 들어 있지 않다 |
| `assets/usan-world/webgl-maps/world.*.webp` | 11편이 함께 쓰는 높이 · 수심(원본: 저장소의 ETOPO1 · Natural Earth 자료) |
| `assets/usan-world/webgl-maps/index.html` · `viewer.js` | 시험 화면. `?map=편&scene=번호&lang=언어&t=%&clean=1` |
| `scripts/build_webgl_maps.py` | 변환기. 원본을 고쳤으면 다시 돌린다. `--check`로 확인 |
| `scripts/webgl_maps_qa.py` | 검사기와 캡처 |

여는 법: 저장소 맨 위에서 `python3 -m http.server`를 켜고 `/assets/usan-world/webgl-maps/index.html?map=alexander`.

## 설계

- **나눔**: 지형 · 바다 · 선 · 이동체는 WebGL, 지명 · 핀 · 연표 · 자막은 그 위의 2D 글자.
- **톤(S41)**: 어두운 우주 지도. 또렷한 길은 동시에 4개까지, 1.3px(휴대폰 1.5px) 실선, 발광 · 점선 · 흐르는 점 0. 끝난 길은 0.11의 옅은 자취로 남았다가 사라진다. 글자 둘레 9px 안에는 선을 그리지 않는다.
- **이름표**: 자리와 글을 나눈다. 방향은 자리가 20px 넘게 움직인 뒤에 겹칠 때만(또는 0.7초 넘게 겹칠 때) 바꾸고, 바꿀 때는 핀 위를 가로지르지 않고 사라졌다가 나타난다. 한 장에 25px 이하, 0.35px 아래의 떨림은 그리지 않는다.
- **시각**: 그림은 녹음이 그 장소를 말하는 때에 맞춘다. 변환기가 자막 시각표의 핀 번호와 지명을 찾아 맞춘다. 찾지 못한 핀은 앞뒤 사이에 고르게 둔다.
- **이동체**: 배는 물 위에만, 사람 · 말 · 수레 · 전차는 땅 위에만 그린다. 질병, 환율, 영향력처럼 무리가 움직이지 않는 길에는 화살촉만 둔다. 대열과 척수는 모식이다.
- **한도**: 삼각형은 명령의 300만보다 엄한 F07(지도 150만)도 지킨다. 압축 그림은 WebP. KTX2는 풀어 주는 프로그램을 더 내려받아야 해서 쓰지 않고, 대신 한 겹(R8)으로 올려 메모리를 1/4로 줄였다.
- **소리**: 효과음과 배경 음악 없음. 이미 있는 녹음의 주소만 부른다. MP3 · MP4 추가 0개.

## 나중에 꽂는 자리(훅)

그래픽 · 물리 엔진, `feat/usan-audio-v1`, `feat/usan-fpv-engine`, `feat/usan-glb-character-system`은 합치지 않았다. 아래만 열어 두었고, 이름과 쓰임은 그 가지들이 이미 쓰는 모양(`on(이름, 함수)`이 끊는 함수를 돌려줌)에 맞췄다.

```js
const map = await createMap(상자, { key: 'alexander', lang: 'ko' });
const off = map.on('onSceneChange', e => {});   // e: type, t, scene, no, key, year, title, from, dur
map.on('onPinClick', e => {});                  // e: type, t, scene, id, pin { id, n, year, name, ll }, pan, distance
const a = map.anchorRegistry.register({ id: 'camp', ll: [43.3, 36.4], h: 0, kind: 'custom' });   // a.world · a.x · a.y · a.visible · a.move() · a.remove()
map.anchorRegistry.matrixAt([43.3, 36.4], 90, 1);   // 땅에 세우는 행렬(방향: 북 0 · 동 90)
const end = map.plug({ id: 'glb', attach({ THREE, scene, camera, map }) { return { update(frame) {}, dispose() {} }; } });
```

`frame`은 `{ t, dt, u, year, calm, quality }`로 `USAN_WORLD`의 팩과 같다. 핀(`pin:`) · 지명 · 이동체의 선두(`unit:`)가 목록에 이미 들어 있다.

## 확인하지 못한 것

- **실기기 확인 필요**: 휴대폰의 속도(FPS), 발열, 30분 연속 재생, iPhone의 실제 그래픽 메모리. 모두 그래픽카드 없는 서버에서 소프트웨어 렌더러로 봤다.
- 자막과 그림의 어울림은 지명으로 자동으로 맞춘 것이라 사람이 한 번 들어 봐야 한다.
- 대기 중인 네 엔진과의 실제 연결. 훅의 모양만 맞췄다.
- 몽골 · 알렉산드로스 편은 녹음이 아직 없어 장면 길이로 재생한다.

## 작업하다 찾은 것(고치지 않음, 사람의 판단 필요)

1. **공개 중인 몽골 지도의 산맥 음영이 제자리에 있지 않다.** `episodes/mongol-empire/episode.json`의 `globe.relief.box`가 `[서, 남, 동, 북]`인 `[9, 14.17, 146, 64.17]`로 적혀 있는데, `core-v3.js`는 `[서, 남, 폭, 높이]`로 읽는다. `[9, 14.17, 137, 50]`이어야 한다. 실제 높이와의 상관값이 0.47에서 0.01로 떨어진다. WebGL판은 바른 자리에 두었다.
2. **제1차 세계대전 5장면 '독일 공해함대'의 길이 유틀란트반도의 땅 위를 지난다**(`[9.4, 54.9] → [8.55, 56.6]`). WebGL판은 배를 그리지 않고 화살촉만 둔다. 길을 바다로 옮기려면 원본을 고쳐야 한다.

## 코어 v1.1 (2027-01-02, 가지 `feat/polar-exploration-series`)

극지방 탐험 시리즈를 위해 코어에 `polar` 칸을, `units.js`에 이동체 15종을 더했다. 자료에 그 칸이 없는 11편은 바꾸기 전과 글자 자리, 화소가 모두 같다(11편 × 3순간). 자세한 것은 [polar/SPEC.md](polar/SPEC.md).
