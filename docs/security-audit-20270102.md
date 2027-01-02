# 보안 전수 점검 리포트 (2027-01-02)

- 기준: `main` `ade87f33` (2027-01-02 18:53 KST)
- 방식: 읽기 전용. 이 리포트 파일 하나만 더했고 코드, 로딩 화면(v3.6, H08·H11), `main`은 고치지 않았다.
- 줄 번호는 위 커밋 기준이다.

## 1. 요약

| 항목 | 🔴 | 🟡 | 결과 |
|---|---|---|---|
| (1) API 키·비밀값·토큰 | 0 | 0 | 노출 0건 |
| (2) innerHTML·eval·외부 입력 XSS | 1 | 3 | `cbt.html`에서 스크립트 실행을 재현 |
| (3) `target="_blank"`의 `rel` | 0 | 1 | `noopener` 누락 0건, `noreferrer` 누락 41곳 |
| (4) 외부 CDN·스크립트 무결성 | 0 | 4 | 외부 CDN 라이브러리 0건, 방문 통계 스크립트 2종 |

심각도 기준

- 🔴 실제로 스크립트가 실행되거나 비밀값이 새는 것을 확인한 것. 먼저 고친다.
- 🟡 지금 바로 뚫리지는 않지만 다른 문제와 겹치면 피해가 커지는 것, 또는 방어가 빠진 것.

**먼저 볼 것은 X-01 하나다.**

## 2. (1) API 키·비밀값·토큰: 0건

| 검사 | 범위 | 진짜 비밀값 |
|---|---|---|
| gitleaks 8.21.2 기본 규칙 | 현재 파일 전체 | 0건 (경고 9건은 모두 오탐) |
| gitleaks 8.21.2 기본 규칙 | `main` 이력 (827개 커밋의 변경분) | 0건 (경고 20건은 모두 같은 종류의 오탐) |
| 형식이 뚜렷한 키 17종 직접 대조 | `main` 이력의 글자 파일 15,892개 판(병합 커밋 포함) | 0건 |

직접 대조한 것: AWS, Google, OpenAI·Anthropic, GitHub, Slack, Discord, Telegram, Stripe, Hugging Face, npm, GitLab의 키와 토큰, JWT, 개인 키 파일, 코드에 적힌 `password`·`api_key` 값, 주소에 든 계정과 비밀번호, 비공개 문서 링크.

오탐 확인. 모두 지도나 3D 모형의 좌표를 압축한 긴 글자열 속에서 우연히 토큰 모양이 된 것이다.

| 파일:줄 | 경고 이름 | 실제 내용 |
|---|---|---|
| `episodes/exploration/episode.json:626` | github-oauth, generic-api-key | 해안선·영토 좌표 |
| `episodes/mongol-empire/episode.json:57` | github-oauth ×2 | 해안선·영토 좌표 |
| `episodes/roman-empire/episode.json:693` | github-oauth ×2 | 해안선·영토 좌표 |
| `episodes/money-power/episode.json:612` | github-oauth | 해안선 좌표 |
| `episodes/ww1/episode.json:581` | generic-api-key | 영토 좌표 |
| `museum/silkroad-trade-3d.html:420` | easypost-api-token | 3D 모형 자료 |

비밀값이 아닌 공개 식별자: 방문 통계(GA4, Clarity)의 측정 ID는 원래 브라우저에 드러나는 값이다. `scripts/build_narration.py:201`, `:368`은 키를 환경 변수에서 읽고 파일에 적지 않는다.

## 3. (2) innerHTML·eval·외부 입력 XSS

### 🔴 X-01. 조작한 백업 파일을 가져오면 모의고사 쪽에서 스크립트가 실행된다

