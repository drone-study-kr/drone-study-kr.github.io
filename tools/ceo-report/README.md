# 주간 성장 리포트

GA4, 유튜브 스튜디오, AI 비용 로그를 폴더에 넣고 명령 한 줄을 돌리면 1장짜리 HTML 리포트가 나옵니다. 자료는 컴퓨터 밖으로 나가지 않습니다.

![샘플 리포트](sample/report.png)

위 그림은 지어낸 더미 데이터로 만든 견본입니다. 실적도, 실제 요금도 아닙니다.

## 1. 바로 써 보기

```bash
python3 tools/ceo-report/ceo_report.py --sample     # 더미 데이터로 sample/report.html 만들기
python3 tools/ceo-report/ceo_report.py              # data/ 의 가장 최근 주로 out/report-날짜.html 만들기
python3 tools/ceo-report/ceo_report.py --png        # PNG 두 장(넓은 화면, 휴대폰)도 함께
python3 tools/ceo-report/ceo_report.py --week 2027-01-04
```

파이썬 3.9 이상이면 됩니다. 따로 설치할 것은 없고, `--png`만 `pip install playwright && playwright install chromium`이 필요합니다. HTML을 인쇄하면 A4 세로 1장입니다.

## 2. 매주 넣는 자료

```
tools/ceo-report/data/
├── subscriptions.csv        구독 요금 (한 번만 적고, 바뀔 때 고침)
├── revenue.csv              유튜브 밖 수익 (없으면 생략)
├── claude_cost.json         비용 로그는 날짜가 들어 있어 여기에 계속 쌓아도 됨
├── openai_costs.json
├── elevenlabs_usage.json
└── 2027-01-04/              한 주에 폴더 하나, 이름은 월요일 날짜
    ├── ga4_traffic.csv
    ├── ga4_events.csv
    └── youtube.csv
```

파일 이름은 자유입니다. 도구는 첫 줄의 열 이름으로 종류를 알아보고, 실행하면 무엇으로 읽었는지 한 줄씩 보여 줍니다. 한국어와 영어 열 이름, UTF-8·UTF-16·CP949를 모두 읽습니다. 지난주 대비와 8주 추세는 이전 주 폴더에서 나오므로 지우지 마세요.

> `data/`와 `out/`은 `.gitignore`에 들어 있어 커밋되지 않습니다. 이 저장소는 공개이므로 `git add -f`로 올리지 마세요.

### ① GA4 유입: `ga4_traffic.csv`

GA4 → 탐색 → 자유 형식. 기간은 월요일부터 일요일까지.

- 측정기준(행): **국가, 언어 코드, 세션 소스, 세션 캠페인**
- 측정항목(값): **세션수**
- 행 표시 개수를 최대로 늘린 뒤 CSV로 내보내기

`언어`도 읽지만 `언어 코드`가 낫습니다. `언어`에 `Chinese`로만 나오면 대만·홍콩·마카오 방문은 번체, 나머지는 간체로 셉니다.

### ② GA4 완주 이벤트: `ga4_events.csv`

먼저 3장의 연결이 끝나야 자료가 생깁니다.

- 측정기준(행): **이벤트 이름, map, scene** (맞춤 측정기준)
- 측정항목(값): **활성 사용자**
- 필터: 이벤트 이름이 `scene_ready`, `timeline_change`, `scene_complete`

GA4 Data API의 `runReport` 응답(JSON)도 ①과 ② 모두 그대로 읽습니다.

### ③ 유튜브 스튜디오: `youtube.csv`

분석 → 고급 모드 → 같은 월요일~일요일 → 현재 보기 내보내기(CSV). 압축을 풀면 나오는 세 파일 가운데 **표 데이터**(Table data)만 넣습니다.

- 꼭 있어야 하는 열: 콘텐츠, 동영상 제목, 조회수
- 있으면 쓰는 열: 예상 수익, 노출수, 노출 클릭률, 평균 조회율

영상과 작품은 `config.json`의 `videos`(영상 ID → 작품), 그다음 제목 속 작품 이름으로 짝짓습니다. 제목에 작품 이름이 없는 영상은 `videos`에 한 줄 더하세요.

### ④ AI 구독과 API 비용

`subscriptions.csv`. 금액은 청구서를 보고 적습니다. `included_credits`는 월 포함 크레딧이며 비워도 됩니다.

```csv
service,monthly_price,currency,start,end,included_credits
ElevenLabs,0,USD,2026-12-01,,
Claude,0,USD,2026-12-01,,
ChatGPT,0,USD,2026-12-01,,
```

API 비용은 아래 응답을 그대로 저장한 JSON을 읽습니다.

| 서비스 | 주소 | 메모 |
|---|---|---|
| Claude | `GET /v1/organizations/cost_report` | 관리자 키 필요. 금액이 센트 단위라 100으로 나눠 읽음 |
| OpenAI | `GET /v1/organization/costs` | 관리자 키 필요 |
| ElevenLabs | `GET /v1/usage/character-stats` (`metric=credits`) | 금액이 아니라 크레딧. 요금제를 다 쓰는지 볼 때만 씀. 공식 문서에 지원 종료 예정(deprecated)으로 표시됨 |

API를 쓰지 않거나 키가 없으면 손으로 적은 CSV면 충분합니다. 통화는 USD와 KRW를 씁니다.

