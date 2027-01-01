/* 우산노트 공용 셸 v3.7 (2027-01-01) — 지도 9 · museum 12 · specials 4 · 번외 1 · 앞으로 나올 모든 편

   영구 규칙 (새 편도 그대로 따른다)
   1. 서명(H04)은 화면 오른쪽 아래에 고정한다: position:fixed; right:max(12px,env(safe-area-inset-right)); bottom:max(10px,env(safe-area-inset-bottom))
      자막이 1·2·3줄로 바뀌거나 숨어도, 조작 막대가 숨어도 0px 움직인다. 비켜야 하는 것은 언제나 다른 요소다: 아래에 붙는 것들은 --usn-ws(서명이 쓰는 높이)만큼 위에서 시작한다
      모양은 연회색(#D3D7DE) 한 줄 우산(안쪽은 작품 색 60%, 바늘 없음, S12·S19) + 0·1 비(assets/usannote-logo-live.js) + usannote.com. 테두리와 배경이 없다. '팡!' 은 그 편에 처음 들어왔을 때 한 번
      지도의 낮은 화면과 넓은 화면은 서명이 재생 줄의 오른쪽 끝에 서고 접기 단추가 그 왼쪽에 선다(--usn-ww). 경계 자료 출처(.usn-src)는 서명과 따로 지도 안에 둔다
   2. 네이티브 <select> 를 쓰지 않는다. <usn-select> 또는 USHELL.menu 를 쓴다
   3. 위쪽 조작은 한 덩어리로 모은다. 지도 9편 = 캡슐 한 줄: 연표 · 단어집 · 범례 · 자막 · 공유 · 언어 · 설정 (가로·세로는 오른쪽 아래 2×2 에만 둔다)
      공유는 선 아이콘 하나다. 기기의 공유 창을 열고, 없으면 지금 해·장면·언어가 붙은 주소를 복사한다. 목록 카드에는 공유 버튼을 두지 않는다
      museum · specials = 1줄: 제목 + 오른쪽 끝 🔍 와 네모 ⚙(보이는 크기 28~32px, 누르는 자리 44px 이상). 필터·분류 줄은 제목 바로 아래(--ub-y)에 붙이고 남는 높이는 3D 화면에 준다(규격 S11)
      펼친 모양은 4×2 박스(assets/usannote-wordbook.js)이고 아래 줄을 밀지 않고 덮는다: 다크 · 단어장 · 언어 · 설정 / 전체화면 · 회전 · 소리 · 자막. 연표 · 범례 · 화질은 설정 안에 둔다
      화면을 끌거나 돌리는 동안에는 접히고 ⚙ 도 물러났다가 손을 떼면 돌아온다. 자리와 크기는 assets/usannote-wordbook.css 의 '상단 압축'
      화질 토글이나 권장 배지를 따로 띄우지 않는다. 그 편에 없는 항목은 만들지 않는다
      지도 9편은 오른쪽 아래(거리 칩 위)에 2×2 단추를 더 둔다: 세로 전체화면 · 가로 전체화면 / 범례 ▲ · 화면 잠금. 잠그면 재생은 이어지고 터치만 막는다. 구석의 [해제] 칩을 한 번 누르거나 0.6초 누르면 풀린다
      museum · specials 에도 같은 모양의 2×2 상자(범례 자리는 설명 패널 ▲)와 같은 잠금이 있다. 자리는 assets/usannote-hud.js 가 겹치지 않는 곳으로 정한다
   4. 화질(자동 권장 · 울트라 · 표준 · 절약)과 퀴즈 켜기/끄기는 설정 안에 둔다. 퀴즈는 편별로 기억한다
   5. 조작 막대는 assets/hud-config.json 의 시간(5초) 뒤 사라지고, 자막은 막대를 따라 0.25초 동안 오르내린다. 겹침 0px
   6. 자동 재생이 다음 장면으로 넘어갈 때는 연표 한 줄만 잠깐 비춘다. 재생 버튼은 띄우지 않는다
   7. 카메라 거리 = 자동 카메라 기본 거리 × userZoomScale(0.45 ~ 2.5). 편별로 기억한다
   8. 첫 1.5초의 화면 속도를 재어 느린 기기는 DPR 1.0 · 입자 절반 · 후처리 끔
   9. 위쪽 조작은 어디서나 접힌 네모 ⚙ 하나로 시작한다. 누르면 홈 2×2 · 지도 캡슐 한 줄 · 명작관과 스페셜 4×2 · 멍 때리기 2×3 으로 커진다. 움직임과 시간은 바로 아래 USN_GEAR 하나만 쓰고 편마다 따로 만들지 않는다
      ⚙ 는 접혔을 때도 펼쳤을 때도 오른쪽 위 같은 자리, 같은 모양이다(움직임 0px). 펼친 상자에서는 그 편의 '설정' 칸을 ⚙ 가 대신하므로 새 편의 설정 칸도 오른쪽 위에 둔다(규격 S11)
      접힌 ⚙ 한 번 = 반시계 방향으로 돌며 펼침 · 펼친 ⚙ 한 번 = 설정 창 · 두 번 빠르게 = 시계 방향으로 돌며 접힘. 동작 줄이기에서는 돌지도 커지지도 않고 바로 바뀐다
   10. 지도 9편의 하단 바는 영상·탐험·학습에서 똑같다(S09). [🔊 | ⏮ | ▶ | ⏭ | 1.0×] 가 기본이고 접기는 풀 → 간단 → 최소 3단계다. 값은 아래 '6. 접기' 한 곳에서 정하고 세 모드가 함께 쓴다.
      ▶ 는 최소 단계에서도 보인다. 접기 단추는 늘 오른쪽 아래 모서리(서명 바로 위, 낮은 화면과 넓은 화면은 서명 바로 왼쪽), 상단 접기 단추(S10)는 오른쪽 위 모서리에 둔다
   11. ⚙ 와 펼친 상자, 거기서 여는 설정·언어 창의 색은 assets/theme-map.json 의 그 편 장르 색을 따른다(바탕 = band, 테두리·선택 = color). 홈은 고른 탭의 색이고 '전체'는 딥 네이비 그대로다. 색은 그 파일에서만 바꾼다(아래 '장르 색')
   12. 장면·자막·범례가 바뀌어도 지도 상자, 범례 띠, 연표 창, 설명 창, 재생 바의 자리와 크기는 그대로다(S15). 넘치는 범례는 띠 안에서 민다. 값은 usn-shell.css 의 '학습 화면 틀' 한 곳
   13. 지도·3D 화면의 아래 모서리는 위 모서리와 같은 라운드다(S16)
   14. 지도와 명작관의 ⚙ 는(폰) 화면 위와 오른쪽에서 12px 씩 떨어진다(S18)
   15. 떠 있는 창이 있으면 뒤로 가기는 맨 위 창 하나만 닫는다(규격 S23). 방문 기록은 assets/shell/usn-back.js 한 곳만 다룬다. 새 창은 role="dialog" 와 닫기 단추의 data-usn-close 만 붙이면 연결된다

   16. ⚙ 바로 왼쪽에는 🔍 바로열기(S24)가 늘 있다. 누르거나 '/' 를 치면 전편 통합 검색이 열린다. 작품이나 장면을 더하면 python3 scripts/build_search.py 를 돌려 검색 자료를 함께 커밋한다

   새 편 붙이는 법
     <head> 맨 앞  <script src="../assets/shell/usn-back.js"></script><script src="../assets/shell/usn-head.js"></script><link rel="stylesheet" href="../assets/shell/usn-shell.css">
     </body> 앞    <script src="../assets/shell/usn-shell.js" defer></script>
     window.USHELL_PAGE={…} 로 아래 PAGES 와 같은 모양의 설정을 준다 */

/* ═ 네모 ⚙ 모핑 패널 (USN_GEAR) ═
   접힘(box) = ⚙ 한 칸 → 펼침(open) = 그 자리에서 왼쪽 아래로 커진 상자 → 무조작이면 다시 ⚙ 로 → hideMs 를 준 화면은 숨김(hidden)까지.
   usn-head.js · usn-shell.css 없이 이 파일 하나로 움직인다(모양도 여기서 넣는다).
     var g=USN_GEAR({ host:붙일 곳(position 이 있는 요소), panel:'<div class="usn-cube">단추들…</div>' 또는 요소, label:'메뉴 열기' });  g.show();
   더 줄 수 있는 것
     hideMs  접힌 ⚙ 가 사라지기까지(ms). 0 이면 늘 보인다
     outside true 면 바깥을 누를 때 스스로 접는다(화면이 직접 접으려면 g.fold())
     sheets  [요소…] 상자에서 여는 판(class="usn-sheet", 열고 닫기는 hidden). 판을 만지는 동안에는 접지 않는다
     find    true 면 ⚙ 왼쪽에 🔍 바로열기를 둔다(USN_GEAR.dress 는 늘 둔다)
     busy()  끌고 있는 중인지. true 인 동안 열리지도 나타나지도 접히지도 않는다      hold()  읽는 중인지. true 인 동안 저절로 접히거나 숨지 않는다
     set     펼친 상자에서 ⚙ 가 대신할 '설정' 칸(선택자). 상자의 오른쪽 위 칸이어야 한다. 자리만 지키고 보이지 않으며, 펼친 ⚙ 를 한 번 누르면 이 단추가 눌린다
     onstate(지금,이전)
   이미 자리를 잡고 있는 상자(홈 #hdrCapsule · 지도 .usn-cap · 명작관과 스페셜 .uwb-box)에는 USN_GEAR.dress(상자,{aside}) 로 ⚙ 만 입힌다. ⚙ 는 상자의 '설정' 칸(SETS) 한가운데에 선다. aside 는 화면을 끄는 동안 ⚙ 까지 숨긴다(명작관 · 스페셜). 상자의 자리·크기·단추는 그대로라 겹침 계산이 바뀌지 않는다.
     상자에서 연 창(DRESS_POPS)이 떠 있는 동안에는 접지 않는다. 붙이는 곳은 아래 '붙이는 곳' 한 군데(지도는 캡슐을 만드는 자리)다
   칸 크기는 홈 헤더 2×2(index.html 의 #hdrCapsule)와 같다. 홈을 바꾸면 --gear-k · --gear-i 도 함께 바꾼다. 색은 --gear-bg · --gear-line · --gear-ink 인데, 장르가 정해지면 아래 '장르 색'이 덮는다
   접히는 시간은 assets/hud-config.json 의 gearFoldMs(3.5초) 한 곳에서 바꾼다
   ⚙ 회전은 아래 '⚙ 회전' 한 줄이 전편을 맡는다. 단추의 aria-expanded 만 보고 돌므로 새 편은 따로 할 일이 없다. 각도는 TURN, 시간은 상자와 같은 MS.
     가속은 상자와 다르다. 상자의 가속으로 돌리면 처음 0.1초에 대부분을 돌아 버린다. 톱니가 8개라 화면이 느린 폰에서는 거꾸로 도는 것처럼 보인다 */
