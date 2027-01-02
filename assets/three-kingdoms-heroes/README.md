# 삼국지 영웅 3D 팩 · 호로관 60초

사진, 외부 모형, 외부 질감을 쓰지 않고 코드로 만든 삼국지 인물 9명, 군마 4필, 그리고 이들로 만든 60초 실시간 장면입니다.
군마·조명·먼지·불꽃·렌즈 카메라는 `../usan-world/cavalry/`의 공용 모듈을, 성벽·성문·땅은 `../usan-materials/`의 공용 재질을 씁니다(`src/fortress.js`). 사이트 어디에도 연결하지 않았습니다(`noindex`).

| 파일 | 내용 |
|---|---|
| `gallery.html` | 360도 쇼케이스. `?id=guanyu&view=full\|face\|hand`, `?id=all`, `?lang=ko\|en\|ja\|zh-TW\|zh-CN`, `?clean=1` |
| `hulao.html` | 호로관 삼영전여포 60초. `?t=33&v=cinematic\|lens24\|lens35\|lens50\|lens85\|lvbu\|guanyu\|zhangfei\|liubei\|soldier\|tactical\|free`, `?clean=1` |
| `phone.html` | 휴대폰 속도 측정. 예전 그림과 모듈을 얹은 그림을 번갈아 잰다 |
| `data/heroes.json` | 인물 정의: 5개국어 이름, 어록과 출처, 비율, 얼굴 수치, 뼈대, LOD |
| `data/hulao.json` | 장면 10개의 5개국어 글. `type: history/novel`, `source` 방식은 기존 삼국지연의 자료와 같음 |
| `models/*.glb` | 서 있는 9명, 기마용 4명(`_ride`), 말 4필, 병사, 관문 (meshopt 압축, LOD 3단) |
| `textures/detail.webp` | 절차적 질감 16종(비단, 금란, 비늘갑, 찰갑, 산문갑, 가죽, 털, 깃, 칼날 등) |
| `src/` | 실행 코드, `dist/`는 묶은 결과 |
| `tools/` | 모형을 만드는 파이썬 코드와 `build.sh` |
| `docs/` | 측정 보고서, 에셋·라이선스, 다른 작품에 쓰는 법, 촬영본 |

`hulao.html`은 `../usan-world/living/`(지형·공기·바람·자동 LOD)을 시범으로 얹습니다. `?living=0`은 얹기 전 그림입니다(`docs/HULAO-LIVING.md`).

`?pbr=0`은 성벽과 땅을 예전 재질로 되돌립니다(견주기용). `?perf=1`(또는 주소 끝에 `#perf`)을 붙이면 왼쪽 아래에 초당 프레임, 하위 1%, 그리기 횟수, 삼각형 수가 나옵니다. 보통 화면에는 수치를 띄우지 않습니다.

## 다시 만들기

    WORK=/어떤/폴더        # npm i three@0.188 esbuild @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
    pip install numpy scipy scikit-image trimesh embreex fast-simplification pillow
    WORK=$WORK sh tools/build.sh        # 전체(약 10분).  화면 코드만: sh tools/build.sh js
