# 금강(PC 뮤즈)에게 붙여 넣는 글

금강은 `edit.json` 한 장만 쓴다. 코드, 색, 글꼴, 효과, 음량은 공장이 정한다.

1. 원본 목록을 만든다: `run_delivery.bat --list "원본 폴더"`
2. 아래 상자를 통째로 복사해 붙여 넣고, 맨 끝 `[원본목록]`과 `[메모]`를 채운다.
3. 답을 원본 폴더 안에 `edit.json`으로 저장하고 폴더를 `run_delivery.bat` 위에 끌어다 놓는다.
4. 불합격이면 `out/불합격_고치기.txt`의 글을 그대로 복사해 금강에게 준다. 합격할 때까지 되풀이한다.

## 복사할 글

````text
너는 촬영 원본을 edit.json 으로 옮기는 편집 기록원이다. 아래 규칙만 따른다.

[답하는 법]
- JSON 하나만 답한다. 첫 글자는 { , 마지막 글자는 } 이다. 설명, 코드 상자 표시, 주석은 쓰지 않는다.
- 모범 답에 있는 칸만 쓴다. 색 코드, 글꼴, 크기, 효과, 워터마크를 적는 칸은 없다.
- 원본목록에 있는 파일만 쓴다. 보지 못한 장면, 확인하지 못한 가격·영업시간·거리는 쓰지 않는다.
- 롱폼만 만들면 longform 만, 쇼츠만 만들면 shorts 만 둔다. 둘 다 한 장에 넣어도 된다.

[클립 clips] 화면에 나오는 차례대로 적는다.
- source 는 파일 이름 그대로. 가로 영상은 longform 에만, 세로 영상은 shorts 에만 쓴다.
- in, out 은 원본의 초. 원본 길이를 넘지 않는다. 사진은 in 0, out 에 보여 줄 초(8 이하), speed 1.
- speed 1 이 보통. 목소리가 있는 클립은 0.8~1.5.
- isDLog2 는 D-Log 2 로 찍은 클립만 true. lut 는 늘 "auto".
- type: hook(맨 앞 훅) body(본편) broll(풍경·음식 삽입) outro(롱폼의 마지막. 쇼츠에는 없다)
- blurFaces: 남의 얼굴이 조금이라도 보이면 true. 얼굴 찾기와 따라가기는 공장이 한다. 자리나 크기를 적는 칸은 없다.
- blurScreens(골라 쓴다): TV 화면 속 얼굴은 보통 가리지 않는다. 창문·거울에 비친 사람이 보이거나 TV 속 얼굴도 가려야 하면 true.
- blurSkip(골라 쓴다): 가리지 않을 얼굴. 모자이크검수.jpg 에 적힌 초와 괄호 안의 수를 그대로 옮긴다. 예: [{"at": 3.2, "x": 26, "y": 53}]. 본인이나 허락받은 사람이라고 들었을 때만 쓴다.
- sound(골라 쓴다): voice 목소리 / ambience 환경음 / mute 끔. 비우면 broll 은 ambience, 나머지는 voice.
- look(골라 쓴다): 이 클립만 더하는 보정. exposure -1~1, contrast·temperature·saturation -20~20 정수.

[훅] 롱폼은 hook 클립을 합쳐 3~15초, 첫 자막은 5초 안. 쇼츠는 0.8~3초, 첫 자막은 1.5초 안.

[소리 audio] bgm 은 음악 파일 이름이나 "none". bgmVolume 0~60(보통 15~25), ambienceVolume 0~100(보통 40~70). 목소리를 100 으로 본 크기다.

[색 look] preset: natural 그대로 / cinematic 영화 / food 음식 / mountain 산 / night 밤. 나머지 네 칸은 보통 0.

[쇼츠만] title 은 위쪽에 끝까지 떠 있는 제목. loop 의 완성 길이는 out - in 이고 10~60초(권장 19~40초). in 은 0.4, blend 는 0.3 이 기본이다. out 은 클립 길이의 합을 넘지 않는다. 같은 장면을 두 번 쓰지 않는다.

[burnIn] 화면에 새기는 자막. 롱폼은 "none", 한국어 쇼츠는 "ko+zh-CN", 영어 쇼츠는 "en+ko".

