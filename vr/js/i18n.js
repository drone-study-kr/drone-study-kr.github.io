/* One Earth VR · 화면 글 5개국어. 차례: ko, en, ja, zh-TW, zh-CN. 다섯 칸을 늘 함께 고친다 */
export const LANGS = [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh-TW', '繁體中文'], ['zh-CN', '简体中文']];
const S = {
  colosseum: ['로마 콜로세움 상공', 'Above the Colosseum, Rome', 'ローマ・コロッセウム上空', '羅馬競技場上空', '罗马斗兽场上空'],
  colosseum_s: ['콜로세움', 'Colosseum', 'コロッセウム', '羅馬競技場', '罗马斗兽场'],
  colosseum_y: ['서기 80년에 문을 연 경기장', 'The arena that opened in AD 80', '西暦80年に開場した闘技場', '西元80年啟用的競技場', '公元80年启用的竞技场'],
  normandy: ['노르망디 해변', 'Normandy Beach', 'ノルマンディーの海岸', '諾曼第海灘', '诺曼底海滩'],
  normandy_s: ['노르망디', 'Normandy', 'ノルマンディー', '諾曼第', '诺曼底'],
  normandy_y: ['1944년 6월 6일 새벽', 'Dawn, June 6, 1944', '1944年6月6日未明', '1944年6月6日拂曉', '1944年6月6日拂晓'],
  stardust: ['별의 먼지 성간 우주', 'Stardust: Interstellar Space', '星の塵・星間空間', '星塵・星際空間', '星尘・星际空间'],
  stardust_s: ['성간 우주', 'Stardust', '星の塵', '星塵', '星尘'],
  stardust_y: ['앞선 별들의 먼지가 섞인 구름', 'A cloud laced with the dust of earlier stars', '先に生きた星々の塵を含む雲', '混有更早恆星塵埃的雲', '混有更早恒星尘埃的云'],
  high: ['상공 78 m', '78 m up', '上空78 m', '78 m 高空', '78 m 高空'],
  rim: ['관람석 위', 'Over the seats', '観客席の上', '看台上方', '看台上方'],
  arena: ['경기장 바닥', 'Arena floor', '闘技場の床', '競技場地面', '竞技场地面'],
  street: ['바깥 길', 'Outer street', '外の道', '外側街道', '外侧街道'],
  sand: ['모래톱', 'Sand flat', '砂浜', '沙灘', '沙滩'],
  craft: ['상륙정 앞', 'By the landing craft', '上陸用舟艇の前', '登陸艇前', '登陆艇前'],
  foot: ['절벽 아래', 'Below the bluff', '崖の下', '懸崖下方', '悬崖下方'],
  bluff: ['절벽 위', 'Top of the bluff', '崖の上', '懸崖上方', '悬崖上方'],
  cloud: ['먼지 구름 앞', 'Facing the dust cloud', '塵の雲の前', '塵埃雲前', '尘埃云前'],
  disk: ['원반 위', 'Above the disk', '円盤の上', '圓盤上方', '圆盘上方'],
  pillar: ['먼지 기둥 곁', 'By the dust pillar', '塵の柱のそば', '塵埃柱旁', '尘埃柱旁'],
  note: ['장면을 이해하기 위한 모식 재현', 'Schematic reconstruction', '場面を理解するための模式再現', '為理解場面所做的示意重現', '为理解场面所做的示意重现'],
  hint: ['끌어서 둘러보고, 바닥이나 이름표를 눌러 옮겨 갑니다', 'Drag to look around. Tap the ground or a label to move', 'ドラッグで見回し、床や名札をタップして移動します', '拖曳環視四周，點地面或名牌即可移動', '拖动环视四周，点地面或名牌即可移动'],
  listen: ['해설 듣기', 'Listen', '解説を聴く', '聽解說', '听解说'],
  read: ['해설 자막', 'Read', '解説字幕', '解說字幕', '解说字幕'],
  stop: ['멈춤', 'Stop', '停止', '停止', '停止'],
  gyro: ['자이로', 'Gyro', 'ジャイロ', '陀螺儀', '陀螺仪'],
  vr: ['VR로 보기', 'Enter VR', 'VRで見る', '以VR觀看', '以VR观看'],
  soon: ['음성 준비 중입니다. 자막으로 보여 드립니다', 'Audio is in preparation. Showing subtitles', '音声は準備中です。字幕で表示します', '語音準備中，先以字幕顯示', '语音准备中，先以字幕显示'],
  blocked: ['브라우저가 소리를 막았습니다. 한 번 더 눌러 주세요', 'The browser blocked sound. Tap once more', 'ブラウザが音声をブロックしました。もう一度押してください', '瀏覽器擋下了聲音，請再按一次', '浏览器拦截了声音，请再按一次'],
  lost: ['음성을 불러오지 못해 자막으로 이어 갑니다', 'The audio did not load. Continuing with subtitles', '音声を読み込めないため、字幕で続けます', '語音無法載入，改以字幕繼續', '语音无法加载，改用字幕继续'],
  gyroOn: ['휴대폰을 움직여 둘러보세요', 'Move your phone to look around', 'スマートフォンを動かして見回してください', '移動手機環視四周', '移动手机环视四周'],
  gyroNo: ['동작 센서 사용이 허락되지 않았습니다. 끌어서 둘러볼 수 있습니다', 'Motion access was not allowed. You can still drag to look around', 'モーションセンサーが許可されていません。ドラッグで見回せます', '未獲准使用動作感測器，仍可拖曳環視', '未获准使用动作传感器，仍可拖动环视'],
  gyroNone: ['이 기기에서 동작 센서를 찾지 못했습니다', 'No motion sensor found on this device', 'この端末ではモーションセンサーが見つかりません', '此裝置找不到動作感測器', '此设备找不到动作传感器'],
  set: ['설정', 'Settings', '設定', '設定', '设置'],
  close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  lang: ['언어', 'Language', '言語', '語言', '语言'],
  comfort: ['VR 편안함', 'VR comfort', 'VRの快適さ', 'VR 舒適度', 'VR 舒适度'],
  turn: ['회전', 'Turning', '回転', '轉向', '转向'],
  deg30: ['30도씩', '30° steps', '30度ずつ', '每次30度', '每次30度'],
  deg45: ['45도씩', '45° steps', '45度ずつ', '每次45度', '每次45度'],
  smooth: ['부드럽게', 'Smooth', 'なめらか', '平滑', '平滑'],
  smooth_n: ['부드러운 회전은 어지러울 수 있습니다', 'Smooth turning can make you dizzy', 'なめらかな回転は酔いやすくなります', '平滑轉向可能引起頭暈', '平滑转向可能引起头晕'],
  vig: ['시야 가림', 'Comfort vignette', '視野の縁を暗くする', '視野暗角', '视野暗角'],
  v0: ['끄기', 'Off', 'オフ', '關閉', '关闭'], v1: ['보통', 'Normal', '標準', '一般', '普通'], v2: ['강하게', 'Strong', '強め', '加強', '加强'],
  posture: ['자세', 'Posture', '姿勢', '姿勢', '姿势'],
  stand: ['서서 (실제 눈높이)', 'Standing (real height)', '立って（実際の目の高さ）', '站立（實際視線高度）', '站立（实际视线高度）'],
  sit: ['앉아서 (1.6 m로 맞춤)', 'Seated (set to 1.6 m)', '座って（1.6 mに合わせる）', '坐著（調為1.6 m）', '坐着（调为1.6 m）'],
  sitS: ['앉아서', 'Seated', '座って', '坐著', '坐着'], standS: ['서서', 'Standing', '立って', '站立', '站立'],
  vrTitle: ['VR로 들어가기 전에', 'Before you enter VR', 'VRを始める前に', '進入VR之前', '进入VR之前'],
  g1: ['둘레 2 m 안의 물건을 치우고, 서 있기 불편하면 회전의자에 앉으세요', 'Clear about 2 m around you. If standing is hard, sit on a swivel chair', '周囲2 mの物を片づけ、立つのがつらいときは回転椅子に座ってください', '請清空周圍2 m的物品，不便站立時請坐旋轉椅', '请清空周围2 m的物品，不便站立时请坐转椅'],
  g2: ['눈높이는 1.6 m를 기준으로 맞춥니다. 앉으면 자동으로 올려 드립니다', 'Eye level is set around 1.6 m. If you sit, it is raised for you', '目の高さは1.6 mが基準です。座ると自動で合わせます', '視線高度以1.6 m為準，坐下時會自動調高', '视线高度以1.6 m为准，坐下时会自动调高'],
  g3: ['걸어서 이동하지 않습니다. 가리킨 곳으로 텔레포트합니다', 'There is no walking motion. You teleport to where you point', '歩く移動はありません。指した場所へテレポートします', '不以行走移動，而是瞬間移動到所指之處', '不以行走移动，而是瞬移到所指之处'],
  g4: ['어지러우면 바로 눈을 감고 기기를 벗으세요. 처음에는 10분 안쪽이 좋습니다', 'If you feel dizzy, close your eyes and take the headset off. Keep first sessions under 10 minutes', '気分が悪くなったらすぐに目を閉じ、機器を外してください。最初は10分以内がおすすめです', '若感到頭暈，請立即閉眼並取下裝置。初次體驗建議在10分鐘內', '如感到头晕，请立即闭眼并取下设备。初次体验建议在10分钟内'],
  goVR: ['VR 시작', 'Start VR', 'VRを開始', '開始VR', '开始VR'],
  goBox: ['좌우 스테레오로 보기', 'Side-by-side stereo', '左右ステレオで見る', '左右立體畫面', '左右立体画面'],
  noVR: ['이 브라우저에서는 VR 헤드셋을 쓸 수 없습니다. Meta Quest의 브라우저에서 이 주소를 열면 VR로 들어갈 수 있습니다', 'This browser has no VR headset available. Open this address in the Meta Quest browser to enter VR', 'このブラウザではVRヘッドセットを使えません。Meta Questのブラウザでこのアドレスを開くとVRに入れます', '此瀏覽器無法使用VR頭戴裝置。請在Meta Quest的瀏覽器開啟此網址進入VR', '此浏览器无法使用VR头戴设备。请在Meta Quest的浏览器中打开此网址进入VR'],
  boxNote: ['휴대폰은 카드보드형 안경에 끼워 좌우 스테레오로 볼 수 있습니다', 'On a phone, use a cardboard-style viewer with side-by-side stereo', 'スマートフォンはカードボード型ビューアーに入れて左右ステレオで見られます', '手機可放入紙盒式眼鏡，以左右立體畫面觀看', '手机可放入纸盒式眼镜，以左右立体画面观看'],
  rotate: ['휴대폰을 가로로 눕혀 주세요', 'Turn your phone sideways', 'スマートフォンを横向きにしてください', '請將手機橫放', '请将手机横放'],
  boxOut: ['화면을 누르면 끝납니다', 'Tap the screen to exit', '画面をタップすると終了します', '點一下畫面即可結束', '点一下画面即可结束'],
  vrFail: ['VR을 시작하지 못했습니다. 헤드셋 연결을 확인하고 다시 눌러 주세요', 'VR could not start. Check the headset and try again', 'VRを開始できませんでした。ヘッドセットの接続を確認してもう一度押してください', '無法啟動VR，請確認頭戴裝置連線後再試', '无法启动VR，请确认头戴设备连接后再试'],
  fail: ['장면을 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요', 'The scene did not load. Check your connection and try again', '場面を読み込めませんでした。接続を確認してもう一度押してください', '無法載入場面，請檢查連線後再試', '无法加载场面，请检查连接后再试'],
  noGL: ['이 브라우저에서는 3D 화면을 그릴 수 없습니다. 최신 Chrome이나 Safari로 열어 주세요', 'This browser cannot draw 3D. Please open it in a current Chrome or Safari', 'このブラウザでは3Dを表示できません。最新のChromeまたはSafariで開いてください', '此瀏覽器無法顯示3D，請改用最新版Chrome或Safari', '此浏览器无法显示3D，请改用最新版Chrome或Safari'],
  loading: ['장면을 준비하고 있습니다', 'Preparing the scene', '場面を準備しています', '正在準備場面', '正在准备场面'],
  eye: ['눈높이 맞춤', 'Set eye level', '目の高さ', '視線高度', '视线高度'],
  exit: ['VR 나가기', 'Exit VR', 'VRを終了', '離開VR', '退出VR'],
  begin: ['시작', 'Begin', 'はじめる', '開始', '开始'],
  eyeNow: ['지금 눈높이 {a} m', 'Eye level now {a} m', '今の目の高さ {a} m', '目前視線高度 {a} m', '当前视线高度 {a} m'],
  eyeFix: ['앉은 높이를 {a} m로 올렸습니다', 'Raised your seated view to {a} m', '座った高さを {a} m に上げました', '已將坐姿視線調高至 {a} m', '已将坐姿视线调高至 {a} m'],
  how: ['조종기 스틱 앞으로: 이동 · 좌우: 회전 · 옆 단추: 메뉴 열고 닫기', 'Stick forward: move · left/right: turn · grip: show or hide the menu', 'スティック前: 移動 · 左右: 回転 · グリップ: メニューの表示と非表示', '搖桿向前：移動・左右：轉向・側鍵：開關選單', '摇杆向前：移动・左右：转向・侧键：开关菜单'],
  gazeHow: ['이름표를 1.5초 바라보면 옮겨 갑니다', 'Look at a label for 1.5 seconds to move', '名札を1.5秒見つめると移動します', '注視名牌1.5秒即可移動', '注视名牌1.5秒即可移动'],
  scenes: ['장면 고르기', 'Choose a scene', '場面を選ぶ', '選擇場面', '选择场面']
};
const IDX = Object.fromEntries(LANGS.map((l, i) => [l[0], i]));
export const TABLE = S;
let cur = 'ko';
export const lang = () => cur;
export function setLang(l) { cur = l in IDX ? l : 'ko'; return cur; }
export const T = (k, v) => { let s = S[k][IDX[cur]]; if (v) for (const q in v) s = s.replace('{' + q + '}', v[q]); return s; };
/* 주소의 ?lang= → 사이트에서 고른 언어(읽기만 한다) → 브라우저 언어 */
export function guess() {
  const n = s => { s = (s || '').toLowerCase(); return /^zh/.test(s) ? (/tw|hk|hant/.test(s) ? 'zh-TW' : 'zh-CN') : IDX[s.slice(0, 2)] !== undefined ? s.slice(0, 2) : ''; };
  let q = n(new URLSearchParams(location.search).get('lang')); if (q) return q;
  try { q = n(localStorage.getItem('usan_lang')); } catch (e) {}
  return q || n(navigator.language) || 'en';
}