(function(w,d){
'use strict';
if(w.USN_GEAR) return;
var MS=420, TURN='-90deg', GUARD=320, ONE=280, TWO=500, foldMs=3500, asked=false, URL0=(d.currentScript&&d.currentScript.src)||location.origin+'/assets/shell/usn-shell.js';
var COG='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.4a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09A1.7 1.7 0 0 0 10.13 2.5V3a2 2 0 1 1 4 0v.09c0 .68.4 1.29 1.03 1.56.63.27 1.35.14 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09c.27.63.88 1.03 1.56 1.03H21a2 2 0 1 1 0 4h-.09c-.68 0-1.29.4-1.56 1.03Z"/></svg>';
var COG_B='.usn-gear-b.usn-gear-b', SETS='#themeGear,[data-k="set"],[data-u="set"]';   /* 상자마다 '설정' 칸: 홈 · 지도 · 명작관과 스페셜 */
var CSS=[
'.usn-gear{--gear-k:26.5px;--gear-i:16px;--gear-ms:'+MS+'ms;--gear-ease:cubic-bezier(.22,1,.36,1);--gear-bg:rgba(11,21,38,.86);--gear-line:rgba(201,164,84,.34);--gear-ink:#F6EAD0;position:absolute;z-index:3;top:calc(12px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));width:calc(var(--gear-k) + 2px);height:calc(var(--gear-k) + 2px);color:var(--gear-ink);pointer-events:auto;transition:opacity .3s ease,visibility 0s}',
'.usn-morph{--gear-k:26.5px;--gear-i:16px;--gear-ms:'+MS+'ms;--gear-ease:cubic-bezier(.22,1,.36,1)}',
'@media(max-width:370px){.usn-gear,.usn-morph{--gear-k:24.5px}}@media(max-width:340px){.usn-gear,.usn-morph{--gear-k:22.5px}}@media(min-width:640px){.usn-gear,.usn-morph{--gear-k:28.5px;--gear-i:17px}}',
'.usn-gear.is-hidden{opacity:0;visibility:hidden;transition:opacity .6s ease,visibility 0s .6s}.usn-gear.is-hidden,.usn-gear.is-hidden *{pointer-events:none!important}',
'.usn-gear button{position:relative;box-sizing:border-box;display:grid;place-items:center;min-width:0;min-height:0;margin:0;padding:0;border:0;background:none;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-appearance:none;appearance:none}',
'.usn-gear button svg{display:block;width:var(--gear-i);height:var(--gear-i);fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
'.usn-gear .usn-gear-b{position:absolute;inset:0;width:100%;height:100%;border:1px solid var(--gear-edge,var(--gear-line));border-radius:9px;background:var(--gear-bg);z-index:1}.usn-gear .usn-gear-b::before{content:"";position:absolute;inset:-9px}.usn-gear.is-open .usn-gear-b::before{inset:-7px -7px 0 0}',
/* 커지고 작아지는 상자. 접힌 모양 = ⚙ 상자와 같은 크기(--gx · --gy 는 스크립트가 잰다). 모서리는 줄어든 비율만큼 되돌려 늘 둥글다 */
'.usn-gear-p{position:absolute;top:0;right:0;box-sizing:border-box;width:max-content;border:1px solid var(--gear-line);border-radius:calc(9px / var(--gx,.5)) / calc(9px / var(--gy,.34));background:var(--gear-bg);transform-origin:top right;transform:scale(var(--gx,.5),var(--gy,.34));opacity:0;visibility:hidden;transition:transform var(--gear-ms) var(--gear-ease),border-radius var(--gear-ms) var(--gear-ease),opacity .18s linear .24s,visibility 0s var(--gear-ms)}',
'.usn-gear.is-open .usn-gear-p{transform:none;border-radius:12px 9px 12px 12px;opacity:1;visibility:visible;transition:transform var(--gear-ms) var(--gear-ease),border-radius var(--gear-ms) var(--gear-ease),opacity .1s linear,visibility 0s}',
'.usn-gear-c{opacity:0;transition:opacity .16s ease}.usn-gear.is-open .usn-gear-c{opacity:1;transition:opacity .3s ease .12s}',
/* 정사각형 칸 두 줄짜리 큐브: 칸 · 1px 선 · 모서리가 홈 2×2 와 같다. 눌리는 자리는 바깥쪽으로 7px 넓다 */
'.usn-cube{display:grid;grid-template-columns:var(--gear-k) var(--gear-k);grid-auto-rows:var(--gear-k);gap:1px}.usn-cube>button{box-shadow:0 1px 0 var(--gear-line)}.usn-cube>button:nth-child(odd){box-shadow:1px 0 0 var(--gear-line),0 1px 0 var(--gear-line)}.usn-cube>button:nth-last-child(1){box-shadow:none}.usn-cube>button:nth-last-child(2):nth-child(odd){box-shadow:1px 0 0 var(--gear-line)}',
'.usn-cube>button::before{content:"";position:absolute;inset:0 -7px 0 0}.usn-cube>button:nth-child(odd)::before{inset:0 0 0 -7px}.usn-cube>button:nth-child(1)::before{inset:-7px 0 0 -7px}.usn-cube>button:nth-child(2)::before{inset:-7px -7px 0 0}.usn-cube>button:nth-last-child(2)::before{bottom:-7px}.usn-cube>button:nth-last-child(1)::before{bottom:-7px}',
'.usn-cube>button:nth-child(1){border-radius:11px 0 0 0}.usn-cube>button:nth-child(2){border-radius:0 11px 0 0}.usn-cube>button:nth-last-child(2){border-radius:0 0 0 11px}.usn-cube>button:nth-last-child(1){border-radius:0 0 11px 0}',
'.usn-gear button:focus-visible{outline:2px solid var(--gear-ink);outline-offset:-3px}.usn-gear .usn-gear-b:focus-visible{outline-offset:2px}',
/* 이미 있는 상자에 입힌 ⚙: 상자 자신은 투명한 자리만 지키고, 바탕(.usn-gear-plate)이 ⚙ 크기에서 상자 크기로 커진다. 페이지마다 단추 규칙이 강해 크기·자리는 !important 로 지킨다 */
'.usn-morph{isolation:isolate;overflow:visible!important;background:none!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}.usn-morph:not(.is-open){pointer-events:none!important}',
imp('.usn-gear-plate{position:absolute!important;z-index:-1;inset:-1px;box-sizing:border-box;width:auto;height:auto;margin:0;border:1px solid var(--gear-line);border-radius:calc(9px / var(--gx,.5)) / calc(9px / var(--gy,.5));background:var(--gear-bg);transform-origin:top right;transform:translate(calc(0px - var(--gear-x,0px)),var(--gear-y,0px)) scale(var(--gx,.5),var(--gy,.5));opacity:0;visibility:hidden;pointer-events:none;transition:transform var(--gear-ms) var(--gear-ease),border-radius var(--gear-ms) var(--gear-ease),opacity .18s linear .24s,visibility 0s var(--gear-ms)!important}'+
'.usn-morph.is-open>.usn-gear-plate{transform:none;border-radius:var(--gear-r,12px);opacity:1;visibility:inherit;transition:transform var(--gear-ms) var(--gear-ease),border-radius var(--gear-ms) var(--gear-ease),opacity .1s linear,visibility 0s!important}'+
'.usn-morph>button.usn-gear-b.usn-gear-b{position:absolute!important;inset:calc(var(--gear-y,0px) - 1px) calc(var(--gear-x,0px) - 1px) auto auto!important;display:grid!important;place-items:center!important;box-sizing:border-box!important;flex:none!important;width:calc(var(--gear-k) + 2px)!important;height:calc(var(--gear-k) + 2px)!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:1px solid var(--gear-edge,var(--gear-line))!important;border-radius:9px!important;background:var(--gear-bg)!important;color:var(--gear-ink,currentColor)!important;cursor:pointer;pointer-events:auto!important;touch-action:manipulation;-webkit-tap-highlight-color:transparent;opacity:1;transition:opacity .22s ease!important}'+
'.usn-morph>button.usn-gear-b.usn-gear-b::before{content:""!important;position:absolute!important;inset:-9px!important;background:none!important}.usn-morph.is-open>button.usn-gear-b.usn-gear-b::before{inset:-7px -7px -1px -1px!important}.usn-morph>button.usn-gear-b.usn-gear-b>svg{display:block!important;width:var(--gear-i)!important;height:var(--gear-i)!important;fill:none!important;stroke:currentColor!important;stroke-width:1.7!important;stroke-linecap:round;stroke-linejoin:round;opacity:1!important}.usn-morph>.usn-gear-b:focus-visible{outline:2px solid var(--usn-accent,#F4C95D)!important;outline-offset:2px!important}'+
'html:is(.usn-hide,.usn-lock) .usn-morph>button.usn-gear-b.usn-gear-b,html:is(.unh-idle,.unh-waking) .uwb-box.usn-morph>button.usn-gear-b.usn-gear-b{pointer-events:none!important}'+   /* 지도의 ⚙ 는 보이는 동안 늘 한 번에 눌린다(자동 재생 중에도). 숨었을 때(usn-hide)만 막는다 */

'.usn-gear-set.usn-gear-set.usn-gear-set{opacity:0!important;pointer-events:none!important}'+
'.usn-morph>:not(.usn-gear-b,.usn-gear-plate,.usn-find-b),.usn-morph>.uwb-tools>*{transition:opacity .16s ease,background-color .15s ease,color .15s ease!important}.usn-morph.is-open>:not(.usn-gear-b,.usn-gear-plate,.usn-find-b),.usn-morph.is-open>.uwb-tools>*{transition:opacity .3s ease .12s,background-color .15s ease,color .15s ease!important}.usn-morph:not(.is-open)>:not(.usn-gear-b,.usn-gear-plate,.usn-find-b),.usn-morph:not(.is-open)>.uwb-tools>*{opacity:0!important}'),
/* 🔍 바로열기(S24): 접힌 ⚙ 바로 왼쪽, 같은 크기. 펼치면 상자가 그 자리를 덮으므로 물러난다. 누르는 자리는 왼쪽으로 넓혀 ⚙ 의 44px 를 건드리지 않는다 */
imp('.usn-find-b.usn-find-b.usn-find-b{position:absolute;inset:calc(var(--gear-y,0px) - 1px) calc(var(--gear-x,0px) + var(--gear-k) + 10px) auto auto;display:grid;place-items:center;box-sizing:border-box;flex:none;width:calc(var(--gear-k) + 2px);height:calc(var(--gear-k) + 2px);min-width:0;min-height:0;margin:0;padding:0;border:1px solid var(--gear-edge,var(--gear-line));border-radius:9px;background:var(--gear-bg);color:var(--gear-ink);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-appearance:none;appearance:none;opacity:1;pointer-events:auto;z-index:1}.usn-gear>.usn-find-b.usn-find-b.usn-find-b{top:0;right:calc(100% + 9px)}'+
'.usn-find-b.usn-find-b.usn-find-b::before{content:"";position:absolute;inset:-9px 0 -9px -16px;background:none;border-radius:0}.usn-find-b.usn-find-b.usn-find-b>svg{display:block;width:var(--gear-i);height:var(--gear-i);fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'+
'.is-open>.usn-find-b.usn-find-b.usn-find-b,.is-hidden>.usn-find-b.usn-find-b.usn-find-b{opacity:0;pointer-events:none}html:is(.usn-hide,.usn-lock) .usn-morph>.usn-find-b.usn-find-b.usn-find-b{pointer-events:none}.usn-find-b.usn-find-b.usn-find-b:focus-visible{outline:2px solid var(--gear-ink);outline-offset:2px}')+
'.usn-find-b.usn-find-b{transition:opacity .16s ease,color .15s ease,border-color .15s ease!important}',
/* ⚙ 회전: 열면 반시계, 접으면 시계 방향으로 제자리 */
imp(COG_B+'>svg{transform-origin:center;rotate:0deg;transition:rotate var(--gear-ms) cubic-bezier(.4,0,.2,1)}'+COG_B+'[aria-expanded="true"]>svg{rotate:'+TURN+'}'),
'.usn-morph.usn-still,.usn-morph.usn-still *{transition:none!important}',
/* 상자마다 다른 것은 색과 모서리뿐이다 */
'#hdrCapsule.usn-morph{--gear-bg:linear-gradient(180deg,rgba(255,255,255,.062),rgba(255,255,255,.032));--gear-line:rgba(220,232,248,.26);--gear-ink:#EAF0F8;--gear-r:12px 9px 12px 12px}',
'.usn-cap.usn-morph{--gear-bg:var(--usn-navy);--gear-line:var(--usn-line);--gear-ink:var(--usn-ink);--gear-r:21px}.usn-cap.in-top.usn-morph{--gear-bg:rgba(11,21,38,.55)}.usn-cap.sm.usn-morph{--gear-r:14px;--gear-k:26px}',
'.uwb-box.usn-morph{--gear-bg:var(--ub-glass);--gear-line:rgba(244,201,93,.55);--gear-r:21px}html.uwb-light .uwb-box.usn-morph{--gear-line:rgba(128,84,0,.45)}html.uwb-4x2 .uwb-box.usn-morph{--gear-bg:rgba(8,20,44,.74);--gear-line:rgba(244,201,93,.34);--gear-ink:#f6ead0;--gear-r:14px}',
/* 2×2 상자의 펼친 ⚙: 상자 오른쪽 위 칸을 꽉 채운다. 제 테두리를 없애고 상자 안쪽만 칠하며(1px 안), 모서리는 상자의 오른쪽 위(9px)와 같다. 크기와 자리는 그대로라 ⚙ 는 움직이지 않는다 */
imp('.hdr-capsule.usn-morph.is-open>button.usn-gear-b.usn-gear-b{padding:1px!important;border:0!important;border-radius:0 9px 0 0!important;background:var(--gear-bg) content-box!important;transition:opacity .22s ease,border-radius var(--gear-ms) var(--gear-ease)!important}'),
'.usn-gear.is-open .usn-gear-b{padding:1px;border:0;border-radius:0 9px 0 0;background:linear-gradient(var(--gear-line),var(--gear-line)) 0 100%/calc(100% - 1px) 1px no-repeat border-box,var(--gear-bg) content-box;transition:border-radius var(--gear-ms) var(--gear-ease)}',   /* 아래 선은 가려진 설정 칸의 구분선을 대신한다 */
/* 장르 색: 값은 genre() 가 theme-map.json 에서 셈해 <html> 에 넣는다. :is 안의 #usn-gear-css 두 번은 편마다 적힌 옛 색보다 앞서게 하는 무게일 뿐이다 */
'html[data-usn-genre] :is(#usn-gear-css#usn-gear-css,.usn-gear,.usn-morph){--gear-bg:var(--usn-panel-a);--gear-line:var(--usn-edge);--gear-edge:var(--usn-cat);--gear-ink:#F7F3EA}html[data-usn-genre] :is(#usn-gear-css#usn-gear-css,.usn-gear-plate,.usn-gear-p,.usn-find-b){-webkit-backdrop-filter:blur(10px)!important;backdrop-filter:blur(10px)!important}',
'@media(hover:hover){html[data-usn-genre] :is(#usn-gear-css#usn-gear-css,.usn-gear-b,.usn-find-b):hover{color:var(--usn-accent)!important;border-color:var(--usn-accent)!important}}',
'html[data-usn-genre] :is(#usn-gear-css#usn-gear-css,.usn-cap,.usn-set){--usn-gold:var(--usn-accent);--usn-gold2:var(--usn-accent);--usn-line:var(--usn-edge);--usn-navy:var(--usn-panel-a);--usn-ink:#ECE8DF;--usn-dim:#B4B8C1}html[data-usn-genre] :is(#usn-gear-css#usn-gear-css,.usn-set){background:var(--usn-panel-s)!important}',
'html[data-usn-genre] #uwb :is(#usn-gear-css#usn-gear-css,.uwb-box,.uwb-pop){--ub-gold:var(--usn-accent);--ub-bg:var(--usn-panel-s);--ub-bg2:var(--usn-panel-2);--ub-line:var(--usn-edge);--ub-on:var(--usn-panel);--ub-ink:#FBF7EE;--ub-dim:#C9CCD3;color:#FBF7EE}',
/* 홈의 테마·언어 창. '전체' 탭은 딥 네이비 */
'#hdrCapsule#hdrCapsule .theme-pop{--card:var(--usn-panel-s,#0E1B2B);--ink:#F5F7FA;--muted:#C3CBD7;--line:var(--usn-edge,rgba(143,166,196,.36));--pill-bd:var(--line);--soft:var(--usn-panel-2,rgba(220,232,248,.1));--accent:var(--usn-accent,#F4C95D);--navy:var(--accent);--navy2:var(--accent);background:var(--card);border-color:var(--line);color:var(--ink);color-scheme:dark}#hdrCapsule#hdrCapsule .theme-pop .lng[aria-pressed="true"]{border-color:var(--accent);background:var(--soft)}#hdrCapsule#hdrCapsule .theme-pop .thm[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}#hdrCapsule#hdrCapsule .thm[data-theme="light"] .tp-check{color:var(--usn-cat,#0E1E36)}#hdrCapsule#hdrCapsule .thm[data-theme="dark"] .tp-check{color:var(--accent)}#hdrCapsule#hdrCapsule .oi-chk{accent-color:var(--accent)}',
/* 상자에서 여는 판. 다 옅어지면 display:none 이 된다. allow-discrete 를 모르는 브라우저에서는 바로 열리고 닫힌다 */
'.usn-sheet{transform-origin:top right;transition:opacity .28s ease,scale '+MS+'ms cubic-bezier(.22,1,.36,1),display .28s allow-discrete}@starting-style{.usn-sheet{opacity:0;scale:.94}}.usn-sheet[hidden]{display:none;opacity:0;scale:.94;pointer-events:none}',
/* 동작 줄이기: 돌지도 커지지도 않고 바로 바뀐다. :is 안의 #usn-gear-css 는 위의 어떤 규칙보다 앞서게 하는 무게일 뿐이다 */
'@media(prefers-reduced-motion:reduce){'+imp(COG_B+'>svg,'+COG_B+'[aria-expanded="true"]>svg{rotate:none}:is(#usn-gear-css,.usn-gear,.usn-morph) *{transition:none}.usn-gear .usn-gear-p.usn-gear-p{transform:none;border-radius:12px 9px 12px 12px}.usn-morph.usn-morph>.usn-gear-plate{transform:none;border-radius:var(--gear-r,12px)}.usn-sheet,.usn-sheet[hidden]{scale:1;transition:none}')+'}'
].join('\n');
function imp(c){ return c.replace(/([^{};!]+):([^{};!]+)(?=[;}])/g,'$1:$2!important'); }   /* 명작관의 #uwb 는 안쪽 요소의 모양을 모두 되돌린다(all:revert). 거기서도 남도록 한 번에 붙인다 */
function mk(t,c){ var e=d.createElement(t); e.className=c; return e; }
function setup(){
  if(asked) return; asked=true; var s=d.createElement('style'); s.id='usn-gear-css'; s.textContent=CSS; d.head.insertBefore(s,d.head.firstChild);   /* 맨 앞에 두어 화면마다 색을 덧씌울 수 있다 */
  try{ fetch(new URL('../hud-config.json',URL0).href,{cache:'no-cache'}).then(function(r){ return r.json(); }).then(function(c){ if(c.gearFoldMs>=1000) foldMs=c.gearFoldMs; }).catch(function(){}); }catch(e){}
  genre();
}
/* ═ 장르 색 ═  assets/theme-map.json 의 color(포인트) · band(딥 틴트)에서 아래 값을 셈해 <html> 에 넣는다. 이 파일에는 색을 적지 않는다
     --usn-cat 테두리 · 채움    --usn-accent 글자·아이콘으로 쓰는 밝힌 포인트(바탕과 5.5:1 이상)    --usn-panel(-a · -s · -2) 바탕(비침 · 창 · 한 단계 밝은 줄)    --usn-edge 외곽선 42%    --usn-hair 구분선 28%    --usn-soft 고른 칸 바탕
   작품은 <meta name="usan-theme"> → works 의 파일 이름 → museum/ · specials/ 는 '3D 명작관' 차례로 찾는다. 홈은 탭이 바뀔 때 오는 'usannote:theme' 를 받아 새로고침 없이 바꾼다. 못 찾으면(홈 '전체') 원래 딥 네이비 */
var TOK=['cat','accent','panel','panel-a','panel-s','panel-2','edge','hair','soft'];
function genre(){
  var map=null, R=d.documentElement, home=!!d.getElementById('hdrCapsule'), want=R.getAttribute('data-usn-cat')||'';
  function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
  function mix(a,b,t){ return a.map(function(x,i){ return Math.round(x*t+b[i]*(1-t)); }); }
  /* 색상은 그대로 두고 밝기만 올린다. 흰색을 섞으면 장르 색이 바래므로 옅은 색은 채도를 1.4배(0.5까지)로 지킨다 */
  function light(c,l){ var M=Math.max.apply(0,c)/255, m=Math.min.apply(0,c)/255, k=(M+m)/2, q=M===m?0:(M-m)/(1-Math.abs(2*k-1)), w; q=Math.max(q,Math.min(.5,q*1.4)); w=q*(1-Math.abs(2*l-1)); return c.map(function(x){ return Math.round(255*(l-w/2+(M===m?0:(x/255-m)/(M-m))*w)); }); }
  function css(c,a){ return a==null?'rgb('+c.join(',')+')':'rgba('+c.join(',')+','+a+')'; }
  function lum(c){ var v=c.map(function(x){ x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4); }); return .2126*v[0]+.7152*v[1]+.0722*v[2]; }
  function ratio(a,b){ a=lum(a); b=lum(b); return (Math.max(a,b)+.05)/(Math.min(a,b)+.05); }
  function find(k){ var c=map.categories, n; if(!k) return ''; if(c[k]) return k; for(n in c) if(c[n].topic===k||(c[n].works||[]).indexOf(k)>=0) return n; return ''; }
  function wear(){
    if(!map) return; var k=find(want), c=map.categories[k], v={};
    if(!k&&!home&&/\/(museum|specials)\//.test(location.pathname)) c=map.categories[k='museum'];
    if(c){ var cat=rgb(c.color), deep=rgb(c.band||map.fallback), p=mix(deep,cat,.9), p2=mix(deep,cat,.76), a=cat, l=.5; while(ratio(a,p2)<5.5&&l<.95){ a=light(cat,l); l+=.01; }
      v={cat:c.color,accent:css(a),panel:css(p),'panel-a':css(p,.9),'panel-s':css(p,.96),'panel-2':css(p2),edge:css(cat,.42),hair:css(cat,.28),soft:css(a,.18)}; }
    TOK.forEach(function(n){ if(v[n]) R.style.setProperty('--usn-'+n,v[n]); else R.style.removeProperty('--usn-'+n); });
    if(c) R.setAttribute('data-usn-genre',k); else R.removeAttribute('data-usn-genre');
  }
  if(home) d.addEventListener('usannote:theme',function(e){ want=e.detail&&e.detail.key||''; wear(); });
  else { var m=d.querySelector('meta[name="usan-theme"]'); want=m&&m.content||(location.pathname.split('/').pop()||'').replace(/\.html$/,''); }
  try{ fetch(new URL('../theme-map.json?v=8',URL0).href).then(function(r){ return r.json(); }).then(function(j){ map=j; wear(); }).catch(function(){}); }catch(e){}
}
/* 접힘·펼침·숨김과 시간. 새로 만든 상자와 이미 있는 상자가 함께 쓴다. v={el:상태 이름을 붙일 요소, b:⚙ 단추, box:펼친 상자, set:⚙ 가 대신하는 설정 칸, lock(접혔는지):안쪽 단추를 못 누르게, measure} */
function brain(o,v){
  var el=v.el, b=v.b, box=v.box, set=v.set, tapAt=-1e4, openAt=-1e4, one=0, was=null, name='', st='hidden', tm=0, after=0, born=0, pressed=false, away=null, hideMs=o.hideMs||0, sheets=o.sheets||[], pops=o.pops||'';
  function busy(){ return !!(o.busy&&o.busy()); }
  function popped(){ return !!pops&&[].some.call(d.querySelectorAll(pops),function(e){ return e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'; }); }
  function held(){ return pressed||!!away||busy()||!!(o.hold&&o.hold())||popped(); }
  function arm(){ clearTimeout(tm); var ms=st==='open'?foldMs:st==='box'?hideMs:0; if(ms) tm=setTimeout(function(){ if(held()) arm(); else if(st==='open') fold(); else go('hidden'); },ms); }
  function go(n){
    if(st===n){ arm(); return; } var was=st; st=n; clearTimeout(after); v.measure();
    var back=was==='open'&&!hideMs&&box.contains(d.activeElement);
    el.classList.toggle('is-open',n==='open'); el.classList.toggle('is-hidden',n==='hidden'); b.setAttribute('aria-expanded',String(n==='open')); v.lock(n!=='open'); clearTimeout(one); if(n!=='open'&&isSet()) set.click(); paint();
    if(back) b.focus({preventScroll:true}); if(o.onstate) o.onstate(n,was); arm();
  }
  function open(kb){ if(st!=='box'||busy()) return; born=performance.now(); go('open'); if(kb){ var f=[].filter.call(box.querySelectorAll('button,a,input'),function(e){ return e!==b&&e!==set&&e.offsetParent; })[0]; if(f) f.focus({preventScroll:true}); } }
  function fold(){ if(st!=='open') return; go('box'); if(hideMs) after=setTimeout(function(){ if(st==='box'&&!held()) go('hidden'); },MS+160); }   /* 다 줄어든 다음에 옅어진다 */
  function show(){ if(st==='hidden'&&!busy()) go('box'); }
  /* 펼친 ⚙: 한 번 = 설정 창을 열고 닫기, 두 번 = 접기. 두 번째를 잠깐(ONE) 기다렸다가 한 번으로 본다. 느린 두 번(TWO 까지)도 접는다. 접힌 ⚙ 를 두 번 누르면 펼치기만 한다
     간격은 손을 댄 시각(timeStamp)으로 잰다: 화면이 버벅여 늦게 처리돼도 두 번은 두 번이다
     창의 '바깥을 누르면 닫기'가 이 누름을 먼저 가져가지 않도록 맨 앞(window)에서 받는다. was = 손을 대기 직전에 설정 창이 열려 있었는지 */
  function isSet(){ return !!set&&set.getAttribute('aria-expanded')==='true'; }
  function press(to){ if(st!=='open') return; if(!set) fold(); else { if(isSet()!==to) set.click(); arm(); } }
  function touch(e){ if(b.contains(e.target)) was=isSet(); }
  function tap(e){
    if(!b.contains(e.target)) return; e.stopPropagation(); e.preventDefault(); var kb=!e.detail, t=e.timeStamp, to=!(kb||was===null?isSet():was); was=null;
    if(st!=='open'){ tapAt=-1e4; openAt=t; open(kb); return; } arm();
    if(kb){ press(to); return; } if(t-openAt<MS) return; clearTimeout(one);
    if(t-tapAt<TWO){ tapAt=-1e4; fold(); return; } tapAt=t; one=setTimeout(function(){ press(to); },ONE);
  }
  w.addEventListener('pointerdown',touch,true); w.addEventListener('click',tap,true);
  if(set){ set.classList.add('usn-gear-set'); set.tabIndex=-1; set.setAttribute('aria-hidden','true'); set.addEventListener('focus',function(){ b.focus({preventScroll:true}); }); }   /* 설정 창이 닫히며 돌려주는 초점은 ⚙ 가 받는다 */
  /* ⚙ 를 두 번 눌렀을 때 그 자리에 막 나온 단추까지 눌리지 않게 한다 */
  box.addEventListener('click',function(e){ if(performance.now()-born<GUARD&&e.detail&&!b.contains(e.target)){ e.stopPropagation(); e.preventDefault(); } },true);
  [el].concat(sheets).forEach(function(x){
    ['pointerdown','pointermove','click','keydown','input','wheel','scroll'].forEach(function(t){ x.addEventListener(t,function(){ if(t==='pointerdown') pressed=true; if(st!=='hidden') arm(); },{passive:true,capture:t==='scroll'}); });
  });
  function inside(t){ return el.contains(t)||sheets.some(function(x){ return x.contains(t); })||!!(pops&&t&&t.closest&&t.closest(pops)); }
  /* 바깥은 '한 번 누름'만 접는다. 끌거나 스크롤하는 동안에는 접지도 않는다 */
  function down(e){ if(st!=='open') return; if(inside(e.target)){ arm(); return; } away={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}; }
  function lift(e){ if(pressed){ pressed=false; arm(); } if(!away||e.pointerId!==away.id) return; var a=away; away=null; if(e.type==='pointerup'&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<10&&performance.now()-a.t<600) fold(); else arm(); }
  /* 떼는 신호를 기기가 삼켜도 '누르는 중'으로 잠겨 접히지 않는 일이 없게 한다 */
  function letGo(e){ if(e.touches&&e.touches.length||!pressed&&!away) return; pressed=false; away=null; arm(); }
  w.addEventListener('pointerup',lift,true); w.addEventListener('pointercancel',lift,true); w.addEventListener('touchend',letGo,{passive:true}); w.addEventListener('touchcancel',letGo,{passive:true}); w.addEventListener('blur',letGo); if(o.outside) w.addEventListener('pointerdown',down,true);
  function paint(){ var t=st==='open'?OPENED[li()]:name; if(b.title===t) return; b.setAttribute('aria-label',t); b.title=t; } function label(t){ name=t; paint(); } label(o.label||'Menu');
  return { el:el, btn:b, panel:box, show:show, open:open, fold:fold, hide:function(){ go('hidden'); }, arm:arm, measure:v.measure, label:label,
    state:function(){ return st; }, ms:function(){ return {fold:foldMs,hide:hideMs,morph:MS}; }, hideMs:function(x){ hideMs=x; arm(); },
    stop:function(){ clearTimeout(tm); clearTimeout(after); clearTimeout(one); w.removeEventListener('pointerdown',touch,true); w.removeEventListener('click',tap,true); w.removeEventListener('pointerup',lift,true); w.removeEventListener('pointercancel',lift,true); w.removeEventListener('pointerdown',down,true); w.removeEventListener('touchend',letGo); w.removeEventListener('touchcancel',letGo); w.removeEventListener('blur',letGo); } };
}
function px(e,k){ return parseFloat(getComputedStyle(e)[k])||0; }   /* 줄여 둔 상태에서도 원래 크기(소수점까지)를 준다 */
function gearBtn(){ var b=mk('button','usn-gear-b'); b.type='button'; b.innerHTML=COG; b.setAttribute('aria-expanded','false'); b.setAttribute('aria-haspopup','true'); return b; }
/* ═ 🔍 바로열기 ═  전편 통합 검색(S24). 단추와 '/' 단축키만 여기 있고, 화면은 assets/search/usn-search.js, 찾기는 assets/search/search-engine.js 가 처음 누를 때 온다
   촬영(?clean=1)과 60초 미리보기에는 없다 */
var FV='1.1', NOFIND=/[?&](clean=1|preview=60)(&|$)/.test(location.search), fw=null, finds=[];
var LENS='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.600" cy="10.600" r="6.400"/><path d="M15.400 15.400 20.300 20.300"/></svg>';
var FL=['바로열기 검색','Search and open','検索して開く','搜尋並開啟','搜索并打开'];
function grab(f){ return new Promise(function(ok,no){ var s=d.createElement('script'); s.src=new URL('../search/'+f+'?v='+FV,URL0).href; s.onload=ok; s.onerror=function(){ s.remove(); no(new Error(f)); }; d.head.appendChild(s); }); }
function loadFind(){ return fw=fw||Promise.all([w.USAN_SEARCH?0:grab('search-engine.js'),w.USN_FIND?0:grab('usn-search.js')]).catch(function(e){ fw=null; throw e; }); }
function find(from){ loadFind().then(function(){ w.USN_FIND.open(from); }).catch(function(){}); }
function findBtn(box){
  if(NOFIND) return null; var b=mk('button','usn-find-b'); b.type='button'; b.innerHTML=LENS; b.setAttribute('aria-haspopup','dialog'); b.setAttribute('aria-keyshortcuts','/');
  function name(){ var t=FL[li()]; b.setAttribute('aria-label',t); b.title=t+' ( / )'; } name(); new MutationObserver(name).observe(d.documentElement,{attributes:true,attributeFilter:['lang','data-lang']});
  b.addEventListener('pointerdown',function(){ loadFind().catch(function(){}); },{passive:true}); b.addEventListener('click',function(e){ e.stopPropagation(); find(b); }); box.appendChild(b); finds.push(b);
  if(finds.length===1){ w.addEventListener('keydown',slash,true);   /* ⚙ 상자 안에 초점이 있으면 상자가 키를 삼키므로 맨 앞에서 받는다 */
    var idle=function(){ setTimeout(function(){ loadFind().catch(function(){}); },2500); }; if(d.readyState==='complete') idle(); else w.addEventListener('load',idle); }   /* 미리 받아 두면 휴대폰에서도 누르는 순간 자판이 바로 올라온다 */
  return b;
}
function slash(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||!(e.key==='/'||e.code==='Slash'&&!e.shiftKey)) return; var t=e.target;
  if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]')||d.documentElement.classList.contains('usn-lock')||d.querySelector('dialog[open]:modal')) return;
  e.preventDefault(); e.stopPropagation(); find(finds[0]);
}
w.USN_GEAR=function(o){
  setup();
  var host=o.host||d.body, el=mk('div','usn-gear is-hidden'), b=gearBtn(), p=mk('div','usn-gear-p'), c=mk('div','usn-gear-c');
  p.setAttribute('role','group'); p.inert=true;
  if(typeof o.panel==='string') c.innerHTML=o.panel; else if(o.panel) c.appendChild(o.panel);
  p.appendChild(c); el.appendChild(b); el.appendChild(p); host.appendChild(el); if(o.find) findBtn(el);
  function measure(){ var W=px(p,'width'), H=px(p,'height'); if(!p.offsetWidth||!W||!H) return; p.style.setProperty('--gx',(px(el,'width')/W).toFixed(4)); p.style.setProperty('--gy',(px(el,'height')/H).toFixed(4)); host.style.setProperty('--gear-b',el.offsetTop+H+'px'); }   /* --gear-b: 펼친 상자의 아래 끝. 판은 그 밑에 둔다 */
  var g=brain(o,{el:el,b:b,box:p,set:o.set?p.querySelector(o.set):null,measure:measure,lock:function(on){ p.inert=on; }});
  var ro=w.ResizeObserver?new ResizeObserver(measure):null; if(ro){ ro.observe(p); ro.observe(el); }
  g.rect=function(){ return {l:el.offsetLeft+el.offsetWidth-p.offsetWidth,t:el.offsetTop,b:el.offsetTop+p.offsetHeight}; };   /* 펼쳤을 때 차지하는 자리 */
  g.destroy=function(){ g.stop(); if(ro) ro.disconnect(); el.remove(); };
  return g;
};
/* 상자에서 여는 창들. 떠 있는 동안에는 접지 않고, 만지면 시간을 새로 잰다 */
var DRESS_POPS='.uwb-pop:not([hidden]),dialog[open],.usn-menu,.usn-set,#langPop:not([hidden]),#themePop:not([hidden])';
var LAB=['메뉴 열기','Open the menu','メニューを開く','開啟選單','打开菜单'];
var OPENED=['설정 · 두 번 누르면 접기','Settings · double-tap to fold','設定 · 2回タップで閉じる','設定 · 點兩下收合','设置 · 双击收起'];
function li(){ var l=(d.documentElement.getAttribute('data-lang')||d.documentElement.lang||'ko').toLowerCase(); return /^ko/.test(l)?0:/^ja/.test(l)?2:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):1; }
function lab(){ return LAB[li()]; }
w.USN_GEAR.dress=function(box,o){
  if(!box||box.usnGear) return box&&box.usnGear; setup(); o=o||{}; var drag=false;
  var set=box.querySelector(SETS), b=gearBtn(), plate=mk('i','usn-gear-plate'); plate.setAttribute('aria-hidden','true');
  box.classList.add('usn-morph','usn-still'); box.appendChild(plate); box.appendChild(b); var fb=findBtn(box);
  function kids(){ return [].filter.call(box.children,function(e){ return e!==b&&e!==plate&&e!==fb; }); }
  /* ⚙ 는 설정 칸 한가운데에 선다. 상자의 배치가 접힘·펼침에서 같으므로 ⚙ 도 움직이지 않는다 */
  function measure(){
    var W=box.offsetWidth, H=box.offsetHeight, k=px(b,'width'); if(!W||!H||!k) return; var x=0, y=0, e=set, l=0, t=0;
    if(set&&set.offsetWidth){ for(;e&&e!==box;e=e.offsetParent){ l+=e.offsetLeft; t+=e.offsetTop; } x=box.clientWidth-l-(set.offsetWidth+k)/2+1; y=t+(set.offsetHeight-k)/2+1; if(Math.abs(x)<1.5) x=0; if(Math.abs(y)<1.5) y=0; }
    box.style.setProperty('--gx',(k/W).toFixed(4)); box.style.setProperty('--gy',(k/H).toFixed(4)); box.style.setProperty('--gear-x',x+'px'); box.style.setProperty('--gear-y',y+'px');
  }
  var g=brain({outside:true,pops:DRESS_POPS,label:lab(),hold:o.hold,busy:function(){ return drag||!!(o.busy&&o.busy()); },onstate:o.onstate},{el:box,b:b,box:box,set:set,measure:measure,lock:function(on){ kids().forEach(function(e){ e.inert=on; }); if(fb) fb.inert=!on; }});
  box.usnGear=g; g.show(); if(w.ResizeObserver) new ResizeObserver(measure).observe(box); w.addEventListener('resize',measure);
  box.addEventListener('keydown',function(e){ if(e.key==='Escape'&&g.state()==='open'&&!d.querySelector(DRESS_POPS)){ e.stopPropagation(); g.fold(); } });
  if(o.aside) (function(){
    var at={}, back=0;
    function end(id){ if(id==null) at={}; else delete at[id]; if(!drag||Object.keys(at).length) return; drag=false; clearTimeout(back); back=setTimeout(g.show,180); }
    w.addEventListener('pointerdown',function(e){ var t=e.target; if(e.button||box.contains(t)||t&&t.closest&&t.closest(DRESS_POPS)) return; at[e.pointerId]=[e.clientX,e.clientY]; },{capture:true,passive:true});
    w.addEventListener('pointermove',function(e){ var a=at[e.pointerId]; if(!a||drag) return; if(e.pointerType==='mouse'&&!e.buttons){ delete at[e.pointerId]; return; } if(Math.hypot(e.clientX-a[0],e.clientY-a[1])>=10){ drag=true; clearTimeout(back); g.hide(); } },{capture:true,passive:true});
    ['pointerup','pointercancel'].forEach(function(n){ w.addEventListener(n,function(e){ if(e.isTrusted||n==='pointerup') end(e.pointerId); },{capture:true,passive:true}); });
    ['touchend','touchcancel'].forEach(function(n){ w.addEventListener(n,function(e){ if(!e.touches.length) end(); },{capture:true,passive:true}); }); w.addEventListener('blur',function(){ end(); });
    w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&g.state()==='open'&&!d.querySelector(DRESS_POPS)){ e.stopPropagation(); g.fold(); b.focus({preventScroll:true}); } },true);
  })();
  new MutationObserver(function(){ g.label(lab()); }).observe(d.documentElement,{attributes:true,attributeFilter:['lang','data-lang']});
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ measure(); box.classList.remove('usn-still'); }); });
  return g;
};
/* ═ 붙이는 곳 ═  홈 2×2 · 명작관과 스페셜 4×2 · 스페셜 목록 캡슐. 지도 캡슐은 아래에서 만들자마자 붙인다. ⚙ 의 자동 숨김은 그 화면의 조작 막대(hud-config.json fadeOutMs)를 그대로 따르고, 명작관과 스페셜에서는 숨지 않고 옅어진다 */
(function put(n){ var a=['#hdrCapsule','#uwb .uwb-box'].map(function(q){ return w.USN_GEAR.dress(d.querySelector(q),{aside:d.documentElement.classList.contains('uwb-4x2')}); }); if(!a[0]&&!a[1]&&n<20) setTimeout(put,150,n+1); })(d.querySelector('script[data-work],#hdrCapsule')?0:99);
})(window,document);