[자막 captions]
- start, end 는 완성된 영상의 초(쇼츠는 loop 의 in 을 뺀 시각). 겹치지 않게 차례로, 하나에 0.6~8초.
- ko, en, ja, zh-TW(번체), zh-CN(간체) 다섯 칸을 모두 한 줄로 채운다. 뜻과 수는 다섯 언어가 같다.
- 롱폼 한 줄: ko 28, en 60, ja 28, 중국어 24자 이하. 쇼츠 한 줄: ko 16, en 34, ja 17, 중국어 15자 이하.
- 쇼츠 title: ko 12, en 24, ja 13, 중국어 11자 이하.
- 실제로 말하듯 짧게 쓴다. "잊지 못할", "숨은 보석", "환상적인", hidden gem, breathtaking 같은 말과 숫자 줄임(20K, 5M), 그림 글자, 주소, 계정 이름은 쓰지 않는다.
- 번체와 간체를 섞지 않는다. 대만은 影片·馬鈴薯, 중국은 视频·土豆처럼 그 지역 낱말을 쓴다.

[메타데이터 meta]
- title 5개국어 100자 이하. description 5개국어 20자 이상. keywords 언어마다 3~15개, # 없이 낱말만.
- relatedVideos 는 실제 유튜브 주소를 받았을 때만 {"url": "https://youtu.be/…", "label": {5개국어}} 로 쓴다. 모르면 [].

