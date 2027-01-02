/* 공용 인물 생성기 · 살아 있는지 재기. 셈한 값이 아니라 GPU 에 올라간 뼈 텍스처를 되읽는다 → docs/USAN_ALIVE.md
   쪽은 window.USAN_ALIVE = () => [{ id, kind: 'rider'|'walker', state, parts: {이름: [x, y, z]}, feet: [[x, y, 땅에서의 높이]…], face: [함성, 집중, 피로, 눈 감기] }] 를 내주고, scripts/alive_qa.py 가 시간을 굴리며 잰다 */
export function readBones(renderer, skeleton, out) {
  const t = skeleton.boneTexture; if (!t) return null; const gl = renderer.getContext(), h = renderer.properties.get(t).__webglTexture, n = t.image.width; if (!h) return null; const fb = readBones.fb || (readBones.fb = gl.createFramebuffer()), was = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.getExtension('EXT_color_buffer_float'); out = out && out.length >= n * n * 4 ? out : new Float32Array(n * n * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, h, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (ok) gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, out); gl.bindFramebuffer(gl.FRAMEBUFFER, was); return ok ? out : null;
}
/* 뼈 행렬 배열 a 의 b 번째로 점 p 를 옮긴다 */
export const at = (a, b, p) => { const k = b * 16; return [0, 1, 2].map(i => a[k + i] * p[0] + a[k + 4 + i] * p[1] + a[k + 8 + i] * p[2] + a[k + 12 + i]); };
