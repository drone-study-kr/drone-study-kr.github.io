/* 비교 쪽과 실시간 쪽이 함께 쓰는 글. 차례는 ko en ja zh-TW zh-CN */
export const LANGS = { ko: '한국어', en: 'English', ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
const K = Object.keys(LANGS), t = (...a) => Object.fromEntries(K.map((k, i) => [k, a[i]]));
export const SCENES = {
  rome: { color: '#A3625A', name: t('로마 제국', 'Roman Empire', 'ローマ帝国', '羅馬帝國', '罗马帝国'), sub: t('콜로세움과 군단', 'The Colosseum and a legion', 'コロッセウムと軍団', '圓形競技場與軍團', '圆形竞技场与军团'), when: t('서기 100년 무렵', 'c. AD 100', '西暦100年頃', '西元100年前後', '公元100年前后'),
    about: t('해를 등진 콜로세움으로 다섯 줄 종대가 걸어간다. 창끝과 군기, 횃불에 물든 아치가 윤곽으로 읽힌다.', 'A column five men wide marches toward the backlit Colosseum. Spear tips, standards and torch-lit arches read as outlines.', '逆光のコロッセウムへ五列縦隊が進む。槍の穂先と軍旗、松明に染まるアーチが輪郭で見える。', '五列縱隊走向逆光中的圓形競技場。槍尖、軍旗與火光映照的拱門以輪廓呈現。', '五列纵队走向逆光中的圆形竞技场。枪尖、军旗与火光映照的拱门以轮廓呈现。') },
  sail: { color: '#56779B', name: t('대항해시대', 'Age of Exploration', '大航海時代', '大航海時代', '大航海时代'), sub: t('범선과 밤으로 넘어가는 바다', 'Sailing ships at dusk', '帆船と暮れゆく海', '帆船與入夜的海', '帆船与入夜的海'), when: t('1498년', '1498', '1498年', '1498年', '1498年'),
    about: t('범선 다섯 척이 바위 곶 앞을 지난다. 해가 비치는 물길 위에 돛의 윤곽이 선다.', 'Five ships pass a rocky cape, their sails outlined against the sunlit water.', '五隻の帆船が岩の岬の前を通る。日の映る水面に帆の輪郭が立つ。', '五艘帆船駛過岩岬，風帆的輪廓映在日光照亮的水道上。', '五艘帆船驶过岩岬，风帆的轮廓映在日光照亮的水道上。') },
  hansan: { color: '#56779B', name: t('한국사', 'Korean History', '韓国史', '韓國史', '韩国史'), sub: t('한산도 학익진과 거북선', 'Crane-wing formation at Hansando', '閑山島の鶴翼陣と亀甲船', '閑山島鶴翼陣與龜船', '闲山岛鹤翼阵与龟船'), when: t('1592년', '1592', '1592年', '1592年', '1592年'),
    about: t('판옥선이 두 날개로 벌려 서고 거북선이 앞에 선다. 실제 전투는 낮에 있었고, 하늘빛은 연출이다.', 'Panokseon warships open into two wings with turtle ships in front. The battle took place by day; the dark sky is a stylistic choice.', '板屋船が両翼に開き、亀甲船が前に立つ。実際の戦いは昼で、空の色は演出である。', '板屋船向兩翼展開，龜船居前。實際戰鬥發生在白天，天色為演出效果。', '板屋船向两翼展开，龟船居前。实际战斗发生在白天，天色为演出效果。') },
};
export const T = {
  title: t('대표 3편 시네마틱 샘플', 'Cinematic samples: three works', '代表3編 シネマティック・サンプル', '代表三篇 電影感樣片', '代表三篇 电影感样片'),
  lead: t('같은 모형, 같은 카메라를 얹기 전과 후로 나란히 봅니다. 사진 위를 좌우로 밀면 경계가 움직입니다.', 'The same models and cameras, before and after. Slide across a picture to move the divider.', '同じ模型、同じカメラを適用前と後で見比べます。画像の上を左右になぞると境目が動きます。', '以相同的模型與鏡頭並列比較套用前後。在圖上左右滑動即可移動分界線。', '以相同的模型与镜头并列比较应用前后。在图上左右滑动即可移动分界线。'),
  before: t('전', 'Before', '前', '前', '前'), after: t('후', 'After', '後', '後', '后'), pc: t('PC', 'PC', 'PC', 'PC', 'PC'), phone: t('휴대폰', 'Phone', 'スマホ', '手機', '手机'),
  cuts: [t('원경', 'Far', '遠景', '遠景', '远景'), t('중경', 'Middle', '中景', '中景', '中景'), t('원경 · 높은 곳', 'Far, raised', '遠景・高所', '遠景・高處', '远景・高处')], cutsHansan: [t('원경 · 높은 곳', 'Far, raised', '遠景・高所', '遠景・高處', '远景・高处'), t('중경', 'Middle', '中景', '中景', '中景'), t('원경', 'Far', '遠景', '遠景', '远景')],
  live: t('실시간으로 보기', 'Open live scene', 'リアルタイムで見る', '即時觀看', '实时观看'), clip: t('영상 15초', '15-second clip', '15秒の映像', '15秒影片', '15秒视频'), now: t('지금 공개된 화면', 'Currently published view', '現在公開中の画面', '目前公開的畫面', '目前公开的画面'), divider: t('전후 경계', 'Before/after divider', '前後の境目', '前後分界', '前后分界'),
  speed: t('한 장을 그리는 시간과 프레임 속도', 'Frame time and frame rate', '1フレームの時間とフレームレート', '單格繪製時間與幀率', '单帧绘制时间与帧率'), scene: t('장면', 'Scene', '場面', '場景', '场景'), view: t('모습', 'Look', '表示', '畫面', '画面'), tier: t('그래픽', 'Graphics', '画質', '畫質', '画质'), lang: t('언어', 'Language', '言語', '語言', '语言'), set: t('설정', 'Settings', '設定', '設定', '设置'),
  low: t('저사양', 'Low', '低', '低', '低'), medium: t('보통', 'Medium', '中', '中', '中'), high: t('고사양', 'High', '高', '高', '高'),
  gpu: t('그래픽카드', 'Graphics card', 'グラフィックカード', '顯示卡', '显卡'), server: t('검사 서버 · 그래픽카드 없음', 'Test server, no graphics card', '検査サーバー・GPUなし', '測試伺服器・無顯示卡', '测试服务器・无显卡'),
  serverNote: t('검사 서버는 그래픽카드가 없어 몹시 느립니다. 전과 후가 몇 배 차이인지 견주는 데만 씁니다.', 'The test server has no graphics card and is very slow. Use it only to compare before with after.', '検査サーバーはGPUがなく非常に遅いため、前後の比較にだけ使います。', '測試伺服器沒有顯示卡，速度很慢，僅供比較前後差異。', '测试服务器没有显卡，速度很慢，仅供比较前后差异。'),
  phoneNote: t('실제 휴대폰에서는 아직 재지 않았습니다. 실시간 화면의 ⚙에서 이 기기의 속도를 잴 수 있습니다.', 'Not yet measured on a real phone. Use ⚙ in the live scene to measure this device.', '実際のスマホではまだ計測していません。リアルタイム画面の⚙でこの端末の速度を測れます。', '尚未在實際手機上測量。可在即時畫面的⚙中測量本裝置的速度。', '尚未在实际手机上测量。可在实时画面的⚙中测量本设备的速度。'),
  bench: t('이 기기에서 재기', 'Measure this device', 'この端末で計測', '測量本裝置', '测量本设备'), copy: t('결과 복사', 'Copy results', '結果をコピー', '複製結果', '复制结果'), copied: t('복사함', 'Copied', 'コピー済み', '已複製', '已复制'), run: t('재는 중', 'Measuring', '計測中', '測量中', '测量中'), wait: t('불러오는 중', 'Loading', '読み込み中', '載入中', '加载中'), fail: t('이 기기에서는 3D 장면을 열 수 없습니다', 'This device cannot open the 3D scene', 'この端末では3D場面を開けません', '此裝置無法開啟3D場景', '此设备无法打开3D场景'),
  play: t('재생', 'Play', '再生', '播放', '播放'), pause: t('일시정지', 'Pause', '一時停止', '暫停', '暂停'), seek: t('장면 이동', 'Seek', '再生位置', '播放位置', '播放位置'), list: t('비교 쪽으로', 'Back to comparison', '比較ページへ', '回到比較頁', '回到比较页'),
  note: t('배와 병사의 수, 거리와 섬의 배치, 하늘빛은 보기 쉽게 고친 모식 재현입니다.', 'Numbers of ships and soldiers, streets, islands and sky colour are schematic.', '船や兵の数、街路や島の配置、空の色は見やすく整えた模式再現です。', '船隻與士兵數量、街道與島嶼位置、天色皆為便於觀看的示意重現。', '船只与士兵数量、街道与岛屿位置、天色均为便于观看的示意重现。'),
};
export const startLang = () => { const q = new URLSearchParams(location.search).get('lang') || navigator.language || 'ko'; return K.find(k => k.toLowerCase() === q.toLowerCase()) || (/^zh/i.test(q) ? /tw|hk|hant/i.test(q) ? 'zh-TW' : 'zh-CN' : K.find(k => q.startsWith(k)) || 'en'); };
