/* 우산노트 · USAN_WORLD 드론 무대 v1.1 (2027-01-02) — One Earth 자유 비행 모드(drone). 설계는 docs/USAN_DRONE.md
   FPV 와 다르다: FPV(camera.js 의 fpv)는 정해 둔 길을 스스로 나는 체험이고, 드론은 사람이 고도 · 방향 · 짐벌 각을 직접 정하는 활공과 호버링이다. 서로의 코드를 부르지 않는다
   · 켜는 곳은 ⚙ 패널의 '드론 모드' 한 줄이다. 기본 화면에는 아무것도 더하지 않는다. 켜기 전에는 아래 네 파일을 내려받지 않는다
       ../drone/flight.js 비행 셈 · ../drone/worlds.js 지구본 상공과 산 네 곳 · ../drone/pad.js 게임패드와 드론 조종기 · ../drone/drone.css 모양
   · 조작  PC      W A S D 이동 · Q/E 내려가기/오르기 · 끌기 짐벌 · ←→ 선회 · ↑↓ 틸트 · 1 2 3 속도 · O 궤도 · H 표시 숨김 · Space 제자리 · Esc 궤도 해제, 한 번 더 누르면 끝내기
           모바일  왼쪽 스틱 앞뒤 이동 · 좌우 선회, 오른쪽 스틱 상하 고도 · 좌우 틸트, 빈 곳 끌기 짐벌
           비행 모드  F(안정화, 처음값) ↔ M(매뉴얼 · Acro, 수평 자동 복귀 없음). 왼쪽 위의 F · M, 키 F · M, 게임패드 X/□. M 에서는 W S 피치 · A D 롤 · ←→ 요 · Q/E 스로틀 · ↑↓ 카메라 각,
                   모바일 두 스틱은 스틱 모드(Mode 2/1)를 따른다. 비상 복구(ON/OFF)는 땅 위 2m 에 닿기 전에 수평으로 세우고 조종을 돌려준다
           조종기  Gamepad API 로 잡히는 게임패드와 USB(HID) 드론 조종기. 꽂으면 터치 스틱이 물러나고 왼쪽 위에 배지가 뜬다. 배지를 누르면 Mode 2 ↔ 1, 데드존, Expo, 영점 조정(0.5초 측정 · 미세 트림 · 초기화), 축 보정
                   설정은 이 브라우저의 usannote_drone_pad_v1 에만 남는다(privacy.html 2항)
   · 화면  왼쪽 위에 지명 · 고도 · 방위각만, 아래에 단추 한 줄. 눈 단추로 모두 숨긴다. 오른쪽 아래 서명(H04)과 오른쪽 위 🔍 · ⚙ 는 그 자리 그대로다
   · 주소  ?drone=1 지구본 상공, ?drone=everest(montblanc · annapurna · k2) 그 산에서 바로 시작. 촬영(?clean=1 · freeze · still · notext)에서는 아무것도 하지 않는다
   파일을 고치면 부르는 쪽의 ?v= 를 올린다. 나머지 네 파일에도 같은 값이 붙는다 */
