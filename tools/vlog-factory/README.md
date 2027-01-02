# vlog-factory: `edit.json` 한 장으로 만드는 브이로그

촬영 원본과 `edit.json`을 넣으면 검사, 자동 보정, 렌더, 완성본 실측 검수, Drive 납품까지 한 번에 한다. `tools/scene-factory/`와 같은 방식이다: AI는 입력표만 쓰고, 품질은 공장이 정하고, 틀리면 줄 번호와 고치는 법을 한국어로 알리고 멈춘다. 사이트 파일은 읽지도 고치지도 않는다.

- 금강이 볼 것: [DELIVERY_SPEC.md](DELIVERY_SPEC.md), [MUSE_VLOG_PROMPT.md](MUSE_VLOG_PROMPT.md)
- 입력 규격: `edit.schema.json` · 모범 입력: `examples/`

## 처음 한 번 (집 PC, 윈도우 10)

1. [python.org](https://www.python.org/downloads/windows/)에서 파이썬 3.9 이상(64비트)을 설치하고 `Add to PATH`를 켠다.
2. FFmpeg 압축을 풀어 이 폴더에 `bin/ffmpeg.exe`, `bin/ffprobe.exe`로 둔다. 그래픽카드 때문에 아래 "그래픽카드"의 판을 고른다.
3. Google Drive 데스크톱 앱에 로그인한다.
4. `run_delivery.bat --check`를 실행한다. 파이썬 꾸러미를 설치하고, 납품 폴더와 LUT 폴더를 찾아 `delivery.local.json`에 적는다.

찾지 못하면 `delivery.example.json`을 `delivery.local.json`으로 베껴 직접 적는다. 이 파일은 저장소에 올라가지 않는다.

| 칸 | 내용 |
|---|---|
| `deliverTo` | 납품 폴더. rclone을 쓰면 `rclone:이름:폴더` |
| `sourceRoot` | 원본투입함. 비워도 끌어다 놓기는 된다 |
| `lutDir` | DJI 공식 `.cube` 8종이 있는 폴더. 지문(sha256)이 맞는 것만 `luts/`로 베껴 온다 |
| `photoMarkText` | 사진 컷 대각선 표시에 쓸 글 |

## 그래픽카드

`h264_nvenc`는 1초를 실제로 구워 보고 되면 쓰고, 안 되거나 도중에 멈추면 CPU(`libx264`)로 바꾼다. 결과물의 합격 기준은 같다.

GTX 1060이 받는 마지막 드라이버 계열은 580이고, 2026년 봄 뒤에 만들어진 FFmpeg 가운데는 610 이상을 요구하는 것이 있다. 그런 판에서는 그래픽카드를 못 쓴다. `--check`에 `nvenc API version`이나 `minimum required Nvidia driver`가 나오면 드라이버를 580 계열 최신으로 올리고, FFmpeg는 2026년 이전에 나온 빌드(예: 8.0.1)로 바꾼다.

## 명령

```sh
python build_vlog.py --validate edit.json --src 원본폴더    # 검사만
python build_vlog.py --render   edit.json --src 원본폴더    # out/<이름>/ 까지
python build_vlog.py --check-mosaic 결과.mp4 --original 모자이크전.mp4   # 다른 프로그램의 모자이크 검수
python build_vlog.py --inventory 원본폴더                   # 원본 목록
python build_vlog.py --self-test                            # 자가 점검(실제로 굽는다)
```

종료 코드는 0 통과, 1 `edit.json`이나 원본 잘못, 2 공장 쪽 문제다. 검사는 글 → 원본 겉모습 → 구운 클립 → 완성본 차례로 하고, 한 단계의 문제를 모아서 한 번에 알린다.

## 어떻게 만드나

| 하는 일 | 방법 |
|---|---|
| 싱크 | 클립마다 30장/초로 고정하고 소리는 장 수 × 1,600표본으로 자른다. 노이즈 제거 필터가 소리를 늦추는 만큼(FFmpeg 6.1에서 25 ms) 재어서 앞당긴다. 완성본은 클립 경계마다 그림과 소리를 원본 조각과 견줘 다시 잰다 |
| 소리 | 80 Hz 하이패스 → `afftdn` 8 dB → 클립별 크기 맞춤 → 배경 음악(목소리가 나오면 작아짐) → -14 LUFS. 구운 파일을 다시 재어 맞을 때까지 고친다 |
| 색 | 노출·색온도 → 공식 변환 LUT 한 번 → 룩. 하이라이트가 날아가거나 색이 넘치면 노출과 채도를 저절로 조금 낮추고 `납품요약.md`에 적는다 |
| 얼굴 찾기 | YuNet으로 모든 장을 보고, 찾은 곳을 크게 오려 바로·뒤집어 다시 본다. 둘 다 얼굴이어야 가린다 |
| 얼굴 따라가기 | 놓친 장은 제자리에 두지 않고 얼굴의 무늬를 따라간다. 1.5초 안에 다시 찾으면 사이를 모두 가리고, 못 찾으면 0.4초 뒤에 그친다 |
| 모자이크 | 고개 기울기에 맞춘 얼굴 크기의 타원 안만, 얼굴 폭을 일곱 칸으로 뭉갠다 |
| TV 화면 | 검은 테두리가 끊김 없이 닫힌 가로 네모 안의 얼굴은 가리지 않고 알린다. 사람이 앞을 지나가 테두리가 끊기면 모두 가린다. `blurScreens`로 바꾼다 |
| 모자이크 검수 | 원본을 뒤집어 얼굴을 따로 찾고, 결과 그림에서 실제로 달라진 자리와 모든 장에서 견준다. 밋밋한 벽처럼 모자이크해도 달라지지 않는 자리는 재지 못한다 |
| 무한루프 | 끝부분을 시작 바로 앞 장면과 겹친다. 마지막 장의 다음이 첫 장이 된다 |
| 글자 | `brand.json`의 글꼴과 자리로 그린다. 롱폼은 보통 화면에 새기지 않고 SRT로만 낸다 |

같은 설정의 클립은 `work/`에 남겨 두고 다시 쓴다. 납품이 끝나면 `work/`의 그 편은 지운다.

## 파일

| 자리 | 내용 |
|---|---|
| `brand.json` | 크기, 글꼴, 자막 자리, 음량, 색 프리셋. 사람이 정한다 |
| `luts/luts.json` | 공식 LUT 이름과 지문. `.cube`는 DJI 것이라 올리지 않는다 |
| `rules/` | 번체·간체 글자표, 상투 문구, 지역 낱말 |
| `models/` | 얼굴 찾기 모델 YuNet(MIT, `LICENSE-yunet.txt`) |
| `engine/` | `jsonline` 읽기 · `rules` 글과 시간 · `media` FFmpeg · `color` 색 · `faces` 얼굴 · `draw` 글자 · `render` 굽기 · `qc` 실측 · `outputs` 납품 글 |
| `tests/` | 자가 점검과 합성 클립. 실제 촬영본이나 실제 얼굴은 쓰지 않는다 |

`examples/`를 고치면 `MUSE_VLOG_PROMPT.md` 안의 모범 답도 똑같이 고친다. 다르면 자가 점검이 잡는다.
