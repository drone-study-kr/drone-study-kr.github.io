/* 우산노트 · film-mark.js v1.0 — 영상 지도(그림 안)의 서명: 왼쪽 우산(작품 색 60%) + usannote.com
   우산은 처음 한 번만 펴지고, 그 뒤 0·1 비가 끝없이 내린다. 모양과 비는 assets/usannote-logo-live.js 가 정한다(먼저 부른다)
     var mark=UsanWatermark('#A3625A');  매 프레임  mark(2D 캔버스, 영상 시작부터의 초, 오른쪽, 아래, 글자 크기)
   같은 시각이면 언제나 같은 그림이다. live=true(보는 화면)이면 재생 막대로 멀리 옮길 때 처음부터 셈하지 않고 비가 내리던 모습에서 잇는다. 동작 줄이기(reduced=true)에서는 펴진 우산의 정지 그림 */
window.UsanWatermark=function(color,seed,reduced,live){
  var L=window.UsanLogoLive,rgb=[1,3,5].map(function(i){return parseInt(color.substr(i,2),16);}),rain=rgb.map(function(v){return Math.round(v*.45+255*.55);});
  var off=document.createElement('canvas'),o=off.getContext('2d'),w=null,n=0;
  return function(g,t,right,bottom,fs){
    var k=Math.max(0,Math.round(t*60));
    if(reduced){if(!w)w=new L.World(7,true).run(L.STILL);}
    else if(live&&k>180&&(!w||k<n||k-n>300)){w=new L.World((seed||7)+k,true).run(3);n=k;}
    else{if(!w||k<n){w=new L.World(seed||7);n=0;}for(;n<k;n++)w.run(1/60);}
    var B=Math.round(fs*2.654),p=w.pose(),s=L.shape(p?p.k:1,p?p.dy:0);
    if(off.width!==B)off.width=off.height=B;
    o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,B,B);w.draw(o,B,{rain:rain,k:1});
    g.save();g.font='700 '+fs+'px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';g.textBaseline='middle';g.textAlign='left';
    var tw=g.measureText('usannote.com').width,x=right-tw-fs*2.63,y=bottom-fs*2.302;
    g.drawImage(off,x,y);
    g.fillStyle='rgba(211,215,222,.5)';g.fillText('usannote.com',x+fs*2.63,y+fs*1.451);
    g.translate(x,y);g.scale(B/64,B/64);
    if(p&&p.rot){g.translate(32,44);g.rotate(p.rot*Math.PI/180);g.translate(-32,-44);}
    g.fillStyle=color;g.globalAlpha=.6;g.fill(new Path2D(s[0]));
    g.strokeStyle='#D3D7DE';g.globalAlpha=.55;g.lineWidth=2.6;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(s[0]+s[1]));
    g.restore();
  };
};
