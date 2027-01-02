/* 우산노트 3D 지도 · 편별 나레이션 슬롯 (한국어 기본 · 영어 · 일본어 · 중국어)
   완성된 MP3 를 audio/narration/<페이지 이름>-ko.mp3 로 덮어쓰면 그 편에 🔊 버튼이 저절로 생긴다. 코드는 고치지 않는다.
      예)  discovery-3d.html → audio/narration/discovery-3d-ko.mp3
   · 지금 그 자리에 있는 파일은 0바이트 자리표시라 버튼이 보이지 않는다(404 도 나지 않는다)
   · 다른 주소를 쓰려면 아래 따옴표 안에 적는다. 적힌 주소가 먼저다
   · 소리 없이 시작하고, 첫 ▶(또는 화면 탭)에서 바로 소리가 난다(규격 A06). 그 전에는 길이와 앞부분(약 10초)만 받아 둔다
   · 영상의 0초와 MP3 의 0초를 맞춘다. 일시정지·건너뛰기·1×/2× 를 따라간다. MP3 가 짧으면 끝난 뒤 조용해진다
   · 페이지 언어가 English 이고 USAN_NARRATION_EN 에 주소가 있으면 그 영어 파일을 먼저 찾고, 없거나 못 받으면 한국어로 돌아간다
     (영어 주소가 빈 칸이면 영어 버튼은 한국어 나레이션을 그대로 쓴다)
   · 페이지 언어가 ja · zh-tw · zh-cn 이고 USAN_NARRATION_LANG[페이지 이름][언어] 에 주소가 있으면 그 파일을 먼저 찾고, 없거나 못 받으면 한국어로 돌아간다
     (주소가 없는 편·언어는 예전처럼 한국어 파일을 쓴다. 파일이 아직 없으면 그 칸을 비워 둔다)
   로마(roman-empire-3d)는 자체 음원(__U3D_PAGE.audio · audioEn · audioLang)을 쓰므로 여기서 다루지 않는다. 2D 지도의 장면별 한국어 해설은 audio/ 아래에 따로 연결돼 있다 */
window.USAN_NARRATION = {
  'discovery-3d': '',
  'crusades-3d': '',
  'bible-3d': '',
  'korea-3d': '',
  'worldciv-3d': '',
  'moneypower-3d': '',
  'ww1-3d': '',
  'ww2-3d': ''
};
window.USAN_NARRATION_EN = {
  'discovery-3d': 'audio/narration/discovery-3d-en.mp3',
  'crusades-3d': 'audio/narration/crusades-3d-en.mp3',
  'bible-3d': 'audio/narration/bible-3d-en.mp3',
  'korea-3d': '',
  'worldciv-3d': 'audio/narration/worldciv-3d-en.mp3',
  'moneypower-3d': '',
  'ww1-3d': 'audio/narration/ww1-3d-en.mp3',
  'ww2-3d': 'audio/narration/ww2-3d-en.mp3'
};
/* 일본어 · 번체 중국어 · 간체 중국어 나레이션 (완성된 MP3 가 있는 편·언어만 적는다) */
window.USAN_NARRATION_LANG = {
  'discovery-3d': {
    ja: 'audio/narration/discovery-3d-ja.mp3',
    'zh-tw': 'audio/narration/discovery-3d-zh-tw.mp3',
    'zh-cn': 'audio/narration/discovery-3d-zh-cn.mp3'
  }
};
