# USAN AUDIO ENGINE v1.0

효과음과 배경 음악을 **완성된 소리 파일로만** 재생하는 독립 모듈이다. 브라우저에서 소리를 만들어 내는 코드는 없다. 연결한 작품은 12대 해전(`museum/naval-battles-12-3d.html`) 한 편이다. 소리만 확인하는 곳은 `demo.html`에서 한다.

| 파일 | 하는 일 |
|---|---|
| `manifest.json` | 소리 목록과 확정 수치. 이 한 곳에서만 바꾼다 |
| `usan-audio.js` | 엔진. 이것 하나만 부르면 된다 |
| `demo.html` | 미리보기(5개국어, `noindex`) |
| `test/verify.py` | 스피커로 나가는 신호를 재는 검사. 약 45초 |
| `test/naval.py` | 12대 해전에 연결한 소리를 휴대폰 조건에서 녹음해 재는 검사. 약 5분 |
| `../sfx/` | 원본. 여기 한 곳에만 둔다 |
| `/scripts/build_sfx.py` | 원본을 읽어 목록의 `file` 칸을 채우고 검사한다(규격 A07) |

## 원본 넣기

1. `assets/sfx/<ID>.flac` 또는 `<ID>.wav`로 넣는다. 음량은 손대지 않는다.
2. `manifest.json`의 그 칸 `source`에 출처를 적는다. 실녹음 대기 4칸은 `{"license": "CC0-1.0", "url": "…", "title": "…", "author": "…"}`가 없으면 검사가 막는다.
3. 루프를 바꿨으면 `loopRangeSec`를 지우거나 새 파일에 맞게 다시 적는다.
4. `python3 scripts/build_sfx.py`를 돌리고 함께 커밋한다.

`file`이 `null`인 칸은 요청을 보내지 않으므로 404가 생기지 않는다. 음량 차이는 원본이 아니라 `trimDb`로 맞춘다.

## 지금 들어 있는 원본 (2027-01-02)

확정 17종이 들어 있고, CC0 대기 4칸과 배경 음악 6칸은 비어 있다.

- 받은 파일을 이름만 바꿔 그대로 넣었다. 128 kbps MP3라 무손실이 아니다(`lossless: false`). FLAC으로 바꿔 저장해도 잃은 음질은 돌아오지 않으므로 바꾸지 않았다. 무손실 원본이 생기면 같은 ID의 `.flac`이나 `.wav`로 갈아 끼운다.
- 녹음이 아니라 ElevenLabs로 만든 소리다(`source`).
- 원본의 평균 음량은 −16~−58 LUFS로 제각각이라, `trimDb`로 모두 −20 LUFS(`trimTargetLufs`)에 맞춘다. 원본을 넣거나 바꾸면 `python3 scripts/build_sfx.py --trim`으로 다시 잰다.

## 쓰는 법

```html
<script src="/assets/usannote-audio-guard.js?v=1.2"></script>   <!-- 언제나 먼저 -->
<script src="/assets/usan-audio/usan-audio.js?v=1.3.0"></script>
<script>
USAN_AUDIO.narration(audio);                                     // 해설 <audio>
button.onclick = function () { USAN_AUDIO.play('sea_shore_wave'); };   // 누른 그 이벤트 안에서
</script>
```

