/* 우산노트 MP4 저장 공용 v1.0 (2027-01-01)
   홈의 '멍 때리기 배경화면'(ambient-studio.js)에 있던 저장 코드를 떼어 낸 것. 지도의 녹화(assets/shell/usn-capture.js)도 이 파일 하나를 쓴다.
     USN_MP4.codec(폭, 높이, 초당 장수, 비트레이트, {더 줄 값})   쓸 수 있는 H.264 설정을 Promise 로 준다. 없으면 null
     USN_MP4.mux(폭, 높이, 초당 장수, avcC, 조각들)            WebCodecs 가 만든 H.264 조각을 mp4 한 파일로(무음, 색인을 앞에)
       조각 = { data: Uint8Array, key: 키프레임인지, f: 몇 번째 칸에 보일 그림인지 }. 칸이 비면 앞 그림이 그만큼 더 오래 보인다(느린 기기의 녹화)
     USN_MP4.give(blob, 이름)                                  파일로 내려받기 */
(function (w, d) {
  'use strict';
  if (w.USN_MP4) return;
  function mux(W, H, fps, avcC, sm) {
    function u32(v) { return [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]; } function u16(v) { return [v >> 8 & 255, v & 255]; } function str(s) { return s.split('').map(function (x) { return x.charCodeAt(0); }); }
    function add(b, a) { for (var j = 0; j < a.length; j++) b.push(a[j]); return b; }
    function box(t) { var b = [], i; for (i = 1; i < arguments.length; i++) add(b, arguments[i]); return u32(b.length + 8).concat(str(t), b); }
    function rep(n, v) { var a = []; while (n--) a.push(v || 0); return a; }
    var TS = 15360, D = TS / fps, n = sm.length, i, sizes = [], keys = [], cts = [], stts = [], runs = 0, shift = 0, total = 0, mat = u32(65536).concat(rep(12), u32(65536), rep(12), u32(0x40000000));
    var at = sm.map(function (s) { return s.f; }).sort(function (a, b) { return a - b; }), base = at[0], dur = (at[n - 1] - base + 1) * D, run = 0, len = 0, x;
    for (i = 0; i < n; i++) { add(sizes, u32(sm[i].data.length)); total += sm[i].data.length; if (sm[i].key) add(keys, u32(i + 1)); shift = Math.max(shift, at[i] - sm[i].f); }
    for (i = 0; i < n; i++) { add(cts, u32(1)); add(cts, u32((sm[i].f - at[i] + shift) * D)); x = i < n - 1 ? at[i + 1] - at[i] : 1; if (run && x !== len) { add(stts, u32(run)); add(stts, u32(len * D)); runs++; run = 0; } len = x; run++; }
    add(stts, u32(run)); add(stts, u32(len * D)); runs++;
    function moov(off) {
      var stbl = box('stbl', box('stsd', u32(0), u32(1), box('avc1', rep(6), u16(1), rep(16), u16(W), u16(H), u32(0x480000), u32(0x480000), u32(0), u16(1), rep(32), u16(24), [255, 255], box('avcC', avcC), box('colr', str('nclx'), u16(1), u16(1), u16(1), [0]))),
        box('stts', u32(0), u32(runs), stts), box('stss', u32(0), u32(keys.length / 4), keys), shift ? box('ctts', u32(0), u32(n), cts) : [], box('stsc', u32(0), u32(1), u32(1), u32(n), u32(1)), box('stsz', u32(0), u32(0), u32(n), sizes), box('stco', u32(0), u32(1), u32(off)));
      return box('moov', box('mvhd', u32(0), u32(0), u32(0), u32(TS), u32(dur), u32(65536), u16(256), rep(10), mat, rep(24), u32(2)),
        box('trak', box('tkhd', u32(3), u32(0), u32(0), u32(1), u32(0), u32(dur), rep(8), u16(0), u16(0), u16(0), u16(0), mat, u32(W * 65536), u32(H * 65536)), box('edts', box('elst', u32(0), u32(1), u32(dur), u32(shift * D), u32(65536))),
          box('mdia', box('mdhd', u32(0), u32(0), u32(0), u32(TS), u32(dur), u16(0x55c4), u16(0)), box('hdlr', u32(0), u32(0), str('vide'), rep(12), str('Video'), [0]), box('minf', box('vmhd', u32(1), rep(8)), box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))), stbl))));
    }
    var ft = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), head = ft.length + moov(0).length + 8;
    return new Blob([new Uint8Array(ft.concat(moov(head), u32(total + 8), str('mdat')))].concat(sm.map(function (s) { return s.data; })), { type: 'video/mp4' });
  }
  function codec(W, H, fps, rate, more) {
    if (!w.VideoEncoder || !w.VideoFrame) return Promise.resolve(null);
    var list = ['avc1.64002A', 'avc1.4D402A', 'avc1.42002A', 'avc1.640033'], i = 0;
    function next() { if (i >= list.length) return null; var c = { codec: list[i++], width: W, height: H, bitrate: rate, framerate: fps, avc: { format: 'avc' } }, k; for (k in more) c[k] = more[k]; return VideoEncoder.isConfigSupported(c).then(function (r) { return r.supported ? c : next(); }, next); }
    return Promise.resolve(next());
  }
  function give(blob, name) { var a = d.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  w.USN_MP4 = { v: '1.0', mux: mux, codec: codec, give: give };
})(window, document);
