/* 우산노트 지도 화면 v2 제안 (map-ux-v2-proposal.css 와 한 쌍)
   ─────────────────────────────────────────────────────────────
   구조
     1 상태 기계   reduce(state, event) 하나가 화면 상태를 정한다. 순수 함수라 화면 없이도 시험할 수 있다.
     2 render()    상태를 <html data-uv-*> 에 쓰는 유일한 곳.
     3 엔진 연결   지도·장면·음성·단어집·번역·3D는 지도 파일 안의 기존 코드(window.ROME 등)를 그대로 쓴다.
     4 부품        카메라 · 손짓 · 게이지 · 창 · 자막 · 인용 · 설정판 · 안내 · 멍때리기
   지키는 것
     세로 일반 화면에서는 절대 숨기지 않는다. 숨김 타이머는 앱 전체에 하나뿐이다.
     MutationObserver는 엔진의 변화를 듣는 데만 쓰고, 화면 상태를 되돌리는 데 쓰지 않는다.
   시험: window.USAN_UX2.reduce, .state(), .settings() */
(function(){
'use strict';
var doc = document, root = doc.documentElement, W = window;
/* 오류 제보 주소. 여기 한 줄만 채우면 연결된다 */
W.USANNOTE_REPORT_URL = typeof W.USANNOTE_REPORT_URL === 'string' ? W.USANNOTE_REPORT_URL : '';

/* 화면 글: 한국어 · 영어 · 일본어 · 번체 · 간체 */
var TX = {
  home: ["우산노트 홈", "Usan Note home", "Usan Note ホーム", "Usan Note 首頁", "Usan Note 首页"],
  brand: ["우산노트", "Usan Note", "Usan Note", "Usan Note", "Usan Note"],
  language: ["언어", "Language", "言語", "語言", "语言"],
  settings: ["설정", "Settings", "設定", "設定", "设置"],
  rotate: ["가로로 돌리기", "Rotate", "横向きにする", "旋轉畫面", "旋转画面"],
  exit: ["전체화면 나가기", "Exit full screen", "全画面を終了", "離開全螢幕", "退出全屏"],
  full: ["전체화면", "Full screen", "全画面", "全螢幕", "全屏"],
  zoom: ["지도 확대", "Map zoom", "地図の拡大", "地圖縮放", "地图缩放"],
  zoomIn: ["확대", "Zoom in", "拡大", "放大", "放大"],
  zoomOut: ["축소", "Zoom out", "縮小", "縮小", "缩小"],
  zoomReset: ["원래 크기로", "Reset zoom", "元の大きさに戻す", "恢復原始大小", "恢复原始大小"],
  to3d: ["지구본으로 보기", "View as globe", "地球儀で見る", "以地球儀檢視", "以地球仪查看"],
  to2d: ["평면 지도로 보기", "View as flat map", "平面地図で見る", "以平面地圖檢視", "以平面地图查看"],
  no3d: ["이 기기에서는 지구본을 열 수 없어요", "The globe is not available on this device", "この端末では地球儀を開けません", "此裝置無法開啟地球儀", "此设备无法打开地球仪"],
  report: ["오류 제보", "Report an error", "誤りを知らせる", "回報錯誤", "报告错误"],
  reportSoon: ["제보 창구를 준비하고 있어요", "The report form is coming soon", "受付窓口を準備しています", "回報管道準備中", "反馈渠道准备中"],
  ad: ["광고", "Advertisement", "広告", "廣告", "广告"],
  dock: ["재생과 장면", "Playback and scenes", "再生と場面", "播放與場景", "播放与场景"],
  w_tl: ["연표", "Timeline", "年表", "年表", "年表"],
  w_voc: ["단어집", "Glossary", "用語集", "詞彙", "词汇"],
  w_lg: ["범례", "Legend", "凡例", "圖例", "图例"],
  w_cap: ["자막", "Captions", "字幕", "字幕", "字幕"],
  scenes: ["장면 고르기", "Choose a scene", "場面を選ぶ", "選擇場景", "选择场景"],
  scene: ["장면", "Scene", "場面", "場景", "场景"],
  gauge: ["연도 위치", "Position in time", "年代の位置", "年代位置", "年代位置"],
  fold: ["접기", "Collapse", "たたむ", "收合", "收起"],
  foldMore: ["더 접기", "Collapse more", "さらにたたむ", "再收合", "再收起"],
  unfold: ["펼치기", "Expand", "開く", "展開", "展开"],
  sound: ["소리", "Sound", "音声", "聲音", "声音"],
  rate: ["재생 속도", "Speed", "再生速度", "播放速度", "播放速度"],
  prev: ["이전 장면", "Previous scene", "前の場面", "上一場景", "上一场景"],
  next: ["다음 장면", "Next scene", "次の場面", "下一場景", "下一场景"],
  play: ["재생", "Play", "再生", "播放", "播放"],
  pause: ["일시정지", "Pause", "一時停止", "暫停", "暂停"],
  muted: ["소리가 꺼져 있어요", "Sound is off", "音声がオフです", "聲音已關閉", "声音已关闭"],
  unmute: ["켜기", "Turn on", "オンにする", "開啟", "打开"],
  noAudio: ["이 장면의 음성은 준비 중이에요", "Audio for this scene is not ready yet", "この場面の音声は準備中です", "本場景語音準備中", "本场景语音准备中"],
  close: ["닫기", "Close", "閉じる", "關閉", "关闭"],
  winMin: ["옆으로 접어 두기", "Tuck to the side", "端にしまう", "收到側邊", "收到侧边"],
  winClose: ["끄기", "Turn off", "オフにする", "關閉", "关闭"],
  quotePin: ["고정", "Keep on screen", "固定", "固定", "固定"],
  quoteOk: ["읽음", "Done reading", "読みました", "已讀", "已读"],
  capPlay: ["재생할 때 자막이 나와요", "Captions show during playback", "再生中に字幕が出ます", "播放時顯示字幕", "播放时显示字幕"],
  capOff: ["자막을 껐어요", "Captions are off", "字幕をオフにしました", "已關閉字幕", "已关闭字幕"],
  g_view: ["보기", "Display", "表示", "顯示", "显示"],
  g_sound: ["소리", "Sound", "音声", "聲音", "声音"],
  g_lang: ["언어와 자막", "Language and captions", "言語と字幕", "語言與字幕", "语言与字幕"],
  g_motion: ["움직임", "Motion", "動き", "動態", "动态"],
  g_win: ["창", "Panels", "パネル", "面板", "面板"],
  g_help: ["도움", "Help", "ヘルプ", "說明", "帮助"],
  s_fs: ["글자 크기", "Text size", "文字の大きさ", "文字大小", "文字大小"],
  s_alpha: ["창 진하기", "Panel opacity", "パネルの濃さ", "面板濃度", "面板浓度"],
  s_hide: ["전체화면에서 자동 숨김", "Auto-hide in full screen", "全画面での自動非表示", "全螢幕自動隱藏", "全屏自动隐藏"],
  s_dim: ["지도", "Map", "地図", "地圖", "地图"],
  s_zoom: ["확대 눈금", "Zoom slider", "拡大スライダー", "縮放滑桿", "缩放滑杆"],
  s_order: ["세로 화면 순서", "Order in portrait", "縦画面の順序", "直向順序", "竖屏顺序"],
  s_hand: ["주로 쓰는 손", "Main hand", "よく使う手", "慣用手", "惯用手"],
  s_vol: ["음량", "Volume", "音量", "音量", "音量"],
  s_cap: ["자막", "Captions", "字幕", "字幕", "字幕"],
  s_cap2: ["함께 볼 자막", "Second captions", "もう一つの字幕", "第二字幕", "第二字幕"],
  s_motion: ["화면 움직임", "Animation", "画面の動き", "畫面動態", "画面动态"],
  s_rain: ["머리글의 0·1 비", "0·1 rain in the header", "見出しの0·1の雨", "標題列的 0·1 雨", "标题栏的 0·1 雨"],
  s_lock: ["창 위치 잠그기", "Lock panel positions", "パネル位置を固定", "鎖定面板位置", "锁定面板位置"],
  winReset: ["창 위치 되돌리기", "Reset panel positions", "パネル位置を戻す", "重設面板位置", "重置面板位置"],
  winResetDone: ["창을 처음 자리로 돌려놨어요", "Panels are back in place", "パネルを元の位置に戻しました", "面板已回到原位", "面板已回到原位"],
  off: ["끄기", "Off", "オフ", "關", "关"],
  sec3: ["3초", "3 s", "3秒", "3 秒", "3 秒"],
  sec5: ["5초", "5 s", "5秒", "5 秒", "5 秒"],
  sec10: ["10초", "10 s", "10秒", "10 秒", "10 秒"],
  z_auto: ["쓸 때만", "When used", "使う時だけ", "使用時", "使用时"],
  z_on: ["항상", "Always", "常に", "永遠", "始终"],
  o_map: ["지도 먼저", "Map first", "地図が先", "地圖在前", "地图在前"],
  o_text: ["글 먼저", "Text first", "文が先", "文字在前", "文字在前"],
  left: ["왼손", "Left", "左手", "左手", "左手"],
  right: ["오른손", "Right", "右手", "右手", "右手"],
  c_play: ["재생할 때", "In playback", "再生中", "播放時", "播放时"],
  c_on: ["항상", "Always", "常に", "永遠", "始终"],
  m_soft: ["은은하게", "Gentle", "控えめ", "柔和", "柔和"],
  m_full: ["기본", "Full", "標準", "標準", "标准"],
  none: ["없음", "None", "なし", "無", "无"],
  rest: ["멍때리기", "Ambient", "ぼんやり", "發呆", "发呆"],
  restStart: ["멍때리기 시작", "Start ambient mode", "ぼんやりをはじめる", "開始發呆", "开始发呆"],
  r_amt: ["비의 양", "Amount of rain", "雨の量", "雨量", "雨量"],
  r_spd: ["빗줄기 속도", "Rain speed", "雨の速さ", "雨速", "雨速"],
  r_col: ["비의 색", "Rain color", "雨の色", "雨的顏色", "雨的颜色"],
  r_gold: ["노랑", "Yellow", "黄色", "黃色", "黄色"],
  r_rich: ["여러 색", "Mixed", "いろいろ", "多彩", "多彩"],
  r_umb: ["우산 크기", "Umbrella size", "傘の大きさ", "雨傘大小", "雨伞大小"],
  r_clock: ["시계", "Clock", "時計", "時鐘", "时钟"],
  k_hand: ["바늘", "Hands", "針", "指針", "指针"],
  k_num: ["숫자", "Digits", "数字", "數字", "数字"],
  k_both: ["둘 다", "Both", "両方", "兩者", "两者"],
  r_awake: ["화면 켜 두기", "Keep screen on", "画面をつけたまま", "保持螢幕開啟", "保持屏幕开启"],
  png: ["잠금화면 그림으로 저장", "Save as lock screen", "ロック画面用に保存", "存成鎖定畫面", "存为锁屏图片"],
  pngDone: ["1080×2340 그림을 저장했어요", "Saved a 1080×2340 image", "1080×2340の画像を保存しました", "已儲存 1080×2340 圖片", "已保存 1080×2340 图片"],
  defaults: ["모두 기본값으로", "Restore all defaults", "すべて初期設定に戻す", "全部恢復預設", "全部恢复默认"],
  defaultsDone: ["기본값으로 돌렸어요", "Defaults restored", "初期設定に戻しました", "已恢復預設", "已恢复默认"],
  undo: ["되돌리기", "Undo", "元に戻す", "復原", "撤销"],
  guide: ["사용 안내 보기", "Show the guide", "使い方を見る", "查看使用說明", "查看使用说明"],
  skip: ["건너뛰기", "Skip", "スキップ", "略過", "跳过"],
  nextStep: ["다음", "Next", "次へ", "下一步", "下一步"],
  done: ["시작하기", "Start", "はじめる", "開始", "开始"],
  gd1: ["두 손가락으로 벌리거나 두 번 두드리면 지도가 커져요. 번호를 누르면 그곳의 이야기가 나와요.", "Pinch or double-tap to zoom. Tap a number to read about that place.", "2本指で広げるか、2回タップすると拡大します。番号を押すとその場所の話が出ます。", "雙指展開或點兩下可放大。點選編號可閱讀該地的故事。", "双指展开或双击可放大。点击编号可阅读该地的故事。"],
  gd2: ["네 가지 색이 네 시대예요. 누르거나 끌면 그 연도로 가요.", "The four colors are four eras. Tap or drag to move to that year.", "4つの色が4つの時代です。押すか、なぞるとその年へ移動します。", "四種顏色代表四個時代。點選或拖曳即可前往該年代。", "四种颜色代表四个时代。点击或拖动即可前往该年代。"],
  gd3: ["재생을 누르면 장면이 이어지며 음성이 나와요. 멈추면 그 자리에서 다시 시작해요.", "Press play to hear the scenes in order. Pause, and it resumes from the same spot.", "再生を押すと場面が順に流れ、音声が出ます。止めた所から再開します。", "按下播放會依序播放場景與語音，暫停後會從原處繼續。", "按下播放会依次播放场景与语音，暂停后会从原处继续。"],
  gd4: ["소리는 처음에 꺼져 있어요. 한 번 켜 두면 다른 지도에서도 켜져 있어요.", "Sound starts off. Turn it on once and it stays on for every map.", "最初は音が出ません。一度オンにすると、ほかの地図でもオンのままです。", "聲音預設關閉。開啟一次後，其他地圖也會保持開啟。", "声音默认关闭。打开一次后，其他地图也会保持打开。"],
  gd5: ["아래 막대는 두 번까지 접혀요. 다 펼치면 연표, 단어집, 범례, 자막이 있어요.", "The bar folds twice. Fully open, it has the timeline, glossary, legend, and captions.", "下のバーは2段階でたためます。全部開くと年表・用語集・凡例・字幕があります。", "下方控制列可收合兩次。完全展開後有年表、詞彙、圖例與字幕。", "下方控制栏可收起两次。完全展开后有年表、词汇、图例与字幕。"],
  gd6: ["글자 크기, 소리, 자막, 멍때리기는 모두 여기에 있어요.", "Text size, sound, captions, and ambient mode are all in here.", "文字の大きさ、音声、字幕、ぼんやりモードはすべてここにあります。", "文字大小、聲音、字幕與發呆模式都在這裡。", "文字大小、声音、字幕与发呆模式都在这里。"]
};
/* 아이콘: 24칸 격자 · 선 1.6 · 둥근 끝선 (icons-v2.svg 와 같은 원본) */
var ICON = {
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  gear: '<path d="M4 7.5h8.2M17 7.5h3M4 16.5h3M11.8 16.5H20"/><circle cx="14.6" cy="7.5" r="2.4"/><circle cx="9.4" cy="16.5" r="2.4"/>',
  lang: '<circle cx="12" cy="12" r="8.5"/><path d="M3.7 12h16.6M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5z"/>',
  play: '<path d="M8 5.4v13.2c0 .6.7 1 1.2.7l10-6.6c.5-.3.5-1 0-1.3l-10-6.7c-.5-.3-1.2.1-1.2.7z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  prev: '<path d="M17.5 6.2v11.6L9 12zM6.5 6v12"/>',
  next: '<path d="M6.5 6.2v11.6L15 12zM17.5 6v12"/>',
  sound: '<path d="M4 9.7v4.6h3.2L12 18.5v-13L7.2 9.7z"/><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  mute: '<path d="M4 9.7v4.6h3.2L12 18.5v-13L7.2 9.7z"/><path d="m15.7 9.7 4.6 4.6M20.3 9.7l-4.6 4.6"/>',
  expand: '<path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5V9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
  shrink: '<path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20"/>',
  rotate: '<rect x="4" y="9.5" width="16" height="10" rx="1.8"/><path d="M9 5.5c2-1.6 4.7-1.7 6.9-.2M16.3 2.9v2.7h-2.7"/>',
  down: '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
  up: '<path d="M5.5 15 12 8.5l6.5 6.5"/>',
  timeline: '<path d="M7 3.5v1.3M7 9.2v.6M7 14.2v.6M7 19.2v1.3M11.5 7H20M11.5 12H17M11.5 17h7"/><circle cx="7" cy="7" r="1.6"/><circle cx="7" cy="12" r="1.6"/><circle cx="7" cy="17" r="1.6"/>',
  book: '<path d="M12 6.8C10.2 5.3 7.7 4.7 4 4.8v13c3.7-.1 6.2.5 8 2 1.8-1.5 4.3-2.1 8-2v-13c-3.7-.1-6.2.5-8 2zM12 6.8v13"/>',
  legend: '<rect x="4" y="5" width="4.5" height="4.5" rx="1"/><rect x="4" y="14.5" width="4.5" height="4.5" rx="1"/><path d="M12.5 7.2H20M12.5 16.8H20"/>',
  caption: '<rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M7 14.8h5M15 14.8h2M7 11.3h2M12 11.3h5"/>',
  globe: '<circle cx="12" cy="12" r="6"/><path d="M5.6 16C3.7 18 3 19.6 3.7 20.3c1.2 1.2 6-1.5 10.7-6.2S21.8 4.9 20.6 3.7c-.7-.7-2.3 0-4.3 1.9"/>',
  flat: '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2zM9 4.5v13M15 6.5v13"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  minus: '<path d="M5.5 12h13"/>',
  reset: '<path d="M4.8 10.2A7.6 7.6 0 1 1 4.4 13M4.5 5.5v4.9h4.9"/>',
  pin: '<path d="M9 4h6M10 4v5.2L6.8 13h10.4L14 9.2V4M12 13v7"/>',
  check: '<path d="m5 12.7 4.7 4.7L19 7.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  grip: '<path d="M5.5 9.5h13M5.5 14.5h13"/>',
  report: '<path d="M20 14.5a2 2 0 0 1-2 2H8l-4 3.7V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2zM12 7.4v3.5"/><path d="M12 13.7v.01"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.5 2.1c-.8.4-1.2.9-1.2 1.8M12 16.5v.01"/>',
  rest: '<path d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8 8 0 1 0 9.8 9.8z"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  hand: '<path d="M8.5 12.5V6.3a1.5 1.5 0 0 1 3 0V11m0-1V4.9a1.5 1.5 0 0 1 3 0V11m0-3.7a1.5 1.5 0 0 1 3 0v6.5c0 3.6-2.2 6.2-5.6 6.2-2.6 0-4-1.1-5.3-3.3l-2.1-3.7a1.45 1.45 0 0 1 2.5-1.5l1.5 2"/>',
  save: '<path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/>',
  search: '<circle cx="10.7" cy="10.7" r="6.2"/><path d="m15.3 15.3 4.7 4.7"/>',
  star: '<path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
  edit: '<path d="M4.5 19.5l.9-3.9L16 5a1.7 1.7 0 0 1 2.4 0l.6.6a1.7 1.7 0 0 1 0 2.4L8.4 18.6zM14 7l3 3"/>',
  text: '<path d="M4 18 8.7 6.5 13.4 18M5.6 14.2h6.2M15 18l2.7-6.5L20.4 18M15.9 16h3.6"/>',
  fade: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M15 5v14M18 7v10"/>',
  timer: '<circle cx="12" cy="13.3" r="7.2"/><path d="M12 13.3V9.2M9.5 3.5h5"/>',
  motion: '<path d="M3.5 9c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0M3.5 15.5c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0"/>',
  rain: '<path d="M7 4v4M12 6v5M17 4v4M9.5 13v3M14.5 14v3M12 18.5v1.5"/>',
  layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5zM3.5 13.5 12 18l8.5-4.5"/>',
  open: '<path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/>',
  umbrella: '<path d="M3.5 13C3.5 8 7.3 4.5 12 4.5S20.5 8 20.5 13c-1.9-1.5-3.8-1.5-5.7 0-1.9-1.5-3.7-1.5-5.6 0-1.9-1.5-3.8-1.5-5.7 0zM12 3v1.5M12 12v6.5a2.2 2.2 0 0 1-4.4 0"/>'
};
/* 시대 구분 자료 (map-ux.js 의 USAN_ERA_DATA 그대로) */
var ERA = {
  "roman-empire-map": {"start":"BC 509","end":"AD 476","segs":[{"w":26,"r":"BC 509–27","t":{"ko":"공화정 출발 · 포에니 전쟁 · 카이사르","en":"Republic begins · Punic Wars · Caesar","ja":"共和政の始まり・ポエニ戦争・カエサル","zh-TW":"共和國起步・布匿戰爭・凱撒","zh-CN":"共和国起步・布匿战争・凯撒"}},{"w":24,"r":"BC 27–AD 116","t":{"ko":"아우구스투스 · 트라야누스 최대 판도","en":"Augustus · Trajan’s peak","ja":"アウグストゥス・トラヤヌス最盛期","zh-TW":"奧古斯都・圖拉真最大版圖","zh-CN":"奥古斯都・图拉真最大版图"}},{"w":22,"r":"AD 235–330","t":{"ko":"3세기 위기 · 콘스탄티누스","en":"3rd-century crisis · Constantine","ja":"3世紀の危機・コンスタンティヌス","zh-TW":"三世紀危機・君士坦丁","zh-CN":"三世纪危机・君士坦丁"}},{"w":28,"r":"AD 395–476","t":{"ko":"동서 분열 · 서로마 멸망(476)","en":"East–West split · Fall of the West (476)","ja":"東西分裂・西ローマ滅亡(476)","zh-TW":"東西分裂・西羅馬滅亡(476)","zh-CN":"东西分裂・西罗马灭亡(476)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},
  "world-civ-map": {"start":"BC 3500","end":"BC 1200","segs":[{"w":26,"r":"BC 3500–3000","t":{"ko":"메소포타미아 — 수메르 · 쐐기문자","en":"Mesopotamia — Sumer · cuneiform","ja":"メソポタミア — シュメール・楔形文字","zh-TW":"美索不達米亞 — 蘇美・楔形文字","zh-CN":"美索不达米亚 — 苏美尔・楔形文字"}},{"w":24,"r":"BC 2600–2000","t":{"ko":"이집트 피라미드 · 인더스 계획도시","en":"Egypt’s pyramids · Indus planned cities","ja":"エジプトのピラミッド・インダス計画都市","zh-TW":"埃及金字塔・印度河計畫城市","zh-CN":"埃及金字塔・印度河规划城市"}},{"w":24,"r":"BC 1900–1500","t":{"ko":"함무라비 법전 · 은(상) 청동기","en":"Hammurabi’s code · Shang bronzes","ja":"ハンムラビ法典・殷（商）の青銅器","zh-TW":"漢摩拉比法典・商代青銅器","zh-CN":"汉谟拉比法典・商代青铜器"}},{"w":26,"r":"BC 1400–1200","t":{"ko":"갑골문 · 철기 전파","en":"Oracle bones · iron spreads","ja":"甲骨文字・鉄器の伝播","zh-TW":"甲骨文・鐵器傳播","zh-CN":"甲骨文・铁器传播"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},
  "history-map": {"start":{"ko":"전승 BC 2333","en":"trad. 2333 BC","ja":"伝承 BC 2333","zh-TW":"傳說 西元前2333","zh-CN":"传说 公元前2333"},"end":"1953","segs":[{"w":30,"r":"BC 2333–676","t":{"ko":"고조선 · 삼국시대 · 신라 통일(676)","en":"Gojoseon · Three Kingdoms · Silla unifies (676)","ja":"古朝鮮・三国時代・新羅統一(676)","zh-TW":"古朝鮮・三國時代・新羅統一(676)","zh-CN":"古朝鲜・三国时代・新罗统一(676)"}},{"w":24,"r":"676–1392","t":{"ko":"남북국 · 고려 — 귀주대첩(1019)","en":"North–South States · Goryeo — Gwiju (1019)","ja":"南北国・高麗 — 亀州大捷(1019)","zh-TW":"南北國・高麗 — 龜州大捷(1019)","zh-CN":"南北国・高丽 — 龟州大捷(1019)"}},{"w":24,"r":"1392–1910","t":{"ko":"조선 — 임진왜란(1592~98) · 한글","en":"Joseon — Imjin War (1592–98) · Hangul","ja":"朝鮮 — 壬辰倭乱(1592〜98)・ハングル","zh-TW":"朝鮮 — 壬辰倭亂(1592～98)・訓民正音","zh-CN":"朝鲜 — 壬辰倭乱(1592～98)・训民正音"}},{"w":22,"r":"1910–1953","t":{"ko":"봉오동·청산리(1920) · 광복 · 정전(1953)","en":"Bongo-dong & Cheongsan-ri (1920) · Liberation · Armistice (1953)","ja":"鳳梧洞・青山里(1920)・光復・休戦(1953)","zh-TW":"鳳梧洞・青山里(1920)・光復・停戰(1953)","zh-CN":"凤梧洞・青山里(1920)・光复・停战(1953)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},
  "bible-map": {"start":"BC 2000","end":"AD 60","segs":[{"w":26,"r":"BC 2000–930","t":{"ko":"아브라함 · 출애굽 · 다윗 통일 왕국","en":"Abraham · Exodus · David’s united kingdom","ja":"アブラハム・出エジプト・ダビデ統一王国","zh-TW":"亞伯拉罕・出埃及・大衛統一王國","zh-CN":"亚伯拉罕・出埃及・大卫统一王国"}},{"w":22,"r":"BC 930–586","t":{"ko":"남북 분열 · 바빌론 유수(586)","en":"Kingdom divides · Babylonian exile (586 BC)","ja":"南北分裂・バビロン捕囚(BC 586)","zh-TW":"南北分裂・巴比倫被擄(BC 586)","zh-CN":"南北分裂・巴比伦被掳(BC 586)"}},{"w":26,"r":"BC 586–AD 30","t":{"ko":"예루살렘 귀환 · 예수님 생애","en":"Return to Jerusalem · life of Jesus","ja":"エルサレム帰還・イエスの生涯","zh-TW":"歸回耶路撒冷・耶穌生平","zh-CN":"归回耶路撒冷・耶稣生平"}},{"w":26,"r":"AD 30–60","t":{"ko":"바울 선교 · 로마 압송(60)","en":"Paul’s journeys · voyage to Rome (AD 60)","ja":"パウロの伝道・ローマ護送(AD 60)","zh-TW":"保羅宣教・押送羅馬(AD 60)","zh-CN":"保罗宣教・押送罗马(AD 60)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},
  "crusades-map": {"start":"1095","end":"1291","segs":[{"w":20,"r":"1095–1099","t":{"ko":"클레르몽 · 1차 예루살렘 입성(1099)","en":"Clermont · First Crusade takes Jerusalem (1099)","ja":"クレルモン・第1回十字軍エルサレム入城(1099)","zh-TW":"克萊蒙・第一次十字軍入耶路撒冷(1099)","zh-CN":"克莱蒙・第一次十字军入耶路撒冷(1099)"}},{"w":26,"r":"1147–1187","t":{"ko":"2차 십자군 · 하틴 전투(1187) 살라딘 승리","en":"Second Crusade · Hattin (1187), Saladin wins","ja":"第2回十字軍・ハッティン(1187)サラディン勝利","zh-TW":"第二次十字軍・哈丁戰役(1187)薩拉丁勝","zh-CN":"第二次十字军・哈丁战役(1187)萨拉丁胜"}},{"w":22,"r":"1189–1204","t":{"ko":"3차 십자군 · 1192 휴전 · 콘스탄티노폴리스(1204)","en":"Third Crusade · truce 1192 · Constantinople (1204)","ja":"第3回十字軍・1192休戦・コンスタンティノープル(1204)","zh-TW":"第三次十字軍・1192休戰・君士坦丁堡(1204)","zh-CN":"第三次十字军・1192休战・君士坦丁堡(1204)"}},{"w":32,"r":"1217–1291","t":{"ko":"5~8차 · 아크레 함락(1291)","en":"5th–8th · Fall of Acre (1291)","ja":"第5〜8回・アッコー陥落(1291)","zh-TW":"第五～八次・阿卡陷落(1291)","zh-CN":"第五～八次・阿卡陷落(1291)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}},
  "exploration-map": {"start":"1453","end":{"ko":"17세기","en":"17th c.","ja":"17世紀","zh-TW":"17世紀","zh-CN":"17世纪"},"segs":[{"w":20,"r":"1453–1492","t":{"ko":"콘스탄티노폴리스 함락 · 콜럼버스(1492)","en":"Fall of Constantinople · Columbus (1492)","ja":"コンスタンティノープル陥落・コロンブス(1492)","zh-TW":"君士坦丁堡陷落・哥倫布(1492)","zh-CN":"君士坦丁堡陷落・哥伦布(1492)"}},{"w":24,"r":"1494–1522","t":{"ko":"토르데시야스 · 다 가마(1498) · 세계 일주(1522)","en":"Tordesillas · Da Gama (1498) · circumnavigation (1522)","ja":"トルデシリャス・ダ・ガマ(1498)・世界一周(1522)","zh-TW":"托德西利亞斯・達伽馬(1498)・環球航行(1522)","zh-CN":"托德西利亚斯・达伽马(1498)・环球航行(1522)"}},{"w":28,"r":"1521–1545","t":{"ko":"아즈텍·잉카 정복 · 포토시 은광(1545)","en":"Aztec & Inca conquests · Potosí silver (1545)","ja":"アステカ・インカ征服・ポトシ銀山(1545)","zh-TW":"阿茲特克・印加征服・波托西銀礦(1545)","zh-CN":"阿兹特克・印加征服・波托西银矿(1545)"}},{"w":28,"r":{"ko":"1545–17C","en":"1545–17C","ja":"1545–17世紀","zh-TW":"1545–17世紀","zh-CN":"1545–17世纪"},"t":{"ko":"은의 흐름 · 콜럼버스 교환","en":"Silver flow · Columbian Exchange","ja":"銀の流れ・コロンブス交換","zh-TW":"白銀流向・哥倫布大交換","zh-CN":"白银流向・哥伦布大交换"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},
  "ww1-map": {"start":"1914.06","end":"1918.11","segs":[{"w":18,"r":"14.06–14.09","t":{"ko":"사라예보 · 슐리펜 · 마른강","en":"Sarajevo · Schlieffen · the Marne","ja":"サラエボ・シュリーフェン・マルヌ","zh-TW":"塞拉耶佛・施里芬・馬恩河","zh-CN":"塞拉耶佛・施里芬・马恩河"}},{"w":30,"r":"14.10–16.12","t":{"ko":"갈리폴리 · 베르됭 · 솜","en":"Gallipoli · Verdun · the Somme","ja":"ガリポリ・ヴェルダン・ソンム","zh-TW":"加里波利・凡爾登・索姆","zh-CN":"加里波利・凡尔登・索姆"}},{"w":24,"r":"17.01–17.12","t":{"ko":"유틀란트 · 러시아 혁명 · 미국 참전","en":"Jutland · Russian Revolution · US entry","ja":"ユトランド・ロシア革命・アメリカ参戦","zh-TW":"日德蘭・俄國革命・美國參戰","zh-CN":"日德兰・俄国革命・美国参战"}},{"w":28,"r":"18.01–18.11","t":{"ko":"100일 공세 · 콩피에뉴(11)","en":"Hundred Days · Compiègne (Nov)","ja":"100日攻勢・コンピエーニュ(11)","zh-TW":"百日攻勢・貢比涅(11)","zh-CN":"百日攻势・贡比涅(11)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}},
  "ww2-map": {"start":"1939.09","end":"1945.08","segs":[{"w":20,"r":"39.09–40.07","t":{"ko":"폴란드 침공 · 됭케르크 · 영국 항공전","en":"Invasion of Poland · Dunkirk · Battle of Britain","ja":"ポーランド侵攻・ダンケルク・バトル・オブ・ブリテン","zh-TW":"波蘭入侵・敦克爾克・不列顛空戰","zh-CN":"波兰入侵・敦克尔克・不列颠空战"}},{"w":22,"r":"41.06–42.06","t":{"ko":"바르바로사 · 진주만 · 미드웨이","en":"Barbarossa · Pearl Harbor · Midway","ja":"バルバロッサ・真珠湾・ミッドウェー","zh-TW":"巴巴羅薩・珍珠港・中途島","zh-CN":"巴巴罗萨・珍珠港・中途岛"}},{"w":28,"r":"42.07–44.06","t":{"ko":"스탈린그라드 · 노르망디 상륙","en":"Stalingrad · Normandy landings","ja":"スターリングラード・ノルマンディー上陸","zh-TW":"史達林格勒・諾曼第登陸","zh-CN":"史达林格勒・诺曼第登陆"}},{"w":30,"r":"45.02–45.08","t":{"ko":"얄타 · 독일 항복(05) · 원폭·광복(08)","en":"Yalta · German surrender (05) · atomic bombs & liberation (08)","ja":"ヤルタ・ドイツ降伏(05)・原爆・光復(08)","zh-TW":"雅爾達・德國投降(05)・原爆・光復(08)","zh-CN":"雅尔达・德国投降(05)・原爆・光复(08)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}}
};
var COLORS = ['#E06D53', '#D9A043', '#4E90C8', '#5BAE7F'];

/* ───────────── 1. 상태 기계 ─────────────
   page 에서는 ui 가 언제나 on. off 는 theater + 시간 초과 + 붙잡는 이유 없음일 때만 생긴다. */
var INIT = { view: 'page', ui: 'on', fold: 1, rot: 0, sheet: 'none', holds: {}, hide: 3000 };
function reduce(s, ev){
  var n = {}, k; for (k in s) n[k] = s[k];
  var fx = [];
  switch (ev.type){
    case 'ENTER':  n.view = 'theater'; n.ui = 'on'; n.rot = ev.rot || 0; n.sheet = 'none'; break;
    case 'EXIT':   n.view = 'page'; n.ui = 'on'; n.rot = 0; n.sheet = 'none'; break;
    case 'ROT':    if (n.view === 'theater'){ n.rot = ev.rot; n.ui = 'on'; } break;
    case 'FOLD':   n.fold = Math.max(0, Math.min(2, ev.to)); n.ui = 'on'; break;
    case 'SHEET':  n.sheet = ev.to; n.ui = 'on'; break;
    case 'HIDE_MS':n.hide = ev.ms; break;
    case 'WAKE':   n.ui = 'on'; break;
    case 'TIMEOUT':if (canHide(n)) n.ui = 'off'; break;
    case 'HOLD':   n.holds = {}; for (k in s.holds) n.holds[k] = 1; if (ev.on) n.holds[ev.why] = 1; else delete n.holds[ev.why]; break;
    case 'TAP':    /* 지도 빈 곳을 움직임 없이 한 번 */
      if (n.view !== 'theater') fx.push('clear');
      else if (n.ui === 'off') n.ui = 'on';
      else fx.push('toggle');
      break;
    /* DRAG 는 일부러 상태를 바꾸지 않는다. 숨은 상태에서 지도를 끌어도 화면은 깨어나지 않는다 */
  }
  return { state: n, fx: fx };
}
function canHide(s){ if (s.view !== 'theater' || s.ui !== 'on' || s.sheet !== 'none' || !(s.hide > 0)) return false; for (var k in s.holds) return false; return true; }

W.USAN_UX2 = { reduce: reduce, INIT: INIT, canHide: canHide };

var mapbox = doc.getElementById('mapbox'), svg = doc.getElementById('map');
if (!mapbox || !svg) return;
root.setAttribute('data-uv', '');

/* ───────────── 저장 ───────────── */
function get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
function put(k, v){ try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
var KEY = 'usannote_ux_v2';
var calm = !!(W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function defaults(){ return { fs: 100, alpha: 92, hide: 3, zoom: 'auto', order: 'map', hand: 'right', vol: 100, cap: 'play', motion: calm ? 'off' : 'full', rain: 30, lock: false, awake: true, fold: 1, rot: 0, win: {} }; }
var cfg = defaults(), firstVisit = false;
(function load(){
  var o = null; try { o = JSON.parse(get(KEY) || 'null'); } catch (e) {}
  if (o && typeof o === 'object'){ for (var k in cfg) if (o[k] !== undefined && typeof o[k] === typeof cfg[k]) cfg[k] = o[k]; return; }
  firstVisit = !get('usannote_map_tut_v1');
  /* 옛 설정을 한 번만 물려받는다 */
  var f = parseInt(get('usannote_font_scale_v1'), 10); if (f >= 90 && f <= 150) cfg.fs = f;
  var a = parseFloat(get('usannote_overlay_alpha_v2')); if (a >= .4 && a <= 1) cfg.alpha = Math.round(a * 100);
  var d = parseInt(get('usannote_dock_fold_v1'), 10); if (d >= 0 && d <= 2) cfg.fold = d;
  if (get('usannote_toggle_caption_v1') === '0') cfg.cap = 'off';
})();
put('usannote_map_tut_v1', '1');           /* 옛 안내 창이 뒤에서 열려 방향키를 가로채지 않게 한다 */
function save(){ put(KEY, JSON.stringify(cfg)); }

/* ───────────── 작은 도구 ───────────── */
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function ic(n){ return '<svg class="uv-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICON[n] || '') + '</svg>'; }
function el(tag, cls, html){ var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function plain(s){ return String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
function btn(id, icon, key, cls){ return '<button type="button" class="uv-b ' + (cls || '') + '" data-a="' + id + '" data-l="' + key + '">' + (icon ? ic(icon) : '') + '</button>'; }
var LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
function lang(){ var l = root.getAttribute('lang') || 'ko'; return LG.indexOf(l) < 0 ? 'ko' : l; }
function t(k){ var a = TX[k]; return a ? (a[LG.indexOf(lang())] || a[0]) : k; }
var isObj = function(v){ return v && typeof v === 'object'; };
function pick(v){ return isObj(v) ? (v[lang()] || v.ko) : v; }

/* ───────────── 3. 엔진 연결 ───────────── */
var ROME = W.ROME, N = (ROME && ROME.N) || doc.querySelectorAll('.step').length || 1;
var audio = doc.getElementById('docentAudio');
var slug = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
var era = ERA[slug] || ERA['roman-empire-map'] || null;
var $ = function(id){ return doc.getElementById(id); };
var E = {
  cur: function(){ return ROME ? Math.max(0, ROME.cur()) : 0; },
  scene: function(i, l){ return (ROME && ROME.scene ? ROME.scene(i, l || lang()) : null) || {}; },
  capLang: function(){ var s = ROME && ROME.state ? ROME.state() : {}; return s.cap || lang(); },
  capLang2: function(){ var s = ROME && ROME.state ? ROME.state() : {}; return s.cap2 || ''; },
  playing: function(){ return !!(audio && audio.getAttribute('src') && !audio.paused && !audio.ended); },
  at: -1, pend: null, on: get('usannote_audio_on_v1') === '1',
  title: function(){ var h = $('pageTitle'); return h ? h.textContent.trim() : doc.title.split('—')[0].trim(); },
  start: function(frac){
    if (!audio) return; E.pend = frac || null;
    var b = $('docentAllBtn'); if (!b) return;
    if (b.getAttribute('aria-pressed') === 'true') b.click();
    b.click();
  },
  pause: function(){ if (audio) audio.pause(); },
  toggle: function(){
    if (E.playing()){ E.pause(); return false; }
    /* 진짜 이어 듣기: 같은 장면이면 멈춘 자리에서 다시 시작한다 */
    if (audio && E.at === E.cur() && audio.getAttribute('src') && !audio.ended && audio.currentTime > 0){ var p = audio.play(); if (p && p.catch) p.catch(function(){}); }
    else E.start();
    return true;
  },
  go: function(i, frac){
    i = clamp(i, 0, N - 1); var was = E.playing();
    if (i === E.cur()){
      if (frac != null && audio && E.at === i && isFinite(audio.duration) && audio.duration > 0) audio.currentTime = frac * audio.duration;
      paint(); return;
    }
    var b = doc.querySelector('.step[data-era="' + i + '"]'); if (b) b.click();
    if (was) E.start(frac);
  },
  rate: function(v){
    var b = $('docentRateBtn'); if (!b) return; var n = 0;
    while (parseFloat(get('docent_rate') || '1') !== v && n++ < 6) b.click();
  },
  getRate: function(){ return parseFloat(get('docent_rate') || '1') || 1; },
  globe: function(){ var g = null; for (var k in W) if (/_GLOBE$/.test(k) && W[k] && W[k].setMode) { g = W[k]; break; } return g; },
  is3d: function(){ return root.classList.contains('globe-on'); },
  dim: function(m){ var b = $(m === '3d' ? 'vs3d' : 'vs2d'); if (b) b.click(); setTimeout(function(){ paint(); if (m === '3d' && !E.is3d()) toast(t('no3d')); }, 60); },
  setLang: function(c){ var b = doc.querySelector('.lang-opt[data-code="' + c + '"]'); if (b) b.click(); else { put('usan_lang', c); root.setAttribute('lang', c); } }
};

/* 소리: 첫 방문은 음소거, 켜면 1초에 걸쳐 커진다 */
var fadeId = 0;
function volume(fade){
  if (!audio) return; cancelAnimationFrame(fadeId); audio.muted = !E.on; var to = cfg.vol / 100;
  if (!E.on || !fade || !E.playing()){ audio.volume = to; return; }
  var t0 = performance.now(); audio.volume = 0;
  (function step(now){ var k = clamp((now - t0) / 1000, 0, 1); audio.volume = k * to; if (k < 1) fadeId = requestAnimationFrame(step); })(t0);
}
function setSound(on){ E.on = !!on; put('usannote_audio_on_v1', on ? '1' : '0'); volume(true); paint(); }

/* ───────────── 화면 뼈대 ───────────── */
var st = {}, k0; for (k0 in INIT) st[k0] = INIT[k0]; st.holds = {};
st.fold = cfg.fold; st.hide = cfg.hide * 1000;
var foldNow = null;                       /* 낮은 가로 화면에서만 쓰는 임시 접기 */

var stage = el('div', 'uv uv-stage'); stage.id = 'uvStage';
mapbox.parentNode.insertBefore(stage, mapbox); stage.appendChild(mapbox);
stage.insertAdjacentHTML('beforeend',
  '<div class="uv-plate"><b></b><span></span></div>' +
  '<div class="uv-exit">' + btn('rot', 'rotate', 'rotate') + btn('set', 'gear', 'settings') + btn('exit', 'shrink', 'exit') + '</div>' +
  '<div class="uv-ctl"><div class="uv-zoom" role="group" data-l="zoom">' + btn('zin', 'plus', 'zoomIn') +
    '<input type="range" min="50" max="400" step="5" value="100" data-l="zoom">' + btn('zout', 'minus', 'zoomOut') + '<button type="button" class="uv-b uv-zv uv-num" data-a="z1" data-l="zoomReset">100%</button></div>' +
    btn('dim', 'globe', 'to3d') + btn('full', 'expand', 'full', 'uv-only-page') + '</div>' +
  '<div class="uv-cap" hidden></div><div class="uv-tap" aria-hidden="true"></div>');

var head = el('header', 'uv uv-head');
var back = $('backLink');
head.innerHTML = '<canvas aria-hidden="true"></canvas><a class="uv-b" data-l="home" href="' + esc(back ? back.getAttribute('href') : './index.html') + '">' + ic('back') + '</a><h1></h1>' + btn('lang', 'lang', 'language') + btn('set', 'gear', 'settings');
var app = doc.querySelector('.app') || doc.body; app.insertBefore(head, app.firstChild);

var MARK = '<svg class="uv-mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 38c0-10 8-18 18-18s18 8 18 18c-3.600-2.700-7.200-2.700-9 0-2.700-2.700-6.300-2.700-9 0-2.700-2.700-6.300-2.700-9 0-1.800-2.700-5.400-2.700-9 0z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 16v4M32 38v11a4.500 4.500 0 0 1-9 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M32 30v-6.200M32 30l5 2.700" stroke="#F4C95D" stroke-width="2.700" stroke-linecap="round"/></svg>';
var foot = el('footer', 'uv uv-foot', '<div class="uv-foot-line"><a href="https://usannote.com">' + MARK + '<span data-t="brand"></span></a><button type="button" data-a="report">' + ic('report') + '<span data-t="report"></span></button></div><aside class="uv-ad" data-l="ad"></aside>');
/* 페이지 맨 끝에 둔다. 설명 열이 따로 스크롤되는 넓은 화면에서는 설명 열의 끝에 붙는다 */
var side = doc.querySelector('.side'); (side || app).appendChild(foot);

var layer = el('div', 'uv uv-layer'); layer.id = 'uvLayer'; doc.body.appendChild(layer);
var dock = el('nav', 'uv-dock');
dock.innerHTML = '<div class="uv-dock-in"><div class="uv-tools">' + ['tl:timeline', 'voc:book', 'lg:legend', 'cap:caption'].map(function(x){ x = x.split(':'); return '<button type="button" class="uv-b" data-a="tool" data-w="' + x[0] + '" aria-pressed="false">' + ic(x[1]) + '<span data-t="w_' + x[0] + '"></span></button>'; }).join('') + '</div>' +
  '<div class="uv-scenes" data-l="scenes"></div><div class="uv-now"><b class="uv-num"></b><span></span><span class="uv-num"></span></div>' +
  '<div class="uv-row"><div class="uv-g" role="slider" tabindex="0" aria-valuemin="1" data-l="gauge"><div class="uv-g-bar"></div><i class="uv-g-now"></i><div class="uv-g-tip" hidden></div></div>' +
  '<div class="uv-play">' + btn('fold', 'down', 'fold') + btn('snd', 'mute', 'sound') + '<button type="button" class="uv-b uv-num" data-a="rate" data-l="rate">1×</button><span class="sp"></span>' + btn('prev', 'prev', 'prev') + btn('next', 'next', 'next') + btn('play', 'play', 'play', 'go') + '</div>' +
  '<div class="uv-slim">' + btn('snd', 'mute', 'sound') + btn('open', 'up', 'unfold') + '</div></div></div>';
layer.appendChild(dock);
var q = function(s, r){ return (r || layer).querySelector(s); }, qa = function(s, r){ return Array.prototype.slice.call((r || layer).querySelectorAll(s)); };
var gauge = q('.uv-g'), gbar = q('.uv-g-bar'), gtip = q('.uv-g-tip'), nowEl = q('.uv-now'), scenesEl = q('.uv-scenes');
var cap = stage.querySelector('.uv-cap'), plate = stage.querySelector('.uv-plate'), tapEl = stage.querySelector('.uv-tap'), zoomIn = stage.querySelector('.uv-zoom input');

/* ───────────── 2. 상태 → 화면 ───────────── */
var timer = 0, booted = false;
function dispatch(ev){
  var before = st, r = reduce(st, ev); st = r.state;
  render(before);
  clearTimeout(timer); if (canHide(st)) timer = setTimeout(function(){ dispatch({ type: 'TIMEOUT' }); }, st.hide);
  for (var i = 0; i < r.fx.length; i++) FX[r.fx[i]]();
}
function attr(k, v){ v = String(v); if (root.getAttribute('data-uv-' + k) !== v) root.setAttribute('data-uv-' + k, v); }
function size(){ var w = W.innerWidth, h = W.innerHeight; return st.rot === 90 ? { w: h, h: w } : { w: w, h: h }; }
function render(prev){
  var s = size(), low = st.view === 'page' && s.w > s.h && s.h < 500, fold = low ? (foldNow == null ? 2 : foldNow) : st.fold;
  root.style.setProperty('--uv-vw', W.innerWidth + 'px'); root.style.setProperty('--uv-vh', W.innerHeight + 'px');
  attr('view', st.view); attr('ui', st.ui); attr('fold', fold); attr('rot', st.rot); attr('sheet', st.sheet);
  if (phonePortrait()) root.setAttribute('data-uv-tall', ''); else root.removeAttribute('data-uv-tall');
  if (s.w > s.h * 1.15 && s.h < 620) root.setAttribute('data-uv-wide', ''); else root.removeAttribute('data-uv-wide');
  if (!prev || prev.view !== st.view || prev.rot !== st.rot || prev.fold !== st.fold) relayout();
  if (!prev || prev.sheet !== st.sheet) sheets(prev ? prev.sheet : 'none');
  if (!prev || prev.fold !== st.fold){ var f = q('[data-a=fold]'); if (f) f.setAttribute('aria-label', fold === 0 ? t('fold') : t('foldMore')); }
}
var FX = {
  toggle: function(){ var on = E.toggle(); flash(on ? 'play' : 'pause'); },
  clear: function(){ var c = doc.querySelector('#card .pchip:not([data-id]), #card .pchip[data-id=""]'); if (c && doc.querySelector('.pin.sel')) c.click(); }
};
function flash(i){ tapEl.innerHTML = ic(i); tapEl.classList.remove('go'); void tapEl.offsetWidth; tapEl.classList.add('go'); }
function setFold(n){ var s = size(); if (st.view === 'page' && s.w > s.h && s.h < 500){ foldNow = n; render(null); relayout(); return; } cfg.fold = n; save(); dispatch({ type: 'FOLD', to: n }); }

/* 전체화면 드나들기 */
function phonePortrait(){ return W.innerHeight > W.innerWidth; }
function enter(){
  dispatch({ type: 'ENTER', rot: phonePortrait() && cfg.rot === 90 ? 90 : 0 });
  try { var p = root.requestFullscreen && !doc.fullscreenElement ? root.requestFullscreen({ navigationUI: 'hide' }) : null; if (p && p.then) p.then(lockTurn, function(){}); } catch (e) {}
  try { history.pushState({ uv: 1 }, ''); } catch (e) {}
}
function lockTurn(){ try { if (st.rot === 90 && screen.orientation && screen.orientation.lock){ var p = screen.orientation.lock('landscape'); if (p && p.catch) p.catch(function(){}); } } catch (e) {} }
function exit(fromPop){
  if (st.view !== 'theater') return; dispatch({ type: 'EXIT' });
  try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  try { if (doc.fullscreenElement){ var p = doc.exitFullscreen(); if (p && p.catch) p.catch(function(){}); } } catch (e) {}
  if (!fromPop){ try { if (history.state && history.state.uv) history.back(); } catch (e) {} }
}
W.addEventListener('popstate', function(){ exit(true); });
doc.addEventListener('fullscreenchange', function(){ if (!doc.fullscreenElement && st.view === 'theater') exit(); });
function turn(){ var r = st.rot === 90 ? 0 : 90; cfg.rot = r; save(); dispatch({ type: 'ROT', rot: r }); if (r) lockTurn(); else { try { screen.orientation.unlock(); } catch (e) {} } }

/* ───────────── 카메라 (2D) ─────────────
   지도 코드가 쓰는 viewBox를 '이 장면의 기준 시야'로 받고, 무대 비율에 맞춰 넓히거나 좁힌다. 핀은 잘리지 않는다. */
var cam = { base: null, z: 1, cx: 0, cy: 0, mine: '', home: null };
function parseVB(s){ var a = String(s || '').trim().split(/[\s,]+/).map(Number); return a.length === 4 && a[2] > 0 && a[3] > 0 ? { x: a[0], y: a[1], w: a[2], h: a[3] } : null; }
function homeView(){
  var b = cam.base, sw = mapbox.clientWidth || 1, sh = mapbox.clientHeight || 1, ar = sw / sh;
  var contain = { w: Math.max(b.w, b.h * ar) }, cover = { w: Math.min(b.w, b.h * ar) }, w = contain.w, cx = b.x + b.w / 2, cy = b.y + b.h / 2, box = null;
  Array.prototype.forEach.call(svg.querySelectorAll('.pin.on .dot'), function(d){ var x = +d.getAttribute('cx'), y = +d.getAttribute('cy'); if (!isFinite(x) || !isFinite(y)) return; box = box ? { l: Math.min(box.l, x), r: Math.max(box.r, x), t: Math.min(box.t, y), b: Math.max(box.b, y) } : { l: x, r: x, t: y, b: y }; });
  if (box){
    /* 핀 이름이 화면 밖으로 잘리지 않을 만큼 여백을 잡는다. 이름 폭은 화면 픽셀이라 두 번 맞춰 본다 */
    for (var it = 0; it < 3; it++){
      var u = w / sw, L = 1e9, R = -1e9;
      Array.prototype.forEach.call(svg.querySelectorAll('.pin.on'), function(g){ var d = g.querySelector('.dot'), l = g.querySelector('.plbl'); if (!d) return; var x = +d.getAttribute('cx'), a = x - 16 * u, b2 = x + 16 * u; if (l){ var lx = +l.getAttribute('x'), tw = (l.textContent.length * 9.4 + 8) * u, an = getComputedStyle(l).textAnchor; if (an === 'end') a = Math.min(a, lx - tw); else if (an === 'middle'){ a = Math.min(a, lx - tw / 2); b2 = Math.max(b2, lx + tw / 2); } else b2 = Math.max(b2, lx + tw); } L = Math.min(L, a); R = Math.max(R, b2); });
      var need = Math.max((R - L) * 1.04, (box.b - box.t + 70 * u) / (st.view === 'theater' ? .62 : .84) * ar); w = clamp(need, cover.w, contain.w);
    }
    var h = w / ar, py = h * .14, dy = st.view === 'theater' ? h * .05 : 0;
    cx = clamp(cx, R - w / 2, Math.max(R - w / 2, L + w / 2)); cy = clamp(cy, box.b + py + dy - h / 2, Math.max(box.b + py + dy - h / 2, box.t - py + h / 2));
    if (w < b.w) cx = clamp(cx, b.x + w / 2, b.x + b.w - w / 2); if (h < b.h) cy = clamp(cy, b.y + h / 2, b.y + b.h - h / 2);
  }
  return { w: w, h: w / ar, cx: cx, cy: cy };
}
function look(){
  if (!cam.base) return; var h = cam.home || (cam.home = homeView()), w = h.w / cam.z, hh = h.h / cam.z;
  if (cam.z <= 1){ cam.cx = h.cx; cam.cy = h.cy; } else { cam.cx = clamp(cam.cx, h.cx - (h.w - w) / 2 - w * .2, h.cx + (h.w - w) / 2 + w * .2); cam.cy = clamp(cam.cy, h.cy - (h.h - hh) / 2 - hh * .2, h.cy + (h.h - hh) / 2 + hh * .2); }
  cam.mine = [(cam.cx - w / 2).toFixed(1), (cam.cy - hh / 2).toFixed(1), w.toFixed(1), hh.toFixed(1)].join(' ');
  if (svg.getAttribute('viewBox') !== cam.mine) svg.setAttribute('viewBox', cam.mine);
  stage.classList.toggle('is-zoomed', cam.z > 1.001); syncZoom(); tuneSoon();
}
function zoomTo(z, p){
  z = clamp(z, .5, 4); if (E.is3d()){ var gl = $('globeLayer'); if (gl) gl.dispatchEvent(new WheelEvent('wheel', { deltaY: z > cam.z ? -260 : 260, cancelable: true })); return; }
  if (!cam.home) return; var w0 = cam.home.w / cam.z, h0 = cam.home.h / cam.z;
  if (p && z > 1){ var fx = p.x / mapbox.clientWidth - .5, fy = p.y / mapbox.clientHeight - .5, wx = cam.cx + fx * w0, wy = cam.cy + fy * h0; cam.cx = wx - fx * cam.home.w / z; cam.cy = wy - fy * cam.home.h / z; }
  cam.z = Math.abs(z - 1) < .03 ? 1 : z; look(); live();
}
function syncZoom(){ var v = Math.round(cam.z * 100); zoomIn.value = v; zoomIn.setAttribute('aria-valuetext', v + '%'); stage.querySelector('.uv-zv').textContent = v + '%'; }
var liveT = 0; function live(){ stage.classList.add('zoom-live'); clearTimeout(liveT); liveT = setTimeout(function(){ if (!stage.matches(':hover') || !matchMedia('(hover:hover)').matches) stage.classList.remove('zoom-live'); }, 2200); }
new MutationObserver(function(){ var v = svg.getAttribute('viewBox'); if (!v || v === cam.mine) return; var b = parseVB(v); if (!b) return; cam.base = b; cam.home = null; if (cam.z <= 1){ var h = homeView(); cam.cx = h.cx; cam.cy = h.cy; } look(); }).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
/* 핀과 글자는 확대율과 상관없이 읽을 수 있는 크기로. 겹치는 지역 이름은 핀 이름에 자리를 내준다 */
var tuneT = 0; function tuneSoon(){ clearTimeout(tuneT); tuneT = setTimeout(tune, 90); }
function around(x, y, k){ return 'translate(' + x + ' ' + y + ') scale(' + k.toFixed(3) + ') translate(' + -x + ' ' + -y + ')'; }
function tune(){
  if (E.is3d() || !cam.home) return; var px = mapbox.clientWidth / (cam.home.w / cam.z), pins = Array.prototype.slice.call(svg.querySelectorAll('.pin.on')), pts = [];
  pins.forEach(function(g){ var d = g.querySelector('.dot'); if (d) pts.push([+d.getAttribute('cx'), +d.getAttribute('cy')]); });
  pins.forEach(function(g){
    var d = g.querySelector('.dot'), n = g.querySelector('.pnum'), l = g.querySelector('.plbl'), hit = g.querySelector('.hit'); if (!d) return;
    var x = +d.getAttribute('cx'), y = +d.getAttribute('cy'), r = +d.getAttribute('r') || 11, k = 10.5 / (r * px), near = 1e9;
    d.setAttribute('transform', around(x, y, k));
    var pu = g.querySelector('.pulse'); if (pu) pu.setAttribute('transform', around(x, y, k));
    if (n){ var fs = parseFloat(n.style.fontSize) || parseFloat(n.getAttribute('font-size')) || 15, kn = 12 / (fs * px); n.setAttribute('x', x); n.setAttribute('y', (y + fs * .352).toFixed(2)); n.setAttribute('transform', around(x, y, kn)); }
    if (l){ var lf = parseFloat(l.style.fontSize) || 16, kl = clamp(12.5 / (lf * px), .7, 2.2), lx = parseFloat(l.getAttribute('x')), ly = parseFloat(l.getAttribute('y')); if (isFinite(lx)) l.setAttribute('transform', around(lx, ly, kl)); }
    /* 누르는 넓이: 44px, 단 이웃 핀과 절반씩 나눈다 */
    pts.forEach(function(p){ var q2 = Math.hypot(p[0] - x, p[1] - y); if (q2 > .1) near = Math.min(near, q2); });
    if (hit && hit.getAttribute('r')) hit.setAttribute('r', Math.max(r, Math.min(22 / px, near / 2)).toFixed(1));
  });
  var used = pins.map(function(g){ var l = g.querySelector('.plbl'); return l && l.getBoundingClientRect(); }).concat(pins.map(function(g){ var d = g.querySelector('.dot'); return d && d.getBoundingClientRect(); })).filter(Boolean);
  Array.prototype.forEach.call(svg.querySelectorAll('#labs .tlab'), function(l){
    if (l.classList.contains('off')){ l.style.opacity = ''; return; }
    var s = l.querySelector('tspan') || l, fs = parseFloat(getComputedStyle(l).fontSize) || 14, k = clamp(11.5 / (fs * px), .8, 2), x = parseFloat(s.getAttribute('x')), y = parseFloat(s.getAttribute('y'));
    if (isFinite(x)) l.setAttribute('transform', around(x, y, k));
    var b = l.getBoundingClientRect(), hit2 = used.some(function(u){ return b.left < u.right && b.right > u.left && b.top < u.bottom && b.bottom > u.top; });
    l.style.opacity = hit2 ? 0 : ''; if (!hit2) used.push(b);
  });
  Array.prototype.forEach.call(svg.querySelectorAll('.sealab'), function(l){ var fs = parseFloat(getComputedStyle(l).fontSize) || 12; l.style.opacity = fs * px < 8 ? 0 : ''; });
}

/* ───────────── 손짓: 무대의 모든 손짓은 여기 한 곳 ───────────── */
var raw = { up: 0 }, ptr = {}, G = { mode: 'none' }, lastTap = { t: 0, x: 0, y: 0 }, tapT = 0, dragEnd = 0;
function pt(e){ return st.rot === 90 ? { x: e.clientY, y: W.innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
function rectOf(n){ var r = n.getBoundingClientRect(); if (st.rot !== 90) return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; var vw = W.innerWidth; return { l: r.top, t: vw - r.right, r: r.bottom, b: vw - r.left, w: r.height, h: r.width }; }
var UI_SEL = '.uv-ctl,.uv-exit,.uv-quote,.pin,.gpin,.gpin-lbl,button,a,input,select';
/* 90도 돌린 화면에서는 지구본에 넘어가는 좌표도 같이 돌려 준다 */
['pointerdown', 'pointermove', 'pointerup'].forEach(function(n){ W.addEventListener(n, function(e){ if (st.rot === 90 && e.target.closest && e.target.closest('#globeLayer')){ var p = pt(e); try { Object.defineProperty(e, 'clientX', { value: p.x }); Object.defineProperty(e, 'clientY', { value: p.y }); e.__uv = p; } catch (x) {} } }, true); });
function P(e){ return e.__uv || pt(e); }
stage.addEventListener('pointerdown', function(e){
  if (e.pointerType === 'mouse' && e.button) return; if (e.target.closest(UI_SEL)) return;
  var p = P(e); ptr[e.pointerId] = p; var ids = Object.keys(ptr);
  if (ids.length === 1) G = { mode: 'press', id: e.pointerId, x: p.x, y: p.y, t: Date.now(), cx: cam.cx, cy: cam.cy, idle: st.ui === 'off' };
  else if (ids.length === 2 && !E.is3d()){ var a = ptr[ids[0]], b = ptr[ids[1]]; G = { mode: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z }; clearTimeout(tapT); }
  else G.mode = 'multi';
}, true);
stage.addEventListener('pointermove', function(e){
  if (!ptr[e.pointerId]) return; var p = P(e); ptr[e.pointerId] = p;
  if (G.mode === 'pinch'){ var i = Object.keys(ptr), a = ptr[i[0]], b = ptr[i[1]]; if (a && b){ var r = rectOf(mapbox); zoomTo(G.z * Math.hypot(a.x - b.x, a.y - b.y) / G.d, { x: (a.x + b.x) / 2 - r.l, y: (a.y + b.y) / 2 - r.t }); } return; }
  if (e.pointerId !== G.id) return; var dx = p.x - G.x, dy = p.y - G.y;
  if (G.mode === 'press' && Math.hypot(dx, dy) > 6){ G.mode = 'drag'; if (!E.is3d() && (st.view === 'theater' || cam.z > 1)){ stage.classList.add('is-drag'); try { stage.setPointerCapture(e.pointerId); } catch (x) {} } }
  if (G.mode === 'drag' && !E.is3d() && cam.z > 1 && cam.home){ cam.cx = G.cx - dx * cam.home.w / cam.z / mapbox.clientWidth; cam.cy = G.cy - dy * cam.home.h / cam.z / mapbox.clientHeight; look(); }
}, true);
function up(e){
  if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; stage.classList.remove('is-drag');
  var g = G; if (Object.keys(ptr).length){ G = { mode: 'multi' }; dragEnd = Date.now(); return; }
  G = { mode: 'none' }; if (e.type !== 'pointerup' || g.mode !== 'press'){ dragEnd = Date.now(); return; }
  if (Date.now() - g.t > 600) return; var p = P(e), now = Date.now(), r = rectOf(mapbox);
  if (now - lastTap.t < 300 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40){ clearTimeout(tapT); lastTap.t = 0; zoomTo(cam.z >= 3 ? 1 : cam.z * 1.8, { x: p.x - r.l, y: p.y - r.t }); return; }
  lastTap = { t: now, x: p.x, y: p.y }; clearTimeout(tapT);
  if (g.idle) dispatch({ type: 'TAP' });   /* 숨은 화면을 깨우는 일은 기다리지 않는다 */
  else tapT = setTimeout(function(){ dispatch({ type: 'TAP' }); }, 300);
}
stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', up, true);
/* 끌고 난 뒤에 따라오는 click은 핀이나 버튼으로 가지 않는다 */
stage.addEventListener('click', function(e){ if (Date.now() - dragEnd < 80 && !e.target.closest('.uv-ctl,.uv-exit,.uv-quote')){ e.preventDefault(); e.stopPropagation(); } }, true);
stage.addEventListener('wheel', function(e){ if (E.is3d()) return; if (st.view === 'page' && !e.ctrlKey && W.innerWidth < 960) return; e.preventDefault(); var p = P(e), r = rectOf(mapbox); zoomTo(cam.z * Math.exp(-e.deltaY * .0016), { x: p.x - r.l, y: p.y - r.t }); }, { passive: false });
stage.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse') live(); }); stage.addEventListener('pointerleave', function(){ live(); });
stage.addEventListener('contextmenu', function(e){ if (e.pointerType === 'touch') e.preventDefault(); });
/* 조작하는 동안은 숨기지 않는다 */
W.addEventListener('pointerdown', function(e){ if (st.view !== 'theater' || !e.target.closest) return; if (e.target.closest('.uv-layer,.uv-ctl,.uv-exit,.uv-quote') || st.ui === 'on') dispatch({ type: 'HOLD', why: 'press', on: true }); }, true);
['pointerup', 'pointercancel'].forEach(function(n){ W.addEventListener(n, function(){ if (st.holds.press) dispatch({ type: 'HOLD', why: 'press', on: false }); }, true); });
W.addEventListener('pointermove', function(e){ if (st.view !== 'theater' || e.pointerType !== 'mouse' || e.buttons) return; var n = Date.now(); if (n - raw.up < 200) return; if (Math.hypot(e.movementX || 0, e.movementY || 0) < 2 && st.ui === 'off') return; raw.up = n; dispatch({ type: 'WAKE' }); }, { passive: true });

/* ───────────── 게이지 ───────────── */
var segs = [];
function buildGauge(){
  var s = era ? era.segs : [{ w: 25 }, { w: 25 }, { w: 25 }, { w: 25 }], sum = 0, acc = 0, prev = 0; s.forEach(function(x){ sum += x.w; });
  /* 색이 바뀌는 자리를 장면 경계에 맞춘다. 옛 게이지는 7번째 장면 중간에서 색이 바뀌었다 */
  segs = s.map(function(x, i){ acc += x.w; var end = i === s.length - 1 ? N : Math.max(prev + 1, Math.round(acc / sum * N)), n = Math.max(0, Math.min(N, end) - prev); prev += n; return { n: n, c: COLORS[i % 4], r: x.r, t: x.t }; });
  var h = segs.map(function(x){ return '<i style="--n:' + x.n + ';--c:' + x.c + '"></i>'; }).join('');
  gbar.innerHTML = h + '<div class="uv-g-fill">' + h + '</div>'; gauge.setAttribute('aria-valuemax', N);
}
var gd = null;
function gAt(e){ var r = rectOf(gbar); return clamp((P(e).x - r.l) / Math.max(1, r.w), 0, .9999); }
function gShow(f){ var i = Math.floor(f * N), s = E.scene(i); gauge.style.setProperty('--p', (f * 100).toFixed(2) + '%'); gtip.hidden = false; gtip.textContent = plain(s.stepYear) + '  ' + plain(s.step); }
gauge.addEventListener('pointerdown', function(e){ if (e.button) return; e.preventDefault(); gd = { id: e.pointerId, x: P(e).x, moved: false }; try { gauge.setPointerCapture(e.pointerId); } catch (x) {} gauge.classList.add('is-drag'); gShow(gAt(e)); });
gauge.addEventListener('pointermove', function(e){ if (!gd || e.pointerId !== gd.id) return; if (Math.abs(P(e).x - gd.x) > 6) gd.moved = true; gShow(gAt(e)); });
function gEnd(e){ if (!gd || e.pointerId !== gd.id) return; var d = gd; gd = null; gauge.classList.remove('is-drag'); gtip.hidden = true; if (e.type === 'pointerup'){ var f = gAt(e) * N, i = Math.floor(f); E.go(i, d.moved || i === E.cur() ? f - i : 0); } paint(); }
gauge.addEventListener('pointerup', gEnd); gauge.addEventListener('pointercancel', gEnd);
gauge.addEventListener('keydown', function(e){ var c = E.cur(), to = { ArrowRight: c + 1, ArrowUp: c + 1, ArrowLeft: c - 1, ArrowDown: c - 1, Home: 0, End: N - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); e.stopPropagation(); E.go(to); });
var loopId = 0;
function tick(){ loopId = 0; progress(); if (E.playing()) loopId = requestAnimationFrame(tick); }
function mmss(s){ s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
var lastSec = -1;
function progress(){
  if (gd) return; var i = E.cur(), f = 0, has = audio && E.at === i && isFinite(audio.duration) && audio.duration > 0; if (has) f = clamp(audio.currentTime / audio.duration, 0, 1);
  gauge.style.setProperty('--p', ((i + f) / N * 100).toFixed(2) + '%');
  var sec = has ? Math.floor(audio.currentTime) : -1; if (sec !== lastSec){ lastSec = sec; nowEl.lastChild.textContent = has ? mmss(audio.currentTime) + ' / ' + mmss(audio.duration) : (i + 1) + ' / ' + N; caption(); }
}

/* ───────────── 자막 ───────────── */
var segr = {};
var ABBR = /(?:^|[\s(“"'‘])(?:c|ca|approx|vs|no|st|mt|dr|mr|mrs|r|b|d|fl|vol|ch|p|pp|e\.g|i\.e)\.$/i;
function sentences(s, l){
  s = plain(s); if (!s) return []; var out = [];
  if (W.Intl && Intl.Segmenter){ var sg = segr[l] || (segr[l] = new Intl.Segmenter(l, { granularity: 'sentence' })); Array.from(sg.segment(s)).forEach(function(x){ out.push(x.segment.trim()); }); }
  else out = s.replace(/([.!?。！？])(?=\s+[^\s\d)a-z]|$)/g, '$1\n').split('\n').map(function(x){ return x.trim(); });
  /* "(c." 에서 끊긴 조각은 다음 조각과 다시 붙인다 */
  return out.reduce(function(a, x){ if (!x) return a; if (a.length && (ABBR.test(a[a.length - 1]) || (a[a.length - 1].split('(').length !== a[a.length - 1].split(')').length))) a[a.length - 1] += ' ' + x; else a.push(x); return a; }, []);
}
function lines(i, l){ var s = E.scene(i, l), o = sentences(s.lede, l); (s.points || []).forEach(function(p){ o = o.concat(sentences(p, l)); }); return o.concat(sentences(s.exam, l)); }
function at(a, f){ var n = 0, i, sum = 0; a.forEach(function(x){ sum += x.length + 6; }); for (i = 0; i < a.length; i++){ n += a[i].length + 6; if (f * sum < n) return a[i]; } return a[a.length - 1] || ''; }
function selPin(l){ var p = doc.querySelector('.pin.on.sel'), id = p && p.getAttribute('data-id'), s = E.scene(E.cur(), l), r = null; (s.pins || []).forEach(function(x){ if (x.id === id) r = x; }); return r; }
function caption(){
  var i = E.cur(), l = E.capLang(), l2 = E.capLang2(), play = E.playing() && E.at === i, a = '', b = '', f = play && audio.duration ? clamp(audio.currentTime / audio.duration, 0, .999) : 0;
  if (cfg.cap !== 'off' && !(QT && QT.open)){
    var sp = st.view === 'theater' && !play ? selPin(l) : null;
    if (sp) a = sentences(sp.exam, l)[0] || '';
    else if (play || cfg.cap === 'on'){ a = at(lines(i, l), f); if (l2 && l2 !== l) b = at(lines(i, l2), f); }
  }
  var h = esc(a) + (b ? '<small lang="' + l2 + '">' + esc(b) + '</small>' : ''); if (cap.__h === h) return; cap.__h = h; cap.innerHTML = h; cap.hidden = !a; cap.lang = l;
}

/* ───────────── 인용: 최소 5.5초, 초당 5.5자, 최대 12초 · 고정 · 읽음 ───────────── */
var QT = { open: false, pin: false, el: null, t: 0, until: 0, scene: -1 }, sb = $('speechBar');
function qOpen(){
  var i = E.cur(), l = E.capLang(), x = E.scene(i, l).quote; if (!x || (QT.open && QT.scene === i)) return; qClose();
  var txt = (x.lines || []).map(plain), src = [x.who, x.role, x.date].map(plain).filter(Boolean).join(', '), n = el('div', 'uv-quote'); n.lang = l;
  n.innerHTML = '<blockquote>' + txt.map(esc).join('<br>') + '<cite>' + esc(src) + (x.tag ? ' · ' + esc(plain(x.tag)) : '') + '</cite></blockquote><div>' + btn('qpin', 'pin', 'quotePin') + btn('qok', 'check', 'quoteOk') + '</div>';
  stage.appendChild(n); QT.el = n; QT.open = true; QT.pin = false; QT.scene = i; QT.until = Date.now() + clamp(txt.join('').length / 5.5 * 1000, 5500, 12000); labels(n); caption(); qTimer();
}
function qTimer(){ clearTimeout(QT.t); if (!QT.open || QT.pin) return; QT.t = setTimeout(function(){ if (sb && sb.classList.contains('on')){ QT.until = Date.now() + 400; qTimer(); } else qClose(); }, Math.max(60, QT.until - Date.now())); }
function qClose(){ clearTimeout(QT.t); if (QT.el) QT.el.remove(); QT.el = null; QT.open = false; caption(); }
if (sb) new MutationObserver(function(){ if (sb.classList.contains('on')) qOpen(); }).observe(sb, { attributes: true, attributeFilter: ['class'] });

/* ───────────── 창: 연표 · 단어집 · 범례 ─────────────
   한 창은 꺼짐 / 창 / 탭 중 하나다. 위치는 0~1 비율로, 세로와 가로를 따로 기억한다. */
var WIN = { tl: { icon: 'timeline' }, voc: { icon: 'book' }, lg: { icon: 'legend' } };
function wk(){ var s = size(); return s.w > s.h ? 'L' : 'P'; }
function wst(id){ var o = cfg.win[id] || (cfg.win[id] = { m: 'off' }); if (!o[wk()]) o[wk()] = {}; return o; }
Object.keys(WIN).forEach(function(id){
  var w = WIN[id], b = el('section', 'uv-win', '<header><h2 data-t="w_' + id + '"></h2>' + btn('min', 'minus', 'winMin') + btn('off', 'close', 'winClose') + '</header><div></div>'), tb = el('button', 'uv-tab', ic(w.icon) + '<span data-t="w_' + id + '"></span>');
  b.hidden = tb.hidden = true; tb.type = 'button'; b.dataset.w = tb.dataset.w = id; w.el = b; w.tab = tb; w.body = b.lastChild; layer.appendChild(b); layer.appendChild(tb); dragging(id, b, q('header', b), false); dragging(id, tb, tb, true);
});
if ($('vocPanel')) WIN.voc.body.appendChild($('vocPanel'));
function area(){ var s = size(), d = parseFloat(getComputedStyle(root).getPropertyValue('--uv-dock')) || 112; return { l: 0, t: 8, r: s.w, b: s.h - d - 8 }; }
function setWin(id, m, quiet){
  var o = wst(id); o.m = m;
  if (m === 'win' && size().w < 640) Object.keys(WIN).forEach(function(k){ if (k !== id && wst(k).m === 'win') wst(k).m = 'tab'; });   /* 좁은 화면에서는 창을 하나만 편다 */
  save(); windows(); if (m === 'win' && !quiet) fill(id);
}
function windows(){
  var a = area(), taken = ['.uv-ctl', '.uv-exit'].map(function(s){ var n = stage.querySelector(s); return n && n.offsetParent !== null && (n.offsetWidth || 0) ? rectOf(n) : null; }).filter(function(r){ return r && r.w && r.b > 0; });
  if (st.view === 'page') taken.push({ l: 0, r: a.r, t: 0, b: 52 });
  Object.keys(WIN).forEach(function(id, i){
    var w = WIN[id], o = wst(id), p = o[wk()], isW = o.m === 'win', isT = o.m === 'tab'; w.el.hidden = !isW; w.tab.hidden = !isT;
    qa('[data-a=tool][data-w=' + id + ']').forEach(function(b){ b.setAttribute('aria-pressed', o.m === 'off' ? 'false' : 'true'); });
    if (!isW && !isT) return; var n = isW ? w.el : w.tab;
    if (isT) n.dataset.side = p.tx == null || p.tx <= 0 ? 'L' : p.tx >= 1 ? 'R' : ''; 
    var x = isW ? (p.x == null ? (size().w < 640 ? .5 : .02) : p.x) : (p.tx == null ? 0 : p.tx), y = isW ? (p.y == null ? 1 : p.y) : (p.ty == null ? .34 + i * .12 : p.ty);
    var nw = n.offsetWidth, nh = n.offsetHeight, X = a.l + x * Math.max(0, a.r - a.l - nw), Y = a.t + y * Math.max(0, a.b - a.t - nh);
    /* 탭은 지도 조작 버튼·머리글·다른 탭을 스스로 비켜 앉는다 */
    if (isT) for (var tr = 0; tr < 6; tr++){ var hit = null; taken.some(function(r){ if (X < r.r + 4 && X + nw > r.l - 4 && Y < r.b + 4 && Y + nh > r.t - 4){ hit = r; return true; } }); if (!hit) break; var u = hit.t - nh - 6, d = hit.b + 6; Y = (u >= a.t && (Math.abs(u - Y) <= Math.abs(d - Y) || d + nh > a.b)) ? u : Math.min(d, a.b - nh); }
    if (isT) taken.push({ l: X, t: Y, r: X + nw, b: Y + nh });
    n.style.setProperty('--x', Math.round(X) + 'px'); n.style.setProperty('--y', Math.round(Y) + 'px');
  });
}
function dragging(id, n, grip, isTab){
  var d = null;
  grip.addEventListener('pointerdown', function(e){ if (e.button || (!isTab && e.target.closest('button'))) return; if (!isTab) e.preventDefault(); var r = rectOf(n), p = P(e); d = { id: e.pointerId, x: p.x, y: p.y, l: r.l, t: r.t, w: r.w, h: r.h, on: false }; try { grip.setPointerCapture(e.pointerId); } catch (x) {} });
  grip.addEventListener('pointermove', function(e){
    if (!d || e.pointerId !== d.id) return; var p = P(e), a = area(); if (!d.on){ if (Math.hypot(p.x - d.x, p.y - d.y) < 8 || cfg.lock) return; d.on = true; n.classList.add('is-drag'); if (isTab) n.dataset.side = ''; }
    d.X = clamp(d.l + p.x - d.x, a.l, Math.max(a.l, a.r - d.w)); d.Y = clamp(d.t + p.y - d.y, a.t, Math.max(a.t, a.b - d.h)); d.edge = p.x < a.l + 18 ? 0 : p.x > a.r - 18 ? 1 : null;
    n.classList.toggle('at-edge', !isTab && d.edge !== null); n.style.setProperty('--x', Math.round(d.X) + 'px'); n.style.setProperty('--y', Math.round(d.Y) + 'px');
  });
  function end(e){
    if (!d || e.pointerId !== d.id) return; var g = d; d = null; n.classList.remove('is-drag', 'at-edge'); var a = area(), o = wst(id), p = o[wk()];
    if (!g.on){ if (isTab && e.type === 'pointerup') setWin(id, 'win'); return; }
    n.__drag = Date.now(); var fy = clamp((g.Y - a.t) / Math.max(1, a.b - a.t - g.h), 0, 1);
    if (isTab){ var free = a.r - a.l - n.offsetWidth, fx = g.X / Math.max(1, free); p.tx = g.X < 28 ? 0 : g.X > free - 28 ? 1 : clamp(fx, .01, .99); p.ty = fy; }
    else if (g.edge !== null){ p.tx = g.edge; p.ty = fy; o.m = 'tab'; } else { p.x = clamp((g.X - a.l) / Math.max(1, a.r - a.l - g.w), 0, 1); p.y = fy; }
    save(); windows();
  }
  grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  if (isTab) grip.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); setWin(id, 'win'); } });
}
function fill(id){
  if (id === 'tl'){ var c = E.cur(), h = ''; for (var i = 0; i < N; i++){ var s = E.scene(i); h += '<li><button type="button" data-a="scene" data-i="' + i + '" aria-current="' + (i === c) + '"><b class="uv-num">' + esc(plain(s.stepYear)) + '</b><span>' + esc(plain(s.step)) + '</span></button></li>'; } WIN.tl.body.innerHTML = '<ol class="uv-list">' + h + '</ol>'; }
  if (id === 'lg') WIN.lg.body.innerHTML = '<ul class="uv-list uv-lg">' + (E.scene(E.cur()).legend || []).map(function(l){ return '<li><i style="--c:var(--' + esc(l[0]) + ')"></i>' + esc(plain(l[1])) + '</li>'; }).join('') + '</ul>';
}

/* ───────────── 알림 ───────────── */
var toastEl = null, toastT = 0;
function toast(msg, act, fn){ clearTimeout(toastT); if (toastEl) toastEl.remove(); toastEl = el('div', 'uv-toast'); toastEl.setAttribute('role', 'status'); toastEl.textContent = msg; if (act){ var b = el('button', 'uv-b'); b.type = 'button'; b.textContent = act; b.onclick = function(){ toastEl.remove(); toastEl = null; fn(); }; toastEl.appendChild(b); } layer.appendChild(toastEl); toastT = setTimeout(function(){ if (toastEl) toastEl.remove(); toastEl = null; }, act ? 6000 : 2600); }

/* ───────────── 설정: 항목 표 하나가 화면·저장·적용·초기화를 모두 만든다 ───────────── */
var AMB = 'usannote_ambient_rain_v1';     /* 메인 페이지 멍때리기와 같은 저장소 */
function amb(){ var o = null; try { o = JSON.parse(get(AMB) || 'null'); } catch (e) {} return Object.assign({ d: 50, k: 50, v: 50, c: 'gold', u: 125, cs: 100, st: 'both' }, o || {}); }
function setAmb(k, v){ var o = amb(); o[k] = v; put(AMB, JSON.stringify(o)); }
function c(k){ return { g: function(){ return cfg[k]; }, s: function(v){ cfg[k] = v; save(); } }; }
var ROWS = [
  ['h', 'g_view'],
  ['range', 's_fs', c('fs'), 90, 150, 5, '%'], ['range', 's_alpha', c('alpha'), 40, 100, 2, '%'],
  ['seg', 's_hide', c('hide'), [[0, 'off'], [3, 'sec3'], [5, 'sec5'], [10, 'sec10']], 'wide'],
  ['seg', 's_dim', { g: function(){ return E.is3d() ? '3d' : '2d'; }, s: function(v){ E.dim(v); } }, [['2d', '2D'], ['3d', '3D']]],
  ['seg', 's_zoom', c('zoom'), [['auto', 'z_auto'], ['on', 'z_on'], ['off', 'off']], 'wide'],
  ['seg', 's_order', c('order'), [['map', 'o_map'], ['text', 'o_text']]], ['seg', 's_hand', c('hand'), [['left', 'left'], ['right', 'right']]],
  ['h', 'g_sound'],
  ['sw', 'sound', { g: function(){ return E.on; }, s: setSound }], ['range', 's_vol', c('vol'), 0, 100, 5, '%'],
  ['seg', 'rate', { g: function(){ return E.getRate(); }, s: function(v){ E.rate(v); } }, [[1, '1×'], [1.25, '1.25×'], [1.5, '1.5×'], [1.75, '1.75×'], [2, '2×']], 'wide'],
  ['h', 'g_lang'],
  ['sel', 'language', { g: lang, s: function(v){ E.setLang(v); } }, function(){ return NAMES; }],
  ['seg', 's_cap', c('cap'), [['off', 'off'], ['play', 'c_play'], ['on', 'c_on']], 'wide'],
  ['sel', 's_cap2', { g: function(){ return E.capLang2(); }, s: function(v){ var x = $('capLang2Sel'); if (x){ x.value = v; x.dispatchEvent(new Event('change')); } } }, function(){ return [['', t('none')]].concat(NAMES); }],
  ['h', 'g_motion'],
  ['seg', 's_motion', c('motion'), [['off', 'off'], ['soft', 'm_soft'], ['full', 'm_full']], 'wide'], ['range', 's_rain', c('rain'), 0, 100, 10, '%'],
  ['h', 'g_win'],
  ['sw', 's_lock', c('lock')], ['do', 'winReset', 'reset', function(){ var old = JSON.stringify(cfg.win); Object.keys(cfg.win).forEach(function(k){ cfg.win[k].P = {}; cfg.win[k].L = {}; }); save(); windows(); toast(t('winResetDone'), t('undo'), function(){ cfg.win = JSON.parse(old); save(); windows(); }); }],
  ['h', 'rest'],
  ['range', 'r_amt', { g: function(){ return amb().d; }, s: function(v){ setAmb('d', v); } }, 10, 100, 10, '%'], ['range', 'r_spd', { g: function(){ return amb().v; }, s: function(v){ setAmb('v', v); } }, 10, 100, 10, '%'],
  ['seg', 'r_col', { g: function(){ return amb().c; }, s: function(v){ setAmb('c', v); } }, [['gold', 'r_gold'], ['rich', 'r_rich']]],
  ['range', 'r_umb', { g: function(){ return amb().u; }, s: function(v){ setAmb('u', v); } }, 80, 150, 5, '%'],
  ['seg', 'r_clock', { g: function(){ return amb().st; }, s: function(v){ setAmb('st', v); } }, [['none', 'off'], ['analog', 'k_hand'], ['digital', 'k_num'], ['both', 'k_both']], 'wide'],
  ['sw', 'r_awake', c('awake')], ['do', 'restStart', 'rest', function(){ dispatch({ type: 'SHEET', to: 'rest' }); }],
  ['h', 'g_help'],
  ['do', 'guide', 'help', function(){ dispatch({ type: 'SHEET', to: 'guide' }); }], ['do', 'report', 'report', report]
];
var NAMES = [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh-TW', '繁體中文'], ['zh-CN', '简体中文']];
function apply(){
  root.style.setProperty('--uv-fs', cfg.fs / 100); root.style.setProperty('--uv-alpha', cfg.alpha / 100);
  attr('zoom', cfg.zoom); attr('order', cfg.order); attr('hand', cfg.hand); attr('motion', cfg.motion);
  put('usannote_font_scale_v1', String([90, 100, 115, 130, 150].reduce(function(a, b){ return Math.abs(b - cfg.fs) < Math.abs(a - cfg.fs) ? b : a; }))); put('usannote_overlay_alpha_v2', (cfg.alpha / 100).toFixed(2)); put('usannote_toggle_caption_v1', cfg.cap === 'off' ? '0' : '1');
  volume(false); st.hide = cfg.hide * 1000; caption(); paint(); drizzle();
}
function report(){ var u = W.USANNOTE_REPORT_URL; if (u) W.open(u, '_blank', 'noopener'); else toast(t('reportSoon')); }
var sheet = null, lastFocus = null;
function sheets(was){
  if (was === 'settings' && sheet){ sheet.remove(); sheet = null; } if (was === 'guide') guideEnd(); if (was === 'rest') restEnd();
  if (st.sheet === 'none'){ if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); lastFocus = null; return; }
  if (was === 'none') lastFocus = doc.activeElement;
  if (st.sheet === 'settings') openSettings(); if (st.sheet === 'guide') guideStart(); if (st.sheet === 'rest') restStart();
}
function rowHtml(r, i){
  var l = '<span id="uvl' + i + '">' + esc(t(r[1])) + '</span>', v = r[2] && r[2].g ? r[2].g() : null;
  if (r[0] === 'h') return '<h3 id="uvh_' + r[1] + '">' + esc(t(r[1])) + '</h3>';
  if (r[0] === 'range') return '<div class="uv-set">' + l + '<div class="uv-rg"><input type="range" data-r="' + i + '" min="' + r[3] + '" max="' + r[4] + '" step="' + r[5] + '" value="' + v + '" style="--v:' + ((v - r[3]) / (r[4] - r[3]) * 100) + '%" aria-labelledby="uvl' + i + '"><output class="uv-num">' + v + r[6] + '</output></div></div>';
  if (r[0] === 'seg') return '<div class="uv-set ' + (r[4] || '') + '">' + l + '<div class="uv-seg" role="radiogroup" aria-labelledby="uvl' + i + '">' + r[3].map(function(o, j){ var on = String(o[0]) === String(v); return '<button type="button" role="radio" data-r="' + i + '" data-v="' + j + '" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '">' + esc(TX[o[1]] ? t(o[1]) : o[1]) + '</button>'; }).join('') + '</div></div>';
  if (r[0] === 'sw') return '<div class="uv-set">' + l + '<button type="button" class="uv-sw" role="switch" data-r="' + i + '" aria-checked="' + !!v + '" aria-labelledby="uvl' + i + '"></button></div>';
  if (r[0] === 'sel') return '<div class="uv-set">' + l + '<select data-r="' + i + '" aria-labelledby="uvl' + i + '">' + r[3]().map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
  return '<button type="button" class="uv-link" data-r="' + i + '">' + ic(r[2]) + esc(t(r[1])) + '</button>';
}
var openAt = '';
function openSettings(keep){
  var top = keep && sheet ? q('.uv-sheet-b', sheet).scrollTop : 0; if (sheet) sheet.remove();
  sheet = el('section', 'uv-sheet'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-labelledby', 'uvSetT');
  sheet.innerHTML = '<header><h2 id="uvSetT">' + esc(t('settings')) + '</h2>' + btn('sheetx', 'close', 'close') + '</header><div class="uv-sheet-b">' + ROWS.map(rowHtml).join('') + '</div><footer><button type="button" class="uv-b" data-a="defaults">' + esc(t('defaults')) + '</button></footer>';
  if (keep) sheet.style.animation = 'none'; layer.appendChild(sheet); labels(sheet); var b = q('.uv-sheet-b', sheet); b.scrollTop = top;
  if (openAt){ var h = $('uvh_' + openAt); if (h) b.scrollTop = h.offsetTop - 60; openAt = ''; } if (!keep) q('[data-a=sheetx]', sheet).focus({ preventScroll: true });
}
layer.addEventListener('input', function(e){ var i = e.target.dataset.r; if (i == null || e.target.type !== 'range') return; var r = ROWS[i], v = +e.target.value; e.target.style.setProperty('--v', (v - r[3]) / (r[4] - r[3]) * 100 + '%'); e.target.nextSibling.textContent = v + r[6]; r[2].s(v); apply(); });
layer.addEventListener('change', function(e){ var i = e.target.dataset.r; if (i == null || e.target.tagName !== 'SELECT') return; ROWS[i][2].s(e.target.value); setTimeout(function(){ if (sheet) openSettings(true); }, 80); });
layer.addEventListener('keydown', function(e){ var b = e.target.closest('.uv-seg button'); if (!b || !/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); var n = /Right|Down/.test(e.key) ? b.nextElementSibling : b.previousElementSibling; if (n){ n.focus(); n.click(); } });
function useRow(b){
  var r = ROWS[b.dataset.r]; if (!r) return;
  if (r[0] === 'seg'){ r[2].s(r[3][b.dataset.v][0]); Array.prototype.forEach.call(b.parentNode.children, function(x){ x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); apply(); dispatch({ type: 'HIDE_MS', ms: cfg.hide * 1000 }); }
  if (r[0] === 'sw'){ var v = !r[2].g(); r[2].s(v); b.setAttribute('aria-checked', v); apply(); }
  if (r[0] === 'do') r[3]();
}
function resetAll(){
  var old = JSON.stringify(cfg), oa = get(AMB), or = E.getRate(), os = E.on, od = E.is3d(), keepWin = cfg.win; cfg = defaults(); Object.keys(keepWin).forEach(function(k){ cfg.win[k] = { m: 'off' }; }); save(); put(AMB, null); E.rate(1); setSound(false); if (od) E.dim('2d'); dispatch({ type: 'FOLD', to: cfg.fold }); apply(); windows(); if (sheet) openSettings(true);
  toast(t('defaultsDone'), t('undo'), function(){ cfg = JSON.parse(old); save(); put(AMB, oa); E.rate(or); setSound(os); if (od) E.dim('3d'); dispatch({ type: 'FOLD', to: cfg.fold }); apply(); windows(); if (sheet) openSettings(true); });
}

/* ───────────── 안내 6단계 ───────────── */
var gi = 0, gEl = null; function gT(){ return [[stage, 'gd1'], [gauge, 'gd2'], [q('.uv-play .go'), 'gd3'], [q('.uv-play [data-a=snd]'), 'gd4'], [q('.uv-play [data-a=fold]'), 'gd5'], [(st.view === 'page' ? head : stage).querySelector('[data-a=set]'), 'gd6']]; }
function guideStart(){ gi = 0; if (root.getAttribute('data-uv-fold') === '2'){ setFold(1); if (gEl) return; } W.scrollTo(0, 0); gEl = el('div', 'uv-guide', '<div class="uv-hole"></div><div class="uv-gcard" role="dialog" aria-modal="true" aria-live="polite"><p></p><div><button type="button" class="uv-b" data-a="gskip"></button><small class="uv-num"></small><button type="button" class="uv-b" data-a="gnext"></button></div></div>'); layer.appendChild(gEl); guideStep(); }
function guideStep(){
  if (!gEl) return; var x = gT()[gi], r = rectOf(x[0]), h = q('.uv-hole', gEl), c2 = q('.uv-gcard', gEl), s = size(), l = clamp(r.l - 4, 4, s.w), tp = clamp(r.t - 4, 4, s.h);
  h.style.cssText = 'left:' + l + 'px;top:' + tp + 'px;width:' + (Math.min(s.w - 4, r.r + 4) - l) + 'px;height:' + (Math.min(s.h - 4, r.b + 4) - tp) + 'px'; q('p', c2).textContent = t(x[1]); q('small', c2).textContent = (gi + 1) + ' / 6'; q('[data-a=gskip]', c2).textContent = t('skip'); q('[data-a=gnext]', c2).textContent = t(gi === 5 ? 'done' : 'nextStep');
  if ((r.t + r.b) / 2 < s.h * .55){ c2.style.top = Math.min(r.b + 16, s.h - c2.offsetHeight - 12) + 'px'; c2.style.bottom = 'auto'; } else { c2.style.top = 'auto'; c2.style.bottom = Math.min(s.h - r.t + 16, s.h - c2.offsetHeight - 12) + 'px'; } q('[data-a=gnext]', c2).focus({ preventScroll: true });
}
function guideEnd(){ if (gEl) gEl.remove(); gEl = null; put('usannote_ux2_guide', '1'); }

/* ───────────── 0·1 비 ───────────── */
function rnd(n){ var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }
var GOLD = ['244,201,93'], RICH = ['244,201,93', '143,215,255', '142,213,194', '232,180,184', '185,178,242'], MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
/* 시각 t의 한 장면을 그린다. 상태를 갖지 않아 화면과 PNG가 같은 함수를 쓴다 */
function rainScene(g, w, h, time, o, date, noBg){
  var R = Math.min(w, h) * .235 * (o.u / 125), cx = w / 2, top = h * .40, sc = R / 18, X = function(x){ return cx + (x - 32) * sc; }, Y = function(y){ return top + (y - 20) * sc; }, brim = Y(38), pal = o.c === 'gold' ? GOLD : RICH, n = Math.round((w / 390) * (10 + o.d * .9) * Math.sqrt(844 / h * h / 844)), i, j, unit = Math.sqrt(w * h / (390 * 844));
  if (!noBg){ var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0B182C'); bg.addColorStop(1, '#0E1E36'); g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  function roof(x){ var d = Math.abs(x - cx) / R; return d < 1.03 ? top + (brim - top) * (1 - Math.sqrt(Math.max(0, 1 - d * d))) : null; }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (i = 0; i < n; i++){
    var z = rnd(i * 3.1 + 2), fs = (10 + 11 * z) * unit, sp = (46 + 90 * z) * unit * (.45 + o.v / 90), gy = h * (.74 + .23 * z), per = (gy + 80) / sp + 1.1 + rnd(i * 7.7) * 1.6, u = time + rnd(i * 5.3) * per, cy = Math.floor(u / per), tt = u - cy * per, x = rnd(i * 1.7 + cy * 9.13 + 3) * w, col = pal[Math.floor(rnd(i + cy * 3.3) * pal.length)], rf = roof(x), end = rf == null ? gy : rf, y = -30 + tt * sp;
    var al = .3 + .6 * z;
    if (y < end){ g.font = '600 ' + fs.toFixed(1) + 'px ' + MONO; for (j = 0; j < 4; j++){ var yy = y - j * fs * 1.12; if (yy < -20) break; g.fillStyle = 'rgba(' + col + ',' + (al * [1, .36, .18, .08][j]).toFixed(3) + ')'; g.fillText(rnd(i * 11 + cy + j) > .5 ? '1' : '0', x, yy); } }
    else { var a = (y - end) / sp / .7; if (a < 1){ if (rf == null){ g.strokeStyle = 'rgba(' + col + ',' + (al * .8 * (1 - a) * (1 - a)).toFixed(3) + ')'; g.lineWidth = 1.2 * unit; g.beginPath(); g.ellipse(x, gy, (4 + 26 * a) * (.5 + z) * unit, (4 + 26 * a) * (.5 + z) * unit * .26, 0, 0, 6.3); g.stroke(); } else { var s2 = x < cx ? -1 : 1; g.font = '600 ' + (fs * .6).toFixed(1) + 'px ' + MONO; g.fillStyle = 'rgba(' + col + ',' + (al * (1 - a)).toFixed(3) + ')'; g.fillText(cy % 2 ? '1' : '0', x + s2 * 16 * a * unit, rf - 2 - 44 * a * (1 - a) * unit); } } }
  }
  g.save(); g.translate(X(0), Y(0)); g.scale(sc, sc); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#F2EFE6'; g.lineWidth = 1.3; g.fillStyle = '#0E1E36';
  var c1 = new Path2D('M14 38c0-10 8-18 18-18s18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0z'); g.fill(c1); g.stroke(c1); g.stroke(new Path2D('M32 18v2M32 38v11a4.5 4.5 0 0 1-9 0'));
  if (o.st === 'both' || o.st === 'analog'){ var m = date.getMinutes() + date.getSeconds() / 60, hr = date.getHours() % 12 + m / 60, k = Math.min(1.18, o.cs / 100); [[hr / 12, 3.7, 1.1], [m / 60, 5.6, .8]].forEach(function(q1){ var a2 = q1[0] * 6.28319; g.strokeStyle = '#F4C95D'; g.lineWidth = q1[2]; g.beginPath(); g.moveTo(32, 28.5); g.lineTo(32 + Math.sin(a2) * q1[1] * k, 28.5 - Math.cos(a2) * q1[1] * k); g.stroke(); }); }
  g.restore();
  if (o.st === 'both' || o.st === 'digital'){ g.fillStyle = 'rgba(242,239,230,.86)'; g.font = '500 ' + (R * .34 * o.cs / 100).toFixed(1) + 'px "Pretendard","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; g.fillText(('0' + date.getHours()).slice(-2) + ':' + ('0' + date.getMinutes()).slice(-2), cx, Y(62)); }
}
var RS = { el: null, id: 0, lock: null, q: 0 };
function fps(){ return cfg.motion === 'full' ? 33 : 66; }
function restStart(){
  E.pause(); RS.el = el('div', 'uv-rest', '<canvas aria-hidden="true"></canvas><nav>' + btn('png', 'save', 'png') + btn('restset', 'gear', 'settings') + btn('sheetx', 'close', 'close') + '</nav>'); RS.el.setAttribute('role', 'dialog'); RS.el.setAttribute('aria-label', t('rest')); layer.appendChild(RS.el); labels(RS.el);
  var c3 = q('canvas', RS.el), g = c3.getContext('2d'), last = -1e9, t0 = performance.now(), s = null;
  function fit(){ s = size(); var d = Math.min(W.devicePixelRatio || 1, 2); c3.width = s.w * d; c3.height = s.h * d; g.setTransform(d, 0, 0, d, 0, 0); } fit(); RS.fit = fit;
  (function frame(n){ if (!RS.el) return; if (cfg.motion === 'off'){ rainScene(g, s.w, s.h, 3.2, amb(), new Date()); RS.id = setTimeout(function(){ frame(0); }, 15000); return; } if (!doc.hidden && n - last >= fps()){ last = n; rainScene(g, s.w, s.h, (n - t0) / 1000 + 20, amb(), new Date()); } RS.id = requestAnimationFrame(frame); })(t0);
  RS.el.addEventListener('pointerdown', quiet); quiet(); if (cfg.awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l){ if (RS.el) RS.lock = l; else l.release(); }, function(){}); q('[data-a=sheetx]', RS.el).focus({ preventScroll: true });
}
function quiet(){ if (!RS.el) return; RS.el.classList.remove('quiet'); clearTimeout(RS.q); RS.q = setTimeout(function(){ if (RS.el) RS.el.classList.add('quiet'); }, 3000); }
function restEnd(){ cancelAnimationFrame(RS.id); clearTimeout(RS.id); if (RS.el) RS.el.remove(); RS.el = null; if (RS.lock){ RS.lock.release().catch(function(){}); RS.lock = null; } }
function png(){ var c4 = el('canvas'); c4.width = 1080; c4.height = 2340; rainScene(c4.getContext('2d'), 1080, 2340, 31.4, amb(), new Date()); c4.toBlob(function(b){ var a = el('a'); a.href = URL.createObjectURL(b); a.download = 'usannote-lockscreen-1080x2340.png'; a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 5000); toast(t('pngDone')); }, 'image/png'); }
/* 머리글의 가는 비. 보일 때만 돈다 */
var dz = { id: 0 };
function drizzle(){
  cancelAnimationFrame(dz.id); dz.id = 0; var c5 = head.querySelector('canvas'), g = c5.getContext('2d'), w = head.clientWidth, h = head.clientHeight; if (!w){ return; } c5.width = w * 2; c5.height = h * 2; g.setTransform(2, 0, 0, 2, 0, 0); if (cfg.motion === 'off' || !cfg.rain) return;
  var n = Math.max(1, Math.round(cfg.rain / 100 * w / 60)), last = 0;
  (function f(ts){ dz.id = requestAnimationFrame(f); if (doc.hidden || st.view !== 'page' || W.scrollY > h || st.sheet === 'rest' || ts - last < 50) return; last = ts; g.clearRect(0, 0, w, h); g.font = '600 11px ' + MONO; g.textAlign = 'center'; for (var i = 0; i < n; i++){ var per = 3 + rnd(i * 2.3) * 3, u = ts / 1000 / per + rnd(i * 9.1), cy = Math.floor(u), f1 = u - cy, x = rnd(i * 4.7 + cy * 1.9) * w; g.fillStyle = 'rgba(244,201,93,' + (.34 * Math.sin(Math.PI * f1)).toFixed(3) + ')'; g.fillText(rnd(i + cy) > .5 ? '1' : '0', x, f1 * (h + 14)); } })(0);
}

/* ───────────── 글자 채우기 ───────────── */
function labels(r){ qa('[data-l]', r).forEach(function(b){ var v = t(b.dataset.l); b.setAttribute('aria-label', v); if (b.tagName === 'BUTTON' || b.tagName === 'A') b.title = v; }); qa('[data-t]', r).forEach(function(b){ b.textContent = t(b.dataset.t); }); }
function setIcon(b, n){ if (b && b.__i !== n){ b.__i = n; b.innerHTML = ic(n); } }
function paint(){
  if (!booted) return; var i = E.cur(), s = E.scene(i), play = E.playing();
  qa('[data-a=play]').forEach(function(b){ setIcon(b, play ? 'pause' : 'play'); b.setAttribute('aria-label', t(play ? 'pause' : 'play')); b.title = t(play ? 'pause' : 'play'); });
  qa('[data-a=snd]').forEach(function(b){ setIcon(b, E.on ? 'sound' : 'mute'); b.classList.toggle('is-off', !E.on); b.setAttribute('aria-pressed', E.on); });
  var r = q('[data-a=rate]'); r.textContent = E.getRate() + '×'; q('[data-a=prev]').disabled = i === 0; q('[data-a=next]').disabled = i === N - 1;
  var d = stage.querySelector('[data-a=dim]'), is3 = E.is3d(); setIcon(d, is3 ? 'flat' : 'globe'); d.setAttribute('aria-label', t(is3 ? 'to2d' : 'to3d')); d.title = t(is3 ? 'to2d' : 'to3d');
  qa('[data-a=tool][data-w=cap]').forEach(function(b){ b.setAttribute('aria-pressed', cfg.cap !== 'off'); });
  var y = plain(s.stepYear), nm = plain(s.step); nowEl.children[0].textContent = y; nowEl.children[1].textContent = nm; gauge.setAttribute('aria-valuenow', i + 1); gauge.setAttribute('aria-valuetext', t('scene') + ' ' + (i + 1) + ' / ' + N + ', ' + y + ' ' + nm);
  plate.children[0].textContent = plain(s.title || nm); plate.children[1].textContent = E.title() + ' · ' + plain(s.year || y);
  qa('button', scenesEl).forEach(function(b, k){ b.setAttribute('aria-current', k === i); });
  lastSec = -2; progress(); caption(); if (play && !loopId) loopId = requestAnimationFrame(tick);
}
function texts(){
  labels(head); labels(stage); labels(foot); labels(layer); head.querySelector('h1').textContent = E.title(); dock.setAttribute('aria-label', t('dock'));
  scenesEl.innerHTML = ''; for (var i = 0; i < N; i++){ var s = E.scene(i), b = el('button', '', '<b class="uv-num">' + esc(plain(s.stepYear)) + '</b><span>' + esc(plain(s.step)) + '</span>'); b.type = 'button'; b.dataset.a = 'scene'; b.dataset.i = i; scenesEl.appendChild(b); }
  ['tl', 'lg'].forEach(fill); paint(); centre();
}
function centre(){ var b = scenesEl.children[E.cur()]; if (b && scenesEl.offsetParent) scenesEl.scrollTo({ left: b.offsetLeft - scenesEl.clientWidth / 2 + b.offsetWidth / 2, behavior: cfg.motion === 'full' ? 'smooth' : 'auto' }); }
var relT = 0; function relayout(){ clearTimeout(relT); relT = setTimeout(function(){ root.style.setProperty('--uv-dock', dock.offsetHeight + 'px'); cam.home = null; if (cam.z <= 1 && cam.base){ var h = homeView(); cam.cx = h.cx; cam.cy = h.cy; } look(); windows(); centre(); guideStep(); }, 20); }

/* ───────────── 누르는 일은 모두 여기로 ───────────── */
var ACT = {
  set: function(){ dispatch({ type: 'SHEET', to: st.sheet === 'settings' ? 'none' : 'settings' }); }, lang: function(){ openAt = 'g_lang'; dispatch({ type: 'SHEET', to: 'settings' }); }, sheetx: function(){ dispatch({ type: 'SHEET', to: 'none' }); },
  restset: function(){ openAt = 'rest'; dispatch({ type: 'SHEET', to: 'settings' }); }, png: png, defaults: resetAll, full: enter, exit: function(){ exit(); }, rot: turn, report: report,
  zin: function(){ zoomTo(cam.z * 1.4); }, zout: function(){ zoomTo(cam.z / 1.4); }, z1: function(){ zoomTo(1); }, dim: function(){ E.dim(E.is3d() ? '2d' : '3d'); },
  play: function(){ var was = E.playing(); E.toggle(); if (!was && !E.on) toast(t('muted'), t('unmute'), function(){ setSound(true); }); }, prev: function(){ E.go(E.cur() - 1); }, next: function(){ E.go(E.cur() + 1); }, scene: function(b){ E.go(+b.dataset.i); },
  snd: function(){ setSound(!E.on); }, rate: function(){ var b = $('docentRateBtn'); if (b) b.click(); paint(); }, fold: function(){ setFold(Math.min(2, +root.getAttribute('data-uv-fold') + 1)); }, open: function(){ setFold(0); },
  tool: function(b){ var id = b.dataset.w; if (id === 'cap'){ cfg.cap = cfg.cap === 'off' ? 'play' : 'off'; save(); apply(); toast(t(cfg.cap === 'off' ? 'capOff' : 'capPlay')); return; } setWin(id, wst(id).m === 'off' ? 'win' : 'off'); },
  min: function(b){ setWin(b.closest('.uv-win').dataset.w, 'tab'); }, off: function(b){ setWin(b.closest('.uv-win').dataset.w, 'off'); },
  qpin: function(b){ QT.pin = !QT.pin; b.setAttribute('aria-pressed', QT.pin); if (!QT.pin) QT.until = Date.now() + 1500; qTimer(); }, qok: qClose,
  gskip: function(){ dispatch({ type: 'SHEET', to: 'none' }); }, gnext: function(){ if (++gi > 5) dispatch({ type: 'SHEET', to: 'none' }); else guideStep(); }
};
[head, stage, foot, layer].forEach(function(r){ r.addEventListener('click', function(e){ var b = e.target.closest('[data-a],[data-r]'); if (!b || b.disabled || b.tagName === 'INPUT' || b.tagName === 'SELECT') return; if (b.dataset.a){ if (ACT[b.dataset.a]) ACT[b.dataset.a](b); } else useRow(b); }); });
zoomIn.addEventListener('input', function(){ zoomTo(+zoomIn.value / 100); });
doc.addEventListener('keydown', function(e){
  var tg = e.target, typing = tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) && tg.type !== 'range';
  if (e.key === 'Escape'){ if (st.sheet !== 'none'){ dispatch({ type: 'SHEET', to: 'none' }); e.stopPropagation(); } else exit(); return; }
  if (e.key === 'Tab' && st.sheet !== 'none'){ var box = sheet || gEl || RS.el, f = box ? qa('button:not([tabindex="-1"]),input,select', box) : []; if (f.length){ var a = doc.activeElement; if (e.shiftKey && (a === f[0] || !box.contains(a))){ e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (a === f[f.length - 1] || !box.contains(a))){ e.preventDefault(); f[0].focus(); } } return; }
  if (st.view === 'theater') dispatch({ type: 'WAKE' }); if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.key === ' ' || e.key === 'k') && !(tg.closest && tg.closest('button,a,[role=slider],input'))){ e.preventDefault(); FX.toggle(); } else if (e.key === 'f') st.view === 'page' ? enter() : exit(); else if (e.key === '+' || e.key === '=') zoomTo(cam.z * 1.3); else if (e.key === '-') zoomTo(cam.z / 1.3); else if (e.key === 'm') setSound(!E.on);
});
/* 키보드로 버튼을 짚고 있는 동안은 숨기지 않는다 */
doc.addEventListener('focusin', function(e){ var on = st.view === 'theater' && !!(e.target.closest && e.target.closest('.uv')) && e.target.matches(':focus-visible'); if (!!st.holds.focus !== on) dispatch({ type: 'HOLD', why: 'focus', on: on }); });

/* ───────────── 시작: 지도 파일 안의 기존 코드가 준비를 마친 뒤 ───────────── */
function boot(){
  if (booted) return; booted = true; root.setAttribute('data-uv', '');
  root.style.setProperty('--uv-m-star', 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.6" stroke-linejoin="round">' + ICON.star + '</svg>') + '")'); root.style.setProperty('--uv-m-edit', 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON.edit + '</svg>') + '")');
  cam.base = parseVB(svg.getAttribute('viewBox')); buildGauge(); render(null); apply(); texts(); windows();
  if (audio){
    ['play', 'pause', 'ended', 'error', 'loadedmetadata'].forEach(function(n){ audio.addEventListener(n, function(){ if (n === 'play'){ E.at = E.cur(); volume(true); } if (n === 'loadedmetadata' && E.pend != null){ audio.currentTime = E.pend * audio.duration; E.pend = null; } if (n === 'error' && audio.getAttribute('src')) toast(t('noAudio')); paint(); }); });
  }
  doc.addEventListener('rome:scene', function(){ E.at = -1; cam.z = 1; cam.home = null; qClose(); ['tl', 'lg'].forEach(fill); paint(); centre(); tuneSoon(); setTimeout(relayout, 720); });
  new MutationObserver(function(m){ var l = false; m.forEach(function(x){ if (x.attributeName === 'lang') l = true; }); if (l){ setTimeout(texts, 0); setTimeout(function(){ texts(); tuneSoon(); if (sheet) openSettings(true); }, 400); } }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  /* 본문에서 ☆ 로 단어를 모으면 단어집을 연다 */
  var star = $('selStar'); if (star) star.addEventListener('click', function(){ if (wst('voc').m === 'off') setWin('voc', 'win', true); });
  new MutationObserver(function(){ caption(); }).observe($('pins') || svg, { subtree: true, attributes: true, attributeFilter: ['class'] });
  if (W.ResizeObserver){ new ResizeObserver(relayout).observe(dock); new ResizeObserver(relayout).observe(stage); }
  W.addEventListener('resize', function(){ if (st.rot === 90 && !phonePortrait()) dispatch({ type: 'ROT', rot: 0 }); else render(null); if (RS.fit && RS.el) RS.fit(); drizzle(); });
  doc.addEventListener('visibilitychange', function(){ if (!doc.hidden && RS.el && cfg.awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l){ RS.lock = l; }, function(){}); });
  if (firstVisit && !get('usannote_ux2_guide')) setTimeout(function(){ if (st.sheet === 'none' && st.view === 'page') dispatch({ type: 'SHEET', to: 'guide' }); }, 700);
  save();
}
W.USAN_UX2.state = function(){ return JSON.parse(JSON.stringify(st)); }; W.USAN_UX2.settings = function(){ return JSON.parse(JSON.stringify(cfg)); }; W.USAN_UX2.sentences = sentences; W.USAN_UX2.camera = function(){ return { z: cam.z, vb: cam.mine }; }; W.USAN_UX2.engine = E;
/* 이 파일은 defer라 지도 파일의 DOMContentLoaded 처리 뒤에 등록된다 */
if (doc.readyState === 'complete') boot(); else doc.addEventListener('DOMContentLoaded', boot);
})();
