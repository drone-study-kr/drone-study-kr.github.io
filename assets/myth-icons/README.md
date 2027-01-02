# 신화·중세 아이콘 5종

`excalibur` 엑스칼리버 · `round-table` 원탁 · `citadel` 성채 · `knight-shield` 기사 방패 · `grail` 성배

모두 새로 그린 그림이다. 실제 가문의 문장, 윈체스터 원탁의 그림, 영화와 게임의 디자인은 쓰지 않았다. 금빛은 아이콘마다 '이야기가 깃든 한 곳'에만 쓴다: 칼끝의 빛, 비워 둔 자리, 불 켜진 창, 길잡이별, 잔 위의 빛.

| 쓰는 곳 | 방법 |
|---|---|
| 스크립트 | `myth-icons.js`를 부르고 `USAN_MYTH_ICON('grail',{size:40,title:'성배'})` |
| HTML | `<svg width="40" height="40"><use href="/assets/myth-icons/sprite.svg#grail"/></svg>` |
| 그림 파일 | `svg/grail.svg` (선은 `#F1F0EB`, 어두운 바탕용) |

- 선은 글자색(`color`), 금빛은 `--mi-gold`(기본 `#D6B674`)를 따른다. 밝은 바탕에서는 `--mi-gold:#8A5A10`을 권한다.
- 28px 이상은 64칸 그림, 27px 이하는 24칸 그림(`-s`)이다. 스크립트는 저절로 고른다.
- 원본은 `build.py` 하나다. 고친 뒤 `python3 assets/myth-icons/build.py`를 돌리고, `--check`로 만든 파일이 원본과 같은지 본다.
- 미리보기: `gallery.html`