| 단계 | 파일:줄 | 내용 |
|---|---|---|
| 들어오는 곳 | `assets/usannote-mydata.js:12`, `:59`, `:65` | 홈의 [가져오기]가 키 이름과 글자 여부만 보고 값의 형식은 보지 않은 채 `localStorage`에 쓴다 |
| 읽는 곳 | `cbt.html:904`~`:906`, `:915` | 점수 기록이 객체인지만 보고 안의 `score`, `correct`, `best`가 숫자인지는 보지 않는다 |
| 바꾸는 곳 | `cbt.html:945` | `fmtScore()`가 숫자가 아니면 받은 글자를 그대로 돌려준다 |
| HTML로 붙는 곳 (홈) | `cbt.html:1268`, `:1275` → `:1335` | `esc()` 없이 `innerHTML` |
| HTML로 붙는 곳 (시험 화면) | `cbt.html:1565`, `:1567`, `:1568`, `:1577`, `:1588`, `:1590`, `:1619` → `:1622` | `esc()` 없이 `innerHTML` |

- **재현:** 로컬 사본에서 홈의 [가져오기] 단추로 시험용 파일을 넣고 `cbt.html`을 열자, 점수 자리에 넣어 둔 무해한 표식 스크립트가 실행됐다. 시험 화면 쪽 줄은 코드로만 확인했다.
- **조건:** 방문자가 남이 만든 백업 파일을 직접 골라 [바꾸기]까지 눌러야 한다. 링크를 여는 것만으로는 일어나지 않는다.
- **영향:** 한 번 들어가면 기록을 지울 때까지 `cbt.html`을 열 때마다 실행된다. 사이트에 로그인과 결제가 없어 계정 탈취로 이어지지는 않지만, 저장한 기록을 읽거나 바꾸고 가짜 화면을 띄울 수 있다.
- **권장:** ① `cbt.html`의 `loadSet()`에서 `score`, `correct`, `answered`, `best`를 `Number()`로 바꾸고 숫자가 아니면 버린다. ② `fmtScore()`의 결과를 `esc()`로 감싼다. ③ 가져올 때 `s1_submitted` 같은 기록의 형식을 확인한다. ①만으로도 막힌다.

### 🟡 X-02. 3D 영상 8편이 `?timeline=` 주소의 대본을 출처 확인 없이 불러온다

| 파일:줄 |
|---|
| `bible-3d.html:1160` |
| `crusades-3d.html:1124` |
| `discovery-3d.html:1204`~`:1205` |
| `korea-3d.html:1169` |
| `moneypower-3d.html:1098` |
| `worldciv-3d.html:1172` |
| `ww1-3d.html:1126` |
| `ww2-3d.html:1243` |

- **확인:** 8편 모두 다른 출처의 JSON 주소를 실제로 요청했다.
- **영향:** 남이 만든 대본으로 `usannote.com` 화면에 거짓 내용을 띄우는 링크를 만들 수 있다. 대본의 `fonts`에 적힌 주소도 부른다(예: `ww2-3d.html`의 `run()`). 글자는 캔버스에 그리므로 스크립트 실행으로 이어지는 길은 찾지 못했다.
- **권장:** 이 값을 쓰지 않으면 없앤다. 남긴다면 같은 출처의 정해 둔 파일 이름만 받는다.

### 🟡 X-03. 콘텐츠 보안 정책(CSP)이 없다

- **위치:** 모든 HTML에 CSP `<meta>`가 0건이다. 예: `index.html`, `cbt.html`, `exploration-map.html`
- **영향:** X-01 같은 구멍이 생겼을 때 실행을 막아 줄 두 번째 방어가 없다.
- **권장:** 먼저 `object-src 'none'; base-uri 'self'`처럼 화면에 영향이 적은 것부터 넣는다. `script-src`를 조이려면 쪽마다 있는 인라인 스크립트를 정리해야 한다. 로딩 화면이 `blob:` 작업자를 쓰므로(`assets/usannote-loader.js:362`) `worker-src`에서 `blob:`을 빼면 안 된다. 로딩 화면 파일은 고칠 필요가 없다.

### 🟡 X-04. 창 사이 메시지의 출처를 확인하지 않는다