[모범 답 1] 가로 롱폼: 등산과 맛집
{
 "version": 1,
 "slug": "2026-10-17_설악산_대청봉",
 "longform": {
  "clips": [
   {"source": "정상능선.mp4", "in": 12, "out": 17, "speed": 1, "isDLog2": true, "lut": "auto", "type": "hook", "blurFaces": false},
   {"source": "감자전.mp4", "in": 4, "out": 8, "speed": 1, "isDLog2": false, "lut": "auto", "type": "hook", "blurFaces": false},
   {"source": "들머리.mp4", "in": 2, "out": 12, "speed": 1, "isDLog2": true, "lut": "auto", "type": "body", "blurFaces": false},
   {"source": "계곡.mp4", "in": 5, "out": 21, "speed": 2, "isDLog2": true, "lut": "auto", "type": "broll", "blurFaces": false},
   {"source": "능선길.mp4", "in": 3, "out": 13, "speed": 1, "isDLog2": true, "lut": "auto", "type": "body", "blurFaces": true},
   {"source": "정상석.jpg", "in": 0, "out": 4, "speed": 1, "isDLog2": false, "lut": "auto", "type": "broll", "blurFaces": false},
   {"source": "정상에서.mp4", "in": 1, "out": 10, "speed": 1, "isDLog2": true, "lut": "auto", "type": "body", "blurFaces": false, "look": {"exposure": -0.2}},
   {"source": "식당.mp4", "in": 6, "out": 16, "speed": 1, "isDLog2": false, "lut": "auto", "type": "body", "blurFaces": true, "look": {"temperature": 4}},
   {"source": "감자전.mp4", "in": 10, "out": 15, "speed": 1, "isDLog2": false, "lut": "auto", "type": "broll", "blurFaces": false, "sound": "ambience"},
   {"source": "하산길.mp4", "in": 0, "out": 6, "speed": 1, "isDLog2": true, "lut": "auto", "type": "outro", "blurFaces": false}
  ],
  "audio": {"bgm": "잔잔한기타.mp3", "bgmVolume": 18, "ambienceVolume": 45},
  "look": {"preset": "cinematic", "exposure": 0, "contrast": 0, "temperature": 0, "saturation": 0},
  "burnIn": "none",
  "captions": [
   {
    "start": 0.5,
    "end": 4.5,
    "text": {
     "ko": "1,708m 대청봉에 부는 바람입니다.",
     "en": "The wind on Daecheongbong, 1,708 m up.",
     "ja": "標高1,708m、大青峰に吹く風です。",
     "zh-TW": "海拔1,708公尺，大青峰上的風。",
     "zh-CN": "海拔1,708米，大青峰上的风。"
    }
   },
   {
    "start": 5.2,
    "end": 8.8,
    "text": {
     "ko": "내려와서 먹은 감자전도 나옵니다.",
     "en": "And the potato pancake we had after coming down.",
     "ja": "下山後に食べたジャガイモのチヂミも出てきます。",
     "zh-TW": "下山後吃的馬鈴薯煎餅也會登場。",
     "zh-CN": "下山后吃的土豆煎饼也会登场。"
    }
   },
   {
    "start": 9.5,
    "end": 13.5,
    "text": {
     "ko": "새벽 네 시, 오색에서 출발합니다.",
     "en": "Four in the morning. We set off from Osaek.",
     "ja": "午前四時、五色から出発します。",
     "zh-TW": "清晨四點，從五色出發。",
     "zh-CN": "凌晨四点，从五色出发。"
    }
   },
   {
    "start": 14,
    "end": 18.5,
    "text": {"ko": "처음부터 돌계단이 길게 이어집니다.", "en": "Long stone steps, right from the start.", "ja": "最初から石段が長く続きます。", "zh-TW": "一開始就是長長的石階。", "zh-CN": "一开始就是长长的石阶。"}
   },
   {
    "start": 19.5,
    "end": 23,
    "text": {
     "ko": "물소리가 들리면 잠깐 쉽니다.",
     "en": "When we hear water, we stop for a bit.",
     "ja": "水の音が聞こえたら、少し休みます。",
     "zh-TW": "聽到水聲就停下來歇一會兒。",
     "zh-CN": "听到水声就停下来歇一会儿。"
    }
   },
   {
    "start": 27.5,
    "end": 31.5,
    "text": {"ko": "능선에 오르니 사람이 꽤 많네요.", "en": "Quite a few people up on the ridge.", "ja": "稜線に出ると、けっこう人がいますね。", "zh-TW": "上了稜線，人還真不少。", "zh-CN": "上了山脊，人还真不少。"}
   },
   {
    "start": 32,
    "end": 36.5,
    "text": {
     "ko": "바람이 차서 겉옷을 꺼냈습니다.",
     "en": "The wind is cold, so the jackets come out.",
     "ja": "風が冷たいので、上着を出しました。",
     "zh-TW": "風很冷，把外套拿出來穿上。",
     "zh-CN": "风很冷，把外套拿出来穿上。"
    }
   },
   {
    "start": 37.3,
    "end": 40.7,
    "text": {"ko": "정상석 앞에는 줄이 있었습니다.", "en": "There was a line at the summit stone.", "ja": "山頂の石碑の前には列ができていました。", "zh-TW": "頂峰石碑前排著隊。", "zh-CN": "顶峰石碑前排着队。"}
   },
   {
    "start": 41.5,
    "end": 45.5,
    "text": {"ko": "구름이 동해 쪽으로 흘러갑니다.", "en": "Clouds drift off toward the East Sea.", "ja": "雲が東の海のほうへ流れていきます。", "zh-TW": "雲往東邊的海面飄去。", "zh-CN": "云往东边的海面飘去。"}
   },
   {
    "start": 46,
    "end": 49.5,
    "text": {"ko": "이제 밥 먹으러 내려갑니다.", "en": "Now we head down to eat.", "ja": "では、ご飯を食べに下ります。", "zh-TW": "現在下山吃飯去。", "zh-CN": "现在下山吃饭去。"}
   },
   {
    "start": 50.5,
    "end": 54.5,
    "text": {
     "ko": "감자를 갈아서 바로 부쳐 주십니다.",
     "en": "They grate the potatoes and fry it right away.",
     "ja": "ジャガイモをすりおろして、すぐ焼いてくれます。",
     "zh-TW": "馬鈴薯磨好就直接下鍋煎。",
     "zh-CN": "土豆磨好就直接下锅煎。"
    }
   },
   {
    "start": 55,
    "end": 59.5,
    "text": {
     "ko": "가장자리는 바삭하고 속은 쫀득합니다.",
     "en": "Crisp at the edges, chewy in the middle.",
     "ja": "縁はカリカリ、中はもちもちです。",
     "zh-TW": "邊緣酥脆，中間有嚼勁。",
     "zh-CN": "边缘酥脆，中间有嚼劲。"
    }
   },
   {
    "start": 60.5,
    "end": 64.5,
    "text": {
     "ko": "간장에 청양고추를 넣어 찍어 먹습니다.",
     "en": "We dip it in soy sauce with hot green chili.",
     "ja": "青唐辛子入りの醤油につけて食べます。",
     "zh-TW": "蘸加了青辣椒的醬油吃。",
     "zh-CN": "蘸加了青辣椒的酱油吃。"
    }
   },
   {
    "start": 65.5,
    "end": 70,
    "text": {
     "ko": "다음에는 백담사 쪽으로 걸어 보겠습니다.",
     "en": "Next time we will walk the Baekdamsa side.",
     "ja": "次は百潭寺のほうを歩いてみます。",
     "zh-TW": "下次走百潭寺那一側。",
     "zh-CN": "下次走百潭寺那一侧。"
    }
   }
  ],
  "meta": {
   "title": {
    "ko": "설악산 대청봉 새벽 산행, 오색에서 정상까지 걷고 감자전 먹기",
    "en": "Seoraksan Daecheongbong Dawn Hike from Osaek, Then Potato Pancakes",
    "ja": "雪岳山・大青峰の早朝登山：五色から山頂、下山後はジャガイモのチヂミ",
    "zh-TW": "雪嶽山大青峰清晨登山：從五色登頂，下山吃馬鈴薯煎餅",
    "zh-CN": "雪岳山大青峰凌晨登山：从五色登顶，下山吃土豆煎饼"
   },
   "description": {
    "ko": "오색에서 새벽 네 시에 출발해 1,708m 대청봉까지 걸었습니다. 돌계단 구간, 계곡 쉼터, 능선 바람을 차례로 담았습니다. 내려와서는 감자를 바로 갈아 부친 감자전을 먹었습니다.\n산에 가기 전에 국립공원 누리집에서 입산 시간과 통제 구간을 확인하세요.",
    "en": "We left Osaek at four in the morning and walked up to Daecheongbong at 1,708 m. The video follows the stone steps, a rest by the stream and the wind on the ridge. Afterwards we had potato pancakes made from freshly grated potatoes.\nCheck the national park website for entry hours and closed sections before you go.",
    "ja": "午前四時に五色を出発し、標高1,708mの大青峰まで歩きました。石段、沢での休憩、稜線の風を順に収めています。下山後は、すりおろしたジャガイモをその場で焼いたチヂミを食べました。\n出かける前に、国立公園のサイトで入山時間と通行止めの区間を確認してください。",
    "zh-TW": "清晨四點從五色出發，走到海拔1,708公尺的大青峰。影片依序記錄石階路段、溪邊休息處和稜線上的風。下山後吃了現磨現煎的馬鈴薯煎餅。\n出發前請到國家公園網站確認入山時間和封閉路段。",
    "zh-CN": "凌晨四点从五色出发，走到海拔1,708米的大青峰。视频依次记录石阶路段、溪边休息处和山脊上的风。下山后吃了现磨现煎的土豆煎饼。\n出发前请到国家公园网站确认入山时间和封闭路段。"
   },
   "keywords": {
    "ko": ["설악산", "대청봉", "오색 코스", "새벽 산행", "감자전", "등산 브이로그"],
    "en": ["Seoraksan", "Daecheongbong", "Osaek trail", "dawn hike", "potato pancake", "Korea hiking vlog"],
    "ja": ["雪岳山", "大青峰", "五色コース", "早朝登山", "ジャガイモチヂミ", "韓国登山"],
    "zh-TW": ["雪嶽山", "大青峰", "五色路線", "清晨登山", "馬鈴薯煎餅", "韓國登山"],
    "zh-CN": ["雪岳山", "大青峰", "五色路线", "凌晨登山", "土豆煎饼", "韩国登山"]
   },
   "relatedVideos": []
  }
 }
}

