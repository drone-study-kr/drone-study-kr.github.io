# 신화 아이콘 (`assets/myth-icons`)

묠니르, 룬 문장, 롱쉽, 이그드라실. 북유럽 신화 편에서 시작했지만 바이킹 지도, 단어장, 퀴즈 등 어디서나 쓸 수 있다. 모두 이 저장소에서 새로 그렸다.

| 이름 | 모양 |
|---|---|
| `mjolnir` | 고리가 위, 머리가 아래인 목걸이 꼴 망치. 머리에 엮은 매듭 |
| `rune` | 둥근 방패 위의 `ᚱᚢᚾ`(고대 노르드어 *rún*, 룬·비밀) |
| `longship` | 용머리 뱃머리, 줄무늬 돛, 방패를 건 뱃전 |
| `yggdrasil` | 잎 아홉 장과 세 갈래 뿌리 |

`line`은 28px 이상, `solid`는 16~28px와 지도 핀에 쓴다.

```html
<svg width="40" height="40" style="color:#E6C36F" aria-hidden="true"><use href="/assets/myth-icons/myth-icons.svg?v=0.1#mjolnir-line"/></svg>
```

- 색은 `color`로 정한다. 뜻을 전하는 자리에는 `role="img"`와 `aria-label`을 붙인다.
- 쪽 전체에 걸리는 `svg{stroke…}`로 꾸미지 않는다(H11).
- 스프라이트를 쓸 수 없는 곳(영상 편집, 문서)에는 낱장 `mjolnir-line.svg` 등을 쓴다.
- 모양은 `scripts/build_myth_icons.py`에서만 고치고 다시 만든다. 고치면 `?v=`를 올린다.