| 파일:줄 | 내용 |
|---|---|
| `assets/exploration-preview60.js:272`~`:279`, `:297` | 누가 보냈는지 보지 않고 받는다 |
| `assets/exploration-preview60.js:80` | 받는 곳을 `'*'`로 보낸다 |
| `index.html:8213` | 받는 곳을 `'*'`로 보낸다 |
| `index.html:8323`~`:8326` | `source`는 확인하지만 `origin`은 보지 않는다 |

- **영향:** 낮다. 받는 명령은 언어 바꾸기, 시각 이동, 멈춤과 재생뿐이고, 보내는 값에 개인 정보가 없다.
- **권장:** `e.origin === location.origin` 확인을 더하고 `'*'`를 `location.origin`으로 바꾼다.

### 문제없음으로 확인한 것

| 항목 | 결과 |
|---|---|
| `eval`, `new Function` | 방문자에게 실행되는 코드 0건. 제작 도구에만 3건: `museum-lobby/tools/build_globe.js:5`, `assets/usan-world/packs/ocean/tools/bake-galleon.js:19`, `perf/tools/stardust_same.js:11` |
| `document.write`, `srcdoc`, 글자로 넘기는 `setTimeout`, `javascript:` 주소 | 0건 |
| 주소의 `?…`와 `#…` | 64쪽(블로그는 2쪽 표본)에 표식을 넣어 열었고 HTML로 들어간 것 0건 |
| `innerHTML`·`insertAdjacentHTML` | 작품 코드 321곳. 92곳은 고정 글자, 229곳은 변수를 붙인다. 변수는 대부분 저장소 안의 자료와 `esc()`를 거친 값이고, 외부 입력이 그대로 닿는 곳은 X-01뿐이었다 |
| 단어장과 위키백과 설명 | `assets/core-v3.js:9140`~`:9210`, `:10173`. 화면에 넣기 전에 `esc()`를 거친다 |
| 내 연표 공유 링크(`#mytl=`) | `assets/my-timeline/my-timeline.js:343`. 제목은 `esc()`를 거친다 |

참고: 지도 카드는 `episode.json`의 글을 이스케이프 없이 붙인다(`assets/core-v3.js:5523`, `:5529`, `:5785`, `:6158`). 지금은 저장소 안의 자료라 안전하다. 바깥에서 받은 글을 넣게 되면 바로 XSS가 되므로 그때는 `esc()`가 필요하다.

## 4. (3) `target="_blank"`와 `rel`

새 탭을 여는 곳은 122곳이다(HTML과 JS 속 링크 109, JS가 붙이는 `.target` 7, `window.open` 6).

- **`noopener` 누락: 0건.** 새 탭이 원래 쪽을 바꿔치기하는 공격(탭내빙)은 막혀 있다.
- **`noreferrer` 누락: 41곳.** 아래 표와 같다.

### 🟡 L-01. `noreferrer` 누락 41곳

| 파일:줄 | 곳 | 가는 곳 | 실제 영향 |
|---|---|---|---|
| `a3-timelines.html:78`~`:82`, `:89`~`:93`, `:100`~`:104`, `:111`~`:115`, `:122`~`:126` | 25 | 같은 사이트의 PDF | 없음 |
| `assets/films/usn-films.js:222` | 1 | YouTube | 있음. 섀도 DOM 안이라 아래 공통 보정이 닿지 않는다 |
| `assets/core-v3.js:4067` | 2 | 위키백과, 구글 검색 | 공통 보정으로 가려짐 |
| `assets/core-v3.js:20427` | 1 | 자료 라이선스 | 공통 보정으로 가려짐 |
| `museum/cosmic-zoom.html:4453` | 1 | Creative Commons | 공통 보정으로 가려짐 |
| `museum/earth-time-machine-3d.html:4842` | 1 | Creative Commons | 공통 보정으로 가려짐 |
| `museum/human-migration-3d.html:106`, `:3971` | 2 | Creative Commons | 공통 보정으로 가려짐 |
| `museum/impact-to-humans-3d.html:4719` | 1 | Creative Commons | 공통 보정으로 가려짐 |
| `museum/mass-extinctions-3d.html:105`, `:3940` | 2 | Creative Commons | 공통 보정으로 가려짐 |
| `specials/mountaineering-3d.html:117` | 1 | 영상(주소가 있을 때만) | 공통 보정으로 가려짐 |
| `specials/stardust-3d.html:113` | 1 | 영상(주소가 있을 때만) | 공통 보정으로 가려짐 |
| `assets/core-v3.js:17243`, `assets/map-ux.js:187`, `assets/map-ux-v2.js:692` | 3 | 오류 신고 창(`window.open`) | 없음. 신고 주소가 비어 있어 지금은 열리지 않는다 |