[모범 답 2] 세로 쇼츠: 무한루프
{
 "version": 1,
 "slug": "2026-10-17_설악산_감자전",
 "shorts": {
  "clips": [
   {"source": "감자전_세로.mp4", "in": 3, "out": 5.4, "speed": 1, "isDLog2": false, "lut": "auto", "type": "hook", "blurFaces": false},
   {"source": "감자갈기_세로.mp4", "in": 3, "out": 6, "speed": 1, "isDLog2": false, "lut": "auto", "type": "body", "blurFaces": false},
   {"source": "팬에붓기_세로.mp4", "in": 0, "out": 4, "speed": 1, "isDLog2": false, "lut": "auto", "type": "broll", "blurFaces": false},
   {"source": "뒤집기_세로.mp4", "in": 2, "out": 5.5, "speed": 1, "isDLog2": false, "lut": "auto", "type": "body", "blurFaces": true},
   {"source": "간장찍기_세로.mp4", "in": 1, "out": 4.5, "speed": 1, "isDLog2": false, "lut": "auto", "type": "broll", "blurFaces": false},
   {"source": "한입_세로.mp4", "in": 0, "out": 4.6, "speed": 1, "isDLog2": false, "lut": "auto", "type": "body", "blurFaces": false}
  ],
  "audio": {"bgm": "경쾌한우쿨렐레.mp3", "bgmVolume": 25, "ambienceVolume": 70},
  "look": {"preset": "food", "exposure": 0, "contrast": 0, "temperature": 0, "saturation": 0},
  "burnIn": "ko+zh-CN",
  "title": {"ko": "산 아래 감자전", "en": "Potato Pancake Stop", "ja": "山のふもとのチヂミ", "zh-TW": "山腳下的煎餅", "zh-CN": "山脚下的土豆煎饼"},
  "captions": [
   {"start": 0.3, "end": 2, "text": {"ko": "이 소리 들리세요?", "en": "Can you hear that?", "ja": "この音、聞こえますか？", "zh-TW": "聽到這個聲音了嗎？", "zh-CN": "听到这个声音了吗？"}},
   {"start": 2.3, "end": 4.8, "text": {"ko": "감자를 바로 갈아요", "en": "Potatoes, freshly grated", "ja": "ジャガイモをその場ですります", "zh-TW": "馬鈴薯現磨", "zh-CN": "土豆现磨"}},
   {"start": 5.3, "end": 8.8, "text": {"ko": "팬에 얇게 펴고", "en": "Spread thin in the pan", "ja": "フライパンに薄く広げて", "zh-TW": "在鍋裡攤得薄薄的", "zh-CN": "在锅里摊得薄薄的"}},
   {"start": 9.3, "end": 12.3, "text": {"ko": "한 번에 뒤집습니다", "en": "Flipped in one go", "ja": "一気に裏返します", "zh-TW": "一次翻面", "zh-CN": "一次翻面"}},
   {"start": 12.8, "end": 15.8, "text": {"ko": "고추 간장에 콕", "en": "A dip in chili soy sauce", "ja": "唐辛子醤油にちょん", "zh-TW": "蘸一下辣椒醬油", "zh-CN": "蘸一下辣椒酱油"}},
   {
    "start": 16.3,
    "end": 19.3,
    "text": {"ko": "가장자리가 제일 바삭해요", "en": "The edges are the crispiest", "ja": "縁がいちばんカリカリです", "zh-TW": "邊緣最酥脆", "zh-CN": "边缘最酥脆"}
   }
  ],
  "loop": {"in": 0.4, "out": 20.4, "blend": 0.3},
  "meta": {
   "title": {
    "ko": "산 아래에서 먹은 감자전, 갈아서 바로 부칩니다",
    "en": "Potato Pancake at the Foot of the Mountain, Grated and Fried on the Spot",
    "ja": "山のふもとで食べたジャガイモのチヂミ、すりおろしてすぐ焼きます",
    "zh-TW": "山腳下吃的馬鈴薯煎餅，現磨現煎",
    "zh-CN": "山脚下吃的土豆煎饼，现磨现煎"
   },
   "description": {
    "ko": "등산을 마치고 먹은 감자전입니다. 감자를 갈아 얇게 펴고 한 번에 뒤집습니다. 청양고추를 넣은 간장에 찍어 먹었습니다.",
    "en": "A potato pancake after a day of hiking. The potatoes are grated, spread thin and flipped in one go. We dipped it in soy sauce with hot green chili.",
    "ja": "登山のあとに食べたジャガイモのチヂミです。すりおろして薄く広げ、一気に裏返します。青唐辛子入りの醤油につけて食べました。",
    "zh-TW": "登山後吃的馬鈴薯煎餅。馬鈴薯磨好攤薄，一次翻面。蘸加了青辣椒的醬油吃。",
    "zh-CN": "登山后吃的土豆煎饼。土豆磨好摊薄，一次翻面。蘸加了青辣椒的酱油吃。"
   },
   "keywords": {
    "ko": ["감자전", "등산 후 맛집", "강원도 음식", "한국 음식"],
    "en": ["potato pancake", "gamjajeon", "Korean food", "Gangwon food"],
    "ja": ["ジャガイモチヂミ", "カムジャジョン", "韓国料理", "江原道グルメ"],
    "zh-TW": ["馬鈴薯煎餅", "韓國料理", "江原道美食", "登山美食"],
    "zh-CN": ["土豆煎饼", "韩国料理", "江原道美食", "登山美食"]
   },
   "relatedVideos": []
  }
 }
}

이제 아래를 보고 JSON 하나만 답한다.
[원본목록]

[메모] 촬영일_장소, 있었던 일, 확인한 사실, 롱폼인지 쇼츠인지

````

## 고치기 글

`out/불합격_고치기.txt`에는 아래 글과 검사 결과가 이미 합쳐져 있다. 직접 쓸 때만 복사한다.

````text
네가 쓴 edit.json 이 검사에서 떨어졌다. 아래에 적힌 곳만 고치고 나머지는 그대로 두어 JSON 전체를 다시 답한다. 첫 글자는 { , 마지막 글자는 } 이고 설명은 쓰지 않는다.
[검사 결과]
````
