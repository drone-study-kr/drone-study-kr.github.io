# 삼국지 영웅 3D · 호로관 60초

사진, 외부 모형, 외부 질감을 쓰지 않고 코드로 만든 삼국지 인물 9명, 군마 4필, 그리고 이들로 만든 60초 실시간 장면입니다.
이 폴더 밖의 파일은 고치지 않았고, 사이트 어디에도 연결하지 않았습니다(`noindex`).

| 파일 | 내용 |
|---|---|
| `gallery.html` | 360도 쇼케이스. `?id=guanyu&view=full\|face\|hand`, `?id=all`, `?lang=ko\|en\|ja\|zh-TW\|zh-CN`, `?clean=1` |
| `hulao.html` | 호로관 삼영전여포 60초. `?t=33&v=cinematic\|lvbu\|guanyu\|zhangfei\|liubei\|soldier\|tactical\|free`, `?clean=1` |
| `engine/` | 인물, 말, 기마전 공통 엔진. 쓰는 법은 `engine/README.md` |
| `cast/` | 이 작품의 사람과 말: 얼굴, 살빛, 갑옷, 자세, 병사와 관문, 글 자료 |
| `src/` | 이 작품의 화면: 대본, 카메라 컷, 배경, 시그니처 동작, 쇼케이스 |
| `data/*.json` | 5개국어 이름, 어록과 출처, 장면 글 |
| `models/*.glb`, `textures/` | 만든 모형(meshopt 압축, LOD 3단)과 절차적 질감 20종 |
| `dist/` | 묶은 화면 코드 |
| `docs/` | 측정 보고서, 에셋·라이선스, 촬영본 |

`?perf=1`(또는 주소 끝에 `#perf`)을 붙이면 왼쪽 아래에 초당 프레임, 하위 1%, 그리기 횟수, 삼각형 수가 나옵니다. 보통 화면에는 수치를 띄우지 않습니다.

2027-01-02에 엔진을 새로 만들어 통째로 갈아 끼웠습니다. 그 전 판은 git 커밋 `9c51752c`(첫 판), `cee9fd81`(첫 판 + 개선판 세 명)에 있습니다.

## 다시 만들기

    WORK=/어떤/폴더        # npm i three@0.188 esbuild @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
    pip install numpy scipy scikit-image trimesh embreex fast-simplification pillow
    WORK=$WORK sh build.sh           # 전체(약 50분).  화면 코드만: sh build.sh js   압축만: sh build.sh pack
