# 공용 고래 모듈 (`assets/usan-whale/`)

먼바다를 지나가는 향유고래 한 마리. 떠올라 물을 두 번 뿜고, 꼬리를 들어 수면을 탁 치고, 물결을 남기며 잠수한다(8.4초).
모형은 새로 만들지 않고 『모비 딕』의 흰 고래(`assets/literary-assets/models/moby-dick.js`)에서 몸만 떼어 구웠다. 소설에만 있는 작살, 밧줄, 상처, 꼬리 구멍은 뺐고 색은 실제 향유고래에 가까운 잿빛이다(`tone: 1`이면 백경).

| 파일 | 하는 일 | 크기 |
|---|---|---:|
| `usn-whale.js` | 그리는 코드와 3D 영상 연결. 작품 이름과 장면 번호가 없다 | 23 KB |
| `usn-whale-map.js` | 3D 지구본 지도 연결. 지도 엔진은 고치지 않는다 | 13 KB |
| `whale-plan.json` | 어느 작품의 언제 어디를 지나는지 | 2 KB |
| `whale.bin` | 모양. 점 1,823 · 삼각형 3,132 | 47 KB |
| `whale-skin.webp` | 무늬 512px | 15 KB |
| `sea-mask.png` | 먼바다 지도 0.25도(육지를 0.35도 넓힘). 지도에서만 받는다 | 10 KB |

## 지금 나오는 곳

- 대항해시대 3D(`discovery-3d.html`) 네 번: 1492·1519년 대서양, 1520·1565년 태평양
- 대항해시대 지도(`exploration-map.html`) 3·6장면: 장면마다 한두 번. 화면이 좁거나 지구본이 멀어 자리가 없으면 쉰다

## 다른 작품에 붙이기

```html
<script src="assets/usan-whale/usn-whale.js?v=1.0"></script>
```

- WebGL2 캔버스가 있으면: `var W = USAN_WHALE.create(gl); W.paint({ x, y, len, dx, dy, t, a, w, h, k })`. 칸의 뜻은 `usn-whale.js` 첫머리에 있다
- 3D 영상이면: `USAN_WHALE.film(gl, '<작품 이름>', 연결)`과 `whale-plan.json`에 한 칸. 본보기는 `discovery-3d.html`의 `WHALE`

같은 초를 주면 같은 그림이므로 되감기와 한 장씩 뽑기에서도 그대로다. `?whale=0`은 끄기(전후 비교용).

## 고쳤을 때

```
python3 assets/usan-whale/tools/check_whale.py     육지 · 항로 · 배 · 글자와 겹침(영상 5개국어, 지도 세 화면). 1건이라도 있으면 실패
python3 assets/usan-whale/tools/bench_whale.py     한 장에 더하는 시간. 실제 그래픽카드는 --hw-gpu
python3 assets/usan-whale/tools/bake_whale.py      모형을 다시 구울 때
python3 assets/usan-whale/tools/make_sea_mask.py   해안선 자료를 바꿨을 때
```

파일을 고치면 부르는 쪽의 `?v=`를 올린다. 모양, 무늬, 표에도 같은 값이 붙는다.
