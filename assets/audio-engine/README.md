# 환경음 믹서 (`usn-audio-mixer.js`)

해설 밑에 까는 환경음 8종을 브라우저 안에서 합성한다. 음원 파일 0개, 외부 요청 0, 의존성 0.
아직 어느 페이지에도 연결하지 않았다. 확인은 `demo.html`에서 한다.

| 파일 | 하는 일 |
|---|---|
| `usn-audio-mixer.js` | 믹서 본체. 이것 하나만 부르면 된다 |
| `demo.html` | 확인용 페이지(5개국어, `noindex`). `?guard=1`을 붙이면 사이트의 소리 문지기와 함께 돈다 |
| `test/verify.py` | 실측 검사. 음량, 돌발음, 수면 시간, 덕킹, 문지기, 화면 이탈, 화면 |

## 쓰는 법

```html
<script src="/assets/audio-engine/usn-audio-mixer.js?v=1.2"></script>
<script>
var mix = UsnAudioMixer.create();
mix.attach(audio, { cues: episode.audio.cues.ko[장면] });   // 해설 <audio>. cues 는 없어도 된다
button.onclick = function () { mix.play('waves'); };         // 반드시 누른 그 이벤트 안에서 부른다
</script>
```

| 부르기 | 하는 일 |
|---|---|
| `play(이름)` | 하나만 튼다. `waves` 파도, `storm` 폭풍우, `wind` 바람, `desert` 사막 모래바람, `rain` 비, `deepsea` 심해, `space` 우주, `campfire` 밤 모닥불 |
| `mix({ waves: 1, campfire: 0.6 })` | 여러 개를 섞는다. 합친 음량은 하나일 때와 같다 |
| `night(이름, { minutes: 30 })` / `standard()` | 밤의 서재로 / 기본으로 |
| `sleep(분)` | 수면 시간. 앞 2/3는 그대로, 뒤 1/3 동안 -60 dB까지 내려가고 꺼진다. 0이면 취소 |
| `attach(audio, { cues, sleep })` / `cues(audio, 목록)` / `detach(audio)` | 해설을 지켜본다 / 장면이 바뀌면 시각표를 바꾼다 / 그만 본다. `sleep: true`이면 수면 시간에 해설도 함께 줄고 멈춘다 |
| `speech(true)` | `<audio>`가 아닌 해설이 말하는 중임을 직접 알린다 |
| `duckDepth(-10)` `volume(0~1)` `stop()` `hold()` `destroy()` | 덕킹 깊이(-12~-8), 음량, 서서히 끄기, 그 자리에서 멈추기, 없애기 |
| `hiddenMode('night')` / `hiddenMode('pause')` | 화면이 꺼졌을 때 밤의 서재를 잇는다(기본) / 밤의 서재도 멈춘다 |
| `listen(fn)` `state()` `loudness()` | 바뀔 때마다 `fn(종류, 상태)`. 종류는 `start` `stop` `scene` `mode` `sleep` `sleepend` `duck` `hold` `context` |

화면에 적을 이름은 `UsnAudioMixer.NAMES[이름][언어]`에 5개국어로 있다.

## 정해 둔 값

| | 기본 | 밤의 서재 |
|---|---|---|
| 음량(`volume` 1) | -24 LUFS | -24 LUFS |
| 덕킹 깊이 | -10 dB | -8 dB |
| 내려가는 시간 / 돌아오는 시간 | 0.35초 / 3초 | 1.2초 / 6초 |
| 같은 말로 보는 짧은 쉼 | 1.5초 | 2.5초 |
| 로우패스 | 없음 | 1,000 Hz, 24 dB/oct (파도만 2,400 Hz, 12 dB/oct) |
| 불티, 빗방울, 물방울, 천둥, 풀벌레 | 있음 | 만들지 않음 |

- 파도는 잡음에 필터를 거는 대신 물거품 알갱이를 쌓아 만든다. 파도 여덟 번의 시간표 하나에서 부서짐, 쓸려 감, 잦아듦을 함께 움직인다. 층의 비율은 실제 바다 녹음(ESC-50, 재는 데만 씀)의 음색, 출렁임, 알갱이 통계에 맞췄다. 밤에는 부서지지 않고 부풀었다 가라앉기만 한다.
- 해설 `<audio>`의 소리 길은 건드리지 않는다. 말하는 때는 시각표(`cues`) → 소리 크기(`captureStream`, Chrome·Android) → 재생 여부 차례로 되는 것을 쓴다. iPhone에는 `captureStream`이 없으므로 시각표를 넣어야 긴 무음에서 돌아온다.
- 문장 사이의 짧은 쉼에서는 돌아오지 않는다. 문장마다 오르내리면 출렁여 들린다.
- 밤에 튀는 소리는 줄이는 것이 아니라 아예 만들지 않는다.
- 수면 시간은 오디오 시계에 예약한다. 밤의 서재는 화면이 꺼져도 시간이 그대로 흐르고, 소리가 멈추면 남은 시간도 함께 멈춘다.

## 사이트에 붙일 때

- `usannote-audio-guard.js`보다 뒤에 부른다. 문지기가 현장음을 9 dB 낮추므로 그만큼 올려 보낸다. 최대 -18 dBFS 상한은 그대로 걸린다.
- 켜기 단추의 `id`를 `ambSw`, 상태를 `aria-checked`로 두면 돌아온 뒤 한 번에 이어진다. 새 작품은 `window.USANNOTE_WORK`로 알려도 된다.
- 이미 있는 `battle-ambience.js`와 함께 켜지 않는다. 두 소리가 겹치면 상한에 눌린다.

## 화면이 꺼졌을 때 (2027-01-02 사람이 정함)

화면을 벗어나면 소리와 재생을 멈추고 스스로 다시 켜지 않는다(CLAUDE.md 4장). **밤의 서재만 예외**다.

| | 화면이 꺼지거나 다른 앱으로 감 | 다른 쪽으로 떠남 |
|---|---|---|
| 기본 | 멈춤 | 멈춤 |
| 밤의 서재의 환경음, `sleep: true`로 붙인 해설 | 이어짐. 수면 시간이 끝나면 꺼짐 | 멈춤 |
| 이야기, 3D 그리기, 그 밖의 소리 | 멈춤 | 멈춤 |

- `usannote-audio-guard.js` 1.3 이상이 있어야 한다. 믹서가 밤의 서재를 켠 동안만 `USAN_GUARD.keep()`으로 등록한다. 1.2가 남아 있는 쪽에서는 예전처럼 멈춘다.
- 붙이는 쪽에서는 `usannote-audio-guard.js?v=1.3`으로 부른다.
- `window.USANNOTE_WORK.pause`를 쓰는 작품은 `USAN_GUARD.state().leaving && mix.keeps()`일 때 해설을 멈추지 않아야 해설까지 이어진다(`demo.html` 참고).
- iPhone은 iOS 17.5부터 잠긴 화면에서 이어진다고 알려져 있다(`navigator.audioSession.type = 'playback'`). 그보다 옛 기기에서는 멈추고, 다시 누르면 이어진다. 이 설정은 다른 앱의 음악을 멈춘다.

## 음색을 고쳤을 때

```
python3 assets/audio-engine/test/verify.py --calibrate      # 나온 TRIM 줄을 usn-audio-mixer.js 에 붙인다
python3 assets/audio-engine/test/verify.py                  # 전체 검사, 약 10분
```