(function(w,d){
'use strict';
var U=w.USHELL, root=d.documentElement; if(!U||U.film) return;
var HERE=(d.currentScript&&d.currentScript.src)||location.origin+'/assets/shell/usn-shell.js'; function U0(p){ return new URL(p,HERE).href; }
function $(s,e){ return (e||d).querySelector(s); }
function $$(s,e){ return Array.prototype.slice.call((e||d).querySelectorAll(s)); }
function el(t,c,h){ var e=d.createElement(t); if(c) e.className=c; if(h!=null) e.innerHTML=h; if(t==='button') e.type='button'; return e; }
/* 단일 코어 지도(assets/core-v3.js)는 episode.json 을 읽은 뒤에 화면을 만든다. 다 만들어지면 붙는다 */
if($('script[data-episode]')&&!(w.USN&&w.USN.loaded)) (function wait(){ if(w.USN&&w.USN.loaded&&$('#mapbox')) start(); else setTimeout(wait,60); })(); else start();
function start(){
function has(c){ return root.classList.contains(c); }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function shown(e){ if(!e||!e.getClientRects().length) return false; for(var n=e;n&&n!==d.body;n=n.parentElement){ var c=getComputedStyle(n); if(c.visibility==='hidden'||+c.opacity<.06) return false; } return true; }

/* ═ 문구 ═ */
var LI=['ko','en','ja','zh-tw','zh-cn'];
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LI.indexOf(l); if(i>=0) return i; if(/^zh/.test(l)) return /tw|hk|hant/.test(l)?3:4; i=LI.indexOf(l.slice(0,2)); return i<0?1:i; }
var TX={
 tl:['연표','Timeline','年表','年表','年表'], voc:['단어집','Glossary','用語集','詞彙','词汇'], lg:['범례','Legend','凡例','圖例','图例'], cap:['자막','Captions','字幕','字幕','字幕'],
  lang:['언어','Language','言語','語言','语言'], set:['설정','Settings','設定','設定','设置'],
 bar:['보기 조작','View controls','表示の操作','檢視操作','视图操作'],
 gfx:['그래픽','Graphics','画質','畫質','画质'], auto:['자동 권장','Auto','自動（推奨）','自動（建議）','自动（推荐）'], ultra:['울트라','Ultra','ウルトラ','極致','极致'], std:['표준','Standard','標準','標準','标准'], eco:['절약','Saver','省電力','省電','省电'],
 full:['풀 연출','Full effects','フル演出','完整演出','完整演出'], best:['최고 화질','Best quality','最高画質','最高畫質','最高画质'],
 nowEco:['이 기기에 맞춰 절약으로 보여 줍니다.','Running in Saver to suit this device.','この端末に合わせて省電力で表示しています。','依此裝置以省電模式顯示。','按此设备以省电模式显示。'],
 nowOk:['이 기기에 맞춰 화질을 정합니다.','Quality is matched to this device.','この端末に合わせて画質を決めます。','依此裝置決定畫質。','按此设备决定画质。'],
 quote:['명언','Quotes','名言','名言','名言'], quoteN:['그 인물의 말이 나올 때 위쪽에 잠깐 뜹니다. 모든 지도에 적용됩니다.','Shown briefly at the top as they are spoken. Applies to every map.','その言葉が出るときに上部に少しだけ表示します。すべての地図に適用されます。','說到那句話時，會在上方短暫顯示。適用於所有地圖。','说到那句话时，会在上方短暂显示。适用于所有地图。'], quoteOff:['명언을 껐어요. ⚙ 설정에서 다시 켤 수 있어요','Quotes are off. Turn them back on in ⚙ settings','名言をオフにしました。⚙ 設定でオンに戻せます','已關閉名言，可在 ⚙ 設定中重新開啟','已关闭名言，可在 ⚙ 设置中重新开启'],
 quiz:['끝 퀴즈','End quiz','最後のクイズ','結尾測驗','结尾测验'], quizN:['끄면 이 편에서는 다시 나오지 않습니다.','When off, it stays off for this episode.','オフにすると、この回では表示されません。','關閉後，本集不再出現。','关闭后，本集不再出现。'],
 cam:['자동 카메라','Auto camera','自動カメラ','自動鏡頭','自动镜头'], on:['켜짐','On','オン','開','开'], off:['꺼짐','Off','オフ','關','关'],
 view:['화면 색 조절 · 자료 출처','Picture and sources','画面の調整・出典','畫面調整・資料來源','画面调整·资料来源'],
 all:['전체 설정','All settings','すべての設定','全部設定','全部设置'],
 zin:['가까이','Closer','近づく','拉近','拉近'], zout:['멀리','Farther','遠ざかる','拉遠','拉远'], zre:['거리를 처음으로','Reset distance','距離を元に戻す','重設距離','重置距离'],
 dk0:['하단 바 간단히 보기','Simplify the bottom bar','下部バーを簡易表示にする','簡化底部列','简化底部栏'], dk1:['하단 바 최소로 줄이기','Minimize the bottom bar','下部バーを最小にする','將底部列縮到最小','将底部栏缩到最小'], dk2:['하단 바 모두 펼치기','Expand the bottom bar','下部バーをすべて開く','完整展開底部列','完整展开底部栏'],
 tf0:['상단 바 접기','Hide the top bar','上部バーを閉じる','收合頂部列','收起顶部栏'], tf1:['상단 바 펼치기','Show the top bar','上部バーを開く','展開頂部列','展开顶部栏'], era:['장면 고르기','Choose a scene','場面を選ぶ','選擇場景','选择场景'],
 fold:['연표 한 줄만 보기','Show the timeline line only','年表1行だけにする','只顯示一行年表','只显示一行年表'], unfold:['전체 조작 막대 보기','Show all controls','すべての操作を表示','顯示全部操作','显示全部操作'],
 turn:['기기를 가로로 돌려 주세요.','Turn your device sideways.','端末を横にしてください。','請將裝置轉為橫向。','请将设备转为横向。'],
 share:['공유','Share','共有','分享','分享'], copied:['링크가 복사되었습니다','Link copied','リンクをコピーしました','已複製連結','已复制链接'],
 copyNo:['주소창의 링크를 복사해 주세요','Copy the link from the address bar','アドレスバーのリンクをコピーしてください','請從網址列複製連結','请从地址栏复制链接'],
 src:['자료 출처','Sources and credits','出典','資料來源','资料来源'],
 quad:['화면 크기 · 범례 · 잠금','Screen size, legend and lock','画面サイズ・凡例・ロック','畫面大小・圖例・鎖定','画面大小·图例·锁定'],
 port:['세로 전체화면','Portrait full screen','縦の全画面','直向全螢幕','竖屏全屏'], wide:['가로 전체화면','Landscape full screen','横の全画面','橫向全螢幕','横屏全屏'], quit:['전체화면 끝내기','Exit full screen','全画面を終了','結束全螢幕','退出全屏'],
 lock:['화면 잠금','Lock the screen','画面をロック','鎖定畫面','锁定屏幕']
};
function T(k){ return TX[k][li()]; }

/* ═ 편별 설정 ═
   fx3d 울트라에서 3D 컷신이 전체 품질로 나오는 편. 이 편만 울트라 밑에 '풀 연출', 나머지는 '최고 화질'이라고 적는다
   foot 아래 조작 묶음 · line 연표 줄 · lg 범례 · obst 서명이 피할 것 · ch 지금 장면 · auto 자동 카메라가 있는지 · still 숨지 않는 편 */
function g(n){ return w[n]; }
function engCh(){ var E=w[P.eng], L=E&&E.chapters||[], t=E?E.time:0, k=-1; for(var i=0;i<L.length;i++) if(L[i].start<=t) k=i; return k; }
var CH='#uwb .uwb-chip';
/* 명작관 새 편이 함께 쓰는 엔진(window.__S · #bar · #rail). 같은 엔진의 새 편은 표에 적지 않아도 된다 */
var NEW={foot:'#bar',line:'#bar > #rail',obst:CH+',#inst,#story',side:'#inst',ch:function(){ return g('__S')?__S.i:0; },auto:1};
var PAGES={
 '100-inventions-3d':{foot:'#foot',line:'#track',lg:'#filters',obst:CH+',#hint',ch:function(){ return g('INVENT100')?INVENT100.info().sel:0; },auto:1},
 'cosmic-zoom':{foot:'.ctl',line:'.rule',obst:CH+',.hint',side:'.rule,.dm',ch:function(){ var i=$('.cardx .dom i'); return i?i.textContent:0; },nopinch:1},
 'earth-time-machine-3d':{foot:'#ctl',line:'#bar',menu:'#menu',obst:CH+',#year,#pop,#cv0,#cv1,#cv2',ch:function(){ return ($('#ch')||{}).textContent; },auto:1},
 'impact-to-humans-3d':{ttl:'#t1',foot:'footer',line:'#core',obst:CH+',#card,#cover',ch:function(){ return ($('#ch')||{}).textContent; },auto:1},
 'naval-battles-12-3d':{foot:'footer',line:'#track',obst:CH+',#chart,#rail > *',side:'#rail button',ch:function(){ return ($('#name')||{}).textContent+($('#pn')||{}).textContent; },auto:1},
 'silkroad-trade-3d':{foot:'#bar',line:'#yr',lg:'#side,#leg',obst:CH+',#card,#side,#leg',ch:function(){ return g('SR')?SR.st.sc:0; },auto:1},
 'world-architecture-3d':{foot:'#lineup',line:'#lineup',obst:CH+',#sheet,#ctl',still:1,ch:function(){ return ($('#name')||{}).textContent; }},
 'human-migration-3d':NEW,'earth-at-night-3d':NEW,'first-ocean-crossings-3d':NEW,'mass-extinctions-3d':NEW,'lost-cities-10-3d':NEW,
 '20000-leagues-3d':{foot:'footer',line:'.rail',ch:engCh,eng:'NAUTILUS'},
 'chibi-battle-3d':{foot:'footer',line:'#track',ch:function(){ return ($('#name')||{}).textContent; },eng:'CHIBI',auto:1},
 'divine-comedy-3d':{foot:'footer',line:'.rail',side:'#gauge,#gauge *',ch:engCh,eng:'COMEDY'},
 'journey-to-the-west-3d':{foot:'footer',line:'.rail',ch:engCh,eng:'XIYOUJI'},
 'exploration-map':{map:1,auto:1,fx3d:1},   /* 울트라에서 8장면의 컷신이 2D → 3D(siege-full.js · fx-three.js)로 바뀌는 지도 */
 'bible-map':{map:1,auto:1,fx3d:1}, 'world-civ-map':{map:1,auto:1,fx3d:1}   /* 울트라에서 8장면의 3D 컷신(cine/epic-map.js)이 전체 품질로 나오는 지도 */
};
var MAP=!!$('#mapbox')&&/-map$/.test(U.slug), P=w.USHELL_PAGE||PAGES[U.slug]||(MAP?{map:1,auto:1}:$('#bar > #rail')&&w.USANNOTE_WORK?NEW:null); if(!P) return;
root.classList.add('usn',MAP?'usn-map':'usn-pg');
if(!MAP) root.setAttribute('data-usn',U.slug); if(P===NEW) root.classList.add('usn-new');

var IC={
 lang:'<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4M12 3.8c2.6 2.4 3.6 5 3.6 8.2s-1 5.800-3.600 8.200c-2.600-2.400-3.600-5-3.600-8.200s1-5.800 3.600-8.200z"/>',
 set:'<circle cx="12" cy="12" r="3"/><path d="M12 3.600v2.500M12 17.900v2.500M3.600 12h2.500M17.900 12h2.500M6.060 6.060l1.770 1.770M16.170 16.170l1.770 1.770M6.060 17.940l1.770-1.770M16.170 7.830l1.770-1.770"/>',
 tl:'<path d="M4 12h16"/><circle cx="7" cy="12" r="2"/><circle cx="15.500" cy="12" r="2"/>', voc:'<path d="M12 6.800C10.200 5.300 7.700 4.700 4 4.800v13c3.700-.1 6.200.5 8 2 1.800-1.500 4.300-2.100 8-2v-13c-3.700-.1-6.200.5-8 2zM12 6.800v13"/>',
 lg:'<rect x="4" y="5" width="4.500" height="4.500" rx="1"/><rect x="4" y="14.500" width="4.500" height="4.500" rx="1"/><path d="M12 7.250h8M12 16.750h8"/>', cap:'<rect x="3.500" y="5" width="17" height="14" rx="2.200"/><path d="M7 14.800h5M15 14.800h2M7 11.300h2M12 11.300h5"/>',
 share:'<circle cx="17" cy="5.800" r="2.400"/><circle cx="6.500" cy="12" r="2.400"/><circle cx="17" cy="18.200" r="2.400"/><path d="M8.600 10.800l6.300-3.750M8.600 13.200l6.300 3.750"/>',
 dn:'<path d="M5.500 9.500 12 16l6.500-6.500"/>',
 port:'<path d="M3.500 8V3.500H8M20.500 8V3.500H16M3.500 16v4.500H8M20.500 16v4.500H16"/><rect x="8.800" y="6" width="6.400" height="12" rx="1.600"/>',
 wide:'<path d="M3.500 8V3.500H8M20.500 8V3.500H16M3.500 16v4.500H8M20.500 16v4.500H16"/><rect x="6" y="8.800" width="12" height="6.400" rx="1.600"/>',
 up:'<path class="usn-f" d="M5.200 16.200h13.600L12 7z"/>',
 lock:'<rect x="5" y="10.500" width="14" height="10" rx="2.200"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2.200"/>'};
function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'; }

/* 지도 가로 전체화면(90도 회전) 안에서도 같은 좌표를 쓰도록 모든 것을 이 판 위에 놓는다 */
var R=el('div'); R.id='usnRoot'; root.appendChild(R);   /* 명작관 자막 띠가 body 를 줄여도 자리가 밀리지 않게 html 에 붙인다 */
function land(){ return has('ux-land'); }
function size(){ return land()?[innerHeight,innerWidth]:[innerWidth,innerHeight]; }
function box(e){ var r=e.getBoundingClientRect(); if(!land()) return {l:r.left,t:r.top,r:r.right,b:r.bottom}; if(has('land-ccw')) return {l:innerHeight-r.bottom,t:r.left,r:innerHeight-r.top,b:r.right}; return {l:r.top,t:innerWidth-r.right,r:r.bottom,b:innerWidth-r.left}; }

/* ═ 1. 서명 ═ */
/* 우산은 assets/usannote-logo-live.js 가 그린다. 여기서는 빈 자리만 만든다 */
var uw=$('#uw'), old=MAP?$('.wm'):uw||$('#usnWm'), fz=old?parseFloat(getComputedStyle(old).fontSize):0; fz=fz>8?fz:12;
/* 명작관의 서명은 자료 출처 창을 여는 버튼이다. 원래 것(#uw)은 감춰 두고 대신 눌러 준다 */
var wm=el(uw?'button':'span','usn-wm','<span class="usn-umb"></span>'+'<b>usannote.com</b>'); if(uw){ wm.title=T('src'); wm.addEventListener('click',function(e){ e.stopPropagation(); uw.click(); }); } else wm.setAttribute('aria-hidden','true');
wm.style.fontSize=fz+'px'; R.appendChild(wm);
var cr=MAP&&$('.wm-src'), src=null; if(cr){ src=el('small','usn-src'); src.textContent=cr.textContent; R.appendChild(src); }
(function live(){ var o={bare:true,once:U.slug}, e=$('.usn-umb',wm); function go(){ if(w.UsanLogoLive) w.UsanLogoLive.mount(e,o); } if(w.UsanLogoLive){ go(); return; }
  var me=$('script[src*="usn-shell.js"]'), s=el('script'); s.async=true; s.src=new URL('../usannote-logo-live.js?v=3.1',me?me.src:location.origin+'/assets/shell/usn-shell.js').href; s.onload=go; d.head.appendChild(s); })();
/* 서명이 쓰는 자리: --usn-ws 높이(화면 아래 끝에서), --usn-ww 폭(화면 오른쪽 끝에서). 화면 크기와 노치에만 따라간다 */
var WS=0; function seat(){ var c=getComputedStyle(wm); WS=Math.ceil(wm.offsetHeight+parseFloat(c.bottom)+4); v('--usn-ws',WS); v('--usn-ww',wm.offsetWidth+parseFloat(c.right)+8); }
if(!MAP) root.classList.add('usn-foot');

/* 캡슐·칩·서명이 대신하는 원래 조작. 원본은 눌러 주는 데 쓰므로 지우지 않고 감춘다 */
var OLD=['#tgPill','#mvCap','#mvVoc','#mvAuto','#gRot','#gLang','#gFs','#gOp','#fsWm','#zoomGauge','.wm','.wm-src','.ux-footline','.top #hLang','.top #hybSetBtn','#mapCtrl'].join(',');
function veil(){ if(MAP) $$(OLD).forEach(function(e){ if(e.style.getPropertyValue('display')!=='none') e.style.setProperty('display','none','important'); }); } veil();

/* ═ 3. 캡슐 ═ */
var cap=el('div','usn-cap'), B={}, bar=null; cap.setAttribute('role','toolbar');
function btn(k,txt,fn){ var b=el('button','',(txt?'<span></span>':'')+svg(k)); b.setAttribute('data-k',k); b.addEventListener('click',function(e){ e.stopPropagation(); fn(b); wake(); setTimeout(sync,0); setTimeout(sync,260); }); cap.appendChild(b); B[k]=b; return b; }
var TG={tl:'#tgTl',voc:'#tgVoc',lg:'#tgLg',cap:'#tgCap'};
var off={}; try{ off=JSON.parse(U.get('view_v1:'+U.slug,'{}'))||{}; }catch(e){}
function toggle(k){
  if(MAP){ if(k==='lg'&&lgc()) root.classList.toggle('mv-lg'); if(k==='lg'&&lgc()&&!(has('mv-lg')&&has('legend-off'))) return; var t=$(TG[k]); if(t) t.click(); return; }
  off[k]=off[k]?0:1;
  U.put('view_v1:'+U.slug,JSON.stringify(off)); paintOff(); nudge();
}
function paintOff(){ ['tl','lg'].forEach(function(k){ root.classList.toggle('usn-no-'+k,!!off[k]); }); }
/* 작은 화면의 감상 모드는 범례를 접어 둔다(mv-lg 로 편다) */
function lgc(){ return has('mv2')&&has('mv-compact')&&(!has('mv-land')||U.slug==='world-civ-map')&&!has('mv-wide')&&!has('ux-fs'); }   /* 가로로 눕힌 감상과 넓은 화면은 범례가 늘 떠 있으므로 범례 켜기·끄기로 접는다. 세계 문명사만 가로 휴대폰에서도 접어 두고 시작한다(episode.json) */
function state(k){ if(MAP){ if(k==='lg'&&lgc()) return has('mv-lg')&&!has('legend-off'); var t=$(TG[k]); return !!t&&t.getAttribute('aria-checked')==='true'; } return !off[k]; }
/* 엔진이 화면 크기를 다시 재게 한다 */
function nudge(){ setTimeout(function(){ w.dispatchEvent(new Event('resize')); place(); },30); }
if(MAP){
['tl','voc','lg','cap'].forEach(function(k){ if(!$(TG[k])) return; btn(k,1,function(){ toggle(k); }).setAttribute('aria-pressed','true'); });
btn('share',0,share); btn('lang',0,langMenu); btn('set',0,function(b){ openSet(b); });
B.lang.setAttribute('aria-haspopup','listbox'); B.set.setAttribute('aria-haspopup','dialog');
w.USN_GEAR.dress(cap);
} else { /* 4×2 박스의 ⚙. 단어장이 USHELL.settings 를 불러 아래 설정 창을 연다 */ B.set=$('#uwb [data-u="set"]'); if(B.set) U.settings=openSet; }
/* 머리줄에 제목이 없는 편은 여는 화면의 제목을 옮겨 적는다(언어를 바꾸면 따라간다) */
if(P.ttl&&$('header')&&$(P.ttl)) (function(){ var s=$(P.ttl), t=el('b','usn-ttl'); function f(){ t.textContent=s.textContent; } f(); $('header').insertBefore(t,$('header').firstChild); new MutationObserver(f).observe(s,{childList:true,characterData:true,subtree:true}); })();

function tap(e){ if(e) e.click(); }
var toastT=0, ts=null; function toast(t){ if(!ts){ ts=el('div','usn-toast'); ts.setAttribute('role','status'); R.appendChild(ts); } ts.textContent=t; ts.style.top=Math.max(8,box(cap).b+10)+'px'; ts.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(function(){ ts.classList.remove('on'); },2600); }

/* 공유(지도): 기기의 공유 창을 열고, 없거나 막히면 주소를 복사한다. 해·장면·언어는 assets/usannote-deeplink.js 가 읽는 값 그대로 */
function shareUrl(){
  var o={}, q=[]; try{ o=w.USN_LINK&&USN_LINK.params()||{}; }catch(e){}
  if(!o.lang) o.lang=LI[li()]; for(var k in o) if(o[k]!=null&&o[k]!=='') q.push(k+'='+encodeURIComponent(o[k]));
  return location.origin+location.pathname+'?'+q.join('&');
}
function share(){
  var u=shareUrl(); if(!navigator.share){ copy(u); return; }
  try{ navigator.share({title:d.title,url:u}).catch(function(e){ if(!e||e.name!=='AbortError') copy(u); }); }catch(e){ copy(u); }
}
function copy(u){
  function done(ok){ toast(T(ok?'copied':'copyNo')); }
  function old(){ var a=el('textarea'), f=d.activeElement, ok=false; a.value=u; a.readOnly=true; a.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px'; d.body.appendChild(a); a.select(); try{ ok=d.execCommand('copy'); }catch(e){} a.remove(); if(f&&f.focus) f.focus({preventScroll:true}); done(ok); }
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function(){ done(true); },old); else old();
}

function langMenu(b){
  /* 지도의 언어 창(화면 언어 | 음성 언어 · 음소거)은 있는 것을 그대로 연다. 여는 버튼이 감춰져 있으므로 자리만 캡슐 밑으로 잡아 준다 */
  var pop=$('#langPop'); tap($('#hLang')||$('#gLang')); if(!pop||pop.hidden) return; var st=pop.style; ['right','bottom'].forEach(function(k){ st.setProperty(k,'auto','important'); });
    if(land()&&pop.parentElement&&pop.closest('#landWrap')){ var q=box(b), S=size(); st.transform='none'; st.setProperty('left',clamp(q.r-pop.offsetWidth,8,S[0]-pop.offsetWidth-8)+'px','important'); st.setProperty('top',Math.max(8,Math.min(q.b+8,S[1]-pop.offsetHeight-8))+'px','important'); }
    else { st.removeProperty('left'); st.removeProperty('top'); U.place(pop,b); }
}

/* ═ 4. 설정 ═ */
var set=null;
function closeSet(){ if(!set) return; var s=set; set=null; d.removeEventListener('pointerdown',s.out,true); w.removeEventListener('keydown',s.key,true); s.el.remove(); B.set.setAttribute('aria-expanded','false'); }
/* 4×2 박스에서는 박스 아래(가로로 누운 폰은 박스 왼쪽)에 둔다 */
function setAt(x,b){ var low=innerHeight<=520; if(MAP&&!low&&!land()){ U.place(x,b); return; } var q=(MAP?b:b.parentNode).getBoundingClientRect();   /* 지도도 가로로 누우면 ⚙ 왼쪽에 둔다: 설정 창이 ⚙ 를 덮지 않는다 */
  /* 90도 돌린 화면(html.ux-land): 설정 창도 같이 돌려 박스 왼쪽에 둔다 */
  if(land()){ x.style.maxHeight=(innerWidth-16)+'px'; x.style.transformOrigin='0 0'; x.style.transform='rotate(90deg)'; x.style.left=(innerWidth-8)+'px'; x.style.top=Math.max(8,q.top-8-x.offsetWidth)+'px'; return; }
  x.style.maxHeight=(low?innerHeight-16:innerHeight-q.bottom-16)+'px'; x.style.left=Math.max(8,(low?q.left-8:q.right)-x.offsetWidth)+'px'; x.style.top=(low?8:q.bottom+8)+'px'; }
function openSet(b){
  if(set){ closeSet(); return; } U.closeMenu();
  var x=el('div','usn-set'); x.setAttribute('role','dialog'); x.setAttribute('aria-label',T('set'));
  function row(t,note){ var r=el('div','usn-row'); r.appendChild(el('b')).textContent=t; if(note){ var n=el('small'); n.textContent=note; r.appendChild(n); } x.appendChild(r); return r; }
  function sw(t,note,on,fn){ var r=row(t,note), s=el('button','usn-sw','<i></i>'); r.classList.add('usn-r2'); s.setAttribute('role','switch'); s.setAttribute('aria-label',t); s.setAttribute('aria-checked',on()?'true':'false'); s.addEventListener('click',function(){ fn(!on()); s.setAttribute('aria-checked',on()?'true':'false'); sync(); }); r.insertBefore(s,r.firstChild.nextSibling); return s; }
  if(!MAP){
    /* 연표 · 범례는 켜고 끄기로 여기에 모은다. 지구 타임머신은 '보기 설정' 메뉴의 항목(경로·사건·이름표 등)도 함께 보여 준다 */
    sw(T('tl'),'',function(){ return state('tl'); },function(){ toggle('tl'); });
    if(P.lg) sw(T('lg'),'',function(){ return state('lg'); },function(){ toggle('lg'); });
    if(P.menu) $$(P.menu+' label').forEach(function(l){ var q=$('input',l); sw(l.textContent.trim(),'',function(){ return q.checked; },function(){ q.click(); }); });
  }
  var r=row(T('gfx')), seg=el('div','usn-seg'), note=el('small'); seg.setAttribute('role','radiogroup'); seg.setAttribute('aria-label',T('gfx'));
  ['auto','ultra','std','eco'].forEach(function(k){ var o=el('button'); o.setAttribute('role','radio'); o.setAttribute('data-v',k); o.innerHTML='<span></span>'+(k==='ultra'?'<span class="usn-sub"></span>':''); $('span',o).textContent=T(k); if(k==='ultra') $('.usn-sub',o).textContent=T(P.fx3d?'full':'best'); o.addEventListener('click',function(){ setGfx(k,true); paint(); }); seg.appendChild(o); });
  function paint(){ $$('button',seg).forEach(function(o){ o.setAttribute('aria-checked',o.getAttribute('data-v')===U.gfx?'true':'false'); }); note.textContent=U.gfx==='auto'?T(U.eco?'nowEco':'nowOk'):''; note.hidden=!note.textContent; }
  r.appendChild(seg); r.appendChild(note); paint();
  if(MAP&&w.USAN_QUOTES) sw(T('quote'),T('quoteN'),function(){ return !USAN_QUOTES.off(); },function(on){ USAN_QUOTES.off(!on); });
  if(w.USANQuiz) sw(T('quiz'),T('quizN'),function(){ return U.get('quiz_off_v1:'+U.slug,'0')!=='1'; },function(on){ U.put('quiz_off_v1:'+U.slug,on?null:'1'); });
  if(P.auto) sw(T('cam'),'',autoOn,setAuto);
  if(U.picture){ var a3=el('button','usn-all'); a3.textContent=T('view'); a3.addEventListener('click',function(){ closeSet(); U.picture(); }); x.appendChild(a3); }
  if(MAP&&$('#hybSetBtn')){ var a=el('button','usn-all'); a.textContent=T('all'); a.addEventListener('click',function(){ closeSet(); var m=$('#mvQuick .mv-more'); tap(has('mv2')&&m?m:$('#hybSetBtn')); }); x.appendChild(a); }
  ['pointerdown','pointerup','click','touchstart','wheel'].forEach(function(t){ x.addEventListener(t,function(e){ e.stopPropagation(); },{passive:true}); });
  d.body.appendChild(x); setAt(x,b); b.setAttribute('aria-expanded','true');
  set={el:x,out:function(e){ if(!x.contains(e.target)&&!b.contains(e.target)) closeSet(); },key:function(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeSet(); b.focus(); } else if(x.contains(d.activeElement)&&e.key!=='Tab'&&e.key!=='Enter'&&e.key!==' '){ if(/^Arrow/.test(e.key)&&d.activeElement.parentNode===seg){ var q=$$('button',seg), i=q.indexOf(d.activeElement)+(/Right|Down/.test(e.key)?1:-1); q[(i+4)%4].focus(); q[(i+4)%4].click(); e.preventDefault(); } e.stopPropagation(); } else if(x.contains(d.activeElement)&&e.key===' ') e.stopPropagation(); }};
  d.addEventListener('pointerdown',set.out,true); w.addEventListener('keydown',set.key,true);
  var f=$('[aria-checked="true"]',seg); if(f) f.focus({preventScroll:true});
}
U.closeSettings=closeSet;   /* 뒤로 가기(assets/shell/usn-back.js)가 부른다 */

/* ═ 8. 화질 ═ */
var FXK={ultra:'full',std:'std',eco:'std'};
function glb(){ return MAP&&w.EXPLORATION_GLOBE; }
function fxSet(q){ var o=w.USAN_FX&&USAN_FX.now&&USAN_FX.now(); if(o&&o.get()!==q) o.set(q); }
function apply(){
  var k=U.gfx==='auto'?(U.eco?'eco':'std'):U.gfx, gg=glb();
  if(MAP){ if(gg&&gg.v2){ if(U.gfx!=='auto'||U.eco) fxSet(FXK[k]); var q=k==='std'&&U.gfx==='auto'&&!matchMedia('(pointer:coarse)').matches?'high':k; try{ if(gg.v2.quality()!==q) gg.v2.quality(q); }catch(e){} } }
  else { var E=P.eng&&w[P.eng], A=E&&E.atelier; if(A&&A.setTier&&(U.gfx!=='auto'||U.eco)) A.setTier(k==='ultra'?0:k==='std'?1:3);
    if(w.SR&&SR.renderer) SR.renderer.setPixelRatio(Math.min(w.devicePixelRatio||1,1.5)); }
  w.dispatchEvent(new Event('resize')); redraw();
}
/* 울트라에서 자동으로 돌아오면 울트라의 연출(다른 지도와 함께 쓰는 저장값 포함)도 끈다 */
function setGfx(k,user){ U.gfx=k; if(user) U.put('gfx_v1',k==='auto'?null:k); U.eco=k==='eco'; if(user&&MAP&&k==='auto'){ fxSet('std'); try{ localStorage.removeItem('usannote_siege_quality_v1'); }catch(e){} } apply(); if(k==='auto') measure(400); }
U.fx=function(){ if(U.gfx!=='auto') fxSet(FXK[U.gfx]); else if(U.eco) fxSet('std');
  /* 편의 연출 묶음이 늦게 켜지며 지구본을 '고화질'로 낮추면(로마 제국 새로고침) 울트라로 되돌린다 */
  var gg=glb(); if(U.gfx==='ultra'&&gg&&gg.v2) try{ if(gg.v2.quality()!=='ultra') gg.v2.quality('ultra'); }catch(e){} };
/* 화면이 처음 그려진 뒤 1.5초 동안 프레임 간격의 가운데 값을 본다 */
var mz=0;
function measure(wait){ var id=++mz; setTimeout(function(){ if(id!==mz||U.gfx!=='auto') return; var a=[], t0=0, p=0; (function f(t){ if(id!==mz) return; if(d.hidden){ p=0; t0=0; a=[]; requestAnimationFrame(f); return; } if(!t0) t0=t; if(p) a.push(t-p); p=t; if(t-t0<1500||a.length<6){ requestAnimationFrame(f); return; }
  a.sort(function(x,y){ return x-y; }); var m=a[a.length>>1]; U.fps=Math.round(1000/m); var slow=m>27; if(slow!==U.eco){ U.eco=slow; apply(); } else if(MAP) apply(); })(performance.now()); },wait); }

/* ═ 7. 거리 ═ */
var chip=el('div','usn-chips'), Z={}; chip.innerHTML='<button type="button" class="usn-auto"><i></i><span></span></button><div class="usn-zoom"><button type="button" data-z="1">−</button><button type="button" data-z="0"></button><button type="button" data-z="-1">+</button></div><button type="button" class="usn-fold">'+svg('dn')+'</button>';
Z.auto=$('.usn-auto',chip); Z.out=$('[data-z="1"]',chip); Z.val=$('[data-z="0"]',chip); Z.in=$('[data-z="-1"]',chip); Z.fold=$('.usn-fold',chip); if(!P.auto) Z.auto.remove(); if(MAP) Z.fold.remove();   /* 지도의 접기는 하단 바 오른쪽 모서리(.usn-dfold)에 있다 */ R.appendChild(chip);
function redraw(){ if(U.dirty) try{ U.dirty(); }catch(e){} else if(w.XIYOUJI&&XIYOUJI.redraw) XIYOUJI.redraw(); }
var zr=0;
function zoomTo(v,now){ U.zt=U.clampZ(v); if(Math.abs(U.zt-1)<.02) U.zt=1; U.put('zoom_v1:'+U.slug,U.zt===1?null:U.zt.toFixed(3)); label(); wake(); if(now||matchMedia('(prefers-reduced-motion:reduce)').matches){ U.z=U.zt; redraw(); return; }
  if(!zr){ var tp=performance.now(); zr=requestAnimationFrame(function step(){ var n=performance.now(), k=U.zt/U.z; if(Math.abs(k-1)<.004){ U.z=U.zt; zr=0; } else { U.z*=Math.pow(k,1-Math.exp(-Math.max(8,n-tp)/75)); zr=requestAnimationFrame(step); } tp=n; redraw(); }); } }
/* 저장값과 계산은 거리 배수(0.45 가까이 ~ 2.5 멀리), 칩에는 보이는 크기(1 / 거리 배수)를 적는다 */
function label(){ var t=(1/U.zt).toFixed(1)+'×'; if(Z.val.textContent!==t) Z.val.textContent=t; Z.val.setAttribute('aria-label',T('zre')+' ('+t+')'); Z.in.disabled=U.zt<=.451; Z.out.disabled=U.zt>=2.499; }
$('.usn-zoom',chip).addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; e.stopPropagation(); var k=+b.getAttribute('data-z'); zoomTo(k?U.zt*(k>0?1.18:1/1.18):1); });
Z.auto.addEventListener('click',function(e){ e.stopPropagation(); setAuto(!autoOn()); wake(); });
function autoOn(){ var gg=glb(); if(MAP) return !(gg&&gg.v2&&gg.v2.free()&&!(w.USAN_KEEP&&USAN_KEEP.held())); return U.auto; } /* 손으로 만지는 동안 잠깐 비켜 있는 것(USAN_KEEP)은 OFF 가 아니다 */
function setAuto(on){ if(MAP){ var gg=glb(); if(!gg||!gg.v2) return; if(w.USAN_KEEP) USAN_KEEP.drop(); if(on) gg.v2.follow(); else gg.v2.stop(); } else { U.auto=on; redraw(); } U.put('autocam_v1:'+U.slug,on?null:'0'); sync(); }

