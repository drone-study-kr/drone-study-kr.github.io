# 비주얼 아이덴티티 (v1.0 보강, 2027-01-02)

> 비교용 가지 `feat/visual-identity-alt`다. 본 작업은 `feat/visual-identity-v1.0-plus`이며, 이 가지는 `main`에 합치지 않는다. 필요한 부분만 옮겨 쓴다.

영상·쇼츠·썸네일의 색과 자리를 정하고, 나온 화소를 재서 검사한다. 규격은 `CLAUDE.md` 8장의 C02다. 로딩 화면은 건드리지 않는다.

| 파일 | 하는 일 |
|---|---|
| `spec.json` | 쇼츠의 자리와 크기, 카테고리 이름 5개 언어. 카테고리 색은 적지 않는다 |
| `vi.py` | 짝꿍 색 셈, 재생 바 색, 크롭 창, 제목 블록·배지·자막 그리기 |
| `vi_qa.py` | 자동 검수 VI-01~07. 🔴가 있으면 종료 코드 1 |

```
pip install -r requirements.txt            # 글자 인식은 tesseract 가 따로 필요
python3 vi.py tokens
python3 vi_qa.py --work roman-empire-map --thumb thumb.jpg --video shorts.mp4
python3 vi_qa.py --selftest
```

## 렌더러에 붙이기

```python
import vi
th = vi.theme('roman-empire-map'); im = vi.backdrop(th); L = {'work': 'roman-empire-map', 'size': [1080, 1920], 'items': []}
L.update(vi.place_map(im, frame_16x9, left=330, keep=(700, 1500)))   # left 는 예전 크롭 창의 왼쪽, keep 은 잘리면 안 되는 원본 x 범위
vi.caption(im, L, th, 'August 2, 216 BC,\nthe plain of Cannae.')
vi.head(im, L, th, 2, 'The Roman Empire'); vi.badge(im, L, th, '216 BC')
```

- `L`을 프레임 옆에 JSON으로 적어 `--layout`으로 넘기면 글 상자를 정확히 재고, 16:9 원본을 `--plates`로 함께 넘기면 크롭에 걸린 지도 이름까지 본다. 없으면 글자 인식으로 찾으므로 놓치는 글자가 있을 수 있다.
- 자막이 떠 있는 동안 어둠이 깜박이지 않게, 그 구간에서 가장 큰 `L['scrim']`을 `caption(strength=…)`로 넘긴다.
- 16:9 본편은 인트로와 네 모서리의 바탕색만 본다. 자리 검사(VI-02~06)는 세로 화면에만 한다.
- 안전 영역은 확정 쇼츠에서 잡은 값이며 유튜브의 공식 수치가 아니다.