```csv
date,service,amount,currency
2027-01-05,Claude API,1.24,USD
2027-01-06,OpenAI API,0.50,USD
```

구독에 포함된 사용량은 여기에 적지 마세요. 구독료와 두 번 세게 됩니다. 같은 서비스의 같은 날짜가 두 파일에 있으면 큰 쪽 하나만 셉니다.

### ⑤ 유튜브 밖 수익: `revenue.csv`

```csv
date,revenue_source,amount,currency
2027-01-10,PDF 판매,0,KRW
```

아직 수익이 없으면 위처럼 0원을 한 줄 적으세요. 파일이 없으면 "0원"이 아니라 "자료 없음"으로 봅니다.

## 3. 실제 자료를 넣기 전에 할 일

**완주율은 지금 바로 나오지 않습니다.** 2027-01-02 기준으로 `assets/usannote-analytics.js`의 `GA_ID`가 비어 있어, 완주 이벤트가 방문자 브라우저에만 남고 GA4로 가지 않습니다. 그동안 리포트는 완주율을 비워 두고 유튜브 평균 조회율을 대신 보여 주며, 추천 1순위로 이 연결을 올립니다.

이 도구는 기존 파일을 고치지 않으므로 아래는 따로 승인받아 진행할 일입니다.

1. `privacy.html` 5개국어의 "지도 이용 기록(이 브라우저에만 저장, 외부 전송 없음)" 문장을 먼저 고칩니다.
2. `usannote-analytics.js`가 이벤트를 GA4로 보내게 합니다. 같은 측정 ID의 `config`를 `assets/shell/usn-shell.js`가 이미 부르므로, `GA_ID`만 채우면 `config`가 두 번 불려 페이지뷰가 겹칠 수 있습니다. 이미 있는 `window.gtag`로 이벤트만 보내는 편이 안전합니다.
3. GA4 관리 → 맞춤 정의에서 이벤트 범위 맞춤 측정기준 `map`과 `scene`을 등록합니다. 등록하기 전의 값은 소급되지 않습니다.

이 이벤트는 지도 작품에만 있습니다. 명작관과 스페셜의 완주율은 이벤트를 새로 붙여야 나옵니다.

**영상 링크에 작품 이름표를 붙이세요.** 캠페인 이름이 작품 파일 이름과 같으면 작품별 전환율이 나옵니다.

```
https://usannote.com/roman-empire-map.html?utm_source=youtube&utm_medium=video&utm_campaign=roman-empire-map
```

## 4. 숫자를 셈하는 법

| 지표 | 셈 |
|---|---|
| 조회수 → 웹 전환율 | 소스에 `youtube`가 든 세션 ÷ 유튜브 조회수. 유튜브 앱에서 온 방문은 UTM이 없으면 직접 방문으로 잡힐 수 있어 실제보다 낮게 나옴 |
| 완주율 | 마지막 장면의 `scene_complete` 사용자 ÷ `scene_ready` 사용자 |
| 이탈 구간 | 다음 장면에 닿은 사람이 가장 많이 줄어든 자리. 시작한 사람 대비 %p |
| 주간 원가 | 월 구독료 × 12 ÷ 365 × 쓴 날 수 + 그 주 API 비용 |
| 손익분기 조회수 | 주간 원가 ÷ (이번 주 수익 ÷ 이번 주 조회수) |
| 도달 예상 주 | 최근 8주 수익의 직선 추세가 최근 4주 평균 원가에 닿는 때. 추정이며, 4주치가 쌓여야 나옴 |

**추천 액션 Top 3**는 정해진 규칙으로 고릅니다. AI가 쓰지 않으므로 같은 자료에는 늘 같은 답이 나옵니다.

1. 측정이 빠져 있으면(완주 이벤트, UTM, 비용·수익) 그것이 먼저입니다.
2. 나머지는 다섯 규칙이 후보를 하나씩 냅니다: 전환율이 낮은 인기작, 한 장면에서 유독 많이 떠나는 작품, 가장 빨리 크는 언어, 남는 구독이나 갑자기 뛴 API 비용, 클릭률은 높은데 덜 노출된 영상.
3. 그 지표가 나아질 폭(%)이 큰 순서로 셋을 뽑습니다. 지표끼리 무게를 달리 두려면 `config.json`의 `action_weights`를 바꿉니다.

사람 수가 적은 작품은 우연에 흔들리므로 `min_views`, `min_sessions`, `min_starters`보다 작으면 추천 후보에서 뺍니다.

## 5. 설정: `config.json`

- `usd_krw`: 환율입니다. **1,400은 예시값**이므로 첫 실행 전에 고치세요. 모든 주에 같은 환율을 씁니다.
- `works`: 작품 이름과 장면 수. 새 작품을 공개하면 한 줄 더합니다.

## 6. 점검

```bash
python3 tools/ceo-report/test_ceo_report.py      # 읽기와 셈 검사
python3 tools/ceo-report/sample/make_sample.py   # 더미 데이터 다시 만들기
```

확인하지 못한 것: 실제 계정에서 내보낸 파일로는 아직 돌려 보지 않았습니다. 첫 실행에서 `알아보지 못함`이 나오면 그 파일의 첫 줄(열 이름)을 `ceo_report.py`의 `ALIAS`에 더하면 됩니다.
