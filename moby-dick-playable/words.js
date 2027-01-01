/* 『모비 딕』 인터랙티브 시범편의 글 5개국어. 글은 이 파일에만 적는다
   차례: ko, en, ja, zh-TW, zh-CN
   근거: Herman Melville, Moby-Dick; or, The Whale (1851, 공유 저작물). ch 는 장 번호다
   badge: real 실제 지리(지금도 있는 곳을 그 자리에 찍음) · est 추정(소설이 바다 이름만 말해 자리는 짐작) · imag 상상(소설에도 자리가 없어 지어냄) */
export const LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
export const LANG_NAMES = ['한국어', 'English', '日本語', '繁體中文', '简体中文'];

export const UI = {
  title: ['모비 딕', 'Moby-Dick', '白鯨', '白鯨記', '白鲸'],
  by: ['허먼 멜빌의 소설 · 1851', 'The novel by Herman Melville · 1851', 'ハーマン・メルヴィルの小説 · 1851', '赫爾曼·梅爾維爾的小說 · 1851', '赫尔曼·梅尔维尔的小说 · 1851'],
  lead: ['안개 낀 해도를 한 구간씩 걷으며 포경선 피쿼드호의 항로를 따라갑니다.', 'Clear the fog from the chart one leg at a time and follow the whaler Pequod.', '霧に覆われた海図を一区間ずつ晴らし、捕鯨船ピークォド号の航路をたどります。', '一段一段撥開海圖上的霧，跟著捕鯨船皮廓德號航行。', '一段一段拨开海图上的雾，跟着捕鲸船裴廓德号航行。'],
  start: ['항해 시작', 'Set sail', '出航する', '啟航', '启航'],
  night: ['밤의 서재', 'Night library', '夜の書斎', '夜晚書房', '夜晚书房'],
  nightS: ['어두운 화면과 느린 카메라, 낮은 파도 소리', 'Dim screen, slow camera, low surf', '暗い画面とゆっくりしたカメラ、低い波音', '昏暗畫面、緩慢鏡頭與低沉海浪', '昏暗画面、缓慢镜头与低沉海浪'],
  bright: ['화면 밝기', 'Brightness', '画面の明るさ', '畫面亮度', '画面亮度'],
  timer: ['끄기 예약', 'Sleep timer', 'オフタイマー', '睡眠定時', '睡眠定时'],
  min: ['{n}분', '{n} min', '{n}分', '{n} 分鐘', '{n} 分钟'],
  left: ['{t} 뒤에 꺼집니다', 'Turns off in {t}', 'あと{t}で消えます', '{t} 後關閉', '{t} 后关闭'],
  exitN: ['항해로 돌아가기', 'Back to the voyage', '航海に戻る', '返回航程', '返回航程'],
  slept: ['편히 쉬세요. 화면을 누르면 다시 켜집니다.', 'Rest well. Tap the screen to wake it.', 'おやすみなさい。画面を押すと再び点きます。', '好好休息。輕觸畫面即可重新開啟。', '好好休息。轻触画面即可重新开启。'],
  play: ['재생', 'Play', '再生', '播放', '播放'],
  pause: ['일시정지', 'Pause', '一時停止', '暫停', '暂停'],
  sound: ['파도와 바람 소리', 'Waves and wind', '波と風の音', '海浪與風聲', '海浪与风声'],
  soundNo: ['이 브라우저에서는 소리를 낼 수 없습니다.', 'This browser cannot play the sound.', 'このブラウザでは音を出せません。', '這個瀏覽器無法播放聲音。', '此浏览器无法播放声音。'],
  voice: ['해설 음성', 'Narration', 'ナレーション', '旁白語音', '旁白语音'],
  voiceS: ['준비 중', 'In preparation', '準備中', '準備中', '准备中'],
  slider: ['항해 구간', 'Voyage progress', '航海の区間', '航程區段', '航程区段'],
  fogged: ['안개 속', 'In the fog', '霧の中', '霧中', '雾中'],
  ofN: ['{n}구간 / {m}', 'Leg {n} of {m}', '{n}区間 / {m}', '第 {n} 段 / {m}', '第 {n} 段 / {m}'],
  hintDrag: ['손잡이를 오른쪽으로 밀면 다음 구간의 안개가 걷힙니다', 'Slide the handle right to clear the next leg', 'つまみを右へ動かすと次の区間の霧が晴れます', '把滑桿向右推，下一段的霧就會散開', '把滑块向右推，下一段的雾就会散开'],
  hintLock: ['한 번에 한 구간씩 열립니다', 'Legs open one at a time', '一度に一区間ずつ開きます', '一次開啟一段', '一次开启一段'],
  guard: ['스포일러 차단', 'Spoiler guard', 'ネタバレ防止', '防劇透', '防剧透'],
  guardS: ['끄면 마지막 구간까지 모두 열립니다', 'Turning it off opens every leg to the end', 'オフにすると最後の区間まで開きます', '關閉後會開啟到最後一段', '关闭后会开启到最后一段'],
  gfx: ['그래픽', 'Graphics', '画質', '畫質', '画质'],
  auto: ['자동', 'Auto', '自動', '自動', '自动'], high: ['높음', 'High', '高', '高', '高'], std: ['표준', 'Standard', '標準', '標準', '标准'], eco: ['절약', 'Saver', '省電力', '省電', '省电'],
  capS: ['자막 크기', 'Caption size', '字幕の大きさ', '字幕大小', '字幕大小'],
  perf: ['성능 표시', 'Performance readout', '性能表示', '效能顯示', '性能显示'],
  lang: ['언어', 'Language', '言語', '語言', '语言'],
  full: ['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'],
  home: ['홈으로', 'Home', 'ホームへ', '回首頁', '回首页'],
  close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  again: ['다시 보기', 'Watch again', 'もう一度見る', '再看一次', '再看一次'],
  chap: ['소설 {n}장', 'Chapter {n}', '原作 第{n}章', '原著第 {n} 章', '原著第 {n} 章'],
  map: ['안개 지도', 'Fog chart', '霧の海図', '迷霧海圖', '迷雾海图'],
  scene: ['바다 장면. 끌면 둘러봅니다', 'Sea scene. Drag to look around', '海の場面。ドラッグで見回せます', '海上場景，拖曳可環視', '海上场景，拖动可环视'],
  basis: ['지도의 근거', 'How the map was made', '地図の根拠', '地圖的依據', '地图的依据'],
  nogl: ['이 브라우저에서는 3D 바다를 열 수 없습니다. 지도와 글은 그대로 볼 수 있습니다.', 'This browser cannot open the 3D sea. The chart and text still work.', 'このブラウザでは3Dの海を開けません。海図と文章はそのままご覧いただけます。', '這個瀏覽器無法開啟 3D 海洋，海圖與文字仍可瀏覽。', '此浏览器无法打开 3D 海洋，海图与文字仍可浏览。']
};