- **공통 보정:** `assets/shell/usn-head.js:86`이 링크를 누르는 순간 `noopener`와 `noreferrer`를 더한다. 이 동작은 코드로 확인했다.
- **영향:** 빠져도 방문한 쪽의 주소가 바깥 사이트에 전해지는 정도다.
- **권장:** `assets/films/usn-films.js:222`를 먼저 고치고, 나머지는 그 파일을 고칠 일이 있을 때 `rel="noopener noreferrer"`로 맞춘다.

## 5. (4) 외부 CDN·스크립트 무결성

**외부 CDN에서 받는 라이브러리, CSS, 글꼴은 0건이다.** three.js와 글꼴을 모두 저장소 안에 둔다. 바깥에서 받아 실행하는 스크립트는 방문 통계 2종뿐이다.

### 🟡 C-01. 방문 통계 스크립트 2종에 무결성 확인(SRI)이 없다

| 스크립트 | 파일:줄 |
|---|---|
| Google Analytics (`googletagmanager.com`) | `assets/shell/usn-shell.js:848`과 HTML 143쪽 |
| Microsoft Clarity (`clarity.ms`) | `assets/shell/usn-shell.js:852`와 HTML 143쪽 |

HTML 143쪽의 줄 번호(앞이 Google, 뒤가 Clarity)

- `404.html:52`·`:53`, `a3-timelines.html:64`·`:65`, `assets/relics/index.html:16`·`:17`, `auto-lab.html:405`·`:406`
- `bible-3d.html:53`·`:54`, `cbt.html:528`·`:529`, `cheomseongdae-3d.html:218`·`:219`, `contact.html:61`·`:62`
- `crusades-3d.html:54`·`:55`, `dabotap-3d.html:218`·`:219`, `firing-dial.html:232`·`:233`, `korea-3d-hub.html:113`·`:114`
- `korea-3d.html:53`·`:54`, `moneypower-3d.html:53`·`:54`, `offline.html:37`·`:38`, `privacy.html:58`·`:59`
- `roman-empire-3d.html:43`·`:44`, `seokgatap-3d.html:223`·`:224`, `terms.html:58`·`:59`, `worldciv-3d.html:52`·`:53`
- `ww1-3d.html:53`·`:54`, `ww2-3d.html:70`·`:71`
- 블로그 121쪽: `blog/index.html:24`·`:25`, 나머지 120쪽은 모두 `:32`·`:33`

- **영향:** 두 회사의 서버가 침해되면 그 코드가 모든 쪽에서 실행된다. 두 스크립트는 제공사가 수시로 바꾸므로 SRI를 붙이면 통계가 멈춘다. 그래서 SRI는 권하지 않는다.
- **권장:** 꼭 필요한 통계만 남긴다. 둘 다 쓴다면 X-03의 CSP에서 허용할 주소를 이 두 곳으로 한정한다. 코드를 143쪽에 복사해 두지 말고 공용 파일 한 곳으로 모으면 끄고 바꾸기가 쉽다.

`assets/usannote-analytics.js:42`에도 Google 스크립트를 부르는 코드가 있으나 측정 ID가 비어 있어 실행되지 않는다.