/* ═ 지도 2×2 ═  세로 전체화면 · 가로 전체화면 / 범례 · 화면 잠금. 전체화면은 지도의 기존 단추(#mapCtrl)를 대신 눌러 준다 */
var quad=null, Q={};
if(MAP&&$('#mapFsPort')){
  quad=el('div','usn-quad'); quad.setAttribute('role','group');
  ['port','wide','up','lock'].forEach(function(k){ var b=el('button','',svg(k)); b.setAttribute('data-k',k); b.addEventListener('click',function(e){ e.stopPropagation(); if(k==='lock'){ lockOn(); return; } if(k==='up') toggle('lg'); else tap($(k==='port'?'#mapFsPort':'#mapFsLand')); wake(); setTimeout(sync,0); setTimeout(sync,260); setTimeout(sync,900); }); quad.appendChild(b); Q[k]=b; });
  R.appendChild(quad);
}
function quadSync(){ if(!quad) return; quad.setAttribute('aria-label',T('quad'));
  var fs=has('ux-fs'), lan=has('ux-land')||innerWidth>innerHeight, on={port:fs&&!lan,wide:fs&&lan,up:state('lg')}, t={port:T(on.port?'quit':'port'),wide:T(on.wide?'quit':'wide'),up:T('lg'),lock:T('lock')};
  Object.keys(Q).forEach(function(k){ if(k in on) Q[k].setAttribute('aria-pressed',on[k]?'true':'false'); if(Q[k].title!==t[k]){ Q[k].title=t[k]; Q[k].setAttribute('aria-label',t[k]); } }); }
