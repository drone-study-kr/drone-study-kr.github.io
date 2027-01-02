# 우산노트 (usannote.com)

역사와 과학을 3D 지도와 입체 화면으로 보여 주는 5개국어(한국어·영어·일본어·번체·간체) 정적 사이트입니다.

## 구조

| 자리 | 내용 |
|---|---|
| `index.html` | 홈(전체 목록, 설정, 단어장, 내 데이터) |
| `*-map.html` | 3D 지도 11편. 자료는 `*-geo.js`, `*-timeline*.json`, `episodes/` |
| `*-3d.html` | 지도의 3D 영상판과 한국 유산 3D |
| `museum/` | 3D 명작관 12편 |
| `specials/` | 3D 스페셜. 낭독은 `specials/<작품>/audio/<언어>/` |
| `blog/` | 5개국어 글(`ko` `en` `ja` `zh-tw` `zh-cn`) |
| `assets/` | 공용 코드와 그림. 화면 틀 `shell/`, 단어장 자료 `wordbook/`, 번역 `i18n/` |
| `llms.txt` `llms-full.txt` | AI가 읽는 사이트 안내. `scripts/build_llms.py`가 만든다 |
| `sw.js` `manifest.json` `offline.html` | 설치와 오프라인 |
| `scripts/` | 검사와 생성 도구 |

## 배포

`main`에 푸시하면 GitHub Pages가 그대로 올립니다. 빌드 과정은 없습니다. 처음 받았을 때 `git config core.hooksPath .githooks`를 한 번 실행하면 푸시 전 검사가 켜집니다.

## 검사

`python3 scripts/usan_qa.py --local --spec && python3 scripts/card_check.py && python3 scripts/check_i18n.py --strict && python3 scripts/check_assets.py --strict && python3 scripts/build_sitemap.py --check && python3 scripts/build_search.py --check && python3 scripts/build_llms.py --check`

필요한 것: Python 3, Playwright(크롬), pillow, numpy, ffmpeg.

제작 규칙은 [CLAUDE.md](CLAUDE.md), 작업 기록은 [STATUS.md](STATUS.md)에 있습니다.