### 🟡 C-02. 바깥 영상 틀(iframe)에 `sandbox`가 없다

| 파일:줄 | 내용 |
|---|---|
| `index.html:5890` | 영상 틀. `:7836`에서 YouTube, `:7838`에서 bilibili를 연다 |
| `assets/films/usn-films.js:240`~`:243` | 예고편 틀. YouTube를 연다 |

- **영향:** 낮다. 다른 출처라 우리 쪽의 내용을 읽지 못한다. 영상 ID는 저장소 안의 값만 쓴다.
- **권장:** `sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"`를 시험해 보고 재생에 문제가 없으면 붙인다.

### 🟡 C-03. 저장소에 넣어 둔 라이브러리의 출처 기록이 없다

| 파일 | 판 |
|---|---|
| `assets/vendor/three-r170.iife.min.js:1` | three.js r170 |
| `assets/usan-world/vendor/three-r188/` (`three-core.js`, `three.js`, `three-webgpu.js`) | three.js r188 |
| `assets/literary-assets/vendor/three-r188/` (`three-core.js`, `three.js`) | three.js r188 |

- **확인:** `npm audit`에서 three 0.170.0과 0.188.0의 알려진 취약점은 0건이다.
- **영향:** 다시 묶은 파일이라 공식 배포본과 같은지 바로 대조할 수 없다. 이번에도 대조하지 못했다.
- **권장:** 만든 명령과 SHA-256을 목록 파일 하나에 적어 둔다.

### 🟡 C-04. 자동 검사(GitHub Actions)의 외부 도구가 고정되어 있지 않다

| 파일:줄 | 내용 |
|---|---|
| `.github/workflows/usan-qa.yml:49`, `:112` | `actions/checkout@v7` |
| `.github/workflows/usan-qa.yml:76`, `:128`, `:134` | `actions/upload-artifact@v7` |
| `.github/workflows/usan-qa.yml:57`, `:120` | `pillow`, `numpy`의 판 번호 없음 |

- **영향:** 낮다. 손으로 누를 때만 돌고, 저장소 권한은 읽기 전용이며(`contents: read`), 인증 정보를 남기지 않는다(`persist-credentials: false`).
- **권장:** 커밋 해시와 판 번호로 고정한다.

## 6. 권장 순서

1. 🔴 X-01: `cbt.html`의 점수 기록을 숫자로 강제한다.
2. 🟡 X-02: 3D 영상 8편의 `?timeline=`을 없애거나 같은 출처로 제한한다.
3. 🟡 L-01: `assets/films/usn-films.js:222`에 `noreferrer`를 더한다.
4. 🟡 X-03과 C-01: CSP를 단계적으로 넣고 통계 코드를 한 곳으로 모은다.
5. 🟡 X-04, C-02, C-03, C-04: 그 파일을 고칠 일이 있을 때 함께 처리한다.

## 7. 확인하지 못한 것

- `main`이 아닌 브랜치, 지운 브랜치, 이슈와 PR의 글은 비밀값 검사에 넣지 않았다.
- 그림, 소리, PDF 안에 적힌 글자는 비밀값 검사에 넣지 않았다.
- 실제 서버의 응답 헤더(HSTS, `X-Frame-Options` 등)는 보지 않았다. CSP 0건은 HTML의 `<meta>` 기준이다.
- 블로그의 주소값 시험은 121쪽 중 2쪽만 했다.
- 저장값 시험은 주요 키에 표식을 넣어 7쪽을 열어 본 것이다. 모든 단추와 모든 장면을 눌러 보지는 않았다.
- 시험은 로컬 사본의 Chromium에서 바깥 연결을 막고 했다. 실제 사이트와 실제 휴대폰에서는 시험하지 않았다.
- `specials/journey-to-the-west-3d.html`은 3D를 켠 시험이 시간을 넘겨, 3D를 끈 상태로 다시 시험했다.