/* 잠금은 전편이 공용 HUD 의 것 하나를 쓴다(assets/usannote-hud.js 의 UsannoteHUD.lock): 구석의 [해제] 칩을 한 번 누르거나 0.6초 누르면 풀린다 */
function lockOn(){ var H=w.UsannoteHUD; if(!H||!H.lock) return; closeSet(); U.closeMenu(); H.lock.set(true); }

/* 두 손가락·휠: 자동 카메라를 끄지 않고 배율만 바꾼다. 손가락 하나는 그대로 엔진이 받는다 */
var pt={}, pin=null;
function onStage(t){ if(!t||!t.closest) return false; if(MAP) return has('globe-on')&&!!t.closest('#mapbox')&&!t.closest('button,a,input,[role="slider"],.gv-cap,#legend,#timelinePanel,#vocPanel,.usn-cap')||has('globe-on')&&!!t.closest('.gpin'); return !P.nopinch&&!!t.closest('canvas,#labels,#labs,#stage,#tags')&&!t.closest('button,input,a'); }
function ids(){ return Object.keys(pt); }
function gap(){ var a=ids(); return Math.hypot(pt[a[0]].x-pt[a[1]].x,pt[a[0]].y-pt[a[1]].y); }
function kill(e){ e.stopImmediatePropagation(); if(e.cancelable) e.preventDefault(); }
w.addEventListener('pointerdown',function(e){ if(!e.isTrusted&&!e.usnTest) return; if(e.pointerType==='mouse'||!onStage(e.target)) return; pt[e.pointerId]={x:e.clientX,y:e.clientY,t:e.target}; var a=ids();
  if(pin){ kill(e); return; } if(a.length===2){ var f=a[0]==e.pointerId?a[1]:a[0]; pin={d:gap(),z:U.zt}; kill(e); try{ pt[f].t.dispatchEvent(new PointerEvent('pointercancel',{pointerId:+f,pointerType:'touch',bubbles:true})); }catch(x){} } },{capture:true,passive:false});
