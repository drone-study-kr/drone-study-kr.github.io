# Scene Factory: `scene.json` 하나로 만드는 3D 장면

코드를 못 쓰는 AI도 `scene.json`만 채우면 정해진 재질, 조명, 카메라, 입자, 자막이 입혀진 3D 장면이 나온다. 모형, 무늬, 엔진이 모두 이 폴더 안에 있고 기존 사이트와 엔진 파일을 고치지 않는다. 밖에서 읽는 것은 서명 하나뿐이다: 서명은 사이트 전체가 한 벌만 쓰는 규칙(S28)이라 만들 때마다 `assets/usannote-logo-live.js`와 `assets/usannote-watermark.js`를 읽어 넣는다.

```sh
python3 tools/scene-factory/build_scene.py --catalog               # 쓸 수 있는 자산 45개
python3 tools/scene-factory/build_scene.py --validate scene.json   # 검사. 틀린 줄과 고치는 법을 한국어로 알려 준다
python3 tools/scene-factory/build_scene.py --preview  scene.json   # out/<이름>/index.html + 사건마다 캡처 1장 + cover.jpg
```

금강에게 줄 글은 [MUSE_PROMPT_TEMPLATE.md](MUSE_PROMPT_TEMPLATE.md)에 있다. 자산 생김새는 `catalog.jpg`, 모범 입력은 `examples/`를 본다.

## 누가 무엇을 정하나

| `scene.json`이 정하는 것 | 공장이 정하는 것 |
|---|---|
| 갈래, 시간대, 날씨, 카메라 이름 | 해의 높이와 색, 하늘, 안개, 물결, 노출, 번짐 |
| 자산 ID, 수, 자리, 방향, 빠르기, 대형 | 모양, 재질, 걸음, 파도에 흔들리는 자세, 접지, 그림자, 항적 |
| 사건의 시각, 자리, 연출 이름, 5개국어 자막 | 포연, 불, 물기둥, 카메라 구도와 컷, 자막 자리, 서명 |

- 땅은 자산이 정한다: 배 → 바다, 낙타 → 사막, 전차 → 들판, 등반가 → 설산, 천체 → 우주, 서재 → 실내.
- `at`은 `[동쪽 m, 북쪽 m]`, `heading`은 북 0·동 90·남 180·서 270이다.
- 규격에 없는 칸, 목록에 없는 자산, 검증 범위를 벗어난 값이 하나라도 있으면 그림을 만들지 않는다. 종료 코드는 0 통과, 1 `scene.json` 잘못, 2 공장 쪽 문제다.
- 만든 HTML은 파일 하나이고 바깥 주소를 부르지 않는다. `?clean=1`은 조작 요소가 없는 촬영 화면, `?lang=en`은 언어, `?lite=1`은 가벼운 화질이다.
- `out/`은 저장소에 올라가지 않는다. 사이트 검사(`scripts/usan_qa.py --local`)는 `out/`의 HTML까지 훑어 S28로 걸므로 검사 전에 지운다. 만든 장면을 사이트에 공개하는 일은 이 도구가 하지 않는다.

## 검사가 막는 것

JSON 문법(코드 상자, 주석, 남은 쉼표, 같은 칸 두 번), 모르는 칸, 없는 자산, 범위를 벗어난 좌표·빠르기·높이·수, 무대 밖으로 나가는 부대, 부대끼리의 겹침(움직이는 동안 포함), 육지의 배와 바다의 전차, 맞지 않는 시대·날씨·연출, 겹치는 자막, 읽을 시간이 모자란 자막, 빠진 언어, 번체와 간체 섞임, 상투어, 숫자 줄임말, 언어마다 다른 연도.

사실이 맞는지와 번역이 자연스러운지는 검사하지 못한다. 사람이 확인한다.

## 필요한 것

검사와 HTML 만들기는 파이썬 3.9 이상이면 된다. 캡처에는 `pip install playwright pillow`와 `playwright install chromium`이 필요하다. 그래픽 카드가 있는 컴퓨터에서는 `SCENE_FACTORY_GPU=1`을 앞에 붙이면 빠르다.

## 폴더

| 자리 | 내용 |
|---|---|
| `scene.schema.json` | 입력 규격(JSON Schema 2020-12) |
| `catalog.json` | 자산 목록: 크기, 빠르기, 시대, 파일 지문(sha256) |
| `assets/` | 모형과 무늬의 사본 |
| `engine/factory.js` | 묶은 엔진. `engine/src/`를 고치면 `engine/build.sh`로 다시 묶는다 |
| `engine/tools/` | 자산 굽기, 목록과 설명서 만들기(개발자용) |
| `tests/run_tests.py` | 자가 점검. `--render` 정상 2종 그리기, `--assets` 자산 전부 그려 `catalog.jpg` 만들기 |

자산을 더할 때: `engine/tools/bake_assets.mjs`에서 굽기 → `make_catalog.py`에 한 줄 → `make_catalog.py`, `make_prompt.py` 실행 → `run_tests.py --assets`로 눈으로 확인.

## 어디서 왔나

모형, 무늬, 셈식은 모두 이 저장소의 것이다: 2차 대전 병기와 바다·연기·하늘(`assets/war-engine` v1.1), 옛 배(`museum/naval-battles-12-3d.html`), 낙타와 도시(`museum/silkroad`), 한국 유적(`assets/3d-lite/hub`), 등반가(`assets/alpine-engine`), 걸음(`assets/usan-world/motion.js`), 지구 그림(`museum/impact-to-humans-3d.html`). 달, 화성, 토성, 소행성과 서재는 여기서 코드로 새로 만들었다. 원본이 바뀌어도 저절로 따라가지 않으므로 필요하면 다시 굽는다. 3D 묶음은 three.js r188(MIT)이다.