| 부르기 | 하는 일 |
|---|---|
| `play(ID, { gainDb, pan, fade, rate, presenceDb })` | 튼다. `rate`는 빠르기(0.5~2)로, 같은 소리가 되풀이될 때 조금씩 다르게 한다. `presenceDb`는 350 Hz 위를 올려, 저음뿐인 소리를 휴대폰 스피커에서도 들리게 한다. 루프는 하나만 돌고, 짧은 소리는 4개까지 겹친다. `.stop()`이 있는 값을 돌려준다 |
| `stop(ID, 초)` `stopAll()` | 서서히 끈다 |
| `bgm(ID)` / `bgm(null)` | 배경 음악을 바꾸거나 끈다(1.5초 겹침) |
| `narration(audio)` | 이 해설이 나오는 동안 낮춘다. 해제하는 함수를 돌려준다 |
| `duck(참·거짓)` | 해설이 없어도 낮춘다. 설명 창을 열 때 쓴다 |
| `settings(상자, { lang })` | `⚙` 패널에 스위치, 슬라이더 둘, 기본값 단추를 넣는다 |
| `enabled(참·거짓)` `volume('sfx'·'bgm', 0~100)` | 켜기·끄기, 음량. 기억한다(`usannote_sfx_v3`) |
| `gain('sfx'·'bgm', 0.1)` | 음량을 배율로 정하거나 읽는다 |
| `status(ID)` | `ready` `empty`(파일 없음) `broken`(받거나 풀지 못함) `unknown` |
| `preload([ID])` `unload(ID)` `playing(ID)` `state()` `on(함수)` | 미리 받기, 비우기, 지금 상태, 바뀔 때 알림 |

주소에 `?sfx=0`을 붙이면 효과음과 배경 음악이 모두 꺼진 채 열리고 소리 파일을 받지 않는다. 저장값은 바꾸지 않는다.

## 정해 둔 값

| | 값 |
|---|---|
| 기본 음량 | 효과음 `defaultGain` 0.2(−14 dB, 2027-01-02 사람이 듣고 확정). 해설보다 20 dB, 해설 중에는 30 dB 작다. 배경 음악 `defaultGainBgm` 0.013 |
| 슬라이더 | 50이 기본, 아래로 24 dB, 위로 배율 0.5까지(`volume.maxGain`), 0은 무음 |
| 덕킹 | −10 dB, 0.4초에 내려가고 3초에 돌아온다 |
| 다이내믹 EQ | 2~4 kHz를 −3~−6 dB. 효과음과 음악이 그 대역에 몰려 있을수록 깊게 판다 |
| 하이패스 | 24 dB/oct, 20~45 Hz 안에서 칸마다. 효과음 45, 배경 음악 30, `science_deep_resonance` 20 |

- 소리 문지기(`usannote-audio-guard.js`)는 WebAudio를 9 dB 낮춘다. 엔진이 그만큼 올려 보내므로 문지기가 있든 없든 정한 음량으로 나간다. 상한 −18 dBFS는 그대로 걸린다.
- 배경 음악은 음원이 아직 없어 처음 값 0.013에 둔다. 음원이 들어오면 귀로 듣고 정한다.
- 루프는 끝부분을 첫머리에 겹쳐 잇는다(`loopCrossfadeSec`). 원본의 앞뒤가 서서히 사라지면 `loopRangeSec`의 구간만 되풀이한다. 원본은 그대로이고 메모리의 사본에만 한다. 박자가 있는 말발굽과 행군은 0.02초다.

## 작품에 연결할 때

- `sw.js`의 `MEDIA`에 `flac`이 없다. FLAC을 쓰면 먼저 더하고 `VERSION`을 올린다(소리는 저장하지 않는다는 P01).
- `⚙` 옵션 줄은 `assets/shell/usn-shell.js`의 `rowsInit`에서 `USAN_AUDIO.settings()`를 부른다.
- 아래의 합성음과 함께 켜지 않는다.

## 걷어 낼 합성음

새 원본이 들어온 뒤 작품마다 바꿔 끼우고 지운다. 먼저 지우면 그 작품의 현장음이 사라진다.

| 파일 | 쓰는 곳 |
|---|---|
| `assets/battle-ambience/battle-ambience.js`, `assets/core-v3.js` 안의 같은 부분 | 지도 |
| `museum/earth-time-machine-3d.html` | 그 작품 |
| `specials/20000-leagues-3d.html`, `divine-comedy-3d.html`, `journey-to-the-west-3d.html`, `chibi-battle-3d.html` | 그 작품 |