w.addEventListener('pointermove',function(e){ if(!pt[e.pointerId]) return; pt[e.pointerId].x=e.clientX; pt[e.pointerId].y=e.clientY; if(!pin) return; kill(e); if(ids().length>1){ var n=gap(); if(n>8) zoomTo(pin.z*pin.d/n,true); } },{capture:true,passive:false});
['pointerup','pointercancel'].forEach(function(t){ w.addEventListener(t,function(e){ if(!pt[e.pointerId]||(e.type==='pointercancel'&&!e.isTrusted)) return; delete pt[e.pointerId]; if(pin){ kill(e); if(!ids().length){ pin=null; wake(); } } },{capture:true,passive:false}); });
w.addEventListener('wheel',function(e){ if(!onStage(e.target)||e.shiftKey) return; kill(e); zoomTo(U.zt*Math.exp(clamp(e.deltaMode===1?e.deltaY*16:e.deltaY,-120,120)*.0015)); },{capture:true,passive:false});

/* ═ 6. 접기·펼치기 ═ */
var slim=!MAP&&U.get('barmode_v1','full')==='line';
if(!MAP) Z.fold.addEventListener('click',function(e){ e.stopPropagation(); slim=!slim; U.put('barmode_v1',slim?'line':null); paintSlim(); wake(); nudge(); });
function paintSlim(){ if(MAP){ paintFold(); return; } root.classList.toggle('usn-slim',slim); Z.fold.setAttribute('aria-expanded',slim?'false':'true'); var t=T(slim?'unfold':'fold'); Z.fold.setAttribute('aria-label',t); Z.fold.title=t; }

/* 지도: 하단 3단계(풀 0 → 간단 1 → 최소 2 → 풀)와 상단 접기. 값은 이 탭에서만 기억한다. 영상·탐험·학습을 오가도(학습은 새로 읽는다) 같은 단계이고, 새로 방문하면 모두 펼쳐진 채로 시작한다 */
var SK='usannote_mapbar_v1', fold=0, top=0, nowEl=null, df=null, tf=null, stSig='', nowSig='';
function setFold(n,quiet){ fold=((n|0)%3+3)%3; keepFold(); paintFold(); if(quiet) return; root.classList.add('usn-fmove'); setTimeout(function(){ root.classList.remove('usn-fmove'); },300); wake(); nudge(); }
function setTop(on){ top=on?1:0; keepFold(); paintFold(); wake(); nudge(); setTimeout(nudge,300); }
function keepFold(){ try{ sessionStorage.setItem(SK,fold+','+top); }catch(e){} }
function paintFold(){ [0,1,2].forEach(function(k){ root.classList.toggle('usn-f'+k,k===fold); }); root.classList.toggle('usn-tf',!!top);
  [[df,'dk'+fold,fold<2],[tf,'tf'+top,!top]].forEach(function(x){ if(!x[0]) return; var t=T(x[1]); x[0].setAttribute('aria-expanded',x[2]?'true':'false'); if(x[0].title!==t){ x[0].title=t; x[0].setAttribute('aria-label',t); } }); }
