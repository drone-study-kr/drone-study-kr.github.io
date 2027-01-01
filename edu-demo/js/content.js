/* 납품 데모의 내용. 글은 언제나 [한국어, English, 日本語, 繁體中文, 简体中文] 차례다.
   c:1 = 확실(직접 재거나 기록으로 남아 있고, 자료끼리 어긋나지 않는 값), c:0 = 추정(범위·계산·해석이거나 자료마다 다른 값)
   g:1 = 교사용 가이드 한 장에 싣는 팩트
   대멸종과 인류 이동의 제목·본문은 본편(assets/wordbook/*.json)의 글과 같다. tools/qa.py 가 비교한다 */
(function (W) {
'use strict';
var S = {
  ics: { n: ['국제층서위원회 연대층서표 v2024/12', 'ICS Chronostratigraphic Chart v2024/12', '国際層序委員会 年代層序表 v2024/12', '國際地層委員會年代地層表 v2024/12', '国际地层委员会年代地层表 v2024/12'], y: 2024, r: 'International Commission on Stratigraphy, International Chronostratigraphic Chart v2024/12', u: 'https://stratigraphy.org/chart' },
  bar: { n: 'Barnosky et al., Nature', y: 2011, r: 'Barnosky A. D. et al., Has the Earth’s sixth mass extinction already arrived?, Nature 471, 51–57', u: 'https://doi.org/10.1038/nature09678' },
  sta: { n: 'Stanley, PNAS', y: 2016, r: 'Stanley S. M., Estimates of the magnitudes of major marine mass extinctions in earth history, PNAS 113, E6325–E6334', u: 'https://doi.org/10.1073/pnas.1613094113' },
  bur: { n: 'Burgess et al., PNAS', y: 2014, r: 'Burgess S. D., Bowring S., Shen S.-z., High-precision timeline for Earth’s most severe extinction, PNAS 111, 3316–3321', u: 'https://doi.org/10.1073/pnas.1317692111' },
  bla: { n: 'Blackburn et al., Science', y: 2013, r: 'Blackburn T. J. et al., Zircon U-Pb geochronology links the end-Triassic extinction with the Central Atlantic Magmatic Province, Science 340, 941–945', u: 'https://doi.org/10.1126/science.1234204' },
  sch: { n: 'Schulte et al., Science', y: 2010, r: 'Schulte P. et al., The Chicxulub asteroid impact and mass extinction at the Cretaceous-Paleogene boundary, Science 327, 1214–1218', u: 'https://doi.org/10.1126/science.1177265' },
  enc: { n: ['한국민족문화대백과사전 ‘경주 첨성대’', 'Encyclopedia of Korean Culture', '韓国民族文化大百科事典「慶州瞻星台」', '韓國民族文化大百科辭典「慶州瞻星臺」', '韩国民族文化大百科辞典“庆州瞻星台”'], y: ['2027년 열람', 'accessed 2027', '2027年閲覧', '2027年查閱', '2027年查阅'], r: '한국학중앙연구원, 한국민족문화대백과사전, 경주 첨성대', u: 'https://encykorea.aks.ac.kr/Article/E0002925' },
  sgn: { n: ['한국학중앙연구원 국가유산 해설 ‘경주 첨성대’', 'Academy of Korean Studies, heritage notes', '韓国学中央研究院 国家遺産解説「慶州瞻星台」', '韓國學中央研究院國家遺產解說「慶州瞻星臺」', '韩国学中央研究院国家遗产解说“庆州瞻星台”'], y: ['2027년 열람', 'accessed 2027', '2027年閲覧', '2027年查閱', '2027年查阅'], r: '한국학중앙연구원, 한국 국가유산 안내문, 경주 첨성대', u: 'https://dh.aks.ac.kr/~heritage/wiki/index.php/경주_첨성대' },
  khs: { n: ['국가유산청 첨성대 3D 자료', 'Korea Heritage Service, 3D data', '国家遺産庁 瞻星台3D資料', '國家遺產廳瞻星臺3D資料', '国家遗产厅瞻星台3D资料'], y: 2025, r: '국가유산청, 국가유산 3D에셋 서라벌 천년왕경 첨성대, 공공데이터포털', u: 'https://www.data.go.kr/data/15165324/fileData.do' },
  yus: { n: ['일연, 『삼국유사』', 'Iryeon, Samguk yusa', '一然『三国遺事』', '一然《三國遺事》', '一然《三国遗事》'], y: ['1281년 무렵', 'about 1281', '1281年ごろ', '約1281年', '约1281年'], r: '일연, 『삼국유사』(김광태 2013에서 재인용)', u: 'https://doi.org/10.5303/PKAS.2013.28.2.025' },
  kim: { n: ['김광태, 천문학논총', 'Kim K.-T., Publ. Korean Astron. Soc.', '金光泰『天文学論叢』', '金光泰《天文學論叢》', '金光泰《天文学论丛》'], y: 2013, r: '김광태, 첨성대 수치와 역할에 대한 연구, 천문학논총 28, 25–36', u: 'https://doi.org/10.5303/PKAS.2013.28.2.025' },
  ric: { n: 'Richter et al., Nature', y: 2017, r: 'Richter D. et al., The age of the hominin fossils from Jebel Irhoud, Morocco, and the origins of the Middle Stone Age, Nature 546, 293–296', u: 'https://doi.org/10.1038/nature22335' },
  sun: { n: 'Sun et al., PNAS', y: 2021, r: 'Sun X. et al., Ancient DNA and multimethod dating confirm the late arrival of anatomically modern humans in southern China, PNAS 118 (PMC7923607)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7923607' },
  gan: { n: 'Gandini et al., Science Advances', y: 2025, r: 'Gandini F. et al., Genomic evidence supports the “long chronology” for the peopling of Sahul, Science Advances 11, eady9493', u: 'https://doi.org/10.1126/sciadv.ady9493' },
  myl: { n: 'Mylopotamitaki et al., Nature', y: 2024, r: 'Mylopotamitaki D. et al., Homo sapiens reached the higher latitudes of Europe by 45,000 years ago, Nature 626, 341–346', u: 'https://doi.org/10.1038/s41586-023-06923-7' },
  yan: { n: 'Yang et al., Current Biology', y: 2017, r: 'Yang M. A. et al., 40,000-year-old individual from Asia provides insight into early population structure in Eurasia, Current Biology 27, 3202–3208', u: 'https://doi.org/10.1016/j.cub.2017.09.030' },
  sik: { n: 'Sikora et al., Nature', y: 2019, r: 'Sikora M. et al., The population history of northeastern Siberia since the Pleistocene, Nature 570, 182–188', u: 'https://doi.org/10.1038/s41586-019-1279-z' },
  pig: { n: 'Pigati et al., Science', y: 2023, r: 'Pigati J. S. et al., Independent age estimates resolve the controversy of ancient human footprints at White Sands, Science 382, 73–75', u: 'https://doi.org/10.1126/science.adh5007' },
  bun: { n: 'Bunbury et al., PNAS', y: 2022, r: 'Bunbury M. M. E., Petchey F., Bickler S. H., A new chronology for the Māori settlement of Aotearoa (NZ), PNAS 119, e2207609119', u: 'https://doi.org/10.1073/pnas.2207609119' }
};

var X = {};

/* ───────── 1. 다섯 번의 대멸종 ───────── */
X.extinction = {
  title: ['다섯 번의 대멸종', 'Five Mass Extinctions', '五度の大量絶滅', '五次大滅絕', '五次大灭绝'],
  lead: ['100종이 살던 바다에서 몇 종이 사라졌을까', 'Of 100 species in the sea, how many were lost?', '100種のうち、何種が消えたのか', '100個物種中，有多少消失了？', '100个物种中，有多少消失了？'],
  place: ['과학관', 'Science centres', '科学館', '科學館', '科学馆'],
  steps: [
    { lost: [86, 86], at: 445000000,
      f: [
        { c: 1, g: 1, s: ['ics'], t: ['국제 표준 연대표는 오르도비스기의 마지막 시기가 445,200,000년 전에 시작됐다고 적는다. 오차는 900,000년이다.', 'The international standard time chart puts the start of the last stage of the Ordovician at 445,200,000 years ago, with an error of 900,000 years.', '国際標準の年代表は、オルドビス紀の最後の時期が445,200,000年前に始まったと記す。誤差は900,000年。', '國際標準年代表記載，奧陶紀的最後一個時期始於445,200,000年前，誤差為900,000年。', '国际标准年代表记载，奥陶纪的最后一个时期始于445,200,000年前，误差为900,000年。'] },
        { c: 0, s: ['bar'], t: ['종의 약 86%가 사라졌다.', 'About 86% of species disappeared.', '種の約86%が消えた。', '約86%的物種消失。', '约86%的物种消失。'] },
        { c: 0, s: ['bar'], t: ['빙하기와 간빙기가 되풀이되며 해수면이 오르내린 것을 원인으로 꼽는다.', 'The likely cause is sea level rising and falling as ice ages came and went.', '氷期と間氷期が繰り返され、海面が上下したことが原因とされる。', '一般認為原因是冰期與間冰期交替，海平面隨之升降。', '一般认为原因是冰期与间冰期交替，海平面随之升降。'] } ] },
    { lost: [75, 75], at: 372000000,
      f: [
        { c: 1, g: 1, s: ['ics'], t: ['데본기의 마지막 시기는 372,150,000년 전에 시작해 358,860,000년 전에 끝났다.', 'The last stage of the Devonian began 372,150,000 years ago and ended 358,860,000 years ago.', 'デボン紀の最後の時期は372,150,000年前に始まり、358,860,000年前に終わった。', '泥盆紀的最後一個時期始於372,150,000年前，結束於358,860,000年前。', '泥盆纪的最后一个时期始于372,150,000年前，结束于358,860,000年前。'] },
        { c: 0, s: ['bar'], t: ['종의 약 75%가 사라졌다.', 'About 75% of species disappeared.', '種の約75%が消えた。', '約75%的物種消失。', '约75%的物种消失。'] },
        { c: 0, s: ['bar'], t: ['육지 식물이 퍼지면서 기후와 바닷속 산소가 바뀌었다는 설명이 있다.', 'One explanation is that spreading land plants changed the climate and the oxygen in the sea.', '陸上植物の広がりが気候と海の酸素を変えたとする説がある。', '有一種解釋認為，陸地植物擴展改變了氣候與海中的氧氣。', '有一种解释认为，陆地植物扩展改变了气候与海中的氧气。'] } ] },
    { lost: [81, 96], at: 251900000,
      f: [
        { c: 1, g: 1, s: ['ics'], t: ['페름기가 끝난 때는 251,902,000년 전이다. 오차는 24,000년이다.', 'The Permian ended 251,902,000 years ago, give or take 24,000 years.', 'ペルム紀の終わりは251,902,000年前。誤差は24,000年。', '二疊紀結束於251,902,000年前，誤差為24,000年。', '二叠纪结束于251,902,000年前，误差为24,000年。'] },
        { c: 0, g: 1, s: ['sta', 'bar'], t: ['바다 생물 종의 81%에서 96%가 사라졌다. 계산 방법에 따라 값이 다르다.', 'Between 81% and 96% of marine species were lost. The figure depends on how it is calculated.', '海の種の81%から96%が消えた。計算の方法によって値が違う。', '81%至96%的海洋物種消失，數值因計算方法而異。', '81%至96%的海洋物种消失，数值因计算方法而异。'] },
        { c: 0, s: ['bur'], t: ['멸종은 약 60,000년 동안 이어졌다. 오차가 48,000년이라 이보다 훨씬 짧거나 길었을 수도 있다.', 'It lasted about 60,000 years. With an error of 48,000 years, it may have been much shorter or longer.', '絶滅は約60,000年続いた。誤差が48,000年あり、これよりずっと短かった可能性も、長かった可能性もある。', '滅絕持續約60,000年，誤差達48,000年，實際可能短得多，也可能長得多。', '灭绝持续约60,000年，误差达48,000年，实际可能短得多，也可能长得多。'] } ] },
    { lost: [80, 80], at: 201400000,
      f: [
        { c: 1, s: ['ics'], t: ['트라이아스기가 끝난 때는 201,400,000년 전이다. 오차는 200,000년이다.', 'The Triassic ended 201,400,000 years ago, give or take 200,000 years.', '三畳紀の終わりは201,400,000年前。誤差は200,000年。', '三疊紀結束於201,400,000年前，誤差為200,000年。', '三叠纪结束于201,400,000年前，误差为200,000年。'] },
        { c: 1, g: 1, s: ['bla'], t: ['대서양 중앙부의 큰 화산 활동이 멸종과 같은 때에 시작됐다.', 'Vast eruptions along the future Atlantic began at the same time as the extinction.', '大西洋中央部の大規模な火山活動が、絶滅と同じ時期に始まった。', '大西洋中部的大規模火山活動與滅絕同時開始。', '大西洋中部的大规模火山活动与灭绝同时开始。'] },
        { c: 0, s: ['bar'], t: ['종의 약 80%가 사라졌다.', 'About 80% of species disappeared.', '種の約80%が消えた。', '約80%的物種消失。', '约80%的物种消失。'] } ] },
    { lost: [76, 76], at: 66000000,
      f: [
        { c: 1, s: ['ics'], t: ['백악기가 끝난 때는 66,000,000년 전이다.', 'The Cretaceous ended 66,000,000 years ago.', '白亜紀の終わりは66,000,000年前。', '白堊紀結束於66,000,000年前。', '白垩纪结束于66,000,000年前。'] },
        { c: 1, g: 1, s: ['sch'], t: ['그때 지금의 멕시코 유카탄반도에 소행성이 충돌했다.', 'At that time an asteroid struck what is now the Yucatán Peninsula, Mexico.', 'そのとき、今のメキシコ・ユカタン半島に小惑星が衝突した。', '當時一顆小行星撞擊今日墨西哥的猶加敦半島。', '当时一颗小行星撞击今日墨西哥的尤卡坦半岛。'] },
        { c: 0, s: ['bar'], t: ['종의 약 76%가 사라졌다.', 'About 76% of species disappeared.', '種の約76%が消えた。', '約76%的物種消失。', '约76%的物种消失。'] } ] }
  ],
  note: ['그림 한 마리가 100종 가운데 한 종을 뜻합니다. 실제 생물의 종류와 수를 그린 것이 아닙니다.', 'Each figure stands for one species in a hundred. It is not a picture of the actual animals or their numbers.', '1匹が100種のうちの1種を表します。実際の生き物の種類や数ではありません。', '每個圖形代表100個物種中的一種，並非實際的生物種類與數量。', '每个图形代表100个物种中的一种，并非实际的生物种类与数量。'],
  sure: ['몇 종이 사라졌는지는 모두 추정입니다. 그래서 여기서는 아무도 사라지지 않습니다.', 'Every figure for species lost is an estimate, so in this view nothing disappears.', '消えた種の数はすべて推定です。そのため、この表示では何も消えません。', '消失了多少物種全屬推估，因此在這個畫面中沒有任何生物消失。', '消失了多少物种全属推估，因此在这个画面中没有任何生物消失。'],
  guide: {
    aims: [
      ['다섯 번의 대멸종이 일어난 차례를 말할 수 있다.', 'Put the five mass extinctions in order.', '五度の大量絶滅の順番を言える。', '能說出五次大滅絕的先後順序。', '能说出五次大灭绝的先后顺序。'],
      ['연대는 측정값이고 사라진 비율은 추정값인 까닭을 설명할 수 있다.', 'Explain why the dates are measured but the share of species lost is estimated.', '年代は測定値で、消えた割合は推定値である理由を説明できる。', '能解釋為何年代是測量值，而消失比例是推估值。', '能解释为何年代是测量值，而消失比例是推估值。'] ],
    flow: [
      ['“지금까지 지구에 살았던 종 가운데 얼마나 남아 있을까?” 하고 묻고 저마다 숫자를 적는다.', 'Ask: “Of all species that ever lived, how many are still here?” Everyone writes a number.', '「これまで地球に生きた種のうち、どれくらい残っているか」と問い、各自が数を書く。', '提問：「曾在地球上生活的物種，現在還剩多少？」每人寫下一個數字。', '提问：“曾在地球上生活的物种，现在还剩多少？”每人写下一个数字。'],
      ['다섯 시기마다 몇 종이 사라질지 먼저 맞히고 결과와 견준다. 모둠마다 한 시기를 맡는다.', 'At each of the five events, guess first, then compare with the result. Give each group one event.', '五つの時期ごとに、何種が消えるかを先に予想して結果と比べる。班ごとに一つの時期を受け持つ。', '在五個時期先猜有多少物種消失，再與結果比較。每組負責一個時期。', '在五个时期先猜有多少物种消失，再与结果比较。每组负责一个时期。'],
      ['‘확실한 것만’을 눌러 무엇이 사라지는지 보고, 왜 비율이 추정인지 이야기한다.', 'Tap “Certain only”, see what drops out, and discuss why the percentages are estimates.', '「確実なものだけ」を押して何が消えるかを見て、割合がなぜ推定なのかを話し合う。', '點選「只看確定」，觀察哪些內容消失，討論比例為何是推估。', '点选“只看确定”，观察哪些内容消失，讨论比例为何是推估。'],
      ['오늘 안 것 하나와 아직 모르는 것 하나를 적는다.', 'Write one thing you learned and one thing you still wonder about.', '今日わかったことを一つ、まだわからないことを一つ書く。', '寫下一件今天學到的事，以及一件仍不明白的事。', '写下一件今天学到的事，以及一件仍不明白的事。'] ],
    qa: [
      [['가장 많은 종이 사라진 때는 언제인가요?', 'Which event took the most species?', '最も多くの種が消えたのはいつですか。', '哪一次消失的物種最多？', '哪一次消失的物种最多？'],
       ['페름기 끝, 251,902,000년 전. 바다 생물 종의 81%에서 96%로 추정한다.', 'The end of the Permian, 251,902,000 years ago: an estimated 81% to 96% of marine species.', 'ペルム紀の終わり、251,902,000年前。海の種の81%から96%と推定される。', '二疊紀末，251,902,000年前，推估有81%至96%的海洋物種消失。', '二叠纪末，251,902,000年前，推估有81%至96%的海洋物种消失。']],
      [['같은 사건인데 왜 81%와 96%로 숫자가 다를까요?', 'Why do we read both 81% and 96% for the same event?', '同じ出来事なのに、なぜ81%と96%があるのですか。', '同一事件為何有81%與96%兩個數字？', '同一事件为何有81%与96%两个数字？'],
       ['평소에도 일어나는 멸종을 빼고 계산했는지가 다르다. 화석은 모든 종을 남기지 않는다.', 'They differ in whether everyday extinctions are subtracted. Fossils do not record every species.', 'ふだんから起きている絶滅を差し引いたかどうかが違う。化石はすべての種を残さない。', '差別在於是否扣除平時就會發生的滅絕。化石並未留下所有物種。', '差别在于是否扣除平时就会发生的灭绝。化石并未留下所有物种。']] ]
  }
};

/* ───────── 2. 첨성대 쌓기 ───────── */
X.cheomseongdae = {
  title: ['첨성대 쌓기', 'Building Cheomseongdae', '瞻星台を積む', '堆砌瞻星臺', '堆砌瞻星台'],
  lead: ['신라 사람들처럼 아래에서부터 한 단씩 올려 본다', 'Raise it course by course, as the builders of Silla did', '新羅の人々のように、下から一段ずつ積み上げる', '像新羅人一樣，從底部一層一層往上堆', '像新罗人一样，从底部一层一层往上堆'],
  place: ['박물관 · 지자체', 'Museums and cities', '博物館・自治体', '博物館、地方政府', '博物馆、地方政府'],
  steps: [
    { to: 0, h: ['네모난 기단', 'A Square Base', '四角い基壇', '方形基壇', '方形基坛'],
      b: ['땅속에 잡석과 받침돌을 깔아 다지고, 그 위에 네모난 기단을 두 단 놓았다. 둥근 몸통은 이 위에서 시작한다.', 'Rubble and footing stones were packed into the ground, and two square tiers were laid on top. The round body starts here.', '地中に割石と支えの石を敷き固め、その上に四角い基壇を二段置いた。丸い胴はここから始まる。', '先在地下鋪碎石與墊石夯實，再放上兩層方形基壇。圓形塔身由此開始。', '先在地下铺碎石与垫石夯实，再放上两层方形基坛。圆形塔身由此开始。'],
      f: [
        { c: 1, s: ['enc'], t: ['기단 아랫단은 한 변이 5.36 m, 두 단의 높이는 79 cm이다.', 'The lower tier is 5.36 m on each side. The two tiers together are 79 cm high.', '基壇の下段は一辺5.36 m、二段の高さは79 cm。', '基壇下層每邊長5.36 m，兩層合計高79 cm。', '基坛下层每边长5.36 m，两层合计高79 cm。'] },
        { c: 1, s: ['enc'], t: ['기단의 남쪽 변은 정남에서 동쪽으로 19° 돌아서 있다.', 'The south side of the base is turned 19° east of due south.', '基壇の南辺は真南から東へ19°ずれている。', '基壇南邊由正南向東偏轉19°。', '基坛南边由正南向东偏转19°。'] },
        { c: 1, s: ['enc'], t: ['1962년에 국보로 지정됐다.', 'It was designated a National Treasure of Korea in 1962.', '1962年に韓国の国宝に指定された。', '1962年被指定為韓國國寶。', '1962年被指定为韩国国宝。'] } ] },
    { to: 12, h: ['흙을 채운 열두 단', 'Twelve Filled Courses', '土を詰めた十二段', '填土的十二層', '填土的十二层'],
      b: ['부채꼴로 다듬은 돌을 둥글게 둘러 한 단씩 올렸다. 겉은 매끄럽게 다듬었고, 아래 12단까지는 안쪽에 자갈과 흙을 채웠다.', 'Fan-shaped stones were set in rings, one course at a time. The outside was dressed smooth, and the lowest 12 courses were filled with gravel and earth.', '扇形に整えた石を丸く並べ、一段ずつ積んだ。表面はなめらかに仕上げ、下の12段までは内側に砂利と土を詰めた。', '把扇形石塊圍成圓圈，一層一層往上砌。外表打磨平整，底部12層內填入礫石與泥土。', '把扇形石块围成圆圈，一层一层往上砌。外表打磨平整，底部12层内填入砾石与泥土。'],
      f: [
        { c: 1, g: 1, s: ['enc'], t: ['몸통은 모두 27단이고 높이는 8.08 m이다.', 'The body has 27 courses and stands 8.08 m high.', '胴は全部で27段、高さは8.08 m。', '塔身共27層，高8.08 m。', '塔身共27层，高8.08 m。'] },
        { c: 1, s: ['sgn'], t: ['안쪽은 12단 높이까지 자갈과 흙으로 차 있고 그 위는 비어 있다.', 'Inside, gravel and earth reach the height of course 12. Above that it is hollow.', '内側は12段の高さまで砂利と土で埋まり、その上は空洞。', '內部填滿礫石與泥土至第12層，以上為空心。', '内部填满砾石与泥土至第12层，以上为空心。'] },
        { c: 1, s: ['enc'], t: ['둘레는 맨 아래가 16 m, 맨 위가 9.2 m로 위로 갈수록 좁아진다.', 'It narrows from 16 m around at the bottom to 9.2 m at the top.', '周囲は最下段が16 m、最上段が9.2 mで、上へ行くほど細くなる。', '底部周長16 m，頂部9.2 m，越往上越窄。', '底部周长16 m，顶部9.2 m，越往上越窄。'] } ] },
    { to: 15, h: ['하나뿐인 창', 'The Only Window', 'ただ一つの窓', '唯一的窗', '唯一的窗'],
      b: ['13단에서 15단 사이에 네모난 창이 하나 있다. 땅에서 바로 들어가는 문은 없다.', 'There is one square window, between courses 13 and 15. There is no door at ground level.', '13段から15段の間に四角い窓が一つある。地面から直接入る戸口はない。', '第13層至第15層之間有一扇方窗。地面沒有可直接進入的門。', '第13层至第15层之间有一扇方窗。地面没有可直接进入的门。'],
      f: [
        { c: 1, s: ['enc'], t: ['창은 한 변이 약 95 cm인 네모꼴이다.', 'The window is a square about 95 cm on each side.', '窓は一辺約95 cmの正方形。', '窗為每邊約95 cm的正方形。', '窗为每边约95 cm的正方形。'] },
        { c: 1, s: ['enc'], t: ['창은 정남에서 동쪽으로 약 16° 돌아간 쪽을 바라본다.', 'The window faces about 16° east of due south.', '窓は真南から東へ約16°の方を向いている。', '窗朝向正南偏東約16°。', '窗朝向正南偏东约16°。'] },
        { c: 0, g: 1, s: ['sgn'], t: ['바깥에 사다리를 놓고 이 창으로 드나든 것으로 보인다.', 'People probably set a ladder outside and climbed in through this window.', '外にはしごをかけ、この窓から出入りしたとみられる。', '推測當時在外側架梯，由此窗進出。', '推测当时在外侧架梯，由此窗进出。'] } ] },
    { to: 27, h: ['몸통을 가로지른 긴 돌', 'Long Stones Through the Body', '胴を貫く長い石', '貫穿塔身的長石', '贯穿塔身的长石'],
      b: ['19·20단과 25·26단에는 긴 돌을 우물 정(井) 자로 걸쳤다. 몸통 밖으로 나온 돌 끝을 찾아보자.', 'At courses 19–20 and 25–26, long stones cross in the shape of the character 井, a well frame. Look for the ends sticking out.', '19・20段と25・26段には、長い石を「井」の字に渡した。胴から外へ出た石の端を探してみよう。', '第19、20層與第25、26層以長石交叉成「井」字。找找看伸出塔身的石頭末端。', '第19、20层与第25、26层以长石交叉成“井”字。找找看伸出塔身的石头末端。'],
      f: [
        { c: 1, s: ['enc'], t: ['긴 돌은 19·20단과 25·26단, 두 군데에 걸쳐 있다.', 'The long stones sit in two places: courses 19–20 and 25–26.', '長い石は19・20段と25・26段の二か所に渡されている。', '長石架設於兩處：第19、20層與第25、26層。', '长石架设于两处：第19、20层与第25、26层。'] },
        { c: 0, g: 1, s: ['enc', 'kim'], t: ['돌이 365개라 1년을 뜻한다고도 하지만, 어디까지 세느냐에 따라 수가 달라진다.', 'Some say 365 stones stand for the days of a year, but the count changes with which stones you include.', '石が365個で1年を表すともいうが、どこまで数えるかで数は変わる。', '有人說365塊石頭象徵一年，但數量會因計算範圍而不同。', '有人说365块石头象征一年，但数量会因计算范围而不同。'] },
        { c: 0, g: 1, s: ['khs', 'enc'], t: ['전체 높이는 9.17 m로도, 9.51 m로도 적혀 있다.', 'The total height is recorded as 9.17 m in one source and 9.51 m in another.', '全体の高さは9.17 mとする資料と9.51 mとする資料がある。', '總高度有9.17 m與9.51 m兩種記載。', '总高度有9.17 m与9.51 m两种记载。'] } ] },
    { to: 29, h: ['꼭대기와 쓰임', 'The Top and Its Purpose', '頂上と役割', '頂部與用途', '顶部与用途'],
      b: ['꼭대기에는 긴 돌 여덟 개를 두 단으로 맞물려 우물 정(井) 자를 얹었다. 첨성대라는 이름은 별을 살피는 대라는 뜻이다.', 'On top, eight long stones interlock in two tiers, again in the shape of 井. The name Cheomseongdae means a platform for watching the stars.', '頂上には長い石八本を二段に組み、「井」の字を載せた。瞻星台という名は、星を見る台という意味だ。', '頂部以八根長石分兩層咬合，組成「井」字。瞻星臺之名，意為觀星之臺。', '顶部以八根长石分两层咬合，组成“井”字。瞻星台之名，意为观星之台。'],
      f: [
        { c: 1, g: 1, s: ['yus'], t: ['『삼국유사』에는 신라 선덕여왕(재위 632~647년) 때 쌓았다고 적혀 있다.', 'The Samguk yusa records that it was built under Queen Seondeok of Silla, who reigned from 632 to 647.', '『三国遺事』には、新羅の善徳女王（在位632～647年）の時代に築かれたと記されている。', '《三國遺事》記載，此臺建於新羅善德女王在位期間（632～647年）。', '《三国遗事》记载，此台建于新罗善德女王在位期间（632～647年）。'] },
        { c: 0, s: ['kim'], t: ['정확한 해는 모른다. 633년이라는 기록과 647년이라는 기록이 함께 있다.', 'The exact year is unknown. One record says 633, another 647.', '正確な年はわからない。633年とする記録と647年とする記録がある。', '確切年份不明，有633年與647年兩種記載。', '确切年份不明，有633年与647年两种记载。'] },
        { c: 0, g: 1, s: ['kim'], t: ['별을 보던 곳이라는 견해가 널리 알려져 있지만, 제단이나 해 그림자를 재던 시설로 보는 견해도 있다.', 'It is widely seen as a place for watching the sky, but some scholars see an altar or a device for measuring the Sun’s shadow.', '星を観測した場所とする見方が広く知られるが、祭壇や太陽の影を測る施設とする見方もある。', '一般認為是觀星之所，但也有學者視為祭壇或測量日影的設施。', '一般认为是观星之所，但也有学者视为祭坛或测量日影的设施。'] } ] }
  ],
  note: ['공개된 치수로 그린 모형입니다. 돌 하나하나의 모양과 빛깔은 실제와 다릅니다.', 'A model drawn from published dimensions. The shape and colour of each stone differ from the real ones.', '公開された寸法で描いた模型です。石一つ一つの形と色は実物と異なります。', '依公開尺寸繪製的模型，每塊石頭的形狀與顏色與實物不同。', '依公开尺寸绘制的模型，每块石头的形状与颜色与实物不同。'],
  sure: ['사다리와 사람은 추정이라 감췄습니다. 남은 것은 지금도 경주에 서 있는 돌입니다.', 'The ladder and the people are guesses, so they are hidden. What remains is the stone that still stands in Gyeongju.', 'はしごと人は推定なので隠しました。残ったのは、今も慶州に立つ石です。', '梯子與人物屬推測，已隱藏。留下的是至今仍矗立在慶州的石頭。', '梯子与人物属推测，已隐藏。留下的是至今仍矗立在庆州的石头。'],
  guide: {
    aims: [
      ['첨성대를 기단, 몸통, 정상부로 나누어 설명할 수 있다.', 'Describe Cheomseongdae as base, body and top.', '瞻星台を基壇・胴・頂上に分けて説明できる。', '能分基壇、塔身、頂部說明瞻星臺。', '能分基坛、塔身、顶部说明瞻星台。'],
      ['남아 있는 것과 짐작한 것을 나누고, 그렇게 나눈 까닭을 말할 수 있다.', 'Separate what survives from what is inferred, and say why.', '残っているものと推測したものを分け、その理由を言える。', '能區分現存的部分與推測的部分，並說明理由。', '能区分现存的部分与推测的部分，并说明理由。'] ],
    flow: [
      ['문이 없는 첨성대 사진이나 첫 화면을 보여 주고 “어떻게 들어갔을까?” 하고 묻는다.', 'Show the tower with no door and ask: “How did anyone get in?”', '戸口のない瞻星台を見せて「どうやって入ったのだろう」と問う。', '展示沒有門的瞻星臺，提問：「當時的人怎麼進去？」', '展示没有门的瞻星台，提问：“当时的人怎么进去？”'],
      ['다섯 단계로 쌓으며 창의 단수와 긴 돌의 자리를 찾아 종이에 그린다. ‘속 보기’로 흙이 찬 높이를 확인한다.', 'Build it in five steps. Find the window and the long stones and sketch them. Use “See inside” to check how high the fill goes.', '五段階で積みながら、窓の段数と長い石の位置を見つけて描く。「中を見る」で土の高さを確かめる。', '分五步堆砌，找出窗所在的層數與長石位置並畫下來。用「看內部」確認填土高度。', '分五步堆砌，找出窗所在的层数与长石位置并画下来。用“看内部”确认填土高度。'],
      ['‘확실한 것만’을 눌러 사다리가 사라지는 것을 보고, 천문대, 제단, 해 그림자를 재던 곳 가운데 하나를 골라 근거를 댄다.', 'Tap “Certain only” and watch the ladder vanish. Choose observatory, altar or shadow-measuring device and defend it.', '「確実なものだけ」を押して、はしごが消えるのを見る。天文台、祭壇、太陽の影を測る施設から一つ選び、根拠を述べる。', '點選「只看確定」，看梯子消失。從天文臺、祭壇、測日影的設施中選一個並提出依據。', '点选“只看确定”，看梯子消失。从天文台、祭坛、测日影的设施中选一个并提出依据。'],
      ['첨성대 안내판에 넣을 문장 하나를 ‘확실’ 또는 ‘추정’을 붙여 쓴다.', 'Write one sentence for a signboard and label it certain or estimated.', '案内板に載せる文を一つ、「確実」か「推定」を付けて書く。', '為解說牌寫一句話，並標明「確定」或「推估」。', '为解说牌写一句话，并标明“确定”或“推估”。'] ],
    qa: [
      [['창은 몇 단에 있나요?', 'At which courses is the window?', '窓は何段目にありますか。', '窗在第幾層？', '窗在第几层？'],
       ['13단에서 15단 사이. 그 아래 12단까지는 안이 흙과 자갈로 차 있다.', 'Between courses 13 and 15. Below that, up to course 12, the inside is filled.', '13段から15段の間。その下の12段までは、中が土と砂利で埋まっている。', '第13層至第15層之間。其下至第12層，內部填滿泥土與礫石。', '第13层至第15层之间。其下至第12层，内部填满泥土与砾石。']],
      [['높이가 자료마다 다른 까닭은 무엇일까요?', 'Why do sources give different heights?', '資料によって高さが違うのはなぜでしょう。', '為何各資料記載的高度不同？', '为何各资料记载的高度不同？'],
       ['어디부터 어디까지 재었는지 밝히지 않으면 값을 견줄 수 없다. 재는 기준을 함께 적어야 한다.', 'Without knowing where each measurement starts and ends, the values cannot be compared. The method must be stated.', 'どこからどこまで測ったかが示されなければ、値を比べられない。測り方も書く必要がある。', '若未說明從哪裡量到哪裡，數值便無法比較，因此應一併註明測量基準。', '若未说明从哪里量到哪里，数值便无法比较，因此应一并注明测量基准。']] ]
  }
};

/* ───────── 3. 인류의 긴 걸음 ───────── */
X.migration = {
  title: ['인류의 긴 걸음', 'The Long Walk of Humankind', '人類の長い歩み', '人類的漫長足跡', '人类的漫长足迹'],
  lead: ['점은 발견된 자리, 점선은 짐작한 길', 'Dots are places found. Dashes are paths inferred.', '点は見つかった場所、破線は推測した道', '圓點是發現之處，虛線是推測的路', '圆点是发现之处，虚线是推测的路'],
  place: ['학교', 'Schools', '学校', '學校', '学校'],
  steps: [
    { at: 300000, lon: -8.87, lat: 31.86, k: 1, p: ['제벨 이르후드', 'Jebel Irhoud', 'ジェベル・イルード', '傑貝爾依羅', '杰贝尔依罗'],
      f: [
        { c: 1, g: 1, s: ['ric'], t: ['모로코 제벨 이르후드의 사람 화석은 315,000년 전으로 측정됐다. 오차는 34,000년이다.', 'Human fossils at Jebel Irhoud, Morocco, are dated to 315,000 years ago, give or take 34,000.', 'モロッコのジェベル・イルードの人骨化石は315,000年前と測定された。誤差は34,000年。', '摩洛哥傑貝爾依羅的人類化石測定為315,000年前，誤差34,000年。', '摩洛哥杰贝尔依罗的人类化石测定为315,000年前，误差34,000年。'] },
        { c: 0, g: 1, s: ['sun'], t: ['아프리카 밖으로 퍼진 때는 연구마다 다르다. 65,000년에서 45,000년 전으로 보는 연구도 있다.', 'Studies disagree on when people spread beyond Africa. One puts it between 65,000 and 45,000 years ago.', 'アフリカの外へ広がった時期は研究により異なる。65,000年前から45,000年前とする研究もある。', '人類擴散至非洲以外的時間各家看法不一，也有研究認為是65,000年前至45,000年前。', '人类扩散至非洲以外的时间各家看法不一，也有研究认为是65,000年前至45,000年前。'] } ] },
    { at: 60000, lon: 134, lat: -12.5, k: 0, p: ['사훌', 'Sahul', 'サフル', '莎湖', '莎湖'],
      f: [
        { c: 0, g: 1, s: ['gan'], t: ['약 60,000년 전에 적어도 두 갈래 길로 건너왔다고 본다. 유전자로 계산한 값이다.', 'People are thought to have crossed about 60,000 years ago by at least two routes, a figure worked out from genes.', '約60,000年前、少なくとも二つの道で渡ったとみる。遺伝子から計算した値。', '推估約60,000年前至少經兩條路線渡海而來，此數值由基因計算得出。', '推估约60,000年前至少经两条路线渡海而来，此数值由基因计算得出。'] },
        { c: 0, s: ['gan'], t: ['47,000년에서 51,000년 전에 왔다고 보는 학자들도 있다.', 'Other scholars argue for 47,000 to 51,000 years ago.', '47,000年前から51,000年前とみる研究者もいる。', '也有學者認為是47,000年前至51,000年前。', '也有学者认为是47,000年前至51,000年前。'] } ] },
    { at: 47500, lon: 11.57, lat: 50.66, k: 1, p: ['라니스', 'Ranis', 'ラニス', '拉尼斯', '拉尼斯'],
      f: [
        { c: 1, g: 1, s: ['myl'], t: ['독일 라니스 동굴에서 사람 뼈가 나온 층은 47,500년에서 43,260년 전 사이다.', 'At Ranis cave in Germany, the layers holding human bones date from 47,500 to 43,260 years ago.', 'ドイツのラニス洞窟で人骨が出た層は、47,500年前から43,260年前の間。', '德國拉尼斯洞穴出土人骨的地層，年代介於47,500年前至43,260年前。', '德国拉尼斯洞穴出土人骨的地层，年代介于47,500年前至43,260年前。'] },
        { c: 1, s: ['myl'], t: ['유럽에서는 한동안 네안데르탈인과 같은 시대를 살았다.', 'In Europe they shared the continent with Neanderthals for a time.', 'ヨーロッパでは、しばらくネアンデルタール人と同じ時代を生きた。', '在歐洲，他們曾與尼安德塔人生活在同一時代。', '在欧洲，他们曾与尼安德特人生活在同一时代。'] } ] },
    { at: 40000, lon: 115.87, lat: 39.66, k: 1, p: ['톈위안 동굴', 'Tianyuan Cave', '田園洞', '田園洞', '田园洞'],
      f: [
        { c: 1, g: 1, s: ['yan'], t: ['베이징 부근 톈위안 동굴의 사람은 약 40,000년 전에 살았다.', 'The person found in Tianyuan Cave near Beijing lived about 40,000 years ago.', '北京近くの田園洞の人は、約40,000年前に生きていた。', '北京附近田園洞的人約生活在40,000年前。', '北京附近田园洞的人约生活在40,000年前。'] },
        { c: 1, s: ['yan'], t: ['그 사람의 유전자는 유럽인보다 아시아인과 더 비슷하다.', 'That person’s genome is closer to Asians than to Europeans.', 'その人の遺伝子は、ヨーロッパ人よりアジア人に近い。', '此人的基因較接近亞洲人，而非歐洲人。', '此人的基因较接近亚洲人，而非欧洲人。'] } ] },
    { at: 32000, lon: 135.4, lat: 70.7, k: 1, p: ['야나', 'Yana', 'ヤナ', '亞納', '亚纳'],
      f: [
        { c: 1, s: ['sik'], t: ['북극권의 야나 유적은 31,600년 전으로 측정됐다.', 'The Yana site, inside the Arctic Circle, is dated to 31,600 years ago.', '北極圏のヤナ遺跡は31,600年前と測定された。', '北極圈內的亞納遺址測定為31,600年前。', '北极圈内的亚纳遗址测定为31,600年前。'] },
        { c: 0, s: ['sik'], t: ['유전자를 견주면 그전까지 알려지지 않았던 집단으로 보인다.', 'Their genes suggest a population that had not been known before.', '遺伝子を比べると、それまで知られていなかった集団とみられる。', '比對基因後，他們似乎屬於先前未知的族群。', '比对基因后，他们似乎属于先前未知的族群。'] } ] },
    { at: 23000, lon: -106.3, lat: 32.8, k: 1, p: ['화이트샌즈', 'White Sands', 'ホワイトサンズ', '白沙', '白沙'],
      f: [
        { c: 1, g: 1, s: ['pig'], t: ['미국 화이트샌즈의 발자국은 23,000년에서 21,000년 전으로 측정됐다.', 'The footprints at White Sands in the United States are dated to 23,000 to 21,000 years ago.', '米国ホワイトサンズの足跡は23,000年前から21,000年前と測定された。', '美國白沙的足跡測定為23,000年前至21,000年前。', '美国白沙的足迹测定为23,000年前至21,000年前。'] },
        { c: 1, s: ['pig'], t: ['처음 연대에 의문이 나와 꽃가루와 석영으로 다시 쟀고, 같은 범위가 나왔다.', 'When the first date was questioned, pollen and quartz were measured too. They gave the same range.', '最初の年代に疑問が出たため花粉と石英でも測り、同じ範囲になった。', '最初的年代受到質疑後，改以花粉與石英重新測量，結果落在相同範圍。', '最初的年代受到质疑后，改以花粉与石英重新测量，结果落在相同范围。'] } ] },
    { at: 750, lon: 174, lat: -41.4, k: 1, p: ['뉴질랜드', 'New Zealand', 'ニュージーランド', '紐西蘭', '新西兰'],
      f: [
        { c: 1, g: 1, s: ['bun'], t: ['뉴질랜드에는 13세기 중후반에 사람이 정착했다.', 'People settled New Zealand in the middle to late 13th century.', 'ニュージーランドには13世紀の中ごろから後半に人が定住した。', '人類在13世紀中後期定居紐西蘭。', '人类在13世纪中后期定居新西兰。'] },
        { c: 0, s: ['bun'], t: ['북섬이 1250년에서 1275년, 남섬이 1280년에서 1295년 무렵으로 계산된다.', 'Models give 1250 to 1275 for the North Island and 1280 to 1295 for the South Island.', '北島は1250年から1275年、南島は1280年から1295年ごろと計算される。', '推算北島約在1250年至1275年，南島約在1280年至1295年。', '推算北岛约在1250年至1275年，南岛约在1280年至1295年。'] } ] }
  ],
  note: ['길은 알려진 유적을 잇는 대표 경로이고, 해안선은 오늘날의 모습입니다.', 'Paths are simplified links between known sites. Coastlines are today’s.', '道は知られている遺跡を結ぶ代表的な経路で、海岸線は現在のものです。', '路線為連結已知遺址的代表路徑，海岸線為今日樣貌。', '路线为连接已知遗址的代表路径，海岸线为今日样貌。'],
  sure: ['길은 모두 추정이라 감췄습니다. 확실한 것은 사람이 남긴 흔적이 나온 자리뿐입니다.', 'Every path is inferred, so the paths are hidden. What is certain is where traces of people were found.', '道はすべて推定なので隠しました。確実なのは、人の痕跡が見つかった場所だけです。', '路線全屬推測，已隱藏。能確定的只有發現人類痕跡的地點。', '路线全属推测，已隐藏。能确定的只有发现人类痕迹的地点。'],
  guide: {
    aims: [
      ['사람이 여러 대륙에 도착한 차례를 지도에서 짚을 수 있다.', 'Point out on a map the order in which people reached each continent.', '人が各大陸に着いた順番を地図で示せる。', '能在地圖上指出人類抵達各大陸的先後順序。', '能在地图上指出人类抵达各大陆的先后顺序。'],
      ['유적이 말해 주는 것과 길을 짐작하는 방법의 차이를 설명할 수 있다.', 'Explain the difference between what a site tells us and how a route is inferred.', '遺跡からわかることと、道を推測する方法の違いを説明できる。', '能說明遺址告訴我們的事，與推測路線的方法有何不同。', '能说明遗址告诉我们的事，与推测路线的方法有何不同。'] ],
    flow: [
      ['빈 세계 지도에 사람이 처음 살기 시작한 곳과 마지막으로 도착한 곳을 저마다 표시한다.', 'On a blank world map, mark where you think people began and where they arrived last.', '白地図に、人が最初に暮らした場所と最後に着いた場所を各自が書き込む。', '在空白世界地圖上，各自標出人類最早居住與最晚抵達的地方。', '在空白世界地图上，各自标出人类最早居住与最晚抵达的地方。'],
      ['일곱 자리를 차례로 누르며 연대를 적고, 이웃한 두 자리 사이에 걸린 시간을 뺄셈으로 구한다.', 'Tap the seven places in order, note each date, and subtract to find the time between neighbours.', '七つの場所を順に押して年代を書き、隣り合う二か所の間の時間を引き算で求める。', '依序點選七個地點並記下年代，用減法算出相鄰兩處相隔的時間。', '依序点选七个地点并记下年代，用减法算出相邻两处相隔的时间。'],
      ['‘확실한 것만’을 눌러 점선이 사라진 지도를 보고, 점만으로 다른 길을 그려 본다.', 'Tap “Certain only”. With the dashes gone, draw a different route through the same dots.', '「確実なものだけ」を押して破線が消えた地図を見て、点だけで別の道を描いてみる。', '點選「只看確定」，看虛線消失後的地圖，只憑圓點畫出另一條路。', '点选“只看确定”，看虚线消失后的地图，只凭圆点画出另一条路。'],
      ['새 유적이 나오면 무엇이 바뀔지 한 문장으로 쓴다.', 'Write one sentence on what a newly found site might change.', '新しい遺跡が見つかったら何が変わるかを一文で書く。', '用一句話寫下：若發現新遺址，會改變什麼。', '用一句话写下：若发现新遗址，会改变什么。'] ],
    qa: [
      [['지도에서 점과 점선은 어떻게 다른가요?', 'How do the dots and the dashes differ?', '地図の点と破線はどう違いますか。', '地圖上的圓點與虛線有何不同？', '地图上的圆点与虚线有何不同？'],
       ['점은 뼈나 발자국이 나온 자리이고, 점선은 그 사이를 이어 짐작한 길이다.', 'Dots mark finds such as bones or footprints. Dashes are the inferred links between them.', '点は骨や足跡が見つかった場所、破線はその間をつないで推測した道。', '圓點是骨骼或足跡出土之處，虛線是連接其間的推測路線。', '圆点是骨骼或足迹出土之处，虚线是连接其间的推测路线。']],
      [['사훌의 자리는 왜 속이 빈 점선 동그라미인가요?', 'Why is Sahul marked with an open dashed circle?', 'サフルの印はなぜ中が空いた破線の円なのですか。', '莎湖為何以空心虛線圓圈標示？', '莎湖为何以空心虚线圆圈标示？'],
       ['60,000년은 오늘날 사람들의 유전자로 계산한 값이고, 학자들의 의견이 아직 갈린다.', 'The 60,000-year figure is calculated from the genes of people today, and scholars still disagree.', '60,000年は現代の人々の遺伝子から計算した値で、研究者の意見はまだ分かれている。', '60,000年是由現代人的基因計算而得，學者看法仍有分歧。', '60,000年是由现代人的基因计算而得，学者看法仍有分歧。']] ]
  }
};

W.EDU = { src: S, exps: X, order: ['extinction', 'cheomseongdae', 'migration'] };
})(window);
