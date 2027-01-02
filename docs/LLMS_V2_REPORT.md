# llms.txt v2 작업 보고 (2027-01-02, 브랜치 `feat/llms-v2-sync`)

## 전후

| 항목 | 전 | 후 |
|---|---|---|
| `llms.txt` | 손으로 고침 | `scripts/build_llms.py`가 작품에서 읽어 만듦. 작품 ID, 화면 언어, `?lang=`, 낭독 언어, 공개 여부, 출처 수를 표로 실음 |
| `llms-full.txt` | 없음 | 작품 49건(지도 11, 3D 영상 9, 명작관 12, 스페셜 7, 문화재 3, 박물관 공간 2, 학습 도구 5)의 5개국어 이름, 출처, 장면 목록과 블로그 23편 |
| 작품 등록 | 따로 고침 | `register_work.py`, `build_sitemap.py`, `build_search.py`를 돌리면 두 파일이 함께 갱신됨 |
| 지도 편수 | 9편 | 11편. 블로그 목록은 "11편 중 9편"(몽골 제국과 알렉산드로스는 아직 글이 없음) |

`llms.txt`에서 바로잡은 것: 지도도 `?lang=`을 읽는다는 점, 스페셜이 모두 5개국어로 낭독된다는 글(녹음이 있는 것은 별의 먼지뿐), 우주·지질 규모 숫자(T01).

## `?lang=` 점검표 (고치지 않음)

작품과 도구 49쪽을 브라우저로 열어 확인했다.

**읽지 않는다. 본문이 한국어뿐이다**

- [ ] `cheomseongdae-3d.html`
- [ ] `dabotap-3d.html`
- [ ] `seokgatap-3d.html`
- [ ] `cbt.html`
- [ ] `auto-lab.html`
- [ ] `firing-dial.html`
- [ ] `korea-3d-hub.html`: 내 연표와 검색 단추만 바뀌고 본문은 한국어다

**대문자 `zh-TW`·`zh-CN`을 읽지 못하고 한국어로 열린다. 소문자는 된다**

- [ ] `museum/world-architecture-3d.html`
- [ ] `specials/20000-leagues-3d.html`
- [ ] `specials/chibi-battle-3d.html`
- [ ] `specials/divine-comedy-3d.html`

**일부만 바뀐다**

- [ ] `assets/relics/`: 글은 바뀌지만 `<html lang>`과 제목은 한국어로 남는다
- [ ] 3D 영상(`bible-3d.html`, `ww1-3d.html`에서 확인): 번체·간체에서 `탭하여 소리 켜기`가 한국어로 나온다
- [ ] `earth-46b-years-24h-special.html`: 홈으로 옮기면서 `?lang=`이 사라진다

**문제없음**: `roman-empire-3d.html`은 `assets/usannote-3d/lang.js`가 `?lang=`을 읽는다. 5개국어 모두 바뀌는 것을 확인했다.

## 출처 목록이 없는 작품

- 지도 9편: 대항해시대와 몽골 제국을 뺀 나머지
- 3D 영상: `roman-empire-3d`
- 스페셜 7편, 문화재 3편

두 파일에는 "no list published"로 적었다. 출처를 지어내지 않았다.

## 남긴 것

- `CLAUDE.md` 8장의 규격 8줄과 `usan_qa.py`의 규격 이름 4줄은 2027-01-02 12:59 사람이 승인해 11편으로 고치고 기준 잠금(GUARD)을 다시 잠갔다. 검사 대상과 기준값은 그대로다. `usan_qa.py`의 `--spec` 도움말 한 줄에는 "지도 9편"이 남아 있다(승인한 12줄 밖).
- JS·CSS·`docs/`의 설명 주석에 남은 "지도 9편"은 고치지 않았다. 화면에 나오지 않고, 고치면 `?v=`를 모두 올려야 하며, 로딩 화면 파일은 잠겨 있다.
