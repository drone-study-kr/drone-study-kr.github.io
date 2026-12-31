/* 우산노트 3D 지도 · 편별 한국어 나레이션 슬롯
   완성된 MP3 를 audio/narration/<페이지 이름>-ko.mp3 로 덮어쓰면 그 편에 🔊 버튼이 저절로 생긴다. 코드는 고치지 않는다.
      예)  discovery-3d.html → audio/narration/discovery-3d-ko.mp3
   · 지금 그 자리에 있는 파일은 0바이트 자리표시라 버튼이 보이지 않는다(404 도 나지 않는다)
   · 다른 주소를 쓰려면 아래 따옴표 안에 적는다. 적힌 주소가 먼저다
   · 기본 OFF. 시청자가 🔊 를 눌러야 소리가 나고, 그 전에는 파일을 내려받지 않는다
   · 영상의 0초와 MP3 의 0초를 맞춘다. 일시정지·건너뛰기·1×/2× 를 따라간다. MP3 가 짧으면 끝난 뒤 조용해진다
   로마(roman-empire-3d)는 이미 자체 음원을 쓰므로 여기서 다루지 않는다. 2D 지도의 장면별 한국어 해설은 audio/ 아래에 따로 연결돼 있다 */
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