function dockSize(){ var S=size(), k=S[1]<=520?'usn-dl':S[0]>=960?'usn-dw':'usn-dp'; ['usn-dl','usn-dw','usn-dp'].forEach(function(c){ if(has(c)!==(c===k)) root.classList.toggle(c,c===k); }); }
function dockInit(){
  try{ var q=(sessionStorage.getItem(SK)||'').split(','); fold=clamp(+q[0]||0,0,2)|0; top=q[1]==='1'?1:0; }catch(e){}
  var dock=$('#dock'); if(!dock) return; dockSize();
  nowEl=el('div','usn-now','<p><span class="usn-k"></span></p><b><span></span></b>'); dock.insertBefore(nowEl,dock.firstChild);
  nowEl.addEventListener('click',function(e){ if(!w.ROME_PICK) return; e.stopPropagation(); ROME_PICK(nowEl); }); nowEl.addEventListener('keydown',function(e){ if(w.ROME_PICK&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); e.stopPropagation(); ROME_PICK(nowEl); } });
  df=el('button','usn-dfold',svg('dn')); df.addEventListener('click',function(e){ e.stopPropagation(); setFold(fold+1); }); dock.appendChild(df);
  tf=el('button','usn-tfold',svg('dn')); tf.addEventListener('click',function(e){ e.stopPropagation(); setTop(!top); }); R.appendChild(tf);
  paintFold(); dockNow(); U.fold=function(n){ if(n!=null) setFold(n); return fold; }; U.topFold=function(on){ if(on!=null) setTop(on); return !!top; };
}
/* 긴 제목은 자르지 않는다: 글자를 한 단계씩 줄이고, 그래도 길면 두 줄로 놓는다 */
var fitSig=''; function fitNow(){ var b=$('b',nowEl), t=$('b span',nowEl), W=b.clientWidth, g=W+'|'+t.textContent; if(!W||g===fitSig) return; fitSig=g; b.classList.remove('two'); for(var f=17;f>=13;f--){ b.style.fontSize=f+'px'; if(t.scrollWidth<=t.clientWidth) return; } b.classList.add('two'); b.style.fontSize=''; for(f=12.5;f>=10.5;f-=.5){ b.style.fontSize=f+'px'; if(t.scrollHeight<=t.clientHeight+1) return; } }
/* 제목 줄과 연표. 세 모드가 같은 글, 같은 모양을 쓴다 */
function dockNow(){
  if(!nowEl||!w.ROME||!ROME.scene||!(ROME.cur()>=0)) return; if(w.ROME_PICK&&nowEl.tabIndex<0){ nowEl.setAttribute('role','button'); nowEl.setAttribute('aria-haspopup','dialog'); nowEl.tabIndex=0; nowSig=''; } var i=ROME.cur(), q=ROME.seq&&ROME.seq()||[], at=q.indexOf(i), S=null; try{ S=ROME.scene(i,undefined,true)||ROME.scene(i); }catch(e){ return; } if(at<0) at=i;
  var k=(ROME.ui?ROME.ui('scene'):'')+' '+(at+1)+' / '+ROME.N+' · '+S.tagYear, t=String(S.title).split(' — ')[0], sig=k+'|'+t;
  if(sig!==nowSig){ nowSig=sig; $('.usn-k',nowEl).textContent=k; $('b span',nowEl).textContent=t; if(nowEl.tabIndex===0) nowEl.setAttribute('aria-label',T('era')+' · '+k+' · '+t); }
  fitNow();
  var L=$$('#steps .step'), box0=$('#steps'); if(!L.length) return;
  L.forEach(function(b){ var n=+b.getAttribute('data-era'), p=q.indexOf(n); b.classList.toggle('usn-past',(p<0?n:p)<at); });
  /* 해 글자는 칸에 맞춰 한 크기로. 13장면이 넘거나 글자가 9.5px 아래로 줄어야 하면 칸을 넓히고 옆으로 민다 */
  var wd=has('usn-dw'), W=size()[0]-(wd?24:12), ss=[W,i,root.lang,wd,L.map(function(b){ return b.getAttribute('data-y'); }).join()].join('|'); if(ss===stSig) return; stSig=ss;
  var c=dockNow.c||(dockNow.c=el('canvas').getContext('2d')), m=0; c.font='700 100px '+(getComputedStyle(root).getPropertyValue('--sans')||'sans-serif'); L.forEach(function(b){ m=Math.max(m,c.measureText(b.getAttribute('data-y')||'').width*.98/100); });
  var fz=Math.floor((W/L.length-1)/Math.max(m,.1)*2)/2, many=L.length>12||fz<9.5; box0.classList.toggle('usn-many',many); box0.style.setProperty('--usn-sf',(many?(wd?15:12):Math.min(fz,wd?16:13))+'px'); box0.style.setProperty('--usn-sc',Math.max(wd?104:62,Math.ceil(m*(wd?15:12))+12)+'px');
  if(many){ var cu=L.filter(function(b){ return +b.getAttribute('data-era')===i; })[0]; if(cu) box0.scrollTo({left:cu.offsetLeft-(box0.clientWidth-cu.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); }
}

/* 연표 한 줄: 막대가 숨어 있을 때 장면이 저절로 넘어가면 잠깐 비춘다. 지도는 전용 줄을, 나머지 편은 원래 연표 줄을 쓴다 */
var pk=null, pkT=0;
function peek(){
  if(MAP){ var S=$$('#steps .step'); if(!S.length) return; if(!pk){ pk=el('div','usn-peek','<ol></ol>'); pk.setAttribute('aria-hidden','true'); R.appendChild(pk); }
    var L=S.map(function(s,i){ return {o:+s.style.order||i,y:s.getAttribute('data-y')||($('b',s)||s).textContent,on:s.getAttribute('aria-current')==='true'}; }).sort(function(a,b){ return a.o-b.o; }), c=L.map(function(x){ return x.on; }).indexOf(true), n=L.length, W=size()[0], m=Math.max(4,Math.floor((W-40)/54)), a=0, z=n; if(n>m){ a=clamp(c-(m>>1),0,n-m); z=a+m; }
    $('ol',pk).innerHTML=''; L.slice(a,z).forEach(function(x,i){ var q=el('li',a+i<c?'past':a+i===c?'on':''); q.textContent=x.y; $('ol',pk).appendChild(q); }); }
  root.classList.add('usn-peek-on'); place(); clearTimeout(pkT); pkT=setTimeout(function(){ root.classList.remove('usn-peek-on'); place(); },2400);
}

/* ═ 5. 자동 숨김 ═  시간과 깨우기는 공용 HUD(hud-config.json)가 정한다. 지도 전체화면 ux-idle*, 지도 일반 화면 ov-idle, 나머지 편 unh-idle 을 따라간다 */
var hid=false;
function idleNow(){ return MAP?has('ux-fs')&&(has('ux-idle')||has('ux-idle3')||has('ux-idle-hold')):has('unh-idle'); }
function quiet(){ return !set&&!d.querySelector('.usn-menu')&&(MAP?(has('ux-fs')?idleNow():has('ov-idle')):has('unh-idle')); }
function hide(on){ if(hid===on) return; hid=on; root.classList.toggle('usn-hide',on); if(!on) root.classList.remove('usn-peek-on'); place(); if(MAP&&!on) [40,120,260].forEach(function(t){ setTimeout(now,t); }); }
function follow(){ hide(idleNow()); root.classList.toggle('usn-quiet',quiet()); }
function wake(){ root.classList.remove('usn-quiet'); }
var ch0=null;
function tick(){
  if(d.hidden) return; veil(); follow(); if(MAP){ dockNow(); fitTitle(); }
  var c=null; try{ c=MAP?(w.ROME?ROME.cur():null):P.ch(); }catch(e){}
  if(c!==ch0){ if(ch0!==null&&hid) peek(); ch0=c; }
  place();
}

/* ═ 배치 ═  고정된 서명 위에서 시작해 출처·칩·자막이 서로, 그리고 화면의 다른 것과 겹치지 않게 아래에서 위로 쌓는다. 서명은 여기서 움직이지 않는다 */
var css={}; function v(k,x){ x=Math.round(x)+'px'; if(css[k]!==x){ css[k]=x; root.style.setProperty(k,x); } }
function hitY(l,r,h,from,O){ /* 아래에서 from 만큼 띄운 h 높이 상자가 O 와 겹치지 않는 첫 자리 */
  var H=size()[1], y=from, n=0, moved=true; while(moved&&n++<12){ moved=false; O.forEach(function(o){ var t=H-y-h, b=H-y; if(o.l<r+4&&o.r>l-4&&o.t<b+3&&o.b>t-3&&o.t>H*.14){ y=H-o.t+7; moved=true; } }); } return y; }
function rects(sel){ return $$(sel).filter(shown).map(function(e){ return sh(e,box(e)); }).filter(function(r){ return r.r-r.l>3&&r.b-r.t>3; }); }
function txt(sel){ /* 글이 놓인 자리만 잰다 */ var out=[]; $$(sel).filter(shown).forEach(function(e){ var cs=getComputedStyle(e); if(cs.overflowY!=='visible'||cs.backgroundColor!=='rgba(0, 0, 0, 0)'||cs.backgroundImage!=='none'||cs.borderTopWidth!=='0px'){ out.push(sh(e,box(e))); return; } $$('*',e).concat(e).forEach(function(x){ if(!x.childNodes.length||![].some.call(x.childNodes,function(n){ return n.nodeType===3&&n.data.trim(); })||!shown(x)) return; var r=d.createRange(); r.selectNodeContents(x); $$r(r).forEach(function(q){ out.push(sh(x,q)); }); }); }); return out; }
function $$r(r){ return [].map.call(r.getClientRects(),function(q){ return land()?box({getBoundingClientRect:function(){ return q; }}):{l:q.left,t:q.top,r:q.right,b:q.bottom}; }).filter(function(q){ return q.r-q.l>2; }); }
var LEG=0;
/* 자막이 0.25초 동안 움직이는 중에도 다 움직인 뒤의 자리로 잰다. 서명과 칩이 자막과 같은 때 같은 곳으로 간다 */
var SH=[];
function ty(t,h){ if(!t||t==='none') return 0; var y=/^\S+\s+(.+)$/.exec(t.trim()); if(!y) return 0; var n=0; y[1].replace(/([+-]?)\s*(-?[\d.]+)(px|%)/g,function(_,sg,x,u){ n+=(sg==='-'?-1:1)*x*(u==='%'?h/100:1); }); return n; }
function drift(){ SH=[]; if(!MAP&&d.getAnimations) d.getAnimations().forEach(function(a){ if(a.transitionProperty==='translate') try{ var e=a.effect.target, k=a.effect.getKeyframes(), h=e.offsetHeight; SH.push([e,ty(k[k.length-1].translate,h)-ty(getComputedStyle(e).translate,h)]); }catch(x){} }); }
function sh(e,o){ for(var i=0;i<SH.length;i++) if(SH[i][0].contains(e)) return {l:o.l,t:o.t+SH[i][1],r:o.r,b:o.b+SH[i][1]}; return o; }
function place(){
  drift(); seat();
  var S=size(), W=S[0], H=S[1], fs=has('ux-fs'), ww=src?src.offsetWidth:0, wh=src?src.offsetHeight:0, wg=src?wh+6:0, cw=chip.offsetWidth, hh=chip.offsetHeight, wide=W>=760;
  if(MAP){
    var mb=$('#mapbox'), base=0, dock=$('#dock'), gc=$('#gvCap'), O=[];
    if(fs){
      var dh=hid?(has('usn-peek-on')&&pk?pk.offsetHeight:0):(dock?dock.offsetHeight:0), cb=dh?dh+10:WS+2, chh=gc&&!gc.hidden&&!has('cap-off')&&gc.offsetHeight?gc.offsetHeight:0;
      v('--usn-cb',cb); base=chh?cb+chh+6:(dh?dh+8:WS+2);
    } else {
      var m=box(mb), f=$('#gvFooter'), ft=f&&shown(f)&&getComputedStyle(f).position==='fixed'?box(f).t:H; base=Math.max(8,H-Math.min(ft,m.b)+8); R.style.setProperty('--usn-r',Math.max(0,Math.round(W-m.r))+'px');
      if(m.t>H-60||m.b<120){ root.classList.add('usn-away'); } else root.classList.remove('usn-away');
      O=txt('#gvCap').concat(rects('#legend,#sgStage.on-map,#card.hyb-float,#timelinePanel,#mapRs,.mapbox>.credit'));
    }
    if(fs) R.style.setProperty('--usn-r','0px');
    var rr=W-(fs?0:Math.max(0,W-box(mb).r))-12;
    if(fs){ v('--usn-wr',0); v('--usn-wb',base); v('--usn-xb',base+wg); LEG=base+wg+hh+8; if(!hid) v('--usn-lb',wide?base:LEG); }   /* 숨는 중에는 범례를 제자리에서 사라지게 한다. 함께 내리면 내려오는 자막과 겹친다 */
    else { var low=H<=520&&quad, sx=low?quad.offsetWidth+8:0, st=low&&has('mv-sc'), wx=st&&!has('usn-quiet')?sx:0, lgd=st&&$('#legend'), up=H-Math.max(box(mb).t,lgd&&shown(lgd)?box(lgd).b-2:0)-6, sign=function(x){ var a=src?hitY(rr-x-ww,rr-x,wh,base,O):base, xb=hitY(rr-sx-cw,rr-sx,hh,a+wg,O); v('--usn-wr',x); v('--usn-wb',a); v('--usn-xb',low?Math.min(xb,up-hh):xb); return a+(src?wh:0); }, wt=sign(wx); }   /* 낮은 화면에서는 지도 위쪽 밖으로 밀려나지 않는다. sign: 경계 자료 출처와 거리 칩의 자리 */
    /* 2×2 는 거리 칩 위에 선다. 낮은 화면(가로로 누운 폰)은 위아래가 모자라므로 칩을 2×2 왼쪽으로 비켜 나란히 둔다 */
    if(quad){ var qw=quad.offsetWidth, qh=quad.offsetHeight, side=H<=520, qx=parseFloat(css['--usn-xb'])||0; v('--usn-xr',side?qw+8:0); var qn=side?qx:hitY(rr-qw,rr,qh,qx+hh+8,O.concat(fs?rects('#legend'):[])), qk=[W,H,fs,has('mv-watch'),has('mv-explore')].join(), qo=parseFloat(css['--usn-qb'])||0;
      /* 자막이 1~3줄로 바뀔 때마다 오르내리면 누르는 순간 옆 칸이 눌린다. 더 높이 서야 할 때만 올라가고, 조금(110px 안) 내려올 수 있는 정도로는 움직이지 않는다. 처음부터 자막 상자가 3줄로 꽉 찼을 때의 자리에 앉는다 */
      if(qk===quad._k&&qn<=qo&&qo-qn<110) qn=qo; else if(!fs&&H>520){ var ct=txt('#gvCap'); if(ct.length) qn+=Math.max(0,Math.round(Math.min.apply(0,ct.map(function(r){ return r.t; }))-box(gc).t)); } if(quad._k!==qk) quad._w=false; quad._k=qk;
      /* 낮은 화면의 2×2 는 머리글과 ⚙ 캡슐(펼친 크기) 아래에만 선다. 거기 걸린 범례도 비키고, 그러느라 경계 자료 출처 자리까지 내려오면 출처가 2×2 왼쪽으로 옮긴다(장면이 바뀌어도 같은 쪽에 머문다) */
      if(low){ capPos(W,H,fs); qn=Math.min(qn,up-qh); var q0=0, tb=$('.top'); if(!top0f()&&shown(tb)) q0=box(tb).b; if(!cap.classList.contains('gone')&&!cap.classList.contains('in-top')&&shown(cap)) q0=Math.max(q0,box(cap).b); var qt=q0+6;
        if(H-qn-qh<qt){ var fl=Math.min.apply(0,[H-base+4].concat(txt('#gvCap').filter(function(o){ return o.l<rr+4&&o.r>rr-qw-4; }).map(function(o){ return o.t; }))); qt=clamp(fl-qh-2,q0+1,qt);   /* 자막에 닿으면 사이를 1px 까지 좁힌다 */
          rects('#legend').forEach(function(o){ if(o.l<rr+4&&o.r>rr-qw-4&&o.t<qt+qh&&o.b>qt&&o.b+5+qh<=fl) qt=o.b+5; }); qn=H-qt-qh; }
        if(!wx&&(quad._w||qn<wt+4)){ quad._w=true; if(!has('usn-quiet')) sign(sx); } }
      v('--usn-qb',qn); }
    if(!low) capPos(W,H,fs); seatQuote(W,H,fs); return;
  }
  /* museum · specials */
  var F=$(P.foot), ln=$(P.line), fr=F&&F.getClientRects().length?box(F):null, lr=ln&&ln.getClientRects().length?box(ln):null, ftop=H;
  if(fr&&fr.t>H*.4) ftop=Math.min(ftop,fr.t); if(lr&&lr.t>H*.5) ftop=Math.min(ftop,lr.t);
  if(has('mhud-cc')){ var stp=parseFloat(root.style.getPropertyValue('--mhud-strip'))||0; ftop=Math.min(ftop,H-stp); }
  ftop=Math.min(ftop,H-WS); var hd=hid&&!P.still, fh=H-ftop, lh=has('usn-peek-on')&&lr&&lr.t>H*.5?H-lr.t:0;
  v('--usn-fh',Math.max(0,fh-Math.max(lh+10,WS+2))); var bs=hd?Math.max(has('mhud-cc')?stp+8:WS+2,lh?lh+8:0):fh+8, OB=P.eng?rects(CH+',#card').concat(txt('#cover')):txt(P.obst), right=W-12;
  /* 오른쪽에 서 있는 긴 판이나 눈금은 피해 그 왼쪽에 선다 */
  var top0=H-hitY(W-12-cw,W-12,hh,bs,rects(CH))-hh-8, sd=rects(P.side||P.obst||'#card'); if(P.side&&sd.length){ sd=sd.filter(function(o){ return o.r>W-140; }); if(sd.length) sd=[sd.reduce(function(a,o){ return {l:Math.min(a.l,o.l),t:Math.min(a.t,o.t),r:Math.max(a.r,o.r),b:Math.max(a.b,o.b)}; })]; }
  sd.forEach(function(o){ if(o.r>W-44&&o.b-o.t>H*(P.side?.15:.45)&&o.l>W*.35&&o.b>top0&&!(P.eng&&!P.side)) right=Math.min(right,o.l-12); }); R.style.setProperty('--usn-r',(W-12-right)+'px');
  v('--usn-xb',hitY(right-cw,right,hh,bs,OB));
}
/* 명언 배너(규격 S20): 머리글 바로 아래, 네모 ⚙ 왼쪽의 얇은 한 줄. 지도 가운데 60% 는 언제나 비운다.
   --usn-qt 위, --usn-ql 왼쪽, --usn-qw 폭. 글이 길어 위쪽 20% 를 넘으면 usn-qs(작은 글자)로 줄인다 */
var qKey='', qSeat=[0,0,0];
function seatQuote(W,H,fs){
  var sb=$('#speechBar'), mb=$('#mapbox'); if(!sb||!mb) return;
  var m=box(mb), f=$('#gvFooter'), bot=Math.min(m.b,H,f&&shown(f)&&getComputedStyle(f).position==='fixed'&&!fs?box(f).t:H), top=$('.top'), y=Math.max(m.t,0)+8, seen=Math.max(m.t,0), x0=Math.max(m.l,0)+8, x1=Math.min(m.r,W)-8;
  if(!fs&&!has('usn-tf')) ['.top','#mvTabs'].forEach(function(q){ var e=$(q); if(!shown(e)) return; var b=box(e); if(b.t<H*.3&&b.b>0) { y=Math.max(y,b.b+6); seen=Math.max(seen,b.b); } });
  if(tf&&shown(tf)){ var tb=box(tf); if(tb.b>y&&tb.t<y+30&&tb.l<x1&&tb.r>x0&&!(top&&tf.parentNode===top)) { if(tb.l>(x0+x1)/2) x1=Math.min(x1,tb.l-8); else y=Math.max(y,tb.b+6); } }
  /* 🔍 와 ⚙ 는 접힌 네모의 자리만 비킨다. 펼친 캡슐은 잠깐 위에 덮인다 */
  if(cap.parentNode===R&&!cap.classList.contains('gone')&&!has('usn-tf')){ var gb=$('.usn-find-b',cap)||$('.usn-gear-b',cap), q=box(gb||cap); if(q.b>y&&q.t<y+44) x1=Math.min(x1,q.l-10); }
  var lim=seen+(bot-seen)*.2, low=lim-y<60, mx=low?760:560, w=Math.min(x1-x0,mx), x=clamp((m.l+m.r-w)/2,x0,x1-w), h=sb.offsetHeight||52, Q=root.classList, on=sb.classList.contains('on'), t=$('.sbl',sb);   /* seen: 머리글에 가리지 않는 지도의 윗선 · low: 가로로 눕힌 폰 */
  /* 글·화면 하나에 한 번만 정한다(넓혔다 좁혔다 깜빡이지 않게) */
  var key=[W,H,fs,root.lang,Math.round(x1-x0),Math.round(lim-y),sb.classList.contains('usn-qopen'),on,t?t.textContent:''].join('|'), same=key===qKey; qKey=key;
  if(same&&on){ var z0=qSeat; v('--usn-qt',z0[0]); v('--usn-ql',z0[1]); v('--usn-qw',z0[2]); var sq=box(sb); [['#legend','usn-qlg'],['#stagePick','usn-qpk']].forEach(function(p){ if(!Q.contains(p[1])&&rects(p[0]).some(function(o){ return o.t<sq.b&&o.b>sq.t&&o.l<sq.r&&o.r>sq.l; })) Q.add(p[1]); }); return; }
  Q.remove('usn-qs','usn-qc','usn-qlg','usn-qpk');
  rects('#goldChip,#timelinePanel').forEach(function(o){ if(o.t<y+h&&o.b>y&&o.l<x+w&&o.r>x&&o.b+6+48<=lim) y=o.b+6; });
  function put(){ v('--usn-qt',y); v('--usn-ql',x); v('--usn-qw',w); return sb.offsetHeight; }
  /* 길면 차례로: 작은 글자 → 줄 수 제한(누르면 전부 펼쳐진다). 지도 가운데 60% 를 지키는 것이 먼저다 */
  if(on&&t){ h=put(); if(y+h>lim){ Q.add('usn-qs'); h=sb.offsetHeight; } if(y+h>lim&&!sb.classList.contains('usn-qopen')){ var lh=parseFloat(getComputedStyle(t).lineHeight)||16, n=Math.max(1,Math.floor((lim-y-(h-t.offsetHeight))/lh)); sb.style.setProperty('--usn-qn',n); Q.add('usn-qc'); h=sb.offsetHeight; }
    /* 그 자리에 있던 범례·단계 고르기는 배너가 떠 있는 동안만 비킨다. 범례 옆에 한 줄로 앉을 수 있으면 옆에 앉는다 */
    var hit=function(o){ return o.t<y+h&&o.b>y&&o.l<x+w&&o.r>x; }, lg=rects('#legend').filter(hit)[0];
    if(lg){ var a=lg.l-10-x0, z=x1-lg.r-10, w0=w, xx=x, hh=h; if(Math.max(a,z)>=280){ w=Math.min(Math.max(a,z),mx); x=a>=z?lg.l-10-w:lg.r+10; h=put(); } if(w===w0||h>hh||y+h>lim){ w=w0; x=xx; h=put(); Q.add('usn-qlg'); } }
    if(rects('#stagePick').some(hit)) Q.add('usn-qpk'); }
  put(); qSeat=[y,x,w];
  qEnd=y+52;
}
var qEnd=0; U.quoteBottom=function(){ return qEnd; };
/* 캡슐 자리. ⚙ 는 지도(화면) 위쪽과 오른쪽에서 12px 씩 */
function top0f(){ return has('usn-tf'); }
function capPos(W,H,fs){
  var top=$('.top'), inTop=!fs&&W>=760&&top&&(shown(top)||has('usn-tf'));
  if(inTop){ if(cap.parentNode!==top){ var ref=$('#mvHdrModes',top)||$('#hLang',top); top.insertBefore(cap,ref&&ref.parentNode===top?ref:null); } cap.style.top=''; }
  else { if(cap.parentNode!==R) R.appendChild(cap); var gy=parseFloat(cap.style.getPropertyValue('--gear-y'))||0, y=12-gy, t=$('#goldChip'), cwid=cap.offsetWidth;
    if(fs){ if(t&&shown(t)){ var r=box(t); if(r.r>W-cwid-22&&r.t<60) y=r.b+8; } }
    else { ['.top','#mvTabs'].forEach(function(s){ var e=$(s); if(top0f()||!shown(e)) return; var q=box(e); if(q.b>0&&q.t<H*.3) y=Math.max(y,q.b+12-gy); }); var mb=box($('#mapbox')); y=Math.max(y,mb.t+12-gy); if(mb.b<y+60) cap.classList.add('gone'); else cap.classList.remove('gone'); }
    cap.style.top=y+'px'; }
  cap.classList.toggle('in-top',!!inTop);
  cap.classList.toggle('sm',!!inTop&&top.offsetHeight<42); if(cap.usnTop!==!!inTop){ cap.usnTop=!!inTop; if(cap.usnGear) cap.usnGear.measure(); }
  /* 전체화면의 연표 창이 캡슐 밑에 깔리면 그만큼 내린다 */
  var tp=$('#timelinePanel'), sh=0; if(fs&&tp&&shown(tp)){ var q0=box(tp), was=parseFloat(css['--usn-tl'])||0; [has('usn-tf')?null:cap,tf].forEach(function(e){ if(!e) return; var kb=box(e); if(q0.r>kb.l&&q0.l<kb.r&&q0.t-was<kb.b+8&&q0.t-was<H*.4) sh=Math.max(sh,kb.b+8-(q0.t-was)); }); } v('--usn-tl',sh);
  /* 상단 접기 단추: 머리글 줄의 가운데, 전체화면에서는 캡슐 바로 아래. 접으면 맨 위 */
  if(top&&top.offsetHeight>8) root.style.setProperty('--usn-th',top.offsetHeight+'px');
  if(tf){ var low=!fs&&top&&top.offsetHeight<42; tf.classList.toggle('low',!!low); v('--usn-ty',has('usn-tf')?4:fs?cap.offsetTop+cap.offsetHeight+4:Math.max(0,(top.offsetHeight-tf.offsetHeight)/2)); }
  var mt=box($('#mapbox')).t, cb=has('usn-tf')?Math.max(mt,W<760?40:0):inTop?box(top).b:cap.offsetTop+cap.offsetHeight, gt=$('#goldChip'), pkr=$('#stagePick'); if(fs&&gt&&shown(gt)&&!hid) cb=Math.max(cb,box(gt).b);
  v('--usn-ct',cb-mt+8); v('--usn-pk',pkr&&shown(pkr)?pkr.offsetHeight+8:0);
}
/* 머리글 제목이 칸보다 길면(영어) 글자를 줄인다 */
var ttSig=''; function fitTitle(){ var t=$('#pageTitle'); if(!t||has('ux-fs')||!t.clientWidth) return; var g=[t.textContent,innerWidth,cap.classList.contains('in-top')].join('|'); if(g===ttSig&&t.scrollWidth<=t.clientWidth+1) return; ttSig=g; t.style.removeProperty('font-size'); for(var f=parseFloat(getComputedStyle(t).fontSize);f>11&&t.scrollWidth>t.clientWidth+1;) t.style.setProperty('font-size',(f-=.5)+'px','important'); }
function fitCap(){ if(!MAP) return; dockSize(); setTimeout(fitTitle,0); cap.classList.remove('ic'); var W=cap.classList.contains('in-top')?size()[0]*.52:size()[0]-20; if(cap.scrollWidth>W) cap.classList.add('ic'); root.style.setProperty('--usn-cw',cap.offsetWidth+'px'); }

/* ═ 글자·상태 ═ */
function sync(){
  cap.setAttribute('aria-label',T('bar'));
  Object.keys(B).forEach(function(k){ var b=B[k], s=$('span',b), t=T(k); if(s&&s.textContent!==t) s.textContent=t; b.setAttribute('aria-label',t); b.title=t; if(s) b.setAttribute('aria-pressed',state(k)?'true':'false'); });
  if(P.auto){ var on=autoOn(), n=T('cam')+' '+(on?'ON':'OFF'); $('span',Z.auto).textContent=n; Z.auto.setAttribute('aria-pressed',on?'true':'false'); }
  Z.in.setAttribute('aria-label',T('zin')); Z.out.setAttribute('aria-label',T('zout')); label(); paintSlim(); quadSync();
}
if(!MAP) paintOff();
function relang(){ sync(); fitCap(); setTimeout(place,60); }
new MutationObserver(relang).observe(root,{attributes:true,attributeFilter:['lang']});
var cl=root.className; new MutationObserver(function(){ if(root.className===cl) return; cl=root.className; follow(); cl=root.className; quadSync(); place(); }).observe(root,{attributes:true,attributeFilter:['class']});
/* 연표·화질을 바꾸면 엔진에 크기를 다시 재라는 resize 를 스스로 보낸다. 그때는 설정 창을 닫지 않는다 */
var sz=innerWidth+'x'+innerHeight;
w.addEventListener('resize',function(){ var n=innerWidth+'x'+innerHeight; if(n!==sz){ sz=n; closeSet(); } fitCap(); place(); setTimeout(function(){ fitCap(); place(); },260); });
['fullscreenchange','mv2:cam','mv2:user'].forEach(function(t){ d.addEventListener(t,function(){ setTimeout(sync,0); setTimeout(function(){ fitCap(); place(); },300); }); });
if(MAP&&$('#speechBar')) new MutationObserver(function(){ place(); }).observe($('#speechBar'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
if(MAP) w.addEventListener('usannote:quotes-off',function(e){ if(e.detail.off&&!set) toast(T('quoteOff')); });   /* 배너의 OFF 를 눌렀을 때만 알린다 */
if(MAP) d.addEventListener('exp:scene',function(){ dockNow(); });   /* 하단 제목이 그림보다 0.3초 늦게 바뀌지 않게 */
function now(){ if(d.hidden) return; root.classList.add('usn-snap'); place(); void wm.offsetWidth; root.classList.remove('usn-snap'); }
/* 자막이 한 줄에서 두 줄로 바뀌는 바로 그 순간에 칩과 출처를 비킨다(다음 확인까지 0.3초 겹치지 않게) */
if(MAP) (function wc(){ var c=$('#gvCap'); if(!c){ setTimeout(wc,400); return; } new MutationObserver(function(){ now(); requestAnimationFrame(now); }).observe(c,{childList:true,characterData:true,subtree:true}); })();
if(MAP) Object.keys(TG).forEach(function(k){ var t=$(TG[k]); if(t) new MutationObserver(function(){ sync(); place(); }).observe(t,{attributes:true,attributeFilter:['aria-checked']}); });

/* 학습 화면 틀(S15). 띠 안에서 범례를 밀어도 닫기 단추는 제자리에 있고, 설명 글이 짧은 장면으로 넘어가도 문서가 줄지 않아 읽던 자리가 튀지 않는다 */
if(MAP) (function(){ var lg=$('#legend'), bd=$('.board'), sg='', mx=0; if(lg) lg.addEventListener('scroll',function(){ lg.style.setProperty('--usn-ls',lg.scrollTop+'px'); },{passive:true});
  if(!bd||!w.ResizeObserver) return; var sd=$('.side',bd); if(!sd) return;
  new ResizeObserver(function(){ var on=has('mv-sc')&&!has('ux-fs')&&!has('usn-dl')&&!has('usn-dw')&&!has('desc-free')&&!has('desc-fold'), g=[on,innerWidth,innerHeight,root.lang,root.style.getPropertyValue('--text-scale'),sd.style.getPropertyValue('--text-scale'),has('legend-off')].join('|');
    if(g!==sg){ sg=g; mx=0; bd.style.removeProperty('min-height'); } if(!on) return; var h=Math.ceil(bd.getBoundingClientRect().height); if(h>mx+1){ mx=h; bd.style.setProperty('min-height',h+'px'); } }).observe(sd); })();

/* 지도: 저장해 둔 자동 카메라 OFF 되살리기 */
function boot(){ veil(); sync(); fitCap(); place(); var n=0; (function wt(){ var ok=MAP?!!(glb()&&glb().v2&&(has('mv-ready')||has('mv-sc-ready')||n>60)):(d.body.classList.contains('ready')||has('ready')||n>60); if(!ok&&n++<100){ setTimeout(wt,150); return; }
  if(MAP&&U.get('autocam_v1:'+U.slug,'1')==='0') try{ glb().v2.stop(); }catch(e){}
  if(U.gfx!=='auto') apply(); else measure(500); if(U.z!==1) redraw(); sync(); fitCap(); place(); })(); setInterval(tick,300); w.addEventListener('usannote:hud-config',function(){ setTimeout(sync,80); }); d.addEventListener('close',sync,true); }
if(MAP) dockInit();   /* 첫 그림부터 재생 바가 제 모양이도록 load 를 기다리지 않는다 */
if(d.readyState==='complete') boot(); else w.addEventListener('load',boot);
U.state=function(){ return {fold:MAP?fold:null,top:!!top,slug:U.slug,z:U.z,zt:U.zt,eco:U.eco,gfx:U.gfx,fps:U.fps,hid:hid,slim:slim,auto:autoOn(),locked:!!(w.UsannoteHUD&&UsannoteHUD.lock&&UsannoteHUD.lock.on())}; };
}
})(window,document);