(function () {
'use strict';
var W = window, D = document, R = D.documentElement, ME = D.currentScript && D.currentScript.src, QS = new URLSearchParams(location.search);
if (W.USAN_DRONE || !ME || /[?&](clean|freeze|still|notext|preview)\b/.test(location.search)) return;
var DIR = new URL('../drone/', ME).href, VER = new URL(ME).search, CALM = matchMedia('(prefers-reduced-motion: reduce)'), RAD = Math.PI / 180;
/* 차례: ko · en · ja · zh-TW · zh-CN */
var T = {
  mode: ['드론 모드', 'Drone mode', 'ドローンモード', '空拍機模式', '无人机模式'],
  tier: ['비행 속도', 'Flight speed', '飛行速度', '飛行速度', '飞行速度'],
  cine: ['시네마', 'Cinema', 'シネマ', '電影', '电影'], std: ['표준', 'Normal', '標準', '標準', '标准'], sport: ['스포츠', 'Sport', 'スポーツ', '運動', '运动'],
  orbit: ['궤도 회전', 'Orbit this place', '周回撮影', '環繞飛行', '环绕飞行'], unorbit: ['궤도 회전 끝내기', 'Stop orbiting', '周回を終える', '結束環繞', '结束环绕'],
  hide: ['표시 숨기기', 'Hide display', '表示を隠す', '隱藏資訊', '隐藏信息'], show: ['표시 보이기', 'Show display', '表示を出す', '顯示資訊', '显示信息'],
  quit: ['드론 모드 끝내기', 'Exit drone mode', 'ドローンモードを終了', '離開空拍機模式', '退出无人机模式'],
  alt: ['고도', 'Alt', '高度', '高度', '高度'], agl: ['지면 위', 'above ground', '地面から', '離地', '离地'], hdg: ['방위', 'Hdg', '方位', '方位', '方位'],
  go: ['비행할 곳', 'Where to fly', '飛ぶ場所', '飛行地點', '飞行地点'], globe: ['지구본 상공', 'Above the globe', '地球儀の上空', '地球儀上空', '地球仪上空'],
  load: ['지형을 불러오는 중', 'Loading terrain', '地形を読み込み中', '正在載入地形', '正在加载地形'],
  fail: ['이 기기에서 지형을 열지 못했습니다. 지구본 상공에서 계속 비행합니다.', 'The terrain could not be opened on this device. You can keep flying above the globe.', 'この端末では地形を開けませんでした。地球儀の上空で飛行を続けられます。', '此裝置無法開啟地形，可繼續在地球儀上空飛行。', '此设备无法打开地形，可继续在地球仪上空飞行。'],
  err: ['드론 모드를 불러오지 못했습니다. 연결을 확인한 뒤 다시 켜 주세요.', 'Drone mode could not be loaded. Check your connection and try again.', 'ドローンモードを読み込めませんでした。接続を確認してもう一度お試しください。', '無法載入空拍機模式，請確認連線後再試一次。', '无法加载无人机模式，请检查网络连接后重试。'],
  keys: ['W A S D 이동 · Q E 고도 · 끌기 시점 · O 궤도 · H 숨김', 'W A S D move · Q E altitude · drag to look · O orbit · H hide', 'W A S D 移動 · Q E 高度 · ドラッグ 視点 · O 周回 · H 非表示', 'W A S D 移動 · Q E 高度 · 拖曳 視角 · O 環繞 · H 隱藏', 'W A S D 移动 · Q E 高度 · 拖动 视角 · O 环绕 · H 隐藏'],
  hand: ['왼쪽 이동·선회 · 오른쪽 고도·틸트 · 끌기 시점', 'Left: move and turn · Right: altitude and tilt · Drag to look', '左 移動・旋回 · 右 高度・チルト · ドラッグ 視点', '左 移動與轉向 · 右 高度與俯仰 · 拖曳 視角', '左 移动与转向 · 右 高度与俯仰 · 拖动 视角'],
  left: ['이동과 선회 조이스틱', 'Move and turn joystick', '移動と旋回のスティック', '移動與轉向搖桿', '移动与转向摇杆'], right: ['고도와 짐벌 틸트 조이스틱', 'Altitude and gimbal tilt joystick', '高度とジンバルチルトのスティック', '高度與雲台俯仰搖桿', '高度与云台俯仰摇杆'],
  dirs: ['북 북동 동 남동 남 남서 서 북서', 'N NE E SE S SW W NW', '北 北東 東 南東 南 南西 西 北西', '北 東北 東 東南 南 西南 西 西北', '北 东北 东 东南 南 西南 西 西北'],
  montblanc: ['몽블랑', 'Mont Blanc', 'モンブラン', '白朗峰', '勃朗峰'], everest: ['에베레스트', 'Everest', 'エベレスト', '聖母峰', '珠穆朗玛峰'], annapurna: ['안나푸르나', 'Annapurna', 'アンナプルナ', '安納普爾納峰', '安纳布尔纳峰'], k2: ['K2', 'K2', 'K2', 'K2', 'K2'],
  /* 비행 모드 */
  fm: ['비행 모드', 'Flight mode', '飛行モード', '飛行模式', '飞行模式'], fF: ['안정화', 'Stabilized', '安定化', '自穩', '自稳'], fM: ['매뉴얼', 'Manual', 'マニュアル', '手動', '手动'],
  guard: ['비상 복구', 'Recovery', '緊急復帰', '緊急恢復', '紧急恢复'], guardL: ['지면 2 m 충돌 비상 복구', 'Emergency recovery before hitting the 2 m ground limit', '地面2 mでの衝突緊急復帰', '離地 2 m 防撞緊急恢復', '离地 2 m 防撞紧急恢复'],
  toF: ['F 모드: 놓으면 수평으로 돌아와 제자리에 머뭅니다.', 'F mode: release the sticks to level out and hover.', 'Fモード：スティックを離すと水平に戻り、その場に留まります。', 'F 模式：放開搖桿即回到水平並懸停。', 'F 模式：松开摇杆即回到水平并悬停。'],
  toMk: ['M 모드: 수평으로 돌아오지 않습니다. W S 피치 · A D 롤 · ← → 요 · Q E 스로틀', 'M mode: no self-leveling. W S pitch · A D roll · ← → yaw · Q E throttle', 'Mモード：水平には戻りません。W S ピッチ · A D ロール · ← → ヨー · Q E スロットル', 'M 模式：不會自動回平。W S 俯仰 · A D 橫滾 · ← → 偏航 · Q E 油門', 'M 模式：不会自动回平。W S 俯仰 · A D 横滚 · ← → 偏航 · Q E 油门'],
  toM2: ['M 모드: 수평으로 돌아오지 않습니다. 왼쪽 스로틀·요 · 오른쪽 피치·롤', 'M mode: no self-leveling. Left: throttle and yaw · Right: pitch and roll', 'Mモード：水平には戻りません。左 スロットル・ヨー · 右 ピッチ・ロール', 'M 模式：不會自動回平。左 油門與偏航 · 右 俯仰與橫滾', 'M 模式：不会自动回平。左 油门与偏航 · 右 俯仰与横滚'],
  toM1: ['M 모드: 수평으로 돌아오지 않습니다. 왼쪽 피치·요 · 오른쪽 스로틀·롤', 'M mode: no self-leveling. Left: pitch and yaw · Right: throttle and roll', 'Mモード：水平には戻りません。左 ピッチ・ヨー · 右 スロットル・ロール', 'M 模式：不會自動回平。左 俯仰與偏航 · 右 油門與橫滾', 'M 模式：不会自动回平。左 俯仰与偏航 · 右 油门与横滚'],
  saved: ['비상 복구: 수평으로 세웠습니다.', 'Recovery: leveled out.', '緊急復帰：水平に戻しました。', '緊急恢復：已回到水平。', '紧急恢复：已回到水平。'], onlyF: ['궤도 회전은 F 모드에서 쓸 수 있습니다.', 'Orbit is available in F mode.', '周回撮影はFモードで使えます。', '環繞飛行僅能在 F 模式使用。', '环绕飞行仅能在 F 模式使用。'],
  ty: ['스로틀과 요 조이스틱', 'Throttle and yaw joystick', 'スロットルとヨーのスティック', '油門與偏航搖桿', '油门与偏航摇杆'], pr: ['피치와 롤 조이스틱', 'Pitch and roll joystick', 'ピッチとロールのスティック', '俯仰與橫滾搖桿', '俯仰与横滚摇杆'], py: ['피치와 요 조이스틱', 'Pitch and yaw joystick', 'ピッチとヨーのスティック', '俯仰與偏航搖桿', '俯仰与偏航摇杆'], tr: ['스로틀과 롤 조이스틱', 'Throttle and roll joystick', 'スロットルとロールのスティック', '油門與橫滾搖桿', '油门与横滚摇杆'],
  /* 영점 */
  z: ['조이스틱 영점 조정', 'Joystick zero', 'スティックのゼロ点調整', '搖桿歸零校正', '摇杆归零校正'], zgo: ['영점 잡기', 'Set zero', 'ゼロ点を設定', '設定零點', '设定零点'], zdel: ['영점 초기화', 'Clear zero', 'ゼロ点を消去', '清除零點', '清除零点'],
  z_0: ['양쪽 스틱에서 손을 떼고 누르세요. 0.5초 동안 잽니다.', 'Let go of both sticks, then press. It takes 0.5 seconds.', '両方のスティックから手を離して押してください。0.5秒で測定します。', '放開兩支搖桿後按下，測量需 0.5 秒。', '松开两个摇杆后按下，测量需 0.5 秒。'], z_run: ['재는 중입니다. 스틱을 만지지 마세요.', 'Measuring. Do not touch the sticks.', '測定中です。スティックに触れないでください。', '測量中，請勿觸碰搖桿。', '测量中，请勿触碰摇杆。'],
  z_done: ['영점 완료', 'Zero set', 'ゼロ点設定完了', '零點設定完成', '零点设定完成'], z_skip: ['영점 완료. 스로틀은 가운데에 있지 않아 제외했습니다.', 'Zero set. The throttle was not centered, so it was left out.', 'ゼロ点設定完了。スロットルは中央にないため除外しました。', '零點設定完成。油門不在中央，已排除。', '零点设定完成。油门不在中央，已排除。'], z_move: ['스틱이 움직였거나 가운데에서 너무 멉니다. 손을 떼고 다시 누르세요.', 'A stick moved or was too far from center. Let go and try again.', 'スティックが動いたか、中央から離れすぎています。手を離してもう一度押してください。', '搖桿有移動或離中央太遠，請放開後再按一次。', '摇杆有移动或离中央太远，请松开后再按一次。'],
  z_up: ['고도', 'Altitude', '高度', '高度', '高度'], z_turn: ['선회', 'Turn', '旋回', '轉向', '转向'], z_fwd: ['전후', 'Forward', '前後', '前後', '前后'], z_side: ['좌우', 'Side', '左右', '左右', '左右'], zo: ['출력', 'Output', '出力', '輸出', '输出'],
  /* 조종기 */
  pads: ['조종기 설정', 'Controller settings', 'コントローラー設定', '遙控器設定', '遥控器设置'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  pad: ['게임패드', 'Gamepad', 'ゲームパッド', '遊戲手把', '游戏手柄'], rc: ['드론 조종기', 'Drone controller', 'ドローン送信機', '空拍機遙控器', '无人机遥控器'],
  cal0: ['보정 필요', 'Calibrate', '要補正', '需要校準', '需要校准'], joined: ['연결됨', 'connected', '接続しました', '已連接', '已连接'],
  lost: ['조종기 연결이 끊겨 제자리에 머뭅니다.', 'Controller disconnected. Holding position.', 'コントローラーの接続が切れたため、その場で待機します。', '遙控器已斷線，停在原處。', '遥控器已断开，停在原处。'],
  ask: ['축 차례를 알 수 없는 조종기입니다. 왼쪽 위 배지를 눌러 보정해 주세요.', 'This controller uses an unknown axis layout. Press the badge at the top left to calibrate it.', '軸の並びが分からないコントローラーです。左上のバッジを押して補正してください。', '無法辨識此遙控器的軸配置，請按左上角的標籤進行校準。', '无法识别此遥控器的轴配置，请点按左上角的标签进行校准。'],
  arm: ['스로틀 스틱을 가운데로 옮기면 조종이 시작됩니다.', 'Move the throttle stick to the center to take control.', 'スロットルスティックを中央に合わせると操縦が始まります。', '將油門搖桿移到中央即可開始操控。', '将油门摇杆移到中央即可开始操控。'],
  raw: ['축 차례를 어림해 연결했습니다. 보정하면 스틱 모드도 바꿀 수 있습니다.', 'The axis layout is an estimate. Calibrate to change the stick mode too.', '軸の並びは推定です。補正するとスティックモードも変えられます。', '目前的軸配置為推測值，校準後也能切換搖桿模式。', '当前的轴配置为推测值，校准后也能切换摇杆模式。'],
  sm: ['스틱 모드', 'Stick mode', 'スティックモード', '搖桿模式', '摇杆模式'], a1: ['고도 · 선회', 'Altitude · Turn', '高度・旋回', '高度 · 轉向', '高度 · 转向'], a2: ['전후 · 좌우', 'Forward · Side', '前後・左右', '前後 · 左右', '前后 · 左右'], a3: ['전후 · 선회', 'Forward · Turn', '前後・旋回', '前後 · 轉向', '前后 · 转向'], a4: ['고도 · 좌우', 'Altitude · Side', '高度・左右', '高度 · 左右', '高度 · 左右'],
  dead: ['데드존', 'Dead zone', 'デッドゾーン', '死區', '死区'], expo: ['Expo 감도', 'Expo', 'Expo感度', 'Expo 靈敏度', 'Expo 灵敏度'],
  acts: ['궤도|제자리|F/M|숨김|속도|틸트', 'orbit|hold|F/M|hide|speed|tilt', '周回|停止|F/M|非表示|速度|チルト', '環繞|停住|F/M|隱藏|速度|俯仰', '环绕|停住|F/M|隐藏|速度|俯仰'],
  cal: ['축 보정', 'Calibrate axes', '軸を補正', '校準軸', '校准轴'], def: ['처음값으로', 'Reset', '初期値に戻す', '恢復預設', '恢复默认'], next: ['다음', 'Next', '次へ', '下一步', '下一步'], skip: ['건너뛰기', 'Skip', 'スキップ', '略過', '跳过'], stop: ['취소', 'Cancel', 'キャンセル', '取消', '取消'], fin: ['끝내기', 'Done', '完了', '完成', '完成'],
  w_center: ['두 스틱을 모두 가운데에 두고 다음을 누르세요. 스로틀도 가운데에 둡니다.', 'Center both sticks, including the throttle, then press Next.', '両方のスティックを中央に置いて「次へ」を押してください。スロットルも中央にします。', '將兩支搖桿（包括油門）置於中央，再按「下一步」。', '将两个摇杆（包括油门）置于中央，再按“下一步”。'],
  w_ly: ['왼쪽 스틱을 위로 끝까지 미세요.', 'Push the left stick all the way up.', '左スティックを上いっぱいに倒してください。', '將左搖桿向上推到底。', '将左摇杆向上推到底。'], w_lx: ['왼쪽 스틱을 오른쪽으로 끝까지 미세요.', 'Push the left stick all the way right.', '左スティックを右いっぱいに倒してください。', '將左搖桿向右推到底。', '将左摇杆向右推到底。'],
  w_ry: ['오른쪽 스틱을 위로 끝까지 미세요.', 'Push the right stick all the way up.', '右スティックを上いっぱいに倒してください。', '將右搖桿向上推到底。', '将右摇杆向上推到底。'], w_rx: ['오른쪽 스틱을 오른쪽으로 끝까지 미세요.', 'Push the right stick all the way right.', '右スティックを右いっぱいに倒してください。', '將右搖桿向右推到底。', '将右摇杆向右推到底。'],
  w_tilt: ['짐벌 다이얼이 있으면 위쪽으로 끝까지 돌리세요. 없으면 건너뜁니다.', 'If there is a gimbal dial, turn it all the way up. Otherwise skip this step.', 'ジンバルダイヤルがあれば上向きにいっぱいまで回してください。なければスキップします。', '若有雲台撥輪，請往上轉到底；沒有則略過。', '如有云台拨轮，请向上转到底；没有则跳过。'],
  w_range: ['두 스틱을 끝까지 크게 한 바퀴씩 돌린 뒤 다음을 누르세요.', 'Move both sticks around their full range, then press Next.', '両方のスティックを端まで大きく一周させてから「次へ」を押してください。', '將兩支搖桿沿著邊緣各轉一圈，再按「下一步」。', '将两个摇杆沿边缘各转一圈，再按“下一步”。'],
  w_back: ['가운데로 되돌리세요.', 'Return it to the center.', '中央に戻してください。', '回到中央。', '回到中央。'], w_done: ['보정했습니다. 점이 스틱과 함께 움직이는지 확인하세요.', 'Calibrated. Check that the dots follow your sticks.', '補正しました。点がスティックと一緒に動くか確認してください。', '校準完成。請確認圓點會跟著搖桿移動。', '校准完成。请确认圆点会跟随摇杆移动。'],
  /* 지형 출처: specials/mountaineering/i18n-*.json 과 같은 글 */
  srtm: ['지형: NASA SRTM 표고를 바탕으로 잔결을 더함', 'Terrain: NASA SRTM elevation, fine detail added', '地形：NASA SRTMの標高に細部を追加', '地形：以 NASA SRTM 高程為底，細節為後製', '地形：以 NASA SRTM 高程为底，细节为后期添加'],
  eudem: ['지형: EU-DEM 표고(Copernicus)를 바탕으로 잔결을 더함', 'Terrain: EU-DEM elevation (Copernicus), fine detail added', '地形：EU-DEMの標高（Copernicus）に細部を追加', '地形：以 EU-DEM 高程（Copernicus）為底，細節為後製', '地形：以 EU-DEM 高程（Copernicus）为底，细节为后期添加'],
  made: ['지형: 봉우리의 실제 위치와 높이에 맞춘 재구성', 'Terrain: reconstructed from real peak positions and heights', '地形：実際の峰の位置と標高に合わせた再現', '地形：依山峰實際位置與高度重建', '地形：按山峰实际位置与高度重建']
};
function li() { var l = String(R.lang || 'ko').toLowerCase(); return /^en/.test(l) ? 1 : /^ja/.test(l) ? 2 : /^zh-(tw|hk|hant)/.test(l) ? 3 : /^zh/.test(l) ? 4 : 0; }
function t(k) { return T[k][li()]; }
function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
function $(s) { return D.querySelector(s); }
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ═ 1. ⚙ 패널의 한 줄 ═ 본편의 #menu 에 넣으면 공용 셸(usn-shell.js 의 menuRows)이 패널로 옮긴다. 본편은 #menu 안의 <span> 을 제 글로 바꾸므로 <b> 를 쓴다 */
var sw = null, name = null;
function row() {
  var m = $('#menu'); if (!m || sw) return; var l = el('label'); sw = el('input'); sw.type = 'checkbox'; sw.id = 'drSw'; name = el('b'); name.style.fontWeight = 400; name.textContent = t('mode'); l.appendChild(sw); l.appendChild(name); m.insertBefore(l, m.firstChild);
  sw.addEventListener('change', function () { if (sw.checked) enter(); else leave(); });
}
row();

/* ═ 2. 내려받기 ═ */
var got = null;
function need() {
  return got || (got = Promise.all(['flight.js', 'worlds.js', 'pad.js', 'drone.css'].map(function (f) { return new Promise(function (ok, no) { var css = /css$/.test(f), s = D.createElement(css ? 'link' : 'script'); if (css) { s.rel = 'stylesheet'; s.href = DIR + f + VER; } else s.src = DIR + f + VER; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(f)); }; D.head.appendChild(s); }); })).catch(function (e) { got = null; throw e; }));
}
function ready() { return new Promise(function (ok, no) { (function q() { if (W.GTM && W.GTM.ready) ok(); else if (D.body.classList.contains('failed')) no(new Error('3d')); else setTimeout(q, 60); })(); }); }   /* 3D 를 열 수 없는 기기에서는 기다리지 않고 알린다 */

/* ═ 3. 상태 ═ */
var PAD = null, KEY = 'usannote_drone_pad_v1', info = null, sheet = null, heldT = 0, flown = 0, on = false, busy = false, ui = null, F = null, X = null, globe = null, world = null, fly = null, raf = 0, last = 0, tier = 'std', quiet = false, played = false, clock = 0, hold = 0, token = 0, lens = 0;
var key = {}, drag = { id: null, x: 0, y: 0, yaw: 0, tilt: 0 }, J = [{ id: null, x: 0, y: 0 }, { id: null, x: 0, y: 0 }], touch = matchMedia('(pointer:coarse)').matches;

function enter(where) {
  if (on || busy) return; busy = true;
  Promise.all([need(), ready()]).then(function () {
    busy = false; if (on) return; F = W.USAN_DRONE_FLIGHT; X = W.USAN_DRONE_WORLDS; on = true; PAD = PAD || W.USAN_DRONE_PAD.make({ load: function () { return JSON.parse(localStorage.getItem(KEY) || 'null'); }, save: function (v) { localStorage.setItem(KEY, JSON.stringify(v)); } }); if (sw) sw.checked = true;
    played = W.GTM.state().playing; W.GTM.pause(); build(); R.classList.add('dr-on'); R.classList.toggle('dr-touch', touch); say();
    globe = X.globe(); world = globe; var s = globe.start(); lens = 0; globe.enter(); launch(s); hint(t(touch ? 'hand' : 'keys'), 7000); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    var p = X.places.filter(function (q) { return q.id === where; })[0]; if (p) travel(p);
  }).catch(function (e) { busy = false; if (sw) sw.checked = false; if (W.console) console.info('[drone] ' + (e && e.message || e)); toast(t('err')); });
}
function leave() {
  if (!on) return; on = false; shut(); token++; cancelAnimationFrame(raf); idle(); if (sw) sw.checked = false;
  if (world && world !== globe) world.leave(); globe.leave(); world = fly = null; ui.root.classList.remove('is-veil'); ui.root.remove(); R.classList.remove('dr-on', 'dr-touch', 'dr-quiet', 'dr-land', 'dr-padon', 'dr-man'); info = null;
  W.dispatchEvent(new Event('resize')); if (played) W.GTM.play(); W.GTM.redraw();
}
function launch(s) { fly = F.make(world, s.pos, { yaw: s.yaw, tilt: s.tilt, tier: tier, calm: CALM.matches, fly: PAD.config().fly, guard: PAD.config().guard }); if (s.ease) fly.ease(s.ease[0], s.ease[1]); hold = 0; drag.yaw = drag.tilt = 0; paint(); }

/* 지구본 ↔ 산. 막을 덮은 사이에 갈아탄다. place 가 없으면 지구본으로 돌아간다 */
function travel(place) {
  if (!on || place && world.place === place || !place && world === globe) return; var me = ++token, from = world.place || null, next = place ? X.terrain(place, ui.root) : null;
  ui.root.classList.add('is-veil'); ui.wait.textContent = place ? t('load') : ''; idle();
  var job = new Promise(function (ok) { setTimeout(ok, CALM.matches ? 0 : 420); }).then(function () { if (me !== token || !on) return; if (next) { if (world !== globe) world.leave(); world = globe; globe.rest(); return next.open(); } });
  job.then(function () {
    if (me !== token || !on) { if (next) next.leave(); return; }
    if (next) { world = next; world.onfail = function () { if (world === next) { toast(t('fail')); travel(null); } }; world.enter(); R.classList.add('dr-land'); launch(world.start()); }
    else { if (world !== globe) world.leave(); world = globe; R.classList.remove('dr-land'); globe.enter(); launch(globe.above(from)); }
    last = 0; say(); setTimeout(function () { if (me === token && on) { ui.root.classList.remove('is-veil'); ui.wait.textContent = ''; } }, 60);
  }).catch(function (e) {
    if (next) next.leave(); if (W.console) console.info('[drone] ' + (e && e.message || e)); if (me !== token || !on) return;
    world = globe; R.classList.remove('dr-land'); globe.enter(); launch(globe.above(place)); ui.root.classList.remove('is-veil'); ui.wait.textContent = ''; toast(t('fail')); say();
  });
}

/* ═ 4. 매 장 ═ */
/* 조종기: 꽂고 뽑은 것을 알리고, 단추를 실행하고, 스틱 값을 돌려준다. 설정 창이 떠 있는 동안에는 점만 움직이고 드론은 제자리에 머문다 */
function padIn(dt) {
  var q = PAD.poll(), was = info; info = q.info || null;
  if (q.change || !!was !== !!info || info && was && (info.cal !== was.cal)) { R.classList.toggle('dr-padon', q.on); if (q.change) { J.forEach(function (j) { j.id = null; j.x = j.y = 0; }); heldT = 0; } if (q.change === 'off') { shut(); if (fly) fly.stop(); hint(t('lost'), 5000); } else if (q.change === 'on') hint(info.std || info.kind !== 'rc' ? kindName() + ' ' + t('joined') : t('ask'), info.std ? 3500 : 8000); badge(); }
  if (!q.on) return null; if (q.held) { heldT += dt; if (heldT > 1.5 && heldT < 1.5 + dt * 1.5 && !sheet) hint(t('arm'), 7000); } else heldT = 0;
  if (sheet) { show(q); q.press.forEach(function (k) { if (k === 'menu' && !PAD.calibrating()) shut(); }); return null; } if (ui.root.classList.contains('is-veil')) return null;
  q.press.forEach(function (k) { if (k === 'orbit') orbit(); else if (k === 'stop') { if (fly) fly.stop(); paint(); } else if (k === 'fly') flight(fly && fly.mode() === 'M' ? 'F' : 'M'); else if (k === 'hide') hush(!quiet); else if (k === 'menu') open(); else { var L = ['cine', 'std', 'sport'], i = L.indexOf(tier) + (k === 'faster' ? 1 : -1); if (L[i]) speed(L[i]); } });
  return q.input;
}
function input(dt) {
  var I = hands(), P = padIn(dt); if (P) ['fwd', 'side', 'up', 'turn', 'tilt'].forEach(function (k) { I[k] = cl(I[k] + P[k], -1, 1); }); return I;
}
function hands() {
  var I = { fwd: 0, side: 0, up: 0, turn: 0, tilt: 0, dragYaw: drag.yaw, dragTilt: drag.tilt }; drag.yaw = drag.tilt = 0; if (R.classList.contains('usn-lock') || ui.root.classList.contains('is-veil')) return { fwd: 0, side: 0, up: 0, turn: 0, tilt: 0, dragYaw: 0, dragTilt: 0 };
  function k(a, b) { return (key[a] ? 1 : 0) - (key[b] ? 1 : 0); }
  function s(v) { var a = Math.abs(v); return a < .14 ? 0 : (v < 0 ? -1 : 1) * Math.pow((a - .14) / .86, 1.6); }      /* 가운데는 쉬는 자리, 끝으로 갈수록 세게 */
  if (fly && fly.mode() === 'M') {      /* M: 두 터치 스틱이 네 축을 모두 맡는다. 차례는 스틱 모드(Mode 2/1)를 따른다 */
    var one = PAD.config().mode === 1, a = -s(J[0].y), b = -s(J[1].y); I.fwd = cl(k('KeyW', 'KeyS') + (one ? a : b), -1, 1); I.up = cl(k('KeyE', 'KeyQ') + (one ? b : a), -1, 1); I.turn = cl(k('ArrowRight', 'ArrowLeft') + s(J[0].x), -1, 1); I.side = cl(k('KeyD', 'KeyA') + s(J[1].x), -1, 1); I.tilt = k('ArrowUp', 'ArrowDown'); return I;
  }
  I.fwd = cl(k('KeyW', 'KeyS') - s(J[0].y), -1, 1); I.side = k('KeyD', 'KeyA'); I.turn = cl(k('ArrowRight', 'ArrowLeft') + s(J[0].x), -1, 1); I.up = cl(k('KeyE', 'KeyQ') - s(J[1].y), -1, 1); I.tilt = cl(k('ArrowUp', 'ArrowDown') + s(J[1].x), -1, 1); return I;
}
function frame(ms) {
  if (!on) return; raf = requestAnimationFrame(frame); var gap = last ? ms - last : 16, dt = Math.min(.1, gap / 1000); last = ms; if (!fly || !world) return;
  var I = input(dt), a = innerWidth / innerHeight, want = 2 * Math.atan(Math.min(Math.tan(37 * RAD), Math.tan(36 * RAD) / a)) / RAD;   /* 가로로 72도, 세로로 74도를 넘지 않는다 */
  lens = world === globe ? (lens || 32) + (want - (lens || 32)) * (1 - Math.exp(-dt * 2.2)) : want;
  /* 손이 드론에 없는 동안(설정 창, 목록, 화면 잠금) M 모드는 수평으로 제자리에 머문다 */
  if (fly.mode() === 'M') fly.hold(!!sheet || ui.root.classList.contains('is-veil') || !info && R.classList.contains('usn-lock') || !!$('.usn-menu,dialog[open]')); else fly.hold(false);
  fly.step(dt, I); flown += dt; var A = fly.aid(); if (A !== aided) { if (A === 'guard') hint(t('saved'), 2500); aided = A; } pass(I, dt); if (!fly) return;
  world.draw(fly.s, { dt: dt, ms: gap, fov: lens }); sticks();
  clock += dt; if (clock > .1) { clock = 0; read(); }
}
/* 산 위에서 더 내려가면 그 산으로, 산에서 천장까지 올라가 더 오르면 지구본으로 */
function pass(I, dt) {
  if (ui.root.classList.contains('is-veil')) { hold = 0; return; } var p = fly.s.pos, go = world === globe ? I.up < -.5 && p.alt < X.floor * 1.12 && globe.near(p) : I.up > .5 && p.alt > world.top * .965;
  hold = go ? hold + dt : 0; if (hold > .7) { hold = 0; travel(world === globe ? go : null); }
}
function orbit() { if (!fly) return; if (fly.mode() === 'M') { hint(t('onlyF'), 3500); return; } if (fly.orbiting()) fly.orbit(null); else { var q = world.poi(fly.s.pos); fly.orbit(q); } paint(); }

/* 비행 모드 F ↔ M 과 비상 복구. 고른 값은 스틱 설정과 한 세트로 기억한다 */
var aided = null;
function flight(v) { if (!fly || v === fly.mode()) return; PAD.set({ fly: v }); fly.mode(v); J.forEach(function (j) { j.id = null; j.x = j.y = 0; }); paint(); sticksay(); hint(t(v === 'F' ? 'toF' : touch && !info ? 'toM' + PAD.config().mode : !info ? 'toMk' : 'toM' + PAD.config().mode), v === 'F' ? 4000 : 7000); }
function rescue(v) { PAD.set({ guard: v }); if (fly) fly.guard(v); paint(); }
function sticksay() { var m = PAD && PAD.config(), M = m && m.fly === 'M', one = m && m.mode === 1; ui.j[0].setAttribute('aria-label', t(M ? (one ? 'py' : 'ty') : 'left')); ui.j[1].setAttribute('aria-label', t(M ? (one ? 'tr' : 'pr') : 'right')); }

/* ═ 5. 화면 ═ */
var SV = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>'; };
var IC = { ring: SV('<path d="M19.6 13.6A7.8 7.8 0 1 1 17.6 6.5"/><path d="M18.3 2.9v4h-4"/><path d="M12 15.6c-1.9-2-2.8-3.4-2.8-4.6a2.8 2.8 0 0 1 5.6 0c0 1.2-.9 2.6-2.8 4.6z" class="f"/>'), eye: SV('<path d="M2.8 12S6.2 6 12 6s9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z"/><circle cx="12" cy="12" r="2.6"/>'), x: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
  pad: SV('<path d="M7.6 7h8.8a4.6 4.6 0 0 1 4.5 3.7l.9 4.6a2.5 2.5 0 0 1-4.4 2L15.6 15H8.4l-1.8 2.3a2.5 2.5 0 0 1-4.4-2l.9-4.6A4.6 4.6 0 0 1 7.6 7z"/><path d="M8.3 9.8v3M6.8 11.3h3"/><circle cx="15.9" cy="11.3" r="1" class="f"/>') };
function build() {
  if (!ui) {
    ui = { root: el('div', 'dr') }; ui.pad = el('div', 'dr-pad'); ui.veil = el('div', 'dr-veil'); ui.wait = el('p', 'dr-wait'); ui.wait.setAttribute('role', 'status'); ui.veil.appendChild(ui.wait);
    ui.info = el('div', 'dr-info'); ui.place = el('button', 'dr-place', '<span></span>' + SV('<path d="M7 10l5 5 5-5"/>')); ui.place.type = 'button'; ui.place.setAttribute('aria-haspopup', 'listbox'); ui.place.setAttribute('aria-expanded', 'false'); ui.alt = el('p', 'dr-n'); ui.hdg = el('p', 'dr-n'); ui.src = el('p', 'dr-src'); ui.pb = el('button', 'dr-padb', IC.pad + '<span></span>'); ui.pb.type = 'button'; ui.pb.hidden = true; ui.pb.addEventListener('click', function () { if (sheet) shut(); else open(); }); 
    /* 비행 모드: 지금 모드를 보여 주는 글자가 곧 스위치다. 비상 복구는 M 에서만 나온다 */
    ui.fm = el('div', 'dr-fm'); ui.fs = el('div', 'dr-fs'); ui.fs.setAttribute('role', 'radiogroup'); ui.f = {}; ['F', 'M'].forEach(function (k) { var b = el('button'); b.type = 'button'; b.textContent = k; b.setAttribute('role', 'radio'); b.addEventListener('click', function () { flight(k); }); ui.f[k] = b; ui.fs.appendChild(b); }); ui.fn = el('span', 'dr-fn'); ui.gd = el('button', 'dr-gd'); ui.gd.type = 'button'; ui.gd.setAttribute('role', 'switch'); ui.gd.addEventListener('click', function () { rescue(!PAD.config().guard); }); [ui.fs, ui.fn, ui.gd].forEach(function (e) { ui.fm.appendChild(e); });
    [ui.place, ui.alt, ui.hdg, ui.fm, ui.src, ui.pb].forEach(function (e) { ui.info.appendChild(e); });
    ui.tip = el('p', 'dr-tip'); ui.tip.setAttribute('role', 'status');
    ui.bar = el('div', 'dr-bar'); ui.seg = el('div', 'dr-seg'); ui.seg.setAttribute('role', 'radiogroup'); ui.t = {};
    ['cine', 'std', 'sport'].forEach(function (k) { var b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.addEventListener('click', function () { speed(k); }); ui.t[k] = b; ui.seg.appendChild(b); });
    ui.ring = el('button', 'dr-b', IC.ring); ui.eye = el('button', 'dr-b dr-eye', IC.eye); ui.x = el('button', 'dr-b', IC.x); ui.bar.appendChild(ui.seg); [ui.ring, ui.eye, ui.x].forEach(function (b) { b.type = 'button'; ui.bar.appendChild(b); });
    ui.ring.addEventListener('click', orbit); ui.eye.addEventListener('click', function () { hush(!quiet); }); ui.x.addEventListener('click', leave); ui.place.addEventListener('click', list);
    ui.j = [0, 1].map(function (i) { var s = el('div', 'dr-joy dr-joy' + i, '<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><b></b>'); s.setAttribute('role', 'group'); stick(s, J[i]); return s; });
    [ui.pad, ui.j[0], ui.j[1], ui.info, ui.tip, ui.bar, ui.veil].forEach(function (e) { ui.root.appendChild(e); }); pad(ui.pad);
  }
  var h = $('#hud'); h.parentNode.insertBefore(ui.root, h.nextSibling); hush(false);
}
function say() {
  if (name) name.textContent = t('mode'); if (!ui) return;
  ui.seg.setAttribute('aria-label', t('tier')); for (var k in ui.t) ui.t[k].textContent = t(k); [['x', 'quit']].forEach(function (p) { label(ui[p[0]], t(p[1])); }); ui.fs.setAttribute('aria-label', t('fm')); ['F', 'M'].forEach(function (k) { label(ui.f[k], k + ' · ' + t('f' + k)); }); sticksay();
  label(ui.eye, t(quiet ? 'show' : 'hide')); ui.src.textContent = world && world.place ? t(world.place.src) : ''; paint(); read(); badge(); if (sheet) { var w = PAD.calibrating(); if (!w) { shut(); open(); } else sheet.w = ''; }
}
function label(b, s) { b.setAttribute('aria-label', s); b.title = s; }
function paint() { if (!ui) return; for (var k in ui.t) ui.t[k].setAttribute('aria-checked', k === tier ? 'true' : 'false'); var o = !!(fly && fly.orbiting()); if (ui.ring.getAttribute('aria-pressed') !== String(o) || !ui.ring.title) ui.ring.setAttribute('aria-pressed', o); label(ui.ring, t(o ? 'unorbit' : 'orbit'));
  var c = PAD && PAD.config(), M = !!c && c.fly === 'M'; R.classList.toggle('dr-man', M); ['F', 'M'].forEach(function (k) { ui.f[k].setAttribute('aria-checked', (k === 'M') === M ? 'true' : 'false'); }); set(ui.fn, M ? '' : t('fF')); ui.gd.hidden = !M; ui.ring.setAttribute('aria-disabled', M); if (c) { set(ui.gd, t('guard') + ' ' + (c.guard ? 'ON' : 'OFF')); ui.gd.setAttribute('aria-checked', c.guard ? 'true' : 'false'); label(ui.gd, t('guardL') + ' ' + (c.guard ? 'ON' : 'OFF')); } }
function comma(n) { return Math.round(n).toLocaleString('en-US'); }
function set(e, s) { if (e.textContent !== s) e.textContent = s; }
function read() {
  if (!fly || !world) return; var s = fly.s, p = s.pos, h = Math.round(s.yaw / RAD) % 360, n, g = fly.agl(), o = fly.orbiting(), low = world !== globe && g < 1000;
  if (world.place) n = t(world.place.id); else { var q = globe.near(p), l = q ? null : globe.label(.34); n = q ? t(q.id) : l ? l.name : o && typeof o.p.name === 'string' ? o.p.name : Math.abs(p.la).toFixed(1) + '°' + (p.la < 0 ? 'S' : 'N') + ' ' + Math.abs(p.lo).toFixed(1) + '°' + (p.lo < 0 ? 'W' : 'E'); }
  /* 고도는 해발, 땅에 가까우면 지면 위 높이도. 지구본에서는 백 m 자리까지만 읽는다 */
  set(ui.place.firstChild, n); set(ui.alt, t('alt') + ' ' + comma(world === globe ? Math.round(p.alt / 100) * 100 : p.alt) + ' m' + (low ? ' · ' + (li() === 1 ? comma(Math.floor(g)) + ' m ' + t('agl') : t('agl') + ' ' + comma(Math.floor(g + 1e-6)) + ' m') : ''));
  set(ui.hdg, t('hdg') + ' ' + ('00' + h).slice(-3) + '° ' + t('dirs').split(' ')[Math.round(h / 45) % 8]); if (String(!!o) !== ui.ring.getAttribute('aria-pressed')) paint();
}
function speed(k) { tier = k; if (fly) fly.tier(k); paint(); }
/* 표시 숨김: 지명 · 고도 · 방위 · 단추 줄이 물러나고, 되돌릴 눈 단추만 옅게 남는다 */
function hush(v) { quiet = v; R.classList.toggle('dr-quiet', v); ui.eye.setAttribute('aria-pressed', v); label(ui.eye, t(v ? 'show' : 'hide')); }
var tipT = 0; function hint(s, ms) { ui.tip.textContent = s; ui.tip.classList.add('is-on'); clearTimeout(tipT); tipT = setTimeout(function () { ui.tip.classList.remove('is-on'); }, ms); }
function toast(s) { if (on && ui) hint(s, 6000); else { var e = el('div'); e.setAttribute('role', 'status'); e.textContent = s; e.style.cssText = 'position:fixed;z-index:60;left:50%;top:72px;transform:translateX(-50%);max-width:calc(100vw - 32px);padding:12px 18px;border-radius:12px;background:#111D2E;color:#F1F0EB;font-size:14px;line-height:1.5'; D.body.appendChild(e); setTimeout(function () { e.remove(); }, 6000); } }
function list() {
  var U = W.USHELL; if (!U || !U.menu || ui.root.classList.contains('is-veil')) return;
  U.menu(ui.place, [{ value: 'globe', label: t('globe') }].concat(X.places.map(function (p) { return { value: p.id, label: t(p.id) }; })), world.place ? world.place.id : 'globe', function (v) { travel(X.places.filter(function (p) { return p.id === v; })[0] || null); }, t('go'));
}

/* ═ 6. 조종기 배지와 설정 창 ═ 창은 role=dialog 와 data-usn-close 로 만들어 뒤로 가기(S23)가 저절로 이어진다 */
function kindName() { return !info ? '' : info.kind === 'xbox' ? 'Xbox' : info.kind === 'ps' ? 'PlayStation' : t(info.kind); }
function badge() { if (!ui) return; ui.pb.hidden = !info; if (!info) return; var need = !info.std && !info.cal; set(ui.pb.lastChild, kindName() + ' · ' + (need ? t('cal0') : 'Mode ' + PAD.config().mode)); ui.pb.classList.toggle('is-need', need); label(ui.pb, ui.pb.lastChild.textContent + ' · ' + t('pads')); }
function open() {
  if (!info || sheet) return; ui.tip.classList.remove('is-on'); var c = PAD.config(), e = el('div', 'dr-sheet'), ps = info.kind === 'ps', a = t('acts').split('|'); sheet = { e: e, w: null }; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', t('pads')); e.tabIndex = -1;
  e.innerHTML = '<div class="dr-sh"><b></b><small></small><button type="button" class="dr-b" data-usn-close>' + IC.x + '</button></div><div class="dr-pv"><div><i><u></u></i><span></span></div><div><i><u></u></i><span></span></div></div><div class="dr-main"><div class="dr-modes" role="radiogroup"><button type="button" role="radio">Mode 2</button><button type="button" role="radio">Mode 1</button></div><label><span></span><output></output><input type="range" min="0" max="30" step="1"></label><label><span></span><output></output><input type="range" min="0" max="80" step="5"></label><section class="dr-zero"><h3></h3><p role="status"></p><div class="dr-acts"><button type="button"></button><button type="button"></button></div><div class="dr-ax"></div></section><p class="dr-map"></p><div class="dr-acts dr-end"><button type="button"></button><button type="button"></button></div></div><div class="dr-wiz" hidden><p role="status"></p><em></em><div class="dr-acts"><button type="button"></button><button type="button"></button></div></div>';
  function q(x) { return e.querySelector(x); } q('.dr-sh b').textContent = t('pads'); q('.dr-sh small').textContent = kindName(); var x = q('[data-usn-close]'); label(x, t('close')); x.addEventListener('click', shut);
  sheet.dots = e.querySelectorAll('.dr-pv u'); var cap = e.querySelectorAll('.dr-pv span'), M = e.querySelectorAll('.dr-modes button'), G = e.querySelectorAll('.dr-main label'), B = e.querySelectorAll('.dr-end button'), Z = e.querySelectorAll('.dr-zero .dr-acts button'), N = e.querySelectorAll('.dr-wiz button'), raw = !info.std && !info.cal;
  q('.dr-modes').setAttribute('aria-label', t('sm'));
  function put() { c = PAD.config(); [2, 1].forEach(function (m, i) { M[i].setAttribute('aria-checked', c.mode === m ? 'true' : 'false'); }); cap[0].textContent = t(c.mode === 2 ? 'a1' : 'a3'); cap[1].textContent = t(c.mode === 2 ? 'a2' : 'a4'); [['dead', c.dead], ['expo', c.expo]].forEach(function (v, i) { var g = G[i], n = Math.round(v[1] * 100); g.firstChild.textContent = t(v[0]); g.children[1].textContent = n + '%'; g.lastChild.value = n; }); badge(); sticksay(); }
  [2, 1].forEach(function (m, i) { M[i].addEventListener('click', function () { PAD.set({ mode: m }); put(); }); });
  G[0].lastChild.addEventListener('input', function () { PAD.set({ dead: this.value / 100 }); put(); }); G[1].lastChild.addEventListener('input', function () { PAD.set({ expo: this.value / 100 }); put(); });
  q('.dr-map').textContent = raw && info.kind === 'rc' ? t('raw') : info.std ? (ps ? ['✕', '○', '□', '△', 'L1 R1', 'L2 R2'] : ['A', 'B', 'X', 'Y', 'LB RB', 'LT RT']).map(function (k, i) { return k + ' ' + a[i]; }).join(' · ') : '';
  B[0].textContent = t('cal'); B[1].textContent = t('def'); B[0].addEventListener('click', function () { PAD.calibrate(); sheet.w = null; }); B[1].addEventListener('click', function () { PAD.reset(); if (fly) { fly.mode('F'); fly.guard(true); } paint(); shut(); setTimeout(open, 60); });
  q('.dr-zero h3').textContent = t('z'); Z[0].textContent = t('zgo'); Z[1].textContent = t('zdel'); Z[0].addEventListener('click', function () { PAD.zero(); }); Z[1].addEventListener('click', function () { PAD.unzero(); });
  sheet.ax = {}; sheet.Z = Z; ['up', 'turn', 'fwd', 'side'].forEach(function (f) { var r = el('div', '', '<span></span><button type="button">−</button><output></output><button type="button">+</button><small></small>'), b = r.querySelectorAll('button'), n = t('z_' + f); r.setAttribute('role', 'group'); r.setAttribute('aria-label', n); r.firstChild.textContent = n; label(b[0], n + ' −0.01'); label(b[1], n + ' +0.01'); b[0].addEventListener('click', function () { PAD.trim(f, -1); }); b[1].addEventListener('click', function () { PAD.trim(f, 1); }); q('.dr-ax').appendChild(r); sheet.ax[f] = { v: r.children[2], o: r.lastChild }; });
  N[0].addEventListener('click', function () { PAD.next(); if (!PAD.calibrating()) { shut(); setTimeout(open, 60); } }); N[1].textContent = t('stop'); N[1].addEventListener('click', function () { PAD.cancel(); sheet.w = null; }); sheet.N = N; sheet.q = q; put(); ui.root.appendChild(e); ui.pb.setAttribute('aria-expanded', 'true'); e.focus({ preventScroll: true });
}
/* 소수 3자리. -0.000 은 0.000 으로 */
function three(v) { var s = (+v || 0).toFixed(3); return +s === 0 ? '0.000' : (v > 0 ? '+' : '−') + s.replace('-', ''); }
function shut() { if (!sheet) return; var e = sheet.e; sheet = null; if (PAD) PAD.cancel(); e.remove(); if (ui) ui.pb.setAttribute('aria-expanded', 'false'); badge(); }
function show(p) {
  var w = p.wiz, s = p.sticks, k = w ? w.step + (w.wait ? '!' : '') + li() : '-'; [[s.lx, s.ly], [s.rx, s.ry]].forEach(function (v, i) { sheet.dots[i].style.transform = 'translate(' + (v[0] * 23).toFixed(1) + 'px,' + (-v[1] * 23).toFixed(1) + 'px)'; });
  var z = p.zero; sheet.q('.dr-zero').hidden = !z; if (z) { set(sheet.q('.dr-zero p'), t('z_' + (z.state || 0))); sheet.q('.dr-zero p').classList.toggle('is-ok', z.state === 'done' || z.state === 'skip'); sheet.Z[0].disabled = z.state === 'run'; sheet.Z[1].disabled = !z.set; z.axes.forEach(function (a) { set(sheet.ax[a.f].v, three(a.off)); set(sheet.ax[a.f].o, t('zo') + ' ' + three(a.out)); }); }
  if (sheet.w === k) return; sheet.w = k; sheet.q('.dr-main').hidden = !!w; sheet.q('.dr-wiz').hidden = !w; sheet.q('.dr-pv').hidden = !!w && !w.done; if (!w) return;
  sheet.q('.dr-wiz p').textContent = t(w.wait && w.step !== 'tilt' ? 'w_back' : 'w_' + w.step); sheet.q('.dr-wiz em').textContent = w.done ? '' : (w.n + 1) + ' / ' + (w.of - 1); var b = sheet.N[0]; b.hidden = !/^(center|tilt|range|done)$/.test(w.step); b.textContent = t(w.done ? 'fin' : w.step === 'tilt' ? 'skip' : 'next'); sheet.N[1].hidden = w.done;
}

/* ═ 7. 조작 ═ */
function idle() { key = {}; drag.id = null; drag.yaw = drag.tilt = 0; J.forEach(function (j) { j.id = null; j.x = j.y = 0; }); }
function seen(e) { if (e.pointerType !== 'touch' || touch) return; touch = true; R.classList.add('dr-touch'); }
function pad(p) {
  p.addEventListener('pointerdown', function (e) { seen(e); if (drag.id !== null || e.button > 0) return; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; try { p.setPointerCapture(e.pointerId); } catch (x) {} p.classList.add('is-on'); });
  p.addEventListener('pointermove', function (e) { if (e.pointerId !== drag.id) return; var k = lens * RAD / innerHeight * 1.15; drag.yaw -= (e.clientX - drag.x) * k; drag.tilt += (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { p.addEventListener(n, function (e) { if (e.pointerId === drag.id) { drag.id = null; p.classList.remove('is-on'); } }); });
  p.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false }); p.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}
function stick(s, j) {
  function to(e) { var q = s.getBoundingClientRect(), x = e.clientX - (q.left + q.right) / 2, y = e.clientY - (q.top + q.bottom) / 2, m = Math.hypot(x, y) || 1, k = Math.min(1, m / (q.width * .38)); j.x = x / m * k; j.y = y / m * k; }
  s.addEventListener('pointerdown', function (e) { if (j.id !== null || e.button > 0) return; e.preventDefault(); j.id = e.pointerId; try { s.setPointerCapture(j.id); } catch (x) {} to(e); s.classList.add('is-on'); });
  s.addEventListener('pointermove', function (e) { if (e.pointerId === j.id) to(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { s.addEventListener(n, function (e) { if (e.pointerId === j.id) { j.id = null; j.x = j.y = 0; s.classList.remove('is-on'); } }); });
  s.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}
function sticks() { for (var i = 0; i < 2; i++) { var b = ui.j[i].lastChild, v = J[i].x || J[i].y ? 'translate(' + (J[i].x * 30).toFixed(1) + 'px,' + (J[i].y * 30).toFixed(1) + 'px)' : ''; if (b._v !== v) b.style.transform = b._v = v; } }
var HOLD = /^(Key[WASDQE]|Arrow(Up|Down|Left|Right))$/, ONCE = { Digit1: 'cine', Digit2: 'std', Digit3: 'sport' };
function away(e) { var f = e.target; return R.classList.contains('usn-lock') || f && f.closest && f.closest('input:not([type=checkbox]),textarea,select,usn-select,dialog,[contenteditable],[role="dialog"],[role="listbox"],[role="menu"]') || $('.usn-menu,dialog[open]'); }
W.addEventListener('keydown', function (e) {
  if (!on || e.ctrlKey || e.metaKey || e.altKey) return; if (sheet && e.code === 'Escape') { shut(); e.preventDefault(); e.stopImmediatePropagation(); return; } if (away(e)) return; var c = e.code, b = e.target && e.target.closest && e.target.closest('button,a,[role="radio"],[role="switch"]');
  if (HOLD.test(c)) key[c] = 1;
  else if (ONCE[c]) speed(ONCE[c]);
  else if (c === 'KeyF' || c === 'KeyM') { if (!e.repeat) flight(c.slice(3)); } else if (c === 'KeyO') { if (!e.repeat) orbit(); } else if (c === 'KeyH') { if (!e.repeat) hush(!quiet); }
  else if (c === 'Space') { if (b) return; if (fly) fly.stop(); paint(); }
  else if (c === 'Escape') { if ($('.usn-morph.is-open,.usn-gear.is-open')) return; if (fly && fly.orbiting()) orbit(); else leave(); } else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
W.addEventListener('keyup', function (e) { delete key[e.code]; }, true); W.addEventListener('blur', function () { key = {}; });
D.addEventListener('visibilitychange', function () { key = {}; last = 0; });
new MutationObserver(function () { say(); }).observe(R, { attributes: true, attributeFilter: ['lang'] });

/* 검사와 다른 모듈이 쓰는 손잡이 */
W.USAN_DRONE = { version: '1.1', flight: flight, rescue: rescue, enter: enter, leave: leave, travel: function (id) { travel(X.places.filter(function (p) { return p.id === id; })[0] || null); }, orbit: orbit, speed: speed, hush: hush,
  state: function () { if (!on || !fly) return { on: on, busy: busy }; var s = fly.s; return { on: on, t: flown, veil: ui.root.classList.contains('is-veil'), world: world.id, pos: Object.assign({}, s.pos), agl: fly.agl(), yaw: s.yaw / RAD, tilt: s.tilt / RAD, speed: fly.speed(), tier: tier, orbit: !!fly.orbiting(), fly: fly.mode(), guard: fly.guard(), aid: fly.aid(), bank: s.bank / RAD, quiet: quiet, pad: info ? Object.assign({ sheet: !!sheet }, info, PAD.config()) : null, render: world.state ? world.state() : null }; },
  /* 검사용: 자리를 바로 옮긴다 */
  place: function (o) { if (fly) { Object.assign(fly.s.pos, o.pos || {}); if (o.yaw != null) fly.s.yaw = o.yaw * RAD; if (o.tilt != null) fly.s.tilt = o.tilt * RAD; fly.stop(); fly.step(0, {}); } } };
var q = QS.get('drone'); if (q && q !== '0') enter(q);
})();