export const BADGE = {
  real: { n: ['실제 지리', 'Real place', '実在の地理', '真實地理', '真实地理'], d: ['지금도 있는 곳입니다. 좌표 그대로 찍었습니다.', 'It exists today and is marked at its true position.', '今も実在する場所です。実際の座標に置きました。', '至今仍存在的地點，依實際座標標示。', '至今仍存在的地点，按实际坐标标示。'] },
  est: { n: ['추정', 'Estimated', '推定', '推定', '推定'], d: ['소설이 바다 이름만 말한 곳입니다. 배의 자리와 점선 항로는 짐작입니다.', 'The novel names only the waters. The ship’s position and the dashed route are our estimate.', '原作は海の名前しか語りません。船の位置と点線の航路は推定です。', '原著只提到海域名稱，船的位置與虛線航路是推測。', '原著只提到海域名称，船的位置与虚线航路是推测。'] },
  imag: { n: ['상상', 'Imagined', '想像', '想像', '想象'], d: ['소설에도 자리가 나오지 않습니다. 이야기에 맞춰 지어낸 자리입니다.', 'Even the novel gives no position. We invented one to fit the story.', '原作にも場所は書かれていません。物語に合わせて作った位置です。', '原著也沒有寫明位置，是依故事虛構的地點。', '原著也没有写明位置，是依故事虚构的地点。'] }
};

