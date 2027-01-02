import*as t from"../../usan-world/vendor/three-r188/three.js";var v=(e,a=0,o=1)=>Math.min(o,Math.max(a,e)),b=(e,a,o)=>{let i=v((o-e)/(a-e));return i*i*(3-2*i)},y=(e,a,o)=>e+(a-e)*o,w=e=>()=>(e=e*16807%2147483647)/2147483647,f=`float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;var C="webgl";function g(e){let a=new t.MeshStandardMaterial({vertexColors:!0,side:t.DoubleSide,metalness:1,roughness:1});return a.onBeforeCompile=o=>{o.uniforms.tDetail={value:e},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 _mat; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vMat = _mat; vTUv = uv;`).replace("#include <project_vertex>",`vRestY = transformed.y;
#include <project_vertex>`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2DArray tDetail; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;
float pk, pat, shn; vec4 dt;`).replace("#include <color_fragment>",`#include <color_fragment>
pk = floor(vMat.z * 255. + .5); pat = floor(pk / 16. + .001); shn = (pk - pat * 16.) / 15.; dt = texture(tDetail, vec3(vTUv, pat));
float broc = 0.;
if (pat == 2.) { broc = smoothstep(.42, .62, dt.b); diffuseColor.rgb = mix(diffuseColor.rgb * mix(.72, 1.05, dt.b * 2.), mix(diffuseColor.rgb * 1.5, vec3(.72, .50, .20), .55) , broc * .72); }
else if (pat == 8.) diffuseColor.rgb *= mix(.35, 1.75, dt.b);
else if (pat == 12.) diffuseColor.rgb *= mix(.62, 1.36, dt.b);
else if (pat == 10.) diffuseColor.rgb *= mix(.66, 1.1, dt.b);
else diffuseColor.rgb *= mix(.50, 1.16, dt.b);
float grime = texture(tDetail, vec3(vTUv * .117, 0.)).b;                     // \uD48D\uD654: \uC5BC\uB8E9\uACFC \uBC11\uB2E8 \uD759\uBA3C\uC9C0
diffuseColor.rgb *= mix(.80, 1.08, grime); float dust = smoothstep(.42, .0, vRestY + grime * .22 - .08);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .155, .11), dust * .38);`).replace("#include <roughnessmap_fragment>","float roughnessFactor = clamp(vMat.y + (1. - dt.b) * .22 * vMat.x + (grime - .5) * .22 + dust * .25 - broc * .12, .06, 1.);").replace("#include <metalnessmap_fragment>","float metalnessFactor = clamp(vMat.x * (1. - dust * .5) * mix(.72, 1., dt.b) + broc * .55, 0., 1.);").replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vTUv), s1 = dFdy(vTUv); vec3 a = cross(q1, normal), b = cross(normal, q0);
  vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float md = max(dot(tx, tx), dot(ty, ty)); float k = md > 0. ? inversesqrt(md) : 0.;
  vec2 n2 = dt.rg * 2. - 1.; n2 *= (faceDirection < 0. ? .6 : 1.) * (pat == 12. ? .55 : 1.); normal = normalize(normal * sqrt(max(1. - dot(n2, n2), .05)) + (tx * n2.x + ty * n2.y) * k); }`).replace("#include <aomap_fragment>",`float ao = vMat.w * mix(.62, 1., min(dt.b * 1.5, 1.)); float aoV = pow(ao, 1.25);
reflectedLight.indirectDiffuse *= aoV; reflectedLight.indirectSpecular *= mix(aoV * aoV, 1., .12); reflectedLight.directDiffuse *= mix(.62, 1., vMat.w); reflectedLight.directSpecular *= mix(.35, 1., vMat.w);`).replace("#include <opaque_fragment>",`float nv = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * shn * (pow(nv, 2.4) * 1.6 + .10) * mix(.35, 1., vMat.w);
if (pat == 8.) { float sp = pow(max(0., 1. - abs(dt.r * 2. - 1.)), 3.) * pow(1. - nv, 3.) * .05; outgoingLight += vec3(sp) * vMat.w; }
#include <opaque_fragment>`)},a.customProgramCacheKey=()=>"cavalry-surface",a}var u=`
float plate = step(2.5, pat) * (1. - step(5.5, pat));
float blade = float(pat == 15.);
float steel = max(blade, step(.65, vMat.x) * (1. - plate));
float leather = float(pat == 6.);
float silk = float(pat == 1. || pat == 2.);
float cloth = max(silk, float(pat == 13. || pat == 14.));
float coat = float(pat == 12.);
float feather = float(pat == 10.);
float fiber = max(cloth, feather);
float edge = smoothstep(.18, .68, length(dt.rg * 2. - 1.));
// \uB113\uC740 \uC5BC\uB8E9: \uAC19\uC740 \uC9C8\uAC10\uC744 \uD06C\uAC8C \uB298\uB824 \uC77D\uB294\uB2E4.
float blot = texture(tDetail, vec3(vTUv * .031 + .37, 0.)).b;
float chip = smoothstep(.50, .74, grime * .7 + blot * .3 + edge * .25) * edge * max(plate, steel * (1. - blade));
// \uC544\uB798\uC5D0\uC11C \uD280\uC5B4 \uC624\uB978 \uD759: \uC637\uAC10\uACFC \uAC00\uC8FD\uC740 \uB354 \uB192\uC774, \uB354 \uC9D9\uAC8C \uBC34\uB2E4.
float reach = .80 + .34 * max(cloth, leather);
float powder = (1. - smoothstep(.05, reach, vRestY + (grime - .5) * .42 + (blot - .5) * .62)) * (.40 + edge * .40 + cloth * .22);
powder += smoothstep(.60, .84, grime * .55 + blot * .45 + .14 * (1. - dt.b)) * (.13 + .20 * max(cloth, leather));
// \uC704\uB97C \uBCF4\uB294 \uB2E8\uB2E8\uD55C \uBA74(\uC5B4\uAE68 \uAC11\uC637, \uD22C\uAD6C, \uC548\uC7A5)\uC5D0\uB294 \uBA3C\uC9C0\uAC00 \uB0B4\uB824\uC549\uB294\uB2E4.
float upward = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix).y;
powder += smoothstep(.45, .95, upward) * max(plate, max(leather, steel * .55 * (1. - blade))) * (.10 + .30 * (1. - dt.b)) * (.4 + blot);
powder = clamp(powder, 0., 1.);
diffuseColor.rgb *= 1. + plate * .30;
// \uC637\uAC10\uC740 \uD587\uBCD5\uC5D0 \uBC14\uB798\uACE0, \uAC00\uC8FD\uC740 \uB2F3\uC740 \uC790\uB9AC\uAC00 \uBC1D\uC544\uC9C4\uB2E4.
float fade = cloth * smoothstep(.38, .72, blot * .6 + grime * .4) * (.16 + .16 * dt.b);
diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.35,.5,.15)) * vec3(1.42,1.18,.92) + vec3(.012,.008,.005), fade);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.165,.088,.043), leather * smoothstep(.44, .74, grime * .5 + edge * .5) * .42);
// \uAE08\uC740 \uACE8\uC774 \uAC80\uAC8C \uC8FD\uACE0 \uB9C8\uB8E8\uB294 \uB2F3\uC544 \uBC1D\uB2E4.
diffuseColor.rgb *= mix(1., mix(.34, 1.0, smoothstep(.20, .66, dt.b)) * mix(.74, 1.08, blot), steel * (1. - blade) * .80);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46,.33,.20), chip * .36);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.275,.165,.082) * (.55 + dt.b), powder * .62);
if (pat == 15.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60,.61,.62), .46) * mix(.84, 1.06, smoothstep(.2, .7, blot));
float baseR = mix(vMat.y, .46, plate * .80);
baseR = mix(baseR, pat == 15. ? .25 : .41, steel * .90);
baseR = mix(baseR, .66, leather);
baseR = mix(baseR, silk > .5 ? .72 : .92, cloth * .92);
baseR = max(baseR, coat * .74);
roughnessFactor = clamp(baseR + .20 * (grime - .5) + .13 * (blot - .5) * max(plate, steel) + .15 * (.7 - dt.b)
    + powder * .36 - chip * .12 - broc * .12, .22, .98);
// \uCC9C\uC758 \uACB0\uC744 \uB530\uB77C \uB3C4\uB294 \uD770 \uD14C\uB294 \uC605\uAC8C, \uAC11\uC637\uACFC \uAC00\uC8FD\uC5D0\uC11C\uB294 \uC9C0\uC6B4\uB2E4.
shn *= mix(.22, .50, cloth);
// \uAC00\uC7A5 \uC5B4\uB450\uC6B4 \uAC83\uB3C4 \uC644\uC804\uD55C \uAC80\uC815\uC740 \uC544\uB2C8\uB2E4: \uADF8\uB298\uC5D0\uC11C \uACB0\uC774 \uB0A8\uB294\uB2E4.
diffuseColor.rgb = sqrt(diffuseColor.rgb * diffuseColor.rgb + vec3(.00200, .00170, .00155));
metalnessFactor = clamp(vMat.x * (1. - .24 * plate) + chip * .29 + broc * .35
    - powder * .72, 0., 1.);
`,x="vec3 nx = dFdx(normal), ny = dFdy(normal); roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + min(.16, .30 * (dot(nx, nx) + dot(ny, ny)))));",h=`
// \uC9C0\uB294 \uD574\uAC00 \uB4F1 \uB4A4\uC5D0\uC11C \uAC00\uC7A5\uC790\uB9AC\uB97C \uD6D1\uB294\uB2E4. \uADF8\uB9BC\uC790 \uC9C0\uB3C4\uB85C \uAC00\uB824\uC9C4 \uCABD\uC5D0\uB294 \uB9FA\uD788\uC9C0 \uC54A\uB294\uB2E4.
vec3 eyeDir = normalize(vViewPosition);
float grazing = 1. - clamp(abs(dot(normal, eyeDir)), 0., 1.);
float facingSun = dot(normal, uKey);
float back = smoothstep(-.35, .80, -dot(eyeDir, uKey));
// \uD574\uB97C \uB4F1\uC9C4 \uBA74\uC740 \uC81C \uBAB8\uC5D0 \uAC00\uB824 \uADF8\uB9BC\uC790\uB85C \uC7A1\uD788\uBBC0\uB85C \uBAA8\uC11C\uB9AC\uC5D0\uC11C\uB294 \uD558\uB298\uBE5B\uB9CC\uD07C \uB0A8\uAE34\uB2E4.
float lit = mix(.46, 1., sunVis) * mix(.30, 1., vMat.w) * back;
float hard = max(plate, steel), glossy = 1. - roughnessFactor;
// \uB2E8\uB2E8\uD55C \uBA74\uC740 \uC881\uACE0 \uBC1D\uAC8C, \uC637\uAC10\xB7\uD138\uC740 \uB113\uACE0 \uC605\uAC8C \uBC88\uC9C4\uB2E4.
float line = pow(grazing, 2.7) * smoothstep(-.52, .30, facingSun) * hard * (.25 + glossy);
float soft = pow(grazing, 2.2) * smoothstep(-.42, .55, facingSun) * (1. - hard);
vec3 tint = mix(vec3(1.), diffuseColor.rgb * 2.2 + .10, mix(.86, .50, hard));
outgoingLight += uKeyC * lit * tint * (line * .86 + soft * (.13 + .13 * fiber));
// \uB545\uC758 \uB418\uBE44\uCE68: \uC544\uB798\uB97C \uBCF4\uB294 \uBA74\uC77C\uC218\uB85D \uB9CE\uC774 \uBC1B\uACE0, \uAE4A\uC774 \uD30C\uC778 \uACF3\uC740 \uB35C \uBC1B\uB294\uB2E4.
outgoingLight += diffuseColor.rgb * uFill * (1. - .7 * metalnessFactor) * (.62 - .38 * upward) * mix(.30, 1., aoV);
// \uC587\uC740 \uAC83\uC740 \uBE5B\uC774 \uBE44\uCCD0 \uB4E0\uB2E4: \uAFE9\uAE43, \uBE44\uB2E8 \uC790\uB77D.
outgoingLight += uKeyC * lit * diffuseColor.rgb * smoothstep(.1, -.8, facingSun) * (feather * .30 + silk * .055);
// \uAC08\uC544 \uB0B8 \uB0A0: \uC9C0\uD3C9\uC120\uC758 \uB760\uAC00 \uC2DC\uC810\uACFC \uD568\uAED8 \uBBF8\uB044\uB7EC\uC9C0\uACE0, \uD574 \uCABD\uC740 \uAE08\uBE5B\uC774 \uB41C\uB2E4.
if (pat == 15.) {
  vec3 ray = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float band = exp(-abs(ray.y - .02) * 4.2);
  float warm = smoothstep(-.5, .7, dot(reflect(-eyeDir, normal), uKey));
  outgoingLight += mix(vec3(.50,.53,.58), vec3(1.55,.84,.36), warm) * (.08 + band * .80) * glossy * vMat.w * mix(.45, 1., sunVis);
}
`,m=t.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/,`$1
		sunVis = directLight.color.r / max(directionalLight.color.r, 1e-4);`);m.includes("sunVis")||console.warn("[cavalry] three \uC758 \uC870\uBA85 \uC170\uC774\uB354\uAC00 \uBC14\uB00C\uC5B4 \uB9BC\uB77C\uC774\uD2B8\uAC00 \uADF8\uB9BC\uC790\uB97C \uB530\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");function S(e,a){let o=g(e),i=o.onBeforeCompile,n={value:null};return o.onBeforeRender=(r,l,s,c,d)=>{n.value=d.skeleton.boneInverses[0]},o.customProgramCacheKey=()=>"cavalry-sunset-3",o.onBeforeCompile=r=>{i(r),Object.assign(r.uniforms,{uBind:n,uKey:a.direction,uKeyC:a.color,uFill:a.fill}),r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
uniform mat4 uBind;`).replace("#include <project_vertex>",`vRestY = (uBind * vec4(position, 1.)).y;
#include <project_vertex>`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform vec3 uKey, uKeyC, uFill; float sunVis = 1.;`).replace("#include <normal_fragment_begin>",u+`
#include <normal_fragment_begin>`).replace("#include <lights_physical_fragment>",x+`
#include <lights_physical_fragment>`).replace("#include <lights_fragment_begin>",m).replace("float ao = vMat.w * mix(","float ao = max(vMat.w, pat == 12. ? .46 : .22) * mix(").replace("#include <opaque_fragment>",h+`
#include <opaque_fragment>`)},o}function k(){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`attribute float strength; varying vec2 p; varying float alpha;
    void main(){ p = position.xy; alpha = strength;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,fragmentShader:`varying vec2 p; varying float alpha;
    void main(){ float a = max(0., 1. - dot(p,p));
      gl_FragColor = vec4(.040,.019,.012, a * mix(a, 1., .35 * a) * alpha); }`})}function q(e){let a={value:0};return{material:new t.ShaderMaterial({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2,uniforms:{time:a},vertexShader:`attribute vec2 born, axis; uniform float time; varying vec2 p, sunward; varying float alpha, seed;
    void main(){ p = position.xy; sunward = axis; seed = born.y;
      float age = time - born.x; alpha = step(0., age) * (1. - smoothstep(${(e*.45).toFixed(1)}, ${e.toFixed(1)}, age));
      // \uC544\uC9C1 \uCC0D\uD788\uC9C0 \uC54A\uC558\uAC70\uB098 \uC9C0\uC6CC\uC9C4 \uC790\uAD6D\uC740 \uADF8\uB9AC\uC9C0 \uC54A\uB294\uB2E4.
      gl_Position = alpha > 0. ? projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.);
      alpha *= 1. - smoothstep(16., 34., -(modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z); }`,fragmentShader:`varying vec2 p, sunward; varying float alpha, seed;
    float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    // \uB192\uC774: \uB9D0\uAD7D \uBAA8\uC591\uC73C\uB85C \uD30C\uC774\uACE0 \uB4A4\uB85C \uD759\uC774 \uBC00\uB824 \uC62C\uB77C\uC628\uB2E4.
    float ht(vec2 q){ float k = n(q * 4. + seed * 37.) - .5; float r = length((q - vec2(0., .12)) / vec2(.50, .56)) + k * .34;
      float pit = 1. - smoothstep(.62, 1.02, r), frog = (1. - smoothstep(.16, .42, length((q - vec2(0., -.10)) / vec2(.62, 1.))));
      float lip = smoothstep(.86, 1.10, r) * (1. - smoothstep(1.10, 1.72, r)) * mix(.35, 1., smoothstep(.3, -.6, q.y));
      return lip * (.55 + k) - pit * (1. - .55 * frog); }
    void main(){ float e = .05, c = ht(p); vec2 g = vec2(ht(p + vec2(e, 0.)) - c, ht(p + vec2(0., e)) - c) / e;
      float s = clamp(-dot(g, sunward) * .22, -1., 1.), hollow = smoothstep(-.1, -.9, c), fade = 1. - smoothstep(.72, 1., length(p));
      float dark = clamp(max(-s, 0.) * .66 + hollow * .30, 0., .66), bright = max(s, 0.) * .42;
      float a = max(dark, bright) * alpha * fade; if (a < .01) discard;
      gl_FragColor = vec4(mix(vec3(.060,.032,.020), vec3(.86,.50,.235), bright / max(dark + bright, 1e-3)), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}),time:a}}function F({cap:e,sun:a}){let o=new t.BufferGeometry,i={value:1},n=new t.BufferAttribute(new Float32Array(e*3),3),r=new t.BufferAttribute(new Float32Array(e*4),4),l=new t.BufferAttribute(new Float32Array(e),1);o.setAttribute("position",n),o.setAttribute("d",r),o.setAttribute("lift",l);let s=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{sun:{value:a},px:i},vertexShader:`attribute vec4 d; attribute float lift; uniform vec3 sun; uniform float px; varying vec4 a; varying vec2 base;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(d.x * px / max(-p.z,.1), 1., px * .5);
        float phase = max(0., dot(normalize(position - cameraPosition), sun));
        a = vec4(d.y * smoothstep(.45,2.4,-p.z), d.z, d.w, pow(phase,3.));
        base = vec2(lift, gl_PointSize * max(-p.z,.1) / px);
      }`,fragmentShader:`varying vec4 a; varying vec2 base;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1))) * 43758.5453); }
      float n(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 q = gl_PointCoord - .5;
        // \uB545\uACFC \uB9CC\uB098\uB294 \uC120\uC774 \uCE7C\uB85C \uC790\uB978 \uB4EF \uBCF4\uC774\uC9C0 \uC54A\uAC8C \uB545 \uAC00\uAE4C\uC774\uC5D0\uC11C \uC605\uC5B4\uC9C4\uB2E4.
        float above = base.x - q.y * base.y;
        if (a.z > .5) {
          // \uD280\uC5B4 \uC624\uB978 \uD759\uB369\uC774: \uBAA8\uB09C \uC870\uAC01, \uD574\uB97C \uB4F1\uC9C4 \uCABD\uC740 \uC5B4\uB461\uB2E4.
          float w = a.y * 6.283 + 1., c = cos(w), s = sin(w); vec2 e = mat2(c,-s,s,c) * q;
          if (abs(e.x) * 1.25 + abs(e.y) * .9 > .42 || above < 0.) discard;
          gl_FragColor = vec4(mix(vec3(.105,.056,.027), vec3(.62,.34,.145), smoothstep(.05,-.35,q.y) * (.35 + .65 * a.w)), a.x);
        } else {
          float k = n(q * 4.2 + a.y * 40.) * .55 + n(q * 9.5 + a.y * 17.) * .30 + n(q * 21. + a.y * 71.) * .15;
          float r = length(q * vec2(1., 1.16)) * 2.;
          float v = (1. - smoothstep(.02,.98,r + (k-.5)*.95)) * (1. - smoothstep(.72,1.,r)) * smoothstep(-.03,.16,above) * a.x;
          if (v < .004) discard;
          // \uB369\uC5B4\uB9AC\uC758 \uD574 \uCABD \uAC00\uC7A5\uC790\uB9AC\uB294 \uC587\uC544\uC11C \uBE5B\uC774 \uBE44\uCCD0 \uB4E4\uACE0, \uC18D\uC740 \uC81C \uADF8\uB298\uC5D0 \uC7A0\uAE34\uB2E4.
          float thin = smoothstep(.25,1.,r + (k-.5)*.6), top = smoothstep(.40,-.45,q.y);
          vec3 shade = mix(vec3(.30,.175,.092), vec3(.56,.345,.18), top);
          vec3 glow = mix(vec3(.92,.53,.215), vec3(1.70,.98,.40), thin);
          gl_FragColor = vec4(mix(shade, glow, a.w * (.34 + .66 * top) * (.55 + .45 * thin)), v);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});return{object:new t.Points(o,s),pos:n,data:r,lift:l,px:i,flush(c){o.setDrawRange(0,c),n.needsUpdate=r.needsUpdate=l.needsUpdate=!0}}}var T=e=>new t.LineBasicMaterial({color:e,transparent:!0,opacity:0,depthWrite:!1}),p=`uniform vec3 sun, skyLow, skyMid, skyTop, glowCol; uniform vec4 glow; ${f} float fb(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += ns(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
vec3 sky(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(skyLow, skyMid, smoothstep(0., .42, y)); c = mix(c, skyTop, smoothstep(.35, 1., y)); float s = max(dot(d, sun), 0.); c += glowCol * (pow(s, 6.) * glow.x + pow(s, glow.w) * glow.y + glow.z * smoothstep(.99964,.99981,s)); vec2 q = d.xz / (y + .16); float k = fb(q * .85 + vec2(3., 1.)) * smoothstep(.02, .18, d.y); float m = smoothstep(.46, .78, k); c = mix(c, mix(vec3(.62,.56,.52), vec3(1.,.92,.80), fb(q * 1.9 + 4.)), m * .52); return c; }`,R=e=>new t.ShaderMaterial({side:t.BackSide,depthWrite:!1,fog:!1,uniforms:e,vertexShader:"varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }",fragmentShader:`varying vec3 v; ${p} void main(){ gl_FragColor = vec4(sky(normalize(v)), 1.); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`}),z=e=>new t.ShaderMaterial({side:t.BackSide,uniforms:e,vertexShader:"varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",fragmentShader:`varying vec3 v; uniform vec3 groundNear, groundDeep; ${p} void main(){ vec3 d = normalize(v); vec3 c = d.y > 0. ? sky(d) : mix(groundNear, groundDeep, smoothstep(0., .6, -d.y)); gl_FragColor = vec4(c, 1.); }`}),D=t.PMREMGenerator;export{v as a,b,y as c,w as d,C as e,g as f,S as g,k as h,q as i,F as j,T as k,R as l,z as m,D as n};
