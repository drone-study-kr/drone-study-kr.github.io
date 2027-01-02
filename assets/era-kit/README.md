# 시대 공용 에셋 키트 (`assets/era-kit`)

다음 지도 10편(`feat/history-10-specs`)이 함께 쓰는 유적·인물·배·병장기 모음이다. 지도에는 아직 연결하지 않았다. 둘러보기는 [`gallery.html`](gallery.html)이다.

- 새 모형 14종: 코끼리, 롱십, 삼단노선, 보선, 포병 2종, 야포, 예니체리, 거포, 성벽, 하기아 소피아, 템플로 마요르, 마추픽추, 파르테논
- 재활용 25종: 로마·한국사·대항해·몽골 편의 모형을 **원래 파일을 고치지 않고** 읽어서 같은 꼴로 바꾼다
- 새 그림 파일 0개. 재질은 몽골 편의 재질판(`assets/mongol-fx/tex/`)을 함께 쓴다

## 규격

| 항목 | 기준 |
|---|---|
| 드로우콜 | 모형 1종 = 1회. 같은 모형은 몇 기를 세워도 1회(인스턴싱). 그림자를 켜면 1회씩 더한다 |
| 삼각형 | 가까이 50,000 이하 · 지도용 12,000 이하 |
| 재질 | PBR 16칸(색·법선·거칠기)을 세 방향에서 비춘다. UV 없음, 주변광 가림은 점에 구웠다 |
| 자리 | 단위 m. 사람·짐승·배는 앞 = `+x`, 유적은 정면 = `+z`, 위 = `+y`. 배는 물금이 `y=0` |
| 한 점 | 16바이트(자리·재질·차례·법선·무게·색·그늘) |

## 삼각형 · 드로우콜

`tools/make_meta.py`가 굽기 결과에서 만든다. 손으로 고치지 않는다.

<!-- COUNT -->
<!-- /COUNT -->

지도용 14종은 `models/map.bin` 한 파일이다.

## 쓰는 법

```html
<script src="/assets/era-kit/era-kit.js?v=1.0.0"></script>
<script src="/assets/era-kit/era-reuse.js?v=1.0.0"></script>   <!-- 재활용 모형을 쓸 때만 -->
```

지도(2D 캔버스) 위에 그리기. 자리는 화면 px, `s`는 1m가 몇 px인지다.

```js
const stamp = await EraKit.onMap();
stamp(ctx, [
  { id: 'longship', x: 320, y: 210, s: 2.6, yaw: .4, opt: EraKit.OPT.B, step: 걸음, walk: 1, team: [.7, .2, .12] },
  { id: 'hagia',    x: 180, y: 240, s: .5,  p: 지은_만큼 }          // p 0~1: 기초 → 벽 → 지붕 → 완공
], { time: 초, px: devicePixelRatio });
```

기존 유적 층(`assets/monuments`)의 자리에 끼우기. `landmarks-3d.js` 다음, `monuments-gl.js` 앞에서 한 번 부른다. 자리·건설 단계·해설은 `monuments.js`가 그대로 맡는다.

```js
EraKit.adopt({ 'hagia-sophia': 'hagia', 'theodosian-walls': 'theodosian', 'templo-mayor': 'templo', 'machu-picchu': 'machu', 'parthenon': 'parthenon' });
```

three.js 장면(r170에서 확인)에 넣기.

```js
const A = await EraKit.three(THREE, 'trireme', { count: 40, size: 512 });
for (let i = 0; i < 40; i++) A.set(i, { x: i * 9, yaw: 0, opt: EraKit.OPT.B, walk: 1, step: 걸음 + i * .13 });
scene.add(A.mesh);  A.update(초, camera);      // 매 장면
```

빛과 색 보정은 셰이더 안에서 끝낸다. three.js의 조명, 그림자 지도, 톤매핑은 받지 않는다.

재활용 모형: `EraReuse.get('turtle')` → `{ model, spec: EraReuse.spec('turtle') }`로 넘긴다. 이름은 `EraReuse.ids`.

| 값 | 뜻 |
|---|---|
| `opt` | 부품. `OPT.A`, `OPT.B`, 둘 다는 `A|B`. 무엇인지는 `kit.json`의 `parts` |
| `step` · `walk` | 걸음(0~1에서 되풀이) · 세기(0 = 선 채로). 코끼리와 사람은 발, 배는 노가 움직인다 |
| `team` | 편 색(선형 rgb). 덮개, 옷, 돛, 방패에만 물든다 |
| `p` | 유적을 지은 만큼. 다 지은 것은 1 |

`prefers-reduced-motion`이면 `time`과 `step`을 멈춰 넘긴다. 키트는 스스로 움직이지 않는다.

## 편마다 쓰는 모형

<!-- WORKS -->
<!-- /WORKS -->

남북전쟁은 맞는 모형이 없다. 따로 만들어야 한다.

## 시대가 어긋나지 않게

<!-- BASIS -->
<!-- /BASIS -->

치수의 근거는 검색으로 확인한 공개 자료이다. 원문 논문까지 대조하지는 않았으므로 화면에 숫자를 적기 전에 사람이 확인한다.

## 재활용 모형

<!-- REUSE -->
<!-- /REUSE -->

기병 두 종은 한 동작에서 굳힌 모습이다. 달리는 무리는 원래대로 `USN_MGL.riders`를 쓴다.

## 라이선스

- 모형과 재질은 모두 이 저장소의 코드로 만들었다. 외부 모형, 사진, 스캔 자료는 0건이다.
- 이용 범위는 사이트의 `terms.html` 2장을 따른다. 모형마다의 기록은 `kit.json`의 `license`에 있다.
- 굽기 도구(NumPy, scikit-image: BSD-3-Clause, fast-simplification: MIT)는 결과 파일에 들어가지 않는다.

## 다시 굽기

```sh
pip install numpy scikit-image fast-simplification
g++ -O3 -o /tmp/ao museum/silkroad/tools/ao.cpp -lpthread
AO=/tmp/ao python3 assets/era-kit/tools/make_kit.py [이름 …]
python3 assets/era-kit/tools/make_meta.py            # 표와 kit.json. 맞는지만 보려면 --check
python3 assets/era-kit/tools/check.py                # 갤러리 점검(드로우콜·삼각형을 WebGL 에서 직접 센다)
```

`kitforge.py`는 몽골 편의 `forge.py`와 `make_monuments.py`의 부재 도구를 가져다 쓴다. 그 두 파일의 함수 이름을 바꾸면 여기도 확인한다.