/* at 배의 자리 [경도, 위도] · pin 이름표를 붙일 곳(없으면 at) · way 앞 구간에서 오는 길 */
export const LEGS = [
  { id: 'nantucket', badge: 'real', ch: '22', at: [-69.75, 41.05], pin: [-70.07, 41.28], way: [],
    n: ['난터킷', 'Nantucket', 'ナンタケット', '楠塔基特', '楠塔基特'], t: ['성탄절의 출항', 'Sailing on Christmas Day', 'クリスマスの出航', '聖誕節啟航', '圣诞节启航'],
    b: ['난터킷은 미국 매사추세츠 앞바다의 실제 섬입니다. 피쿼드호는 지어낸 배입니다.', 'Nantucket is a real island off Massachusetts. The Pequod is an invented ship.', 'ナンタケットは米国マサチューセッツ沖に実在する島です。ピークォド号は架空の船です。', '楠塔基特是美國麻薩諸塞州外海真實存在的島嶼，皮廓德號則是虛構的船。', '楠塔基特是美国马萨诸塞州外海真实存在的岛屿，裴廓德号则是虚构的船。'],
    c: [
      ['성탄절 정오 무렵, 포경선 피쿼드호가 난터킷 부두를 떠납니다.', 'Around noon on Christmas Day, the whaler Pequod leaves the wharf at Nantucket.', 'クリスマスの正午ごろ、捕鯨船ピークォド号がナンタケットの波止場を離れます。', '聖誕節正午前後，捕鯨船皮廓德號離開楠塔基特碼頭。', '圣诞节正午前后，捕鲸船裴廓德号离开楠塔基特码头。'],
      ['짧은 겨울 해가 지자 얼어붙는 물보라가 갑옷처럼 배를 감쌉니다.', 'The short winter day fades, and freezing spray cases the ship like armor.', '短い冬の日が暮れると、凍りつくしぶきが鎧のように船を包みます。', '短暫的冬日落下，結冰的浪花像盔甲般裹住船身。', '短暂的冬日落下，结冰的浪花像盔甲般裹住船身。'],
      ['선장 에이해브는 선실에서 나오지 않습니다.', 'Captain Ahab stays in his cabin, out of sight.', '船長エイハブは船室から出てきません。', '船長亞哈一直沒有走出艙房。', '船长亚哈一直没有走出舱房。']] },
  { id: 'azores', badge: 'est', ch: '51', at: [-30.5, 37.2], pin: [-28.0, 38.5], way: [[-66, 39.6], [-50, 39.4]],
    n: ['아조레스 앞바다', 'Off the Azores', 'アゾレス諸島沖', '亞速群島外海', '亚速尔群岛外海'], t: ['첫 번째 어장', 'The first cruising ground', '最初の漁場', '第一處漁場', '第一处渔场'],
    b: ['아조레스 제도는 실제로 있습니다. 소설에는 그 앞바다라고만 나와 배의 자리는 짐작했습니다.', 'The Azores are real. The novel says only “off the Azores,” so the ship’s position is a guess.', 'アゾレス諸島は実在します。原作には「沖」としか書かれていないため、船の位置は推定です。', '亞速群島真實存在。原著只寫「外海」，所以船的位置是推測。', '亚速尔群岛真实存在。原著只写“外海”，所以船的位置是推测。'],
    c: [
      ['피쿼드호가 천천히 훑은 어장 넷 가운데 첫째가 아조레스 앞바다입니다.', 'The Pequod slowly sweeps four cruising grounds. The first lies off the Azores.', 'ピークォド号がゆっくり巡る四つの漁場のうち、最初がアゾレス諸島沖です。', '皮廓德號緩緩巡過四處漁場，第一處就在亞速群島外海。', '裴廓德号缓缓巡过四处渔场，第一处就在亚速尔群岛外海。'],
      ['돛대 꼭대기에서는 망꾼이 고래가 뿜는 물기둥을 찾습니다.', 'From the mastheads, lookouts search for the spout of a whale.', '帆柱の上では、見張りが鯨の潮吹きを探しています。', '桅杆頂端，瞭望的人搜尋著鯨魚噴出的水柱。', '桅杆顶端，瞭望的人搜寻着鲸鱼喷出的水柱。'],
      ['배는 카보베르데와 라플라타강 어귀의 어장을 지나 남쪽으로 내려갑니다.', 'The ship works south past the grounds off Cape Verde and the Río de la Plata.', '船はカーボベルデ沖とラプラタ川河口の漁場を経て南へ下ります。', '船隻經過維德角與拉普拉塔河口的漁場，一路南下。', '船只经过佛得角与拉普拉塔河口的渔场，一路南下。']] },
  { id: 'carrol', badge: 'est', ch: '51', at: [-6.5, -24.5], pin: [-6.5, -24.5], way: [[-28.5, 25], [-28.5, 12], [-30.5, 0], [-31.5, -10], [-37, -24], [-49.5, -37.2], [-30, -34]],
    n: ['캐럴 어장', 'The Carrol Ground', 'キャロル漁場', '卡羅爾漁場', '卡罗尔渔场'], t: ['달밤의 물기둥', 'A spout by moonlight', '月夜の潮吹き', '月夜的水柱', '月夜的水柱'],
    b: ['소설은 이 어장이 세인트헬레나섬 남쪽에 있다고만 적었습니다. 그 설명에 맞는 바다에 찍었습니다.', 'The novel says only that this ground lies southerly from St. Helena. We marked open sea that fits.', '原作はこの漁場がセントヘレナ島の南にあるとだけ記しています。それに合う海に置きました。', '原著只說這處漁場在聖赫勒拿島以南，我們標在符合描述的海面。', '原著只说这处渔场在圣赫勒拿岛以南，我们标在符合描述的海面。'],
    c: [
      ['세인트헬레나섬 남쪽, 물결이 은빛 두루마리처럼 구르는 달밤입니다.', 'South of St. Helena, on a moonlit night, the waves roll by like scrolls of silver.', 'セントヘレナ島の南、波が銀の巻物のように転がる月夜です。', '聖赫勒拿島以南的月夜，波浪像銀色卷軸般翻滾。', '圣赫勒拿岛以南的月夜，波浪像银色卷轴般翻滚。'],
      ['뱃머리 저 앞에서 은빛 물기둥 하나가 솟습니다.', 'Far ahead of the bow, a single silvery jet rises.', '船首のはるか前方に、銀色の潮がひとすじ上がります。', '船頭遠方，升起一道銀白的水柱。', '船头远方，升起一道银白的水柱。'],
      ['돛을 올려 뒤쫓지만 그날 밤에는 다시 보이지 않습니다.', 'They crowd on sail and give chase, but it is not seen again that night.', '帆を上げて追いますが、その夜は二度と見えません。', '他們張滿帆追去，那一夜卻再也沒有看見。', '他们张满帆追去，那一夜却再也没有看见。']] },
  { id: 'cape', badge: 'real', ch: '51', at: [17.6, -36.6], pin: [18.47, -34.36], way: [[6, -33.5]],
    n: ['희망봉', 'Cape of Good Hope', '喜望峰', '好望角', '好望角'], t: ['폭풍의 곶', 'The cape of storms', '嵐の岬', '風暴之角', '风暴之角'],
    b: ['희망봉은 남아프리카공화국의 실제 곶입니다. 배는 그 남쪽 바다에 그렸습니다.', 'The Cape of Good Hope is a real headland in South Africa. The ship is drawn in the sea to its south.', '喜望峰は南アフリカ共和国に実在する岬です。船はその南の海に描きました。', '好望角是南非真實存在的岬角，船畫在它南方的海上。', '好望角是南非真实存在的岬角，船画在它南方的海上。'],
    c: [
      ['아프리카 남서쪽 끝자락의 희망봉에 이르자 바람이 거세집니다.', 'Near the Cape of Good Hope, in the southwest of Africa, the wind rises.', 'アフリカ南西部の喜望峰に近づくと、風が激しくなります。', '接近非洲西南端一帶的好望角時，風勢轉強。', '接近非洲西南端一带的好望角时，风势转强。'],
      ['이슈메일은 이곳을 옛 이름인 ‘폭풍의 곶’으로 불러야 한다고 말합니다.', 'Ishmael says it deserves its older name, the cape of storms.', 'イシュメールは、昔の名である「嵐の岬」と呼ぶべきだと語ります。', '以實瑪利說，這裡該用舊名「風暴之角」來稱呼。', '以实玛利说，这里该用旧名“风暴之角”来称呼。'],
      ['에이해브는 밧줄을 움켜쥔 채 몇 시간이고 바람 불어오는 쪽을 바라봅니다.', 'Gripping a shroud, Ahab gazes to windward for hours.', 'エイハブは索具を握りしめ、何時間も風上を見つめています。', '亞哈緊握繩索，一連幾個小時望著風來的方向。', '亚哈紧握绳索，一连几个小时望着风来的方向。']] },
  { id: 'crozet', badge: 'est', ch: '52', at: [48.2, -44.6], pin: [51.8, -46.4], way: [[32, -40.5]],
    n: ['크로제 제도 앞바다', 'Off the Crozets', 'クローゼー諸島沖', '克羅澤群島外海', '克罗泽群岛外海'], t: ['스쳐 가는 배', 'A passing ship', 'すれ違う船', '擦身而過的船', '擦身而过的船'],
    b: ['크로제 제도는 남인도양에 실제로 있습니다. 두 배가 만난 자리는 짐작했습니다.', 'The Crozets are real islands in the southern Indian Ocean. Where the two ships met is a guess.', 'クローゼー諸島は南インド洋に実在します。二隻が出会った位置は推定です。', '克羅澤群島位於南印度洋，真實存在。兩船相遇的位置是推測。', '克罗泽群岛位于南印度洋，真实存在。两船相遇的位置是推测。'],
    c: [
      ['희망봉에서 남동쪽으로 내려온 바다, 앞쪽에서 돛 하나가 떠오릅니다.', 'Southeast of the Cape, a sail looms ahead.', '喜望峰から南東へ下った海で、前方に帆がひとつ現れます。', '從好望角往東南，前方海面浮現一面船帆。', '从好望角往东南，前方海面浮现一面船帆。'],
      ['오래 바다를 떠돌아 하얗게 바랜 포경선 앨버트로스호입니다.', 'It is the Albatross, a whaler bleached white by her long years at sea.', '長い航海で白く色あせた捕鯨船、アルバトロス号です。', '那是在海上漂泊太久而褪成白色的捕鯨船信天翁號。', '那是在海上漂泊太久而褪成白色的捕鲸船信天翁号。'],
      ['흰 고래를 보았느냐는 물음에 답하려던 선장이 확성 나팔을 바다에 떨어뜨립니다.', 'Asked about the White Whale, her captain lifts his trumpet to answer and drops it into the sea.', '白い鯨を見たかと問われ、答えようとした船長は拡声ラッパを海に落とします。', '被問起白鯨時，對方船長正要回答，卻把傳聲筒掉進了海裡。', '被问起白鲸时，对方船长正要回答，却把传声筒掉进了海里。']] },
  { id: 'sunda', badge: 'real', ch: '87', at: [104.7, -6.65], pin: [105.8, -5.95], way: [[70, -35], [88, -20], [100, -9.5]],
    n: ['순다 해협', 'Sunda Strait', 'スンダ海峡', '巽他海峽', '巽他海峡'], t: ['수평선의 고래 떼', 'Whales along the horizon', '水平線の鯨の群れ', '海平線上的鯨群', '海平线上的鲸群'],
    b: ['순다 해협은 인도네시아 수마트라섬과 자바섬 사이의 실제 해협입니다.', 'Sunda Strait is a real passage between Sumatra and Java in Indonesia.', 'スンダ海峡はインドネシアのスマトラ島とジャワ島の間に実在する海峡です。', '巽他海峽是印尼蘇門答臘島與爪哇島之間真實存在的海峽。', '巽他海峡是印度尼西亚苏门答腊岛与爪哇岛之间真实存在的海峡。'],
    c: [
      ['수마트라와 자바 사이의 좁은 바닷길, 순다 해협에 다가섭니다.', 'The Pequod nears Sunda Strait, the narrow passage between Sumatra and Java.', 'スマトラとジャワの間の狭い海路、スンダ海峡に近づきます。', '船駛近蘇門答臘與爪哇之間的狹窄水道，巽他海峽。', '船驶近苏门答腊与爪哇之间的狭窄水道，巽他海峡。'],
      ['수평선을 따라 고래들이 뿜는 물기둥이 커다란 반원으로 늘어섭니다.', 'Along the horizon, whale spouts line up in a great half circle.', '水平線に沿って、鯨の潮吹きが大きな半円を描いて並びます。', '沿著海平線，鯨魚噴出的水柱排成巨大的半圓。', '沿着海平线，鲸鱼喷出的水柱排成巨大的半圆。'],
      ['선원들은 보트를 내릴 준비를 하고, 배는 떼를 뒤쫓습니다.', 'The crew make the boats ready, and the ship presses after the herd.', '乗組員はボートを下ろす支度をし、船は群れを追います。', '船員準備放下小艇，大船緊追著鯨群。', '船员准备放下小艇，大船紧追着鲸群。']] },
  { id: 'japan', badge: 'est', ch: '119', at: [146, 30], pin: [146, 30], way: [[105.75, -5.95], [106.6, -4.8], [108.9, -3.3], [108.7, -1], [108, 4], [112.5, 11], [117.8, 16], [119.4, 19.6], [121.3, 21.2], [126, 23], [137, 27]],
    n: ['일본의 바다', 'The seas of Japan', '日本の海', '日本海域', '日本海域'], t: ['태풍의 밤', 'The night of the typhoon', '台風の夜', '颱風之夜', '台风之夜'],
    b: ['소설에는 ‘일본의 바다’라고만 나옵니다. 배가 지났을 길을 따라 짐작한 자리입니다.', 'The novel says only “Japanese seas.” We estimated a point along the likely route.', '原作には「日本の海」としか書かれていません。通ったと思われる航路から推定した位置です。', '原著只寫「日本的海」，這是沿著可能的航路推測的位置。', '原著只写“日本的海”，这是沿着可能的航路推测的位置。'],
    c: [
      ['맑던 바다에 태풍이 들이닥쳐 저녁 무렵 돛이 찢겨 나갑니다.', 'A typhoon breaks over a clear sea, and by evening the sails are torn away.', '晴れていた海に台風が襲いかかり、夕方には帆が引き裂かれます。', '晴朗的海面突然颳起颱風，傍晚時船帆已被撕裂。', '晴朗的海面突然刮起台风，傍晚时船帆已被撕裂。'],
      ['활대 끝마다 창백한 불꽃이 맺히고, 세 돛대가 촛불처럼 빛납니다.', 'Pale fire tips every yardarm, and the three masts glow like candles.', '帆桁の先ごとに青白い炎が宿り、三本の帆柱が蝋燭のように光ります。', '每根橫桁的末端都凝著蒼白火焰，三根桅杆像蠟燭般發光。', '每根横桁的末端都凝着苍白火焰，三根桅杆像蜡烛般发光。'],
      ['폭풍 속에서 뾰족한 끝에 생기는 방전, ‘세인트엘모의 불’입니다.', 'It is St. Elmo’s fire, an electrical discharge that forms on pointed tips in a storm.', '嵐の中で尖った先端に生じる放電、「セントエルモの火」です。', '那是暴風雨中在尖端產生的放電現象，稱為「聖艾爾摩之火」。', '那是暴风雨中在尖端产生的放电现象，称为“圣艾尔摩之火”。']] },
  { id: 'line', badge: 'imag', ch: '133–134', at: [174.5, 0], pin: [174.5, 0], way: [[158, 19], [168, 8]],
    n: ['적도의 태평양', 'The equatorial Pacific', '赤道の太平洋', '赤道太平洋', '赤道太平洋'], t: ['흰 고래', 'The White Whale', '白い鯨', '白鯨', '白鲸'],
    b: ['소설은 적도 부근의 어장이라고만 할 뿐 만난 자리를 밝히지 않습니다. 이 점과 배, 보트, 고래 사이의 거리는 지어낸 것입니다.', 'The novel speaks of a fishing ground near the equator but never gives the spot. This point, and the distances between ship, boat and whale, are invented.', '原作は赤道付近の漁場とするだけで、出会った場所を明かしません。この点と、船・ボート・鯨の距離は創作です。', '原著只提到赤道附近的漁場，沒有說明相遇的地點。這個點，以及船、小艇與鯨魚之間的距離，都是虛構。', '原著只提到赤道附近的渔场，没有说明相遇的地点。这个点，以及船、小艇与鲸鱼之间的距离，都是虚构。'],
    c: [
      ['적도에 가까운 태평양, 파란 수면 아래가 하얗게 밝아 옵니다.', 'In the Pacific near the equator, something white brightens beneath the blue surface.', '赤道に近い太平洋、青い水面の下が白く明るんできます。', '接近赤道的太平洋，藍色海面下漸漸泛白。', '接近赤道的太平洋，蓝色海面下渐渐泛白。'],
      ['깊은 곳에서 치솟은 흰 고래가 온몸을 물 밖으로 드러냅니다.', 'Rising from the depths, the White Whale hurls his whole body out of the sea.', '深みから突き上がった白い鯨が、全身を水の上に現します。', '白鯨從深處竄升，整個身軀躍出海面。', '白鲸从深处窜升，整个身躯跃出海面。'],
      ['물보라는 빙하처럼 번쩍이다가 소나기의 안개처럼 스러집니다.', 'The spray glitters like a glacier, then fades like the mist of a shower.', 'しぶきは氷河のようにきらめき、にわか雨の霧のように消えていきます。', '水花像冰川般閃耀，隨後如陣雨的薄霧般消散。', '水花像冰川般闪耀，随后如阵雨的薄雾般消散。'],
      ['이 뒤의 이야기는 책에 남겨 둡니다.', 'What follows is left to the book.', 'この先の物語は、本の中に残しておきます。', '接下來的故事，就留在書裡。', '接下来的故事，就留在书里。']] }
];
