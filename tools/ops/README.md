# tools/ops

유튜브 업로드 검사와 크레딧 집계. 사이트 파일을 고치지 않고, 아무것도 업로드하지 않는다.

준비: Python 3.9 이상, `ffmpeg`(`ffprobe` 포함). 따로 설치할 파이썬 패키지는 없다. 명령은 저장소 맨 위 폴더에서 실행한다.

## 1. 업로드 검사: `check_youtube_ready.py`

```
python tools/ops/check_youtube_ready.py 폴더
python tools/ops/check_youtube_ready.py 폴더1 폴더2 --out tools/ops/out
```

폴더 하나가 영상 한 편이다. 하위 폴더도 찾는다.

| 넣을 것 | 이름 |
|---|---|
| 영상 | `*.mp4` 1개 이상(KO·EN 두 개여도 된다) |
| 자막 19개 | `02_rome.ko.srt`, `ko.srt`, `ko/subtitles.srt` |
| 제목·설명 | `meta.json` |
| 썸네일 | 이름에 `thumb`가 든 JPG·PNG 1장 이상 |

파일이 흩어져 있으면 `--video`, `--srt-dir`, `--meta`, `--thumb`로 알려 준다.

`meta.json`은 기존 업로더와 같은 모양이다. `youtube-meta-5lang.json`의 `data` 모양도 읽는다.

```json
{ "localizations": {
  "en": { "title": "…", "description": "… https://usannote.com/roman-empire-map.html" },
  "ko": { "title": "…", "description": "… https://usannote.com/roman-empire-map.html" } } }
```

### 판정

`BLOCKED`가 하나라도 있으면 그 편은 `BLOCKED`이다. `WARN`은 눈으로 확인할 것이고 업로드를 막지 않는다.

| 검사 | BLOCKED | WARN |
|---|---|---|
| 영상 | 1080p·1440p·4K 가로가 아님, 30·60fps(29.97·59.94 포함)가 아님, 소리 없음, 중간에 끊긴 파일 | 코덱이 H.264·AAC 48 kHz 스테레오가 아님, 프레임 간격이 일정하지 않음, 소리가 영상보다 1초 넘게 짧음 |
| 소리 크기 | -14 LUFS ±0.5를 벗어남, TP가 -1.5 dBTP를 넘음 | |
| 자막 | 19개 언어 중 빠짐·중복, 시각 형식·역전·겹침, 빈 자막, 깨진 글자, 영상 길이 초과, 다른 언어와 시작·끝이 1초 넘게 다름, 다른 언어의 글 | 번호가 끊김, 3줄 초과, BOM, 마지막 자막 뒤 60초 넘게 빔 |
| 제목·설명(EN·KO) | 제목이 60~100자가 아님, 설명이 없거나 5,000자 초과, `< >` 사용, 언어가 바뀜 | 설명이 5,000바이트 초과, `DRAFT` 표시 |
| 링크(EN·KO) | 설명에 `https://usannote.com` 주소가 없음, 저장소에 없는 쪽 | |
| 썸네일 | 1280×720이 아님, 2 MB(2,097,152바이트) 초과, JPG·PNG가 아님 | |

19개 언어: en, ko, ja, zh-TW, zh-CN, es, fr, de, pt, hi, id, vi, th, ar, ru, it, tr, nl, pl. `pt-BR`은 `pt`로 읽는다.

링크는 내 저장소 파일과 견준다. 새로 만든 쪽이 없다고 나오면 최신 `main`을 받는다. `usannote.com/usanspec/`은 다른 저장소라 쪽이 있는지 확인하지 않는다.

끝 번호: 0 전부 READY, 1 하나라도 BLOCKED, 2 설정·실행 문제.

## 2. 크레딧 집계: `sync_credits.py`

```
python tools/ops/sync_credits.py
python tools/ops/sync_credits.py --month 2027-01 --scripts 자막폴더
```

결과는 `tools/ops/out/credits_report.md`와 `.json`에 저장된다. 잔액을 읽기만 하므로 크레딧을 쓰지 않는다.

### 키

`ELEVENLABS_API_KEY` 환경 변수에서만 읽는다. 키를 받는 옵션은 없고, 화면과 결과에도 나오지 않는다. 키에는 사용자 정보 읽기 권한이 필요하다.

```
PowerShell    $env:ELEVENLABS_API_KEY="키"
맥·리눅스      export ELEVENLABS_API_KEY="키"
```

키가 없거나 조회에 실패하면 잔액을 `미확인`으로 적고 나머지 표는 그대로 만든다(끝 번호 3).

### 기록

```
python tools/ops/sync_credits.py add --provider elevenlabs --episode rome --quantity 5200 --unit credits --chars 5200 --model eleven_v4
python tools/ops/sync_credits.py add --provider claude --episode rome --cost 12.5 --currency USD
python tools/ops/sync_credits.py add --provider gpt --cost 20 --currency USD --note "월 구독"
```

`tools/ops/credits_log.csv`에 쌓인다. 엑셀로 고쳐도 되고, 저장할 때 `CSV UTF-8`을 고른다. `provider`는 `elevenlabs`, `claude`, `gpt`, `other`이다.

### 계산

- 편당 단가 = 그 편의 비용 + 공용 비용 ÷ 기간 안의 편 수. 편 이름이 없는 기록이 공용 비용이다.
- ElevenLabs 비용 = 크레딧 × `plan_price` ÷ `plan_credits`. `plan_credits`가 비어 있으면 조회한 한도를 쓴다. `plan_price`가 비어 있으면 비용 미입력으로 센다.
- 원화는 `usd_krw`를 적었을 때만 나온다.
- 예상 소모량 = 자막 글자 수(빈칸 포함, `say.json` 반영) × 글자당 크레딧 × 재녹음 배수. `--scripts`가 없으면 `specials/`에서 5개국어 자막이 모두 있는 작품을 센다.
- 글자당 크레딧은 `--chars`와 `--model`을 함께 적은 기록이 1,000자 이상이면 실측값을 쓴다. 없으면 설정값을 쓴다. `eleven_v4`의 1.0은 공식 가격표에서 v4와 Multilingual v2의 단가가 같은 것을 보고 정한 가정이므로, 한 편을 만든 뒤 실제 차감량을 기록해 확인한다.

끝 번호: 0 완료, 2 설정·입력 문제, 3 잔액 미확인.

## 3. 설정

기준값은 `ops_config.json` 한 곳에 있다. 요금, 환율처럼 나만 쓰는 값은 `ops_config.local.json`에 바꿀 것만 적는다.

```json
{ "credits": { "plan_price": 22, "plan_credits": 100000, "usd_krw": 1400 } }
```

위 숫자는 예시다. `out/`, `credits_log.csv`, `*.local.json`, `.env`는 `.gitignore`에 있어 공개 저장소에 올라가지 않는다.

## 4. 시험과 샘플

```
python -m unittest discover -s tools/ops/tests
python tools/ops/samples/make_package.py 새폴더
```

둘째 명령은 정상 묶음과 일부러 망가뜨린 묶음을 만든다. 실행 결과는 `samples/output/`에 있다.

- `youtube_ready.md`, `.json`: 정상 묶음은 READY, 망가뜨린 묶음은 BLOCKED
- `credits_report.md`, `.json`: 예시 기록과 예시 잔액으로 만든 표. 대본 글자 수만 저장소의 실제 자막에서 셌다

## 확인하지 않는 것

화면 내용, 번역의 뜻, 자막과 말소리가 맞는지, 썸네일의 글자, 유튜브의 처리 결과는 보지 않는다. 사람이 확인한다.
