var RelicViewer=(()=>{var cd=Object.defineProperty;var Tx=Object.getOwnPropertyDescriptor;var Ax=Object.getOwnPropertyNames;var Ex=Object.prototype.hasOwnProperty;var Fp=(s,t)=>{for(var e in t)cd(s,e,{get:t[e],enumerable:!0})},Rx=(s,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of Ax(t))!Ex.call(s,i)&&i!==e&&cd(s,i,{get:()=>t[i],enumerable:!(n=Tx(t,i))||n.enumerable});return s};var Cx=s=>Rx(cd({},"__esModule",{value:!0}),s);var Cb={};Fp(Cb,{Viewer:()=>yc,blind:()=>Ab,hide:()=>od,info:()=>Tb,list:()=>wb,mount:()=>yx,page:()=>Eb,show:()=>_x,version:()=>Rb});var nt={};Fp(nt,{ACESFilmicToneMapping:()=>Du,AddEquation:()=>Rs,AddOperation:()=>If,AdditiveAnimationBlendMode:()=>Wu,AdditiveBlending:()=>Tu,AgXToneMapping:()=>Uu,AlphaFormat:()=>Vu,AlwaysCompare:()=>Yu,AlwaysDepth:()=>da,AlwaysStencilFunc:()=>kf,AmbientLight:()=>dl,AnimationAction:()=>bl,AnimationClip:()=>Ts,AnimationLoader:()=>Fh,AnimationMixer:()=>Jh,AnimationObjectGroup:()=>Zh,AnimationUtils:()=>Uh,ArcCurve:()=>Ua,ArrayCamera:()=>yl,ArrowHelper:()=>xu,AttachedBindMode:()=>gh,Audio:()=>Ml,AudioAnalyser:()=>Yh,AudioContext:()=>Eo,AudioListener:()=>Xh,AudioLoader:()=>Hh,AxesHelper:()=>_u,BackSide:()=>Tn,BasicDepthPacking:()=>Bf,BasicShadowMap:()=>r0,BatchedMesh:()=>Ea,BezierInterpolant:()=>ol,Bone:()=>to,BooleanKeyframeTrack:()=>Ui,Box2:()=>wl,Box3:()=>on,Box3Helper:()=>mu,BoxGeometry:()=>Ni,BoxHelper:()=>pu,BufferAttribute:()=>Se,BufferGeometry:()=>$t,BufferGeometryLoader:()=>_l,ByteType:()=>Bu,Cache:()=>pi,Camera:()=>ur,CameraHelper:()=>fu,CanvasTexture:()=>io,CapsuleGeometry:()=>Pa,CatmullRomCurve3:()=>Ms,CineonToneMapping:()=>Lu,CircleGeometry:()=>La,ClampToEdgeWrapping:()=>Pn,Clock:()=>eu,Color:()=>Ct,ColorKeyframeTrack:()=>So,ColorManagement:()=>pe,Compatibility:()=>W0,CompressedArrayTexture:()=>Ph,CompressedCubeTexture:()=>Lh,CompressedTexture:()=>ir,CompressedTextureLoader:()=>Oh,ConeGeometry:()=>ao,ConstantAlphaFactor:()=>Ef,ConstantColorFactor:()=>Tf,Controls:()=>vu,CubeCamera:()=>fr,CubeDepthTexture:()=>so,CubeReflectionMapping:()=>ti,CubeRefractionMapping:()=>Oi,CubeTexture:()=>vs,CubeTextureLoader:()=>Bh,CubicBezierCurve:()=>lo,CubicBezierCurve3:()=>Fa,CubicInterpolant:()=>sl,CullFaceBack:()=>wu,CullFaceFront:()=>cf,CullFaceFrontBack:()=>s0,CullFaceNone:()=>lf,Curve:()=>kn,CurvePath:()=>Ba,CustomBlending:()=>uf,CustomToneMapping:()=>Nu,CylinderGeometry:()=>oo,Cylindrical:()=>iu,Data3DTexture:()=>Ks,DataArrayTexture:()=>$s,DataTexture:()=>Ln,DataTextureLoader:()=>zh,DataUtils:()=>Mu,DecrementStencilOp:()=>M0,DecrementWrapStencilOp:()=>b0,DefaultLoadingManager:()=>tp,DepthFormat:()=>mi,DepthStencilFormat:()=>vi,DepthTexture:()=>Di,DetachedBindMode:()=>Pf,DirectionalLight:()=>ul,DirectionalLightHelper:()=>du,DiscreteInterpolant:()=>rl,DodecahedronGeometry:()=>Da,DoubleSide:()=>_i,DstAlphaFactor:()=>vf,DstColorFactor:()=>Sf,DynamicCopyUsage:()=>B0,DynamicDrawUsage:()=>L0,DynamicReadUsage:()=>U0,EdgesGeometry:()=>Na,EllipseCurve:()=>sr,EqualCompare:()=>Hf,EqualDepth:()=>pa,EqualStencilFunc:()=>E0,EquirectangularReflectionMapping:()=>gr,EquirectangularRefractionMapping:()=>xr,Euler:()=>Kn,EventDispatcher:()=>zn,ExternalTexture:()=>ro,ExtrudeGeometry:()=>Va,FileLoader:()=>Qn,Float16BufferAttribute:()=>Ah,Float32BufferAttribute:()=>At,FloatType:()=>an,Fog:()=>Ma,FogExp2:()=>va,FramebufferTexture:()=>Ih,FrontSide:()=>es,Frustum:()=>Li,FrustumArray:()=>eo,GLBufferAttribute:()=>Qh,GLSL1:()=>k0,GLSL3:()=>Zu,GreaterCompare:()=>Wf,GreaterDepth:()=>ga,GreaterEqualCompare:()=>qu,GreaterEqualDepth:()=>ma,GreaterEqualStencilFunc:()=>P0,GreaterStencilFunc:()=>C0,GridHelper:()=>hu,Group:()=>fi,HTMLTexture:()=>Dh,HalfFloatType:()=>ei,HemisphereLight:()=>ll,HemisphereLightHelper:()=>cu,IcosahedronGeometry:()=>Ha,ImageBitmapLoader:()=>Vh,ImageLoader:()=>As,ImageUtils:()=>ya,IncrementStencilOp:()=>v0,IncrementWrapStencilOp:()=>S0,InstancedBufferAttribute:()=>Pi,InstancedBufferGeometry:()=>gl,InstancedInterleavedBuffer:()=>xl,InstancedMesh:()=>nr,Int16BufferAttribute:()=>wh,Int32BufferAttribute:()=>Th,Int8BufferAttribute:()=>Mh,IntType:()=>El,InterleavedBuffer:()=>ys,InterleavedBufferAttribute:()=>Ki,Interpolant:()=>ts,InterpolateBezier:()=>xh,InterpolateDiscrete:()=>qr,InterpolateLinear:()=>_a,InterpolateSmooth:()=>oa,InterpolationSamplingMode:()=>H0,InterpolationSamplingType:()=>V0,InvertStencilOp:()=>w0,KeepStencilOp:()=>aa,KeyframeTrack:()=>Nn,LOD:()=>wa,LatheGeometry:()=>or,Layers:()=>js,LessCompare:()=>Vf,LessDepth:()=>fa,LessEqualCompare:()=>Xu,LessEqualDepth:()=>Zs,LessEqualStencilFunc:()=>R0,LessStencilFunc:()=>A0,Light:()=>xi,LightProbe:()=>pl,LightShadow:()=>hr,Line:()=>gi,Line3:()=>ru,LineBasicMaterial:()=>dn,LineCurve:()=>co,LineCurve3:()=>Oa,LineDashedMaterial:()=>il,LineLoop:()=>Ra,LineSegments:()=>Xn,LinearFilter:()=>ke,LinearInterpolant:()=>Mo,LinearMipMapLinearFilter:()=>h0,LinearMipMapNearestFilter:()=>c0,LinearMipmapLinearFilter:()=>Bi,LinearMipmapNearestFilter:()=>Ou,LinearSRGBColorSpace:()=>Zr,LinearToneMapping:()=>Iu,LinearTransfer:()=>Jr,Loader:()=>mn,LoaderUtils:()=>Ao,LoadingManager:()=>wo,LoopOnce:()=>Lf,LoopPingPong:()=>Nf,LoopRepeat:()=>Df,MOUSE:()=>n0,Material:()=>tn,MaterialBlending:()=>o0,MaterialLoader:()=>ml,MathUtils:()=>$f,Matrix2:()=>su,Matrix3:()=>Qt,Matrix4:()=>jt,MaxEquation:()=>mf,Mesh:()=>We,MeshBasicMaterial:()=>Ii,MeshDepthMaterial:()=>yo,MeshDistanceMaterial:()=>vo,MeshLambertMaterial:()=>el,MeshMatcapMaterial:()=>nl,MeshNormalMaterial:()=>tl,MeshPhongMaterial:()=>ja,MeshPhysicalMaterial:()=>ws,MeshStandardMaterial:()=>_o,MeshToonMaterial:()=>Qa,MinEquation:()=>pf,MirroredRepeatWrapping:()=>Xr,MixOperation:()=>Cf,MultiplyBlending:()=>Eu,MultiplyOperation:()=>Co,NearestFilter:()=>De,NearestMipMapLinearFilter:()=>l0,NearestMipMapNearestFilter:()=>a0,NearestMipmapLinearFilter:()=>Al,NearestMipmapNearestFilter:()=>Io,NeutralToneMapping:()=>Fu,NeverCompare:()=>Gf,NeverDepth:()=>ua,NeverStencilFunc:()=>T0,NoBlending:()=>Es,NoColorSpace:()=>ki,NoNormalPacking:()=>m0,NoToneMapping:()=>yi,NormalAnimationBlendMode:()=>cc,NormalBlending:()=>mr,NormalGAPacking:()=>x0,NormalRGPacking:()=>g0,NotEqualCompare:()=>Xf,NotEqualDepth:()=>xa,NotEqualStencilFunc:()=>I0,NumberKeyframeTrack:()=>lr,Object3D:()=>we,ObjectLoader:()=>Gh,ObjectSpaceNormalMap:()=>zf,OctahedronGeometry:()=>mo,OneFactor:()=>xf,OneMinusConstantAlphaFactor:()=>Rf,OneMinusConstantColorFactor:()=>Af,OneMinusDstAlphaFactor:()=>Mf,OneMinusDstColorFactor:()=>bf,OneMinusSrcAlphaFactor:()=>Cu,OneMinusSrcColorFactor:()=>yf,OrthographicCamera:()=>dr,PCFShadowMap:()=>Ro,PCFSoftShadowMap:()=>hf,PMREMGenerator:()=>pc,Path:()=>Ss,PerspectiveCamera:()=>rn,Plane:()=>Jn,PlaneGeometry:()=>ar,PlaneHelper:()=>gu,PointLight:()=>hl,PointLightHelper:()=>lu,Points:()=>Ca,PointsMaterial:()=>no,PolarGridHelper:()=>uu,PolyhedronGeometry:()=>Qi,PositionalAudio:()=>qh,PropertyBinding:()=>Ee,PropertyMixer:()=>Sl,QuadraticBezierCurve:()=>ho,QuadraticBezierCurve3:()=>uo,Quaternion:()=>un,QuaternionKeyframeTrack:()=>cr,QuaternionLinearInterpolant:()=>al,R11_EAC_Format:()=>kl,RED_GREEN_RGTC2_Format:()=>Oo,RED_RGTC1_Format:()=>oc,REVISION:()=>af,RG11_EAC_Format:()=>Fo,RGBADepthPacking:()=>d0,RGBAFormat:()=>Dn,RGBAIntegerFormat:()=>Ll,RGBA_ASTC_10x10_Format:()=>tc,RGBA_ASTC_10x5_Format:()=>Kl,RGBA_ASTC_10x6_Format:()=>jl,RGBA_ASTC_10x8_Format:()=>Ql,RGBA_ASTC_12x10_Format:()=>ec,RGBA_ASTC_12x12_Format:()=>nc,RGBA_ASTC_4x4_Format:()=>Hl,RGBA_ASTC_5x4_Format:()=>Wl,RGBA_ASTC_5x5_Format:()=>Xl,RGBA_ASTC_6x5_Format:()=>ql,RGBA_ASTC_6x6_Format:()=>Yl,RGBA_ASTC_8x5_Format:()=>Zl,RGBA_ASTC_8x6_Format:()=>Jl,RGBA_ASTC_8x8_Format:()=>$l,RGBA_BPTC_Format:()=>ic,RGBA_ETC2_EAC_Format:()=>zl,RGBA_PVRTC_2BPPV1_Format:()=>Fl,RGBA_PVRTC_4BPPV1_Format:()=>Ul,RGBA_S3TC_DXT1_Format:()=>Do,RGBA_S3TC_DXT3_Format:()=>No,RGBA_S3TC_DXT5_Format:()=>Uo,RGBDepthPacking:()=>f0,RGBFormat:()=>Hu,RGBIntegerFormat:()=>u0,RGB_BPTC_SIGNED_Format:()=>sc,RGB_BPTC_UNSIGNED_Format:()=>rc,RGB_ETC1_Format:()=>Ol,RGB_ETC2_Format:()=>Bl,RGB_PVRTC_2BPPV1_Format:()=>Nl,RGB_PVRTC_4BPPV1_Format:()=>Dl,RGB_S3TC_DXT1_Format:()=>Lo,RGDepthPacking:()=>p0,RGFormat:()=>ns,RGIntegerFormat:()=>Pl,RawShaderMaterial:()=>xo,Ray:()=>ji,Raycaster:()=>tu,RectAreaLight:()=>fl,RedFormat:()=>Il,RedIntegerFormat:()=>Po,ReinhardToneMapping:()=>Pu,RenderObjectRefreshType:()=>X0,RenderTarget:()=>jr,RenderTarget3D:()=>$h,RepeatWrapping:()=>ms,ReplaceStencilOp:()=>y0,ReverseSubtractEquation:()=>ff,RingGeometry:()=>Wa,SIGNED_R11_EAC_Format:()=>Gl,SIGNED_RED_GREEN_RGTC2_Format:()=>lc,SIGNED_RED_RGTC1_Format:()=>ac,SIGNED_RG11_EAC_Format:()=>Vl,SRGBColorSpace:()=>fn,SRGBTransfer:()=>Ae,Scene:()=>Sa,ShaderChunk:()=>re,ShaderLib:()=>Mi,ShaderMaterial:()=>jn,ShadowMaterial:()=>Ka,Shape:()=>bs,ShapeGeometry:()=>Xa,ShapePath:()=>yu,ShapeUtils:()=>$n,ShortType:()=>zu,Skeleton:()=>Aa,SkeletonHelper:()=>au,SkinnedMesh:()=>Ta,Source:()=>_h,Sphere:()=>Qe,SphereGeometry:()=>go,Spherical:()=>nu,SphericalHarmonics3:()=>To,SplineCurve:()=>fo,SpotLight:()=>cl,SpotLightHelper:()=>ou,Sprite:()=>ba,SpriteMaterial:()=>Qr,SrcAlphaFactor:()=>Ru,SrcAlphaSaturateFactor:()=>wf,SrcColorFactor:()=>_f,StaticCopyUsage:()=>O0,StaticDrawUsage:()=>hc,StaticReadUsage:()=>N0,StereoCamera:()=>Wh,StreamCopyUsage:()=>z0,StreamDrawUsage:()=>D0,StreamReadUsage:()=>F0,StringKeyframeTrack:()=>Fi,SubtractEquation:()=>df,SubtractiveBlending:()=>Au,TOUCH:()=>i0,TangentSpaceNormalMap:()=>zi,TetrahedronGeometry:()=>qa,Texture:()=>Ze,TextureLoader:()=>kh,TextureSource:()=>Wn,TextureUtils:()=>Su,Timer:()=>vl,TimestampQuery:()=>G0,TorusGeometry:()=>Ya,TorusKnotGeometry:()=>Za,Triangle:()=>_s,TriangleFanDrawMode:()=>Of,TriangleStripDrawMode:()=>Ff,TrianglesDrawMode:()=>Uf,TubeGeometry:()=>Ja,UVMapping:()=>Tl,Uint16BufferAttribute:()=>tr,Uint32BufferAttribute:()=>er,Uint8BufferAttribute:()=>Sh,Uint8ClampedBufferAttribute:()=>bh,Uniform:()=>Kh,UniformsGroup:()=>jh,UniformsLib:()=>wt,UniformsUtils:()=>Qf,UnsignedByteType:()=>Un,UnsignedInt101111Type:()=>Gu,UnsignedInt248Type:()=>Cs,UnsignedInt5999Type:()=>ku,UnsignedIntType:()=>qn,UnsignedShort4444Type:()=>Rl,UnsignedShort5551Type:()=>Cl,UnsignedShortType:()=>_r,VSMShadowMap:()=>pr,Vector2:()=>et,Vector3:()=>D,Vector4:()=>ye,VectorKeyframeTrack:()=>bo,VideoFrameTexture:()=>Ch,VideoTexture:()=>Ia,WebGL3DRenderTarget:()=>vh,WebGLArrayRenderTarget:()=>yh,WebGLCoordinateSystem:()=>Bn,WebGLCubeRenderTarget:()=>zo,WebGLRenderTarget:()=>wn,WebGLRenderer:()=>yp,WebGLUtils:()=>kg,WebGPUCoordinateSystem:()=>gs,WebXRController:()=>Qs,WireframeGeometry:()=>$a,WrapAroundEnding:()=>Yr,ZeroCurvatureEnding:()=>fs,ZeroFactor:()=>gf,ZeroSlopeEnding:()=>ps,ZeroStencilOp:()=>_0,createCanvasElement:()=>qf,error:()=>Ot,getConsoleFunction:()=>J0,log:()=>Kr,setConsoleFunction:()=>Z0,warn:()=>Mt,warnOnce:()=>pn});var af="188",n0={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},i0={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},lf=0,wu=1,cf=2,s0=3,r0=0,Ro=1,hf=2,pr=3,es=0,Tn=1,_i=2,Es=0,mr=1,Tu=2,Au=3,Eu=4,uf=5,o0=6,Rs=100,df=101,ff=102,pf=103,mf=104,gf=200,xf=201,_f=202,yf=203,Ru=204,Cu=205,vf=206,Mf=207,Sf=208,bf=209,wf=210,Tf=211,Af=212,Ef=213,Rf=214,ua=0,da=1,fa=2,Zs=3,pa=4,ma=5,ga=6,xa=7,Co=0,Cf=1,If=2,yi=0,Iu=1,Pu=2,Lu=3,Du=4,Nu=5,Uu=6,Fu=7,gh="attached",Pf="detached",Tl=300,ti=301,Oi=302,gr=303,xr=304,ms=1e3,Pn=1001,Xr=1002,De=1003,Io=1004,a0=1004,Al=1005,l0=1005,ke=1006,Ou=1007,c0=1007,Bi=1008,h0=1008,Un=1009,Bu=1010,zu=1011,_r=1012,El=1013,qn=1014,an=1015,ei=1016,Rl=1017,Cl=1018,Cs=1020,ku=35902,Gu=35899,Vu=1021,Hu=1022,Dn=1023,mi=1026,vi=1027,Il=1028,Po=1029,ns=1030,Pl=1031,u0=1032,Ll=1033,Lo=33776,Do=33777,No=33778,Uo=33779,Dl=35840,Nl=35841,Ul=35842,Fl=35843,Ol=36196,Bl=37492,zl=37496,kl=37488,Gl=37489,Fo=37490,Vl=37491,Hl=37808,Wl=37809,Xl=37810,ql=37811,Yl=37812,Zl=37813,Jl=37814,$l=37815,Kl=37816,jl=37817,Ql=37818,tc=37819,ec=37820,nc=37821,ic=36492,sc=36494,rc=36495,oc=36283,ac=36284,Oo=36285,lc=36286,Lf=2200,Df=2201,Nf=2202,qr=2300,_a=2301,oa=2302,xh=2303,fs=2400,ps=2401,Yr=2402,cc=2500,Wu=2501,Uf=0,Ff=1,Of=2,Bf=3200,d0=3201,f0=3202,p0=3203,zi=0,zf=1,ki="",fn="srgb",Zr="srgb-linear",Jr="linear",Ae="srgb",m0="",g0="rg",x0="ga",_0=0,aa=7680,y0=7681,v0=7682,M0=7683,S0=34055,b0=34056,w0=5386,T0=512,A0=513,E0=514,R0=515,C0=516,I0=517,P0=518,kf=519,Gf=512,Vf=513,Hf=514,Xu=515,Wf=516,Xf=517,qu=518,Yu=519,hc=35044,L0=35048,D0=35040,N0=35045,U0=35049,F0=35041,O0=35046,B0=35050,z0=35042,k0="100",Zu="300 es",Bn=2e3,gs=2001,G0={COMPUTE:"compute",RENDER:"render"},V0={PERSPECTIVE:"perspective",LINEAR:"linear",FLAT:"flat"},H0={NORMAL:"normal",CENTROID:"centroid",SAMPLE:"sample",FIRST:"first",EITHER:"either"},W0={TEXTURE_COMPARE:"depthTextureCompare"},X0={NONE:0,SHARED:1,FULL:2};function Ix(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Op(s,t){let e=s.length;for(s.push(t);e>0;){let n=e-1>>1;if(s[n]<=t)break;s[e]=s[n],e=n}s[e]=t}function Bp(s){let t=s[0],e=s.pop(),n=s.length;if(n===0)return t;let i=0,r;for(;(r=2*i+1)<n&&(r+1<n&&s[r+1]<s[r]&&r++,!(s[r]>=e));)s[i]=s[r],i=r;return s[i]=e,t}var q0={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(q0.Float16Array=Float16Array);function Vr(s,t){return new q0[s](t)}function Y0(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function $r(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function qf(){let s=$r("canvas");return s.style.display="block",s}var zp={},xs=null;function Z0(s){xs=s}function J0(){return xs}function Kr(...s){let t="THREE."+s.shift();xs?xs("log",t,...s):console.log(t,...s)}function $0(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Mt(...s){s=$0(s);let t="THREE."+s.shift();if(xs)xs("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function Ot(...s){s=$0(s);let t="THREE."+s.shift();if(xs)xs("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function pn(...s){let t=s.join(" ");t in zp||(zp[t]=!0,Mt(...s))}function K0(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var j0={[ua]:ua,[fa]:ga,[pa]:pa,[Zs]:ma,[da]:da,[ga]:fa,[xa]:xa,[ma]:Zs},zn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,t);t.target=null}}},Mn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],kp=1234567,Ys=Math.PI/180,Js=180/Math.PI;function ni(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Mn[s&255]+Mn[s>>8&255]+Mn[s>>16&255]+Mn[s>>24&255]+"-"+Mn[t&255]+Mn[t>>8&255]+"-"+Mn[t>>16&15|64]+Mn[t>>24&255]+"-"+Mn[e&63|128]+Mn[e>>8&255]+"-"+Mn[e>>16&255]+Mn[e>>24&255]+Mn[n&255]+Mn[n>>8&255]+Mn[n>>16&255]+Mn[n>>24&255]).toLowerCase()}function Yt(s,t,e){return Math.max(t,Math.min(e,s))}function Yf(s,t){return(s%t+t)%t}function Px(s,t,e,n,i){return n+(s-t)*(i-n)/(e-t)}function Lx(s,t,e){return s!==t?(e-s)/(t-s):0}function la(s,t,e){return(1-e)*s+e*t}function Dx(s,t,e,n){return la(s,t,1-Math.exp(-e*n))}function Nx(s,t=1){return t-Math.abs(Yf(s,t*2)-t)}function Ux(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*(3-2*s))}function Fx(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*s*(s*(s*6-15)+10))}function Ox(s,t){return s+Math.floor(Math.random()*(t-s+1))}function Bx(s,t){return s+Math.random()*(t-s)}function zx(s){return s*(.5-Math.random())}function kx(s){s!==void 0&&(kp=s);let t=kp+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Gx(s){return s*Ys}function Vx(s){return s*Js}function Hx(s){return s>0&&Number.isInteger(s)&&2**Math.round(Math.log2(s))===s}function Wx(s){return Math.pow(2,Math.ceil(Math.log2(s)))}function uc(s){return Math.pow(2,Math.floor(Math.log2(s)))}function Xx(s,t,e,n,i){let r=Math.cos,o=Math.sin,a=r(e/2),l=o(e/2),c=r((t+n)/2),h=o((t+n)/2),f=r((t-n)/2),u=o((t-n)/2),d=r((n-t)/2),p=o((n-t)/2);switch(i){case"XYX":s.set(a*h,l*f,l*u,a*c);break;case"YZY":s.set(l*u,a*h,l*f,a*c);break;case"ZXZ":s.set(l*f,l*u,a*h,a*c);break;case"XZX":s.set(a*h,l*p,l*d,a*c);break;case"YXY":s.set(l*d,a*h,l*p,a*c);break;case"ZYZ":s.set(l*p,l*d,a*h,a*c);break;default:Mt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function Ju(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Zf(s,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return s;let e=Ju(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Jf(s,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return s;let e=Ju(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var $f={DEG2RAD:Ys,RAD2DEG:Js,generateUUID:ni,clamp:Yt,euclideanModulo:Yf,mapLinear:Px,inverseLerp:Lx,lerp:la,damp:Dx,pingpong:Nx,smoothstep:Ux,smootherstep:Fx,randInt:Ox,randFloat:Bx,randFloatSpread:zx,seededRandom:kx,degToRad:Gx,radToDeg:Vx,isPowerOfTwo:Hx,ceilPowerOfTwo:Wx,floorPowerOfTwo:uc,setQuaternionFromProperEuler:Xx,normalize:Jf,denormalize:Zf},ip=class ip{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Yt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*i+t.x,this.y=r*i+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};ip.prototype.isVector2=!0;var et=ip,un=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],f=n[i+3],u=r[o+0],d=r[o+1],p=r[o+2],_=r[o+3];if(f!==_||l!==u||c!==d||h!==p){let x=l*u+c*d+h*p+f*_;x<0&&(u=-u,d=-d,p=-p,_=-_,x=-x);let m=1-a;if(x<.9995){let S=Math.acos(x),M=Math.sin(S);m=Math.sin(m*S)/M,a=Math.sin(a*S)/M,l=l*m+u*a,c=c*m+d*a,h=h*m+p*a,f=f*m+_*a}else{l=l*m+u*a,c=c*m+d*a,h=h*m+p*a,f=f*m+_*a;let S=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=S,c*=S,h*=S,f*=S}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,r,o){let a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],f=r[o],u=r[o+1],d=r[o+2],p=r[o+3];return t[e]=a*p+h*f+l*d-c*u,t[e+1]=l*p+h*u+c*f-a*d,t[e+2]=c*p+h*d+a*u-l*f,t[e+3]=h*p-a*f-l*u-c*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),f=a(r/2),u=l(n/2),d=l(i/2),p=l(r/2);switch(o){case"XYZ":this._x=u*h*f+c*d*p,this._y=c*d*f-u*h*p,this._z=c*h*p+u*d*f,this._w=c*h*f-u*d*p;break;case"YXZ":this._x=u*h*f+c*d*p,this._y=c*d*f-u*h*p,this._z=c*h*p-u*d*f,this._w=c*h*f+u*d*p;break;case"ZXY":this._x=u*h*f-c*d*p,this._y=c*d*f+u*h*p,this._z=c*h*p+u*d*f,this._w=c*h*f-u*d*p;break;case"ZYX":this._x=u*h*f-c*d*p,this._y=c*d*f+u*h*p,this._z=c*h*p-u*d*f,this._w=c*h*f+u*d*p;break;case"YZX":this._x=u*h*f+c*d*p,this._y=c*d*f+u*h*p,this._z=c*h*p-u*d*f,this._w=c*h*f-u*d*p;break;case"XZY":this._x=u*h*f-c*d*p,this._y=c*d*f-u*h*p,this._z=c*h*p+u*d*f,this._w=c*h*f+u*d*p;break;default:Mt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],f=e[10],u=n+a+f;if(u>0){let d=.5/Math.sqrt(u+1);this._w=.25/d,this._x=(h-l)*d,this._y=(r-c)*d,this._z=(o-i)*d}else if(n>a&&n>f){let d=2*Math.sqrt(1+n-a-f);this._w=(h-l)/d,this._x=.25*d,this._y=(i+o)/d,this._z=(r+c)/d}else if(a>f){let d=2*Math.sqrt(1+a-n-f);this._w=(r-c)/d,this._x=(i+o)/d,this._y=.25*d,this._z=(l+h)/d}else{let d=2*Math.sqrt(1+f-n-a);this._w=(o-i)/d,this._x=(r+c)/d,this._y=(l+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Yt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+o*a+i*c-r*l,this._y=i*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,a=this.dot(t);a<0&&(n=-n,i=-i,r=-r,o=-o,a=-a);let l=1-e;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,e=Math.sin(e*c)/h,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+o*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+o*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},sp=class sp{constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Gp.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Gp.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*i-a*n),h=2*(a*e-r*i),f=2*(r*n-o*e);return this.x=e+l*c+o*f-a*h,this.y=n+l*h+a*c-r*f,this.z=i+l*f+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this.z=Yt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this.z=Yt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return hd.copy(this).projectOnVector(t),this.sub(hd)}reflect(t){return this.sub(hd.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Yt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};sp.prototype.isVector3=!0;var D=sp,hd=new D,Gp=new un,rp=class rp{constructor(t,e,n,i,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c)}set(t,e,n,i,r,o,a,l,c){let h=this.elements;return h[0]=t,h[1]=i,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],f=n[7],u=n[2],d=n[5],p=n[8],_=i[0],x=i[3],m=i[6],S=i[1],M=i[4],y=i[7],v=i[2],b=i[5],g=i[8];return r[0]=o*_+a*S+l*v,r[3]=o*x+a*M+l*b,r[6]=o*m+a*y+l*g,r[1]=c*_+h*S+f*v,r[4]=c*x+h*M+f*b,r[7]=c*m+h*y+f*g,r[2]=u*_+d*S+p*v,r[5]=u*x+d*M+p*b,r[8]=u*m+d*y+p*g,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-n*r*h+n*a*l+i*r*c-i*o*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],f=h*o-a*c,u=a*l-h*r,d=c*r-o*l,p=e*f+n*u+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/p;return t[0]=f*_,t[1]=(i*c-h*n)*_,t[2]=(a*n-i*o)*_,t[3]=u*_,t[4]=(h*e-i*l)*_,t[5]=(i*r-a*e)*_,t[6]=d*_,t[7]=(n*l-c*e)*_,t[8]=(o*e-n*r)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-i*c,i*l,-i*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return pn("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(ud.makeScale(t,e)),this}rotate(t){return pn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(ud.makeRotation(-t)),this}translate(t,e){return pn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(ud.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}};rp.prototype.isMatrix3=!0;var Qt=rp,ud=new Qt,Vp=new Qt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Hp=new Qt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function qx(){let s={enabled:!0,workingColorSpace:Zr,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===Ae&&(i.r=$i(i.r),i.g=$i(i.g),i.b=$i(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Ae&&(i.r=Wr(i.r),i.g=Wr(i.g),i.b=Wr(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===ki?Jr:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Zr]:{primaries:t,whitePoint:n,transfer:Jr,toXYZ:Vp,fromXYZ:Hp,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:fn},outputColorSpaceConfig:{drawingBufferColorSpace:fn}},[fn]:{primaries:t,whitePoint:n,transfer:Ae,toXYZ:Vp,fromXYZ:Hp,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:fn}}}),s}var pe=qx();function $i(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Wr(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Sr,ya=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Sr===void 0&&(Sr=$r("canvas")),Sr.width=t.width,Sr.height=t.height;let i=Sr.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Sr}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=$r("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=$i(r[o]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor($i(e[n]/255)*255):e[n]=$i(e[n]);return{data:e,width:t.width,height:t.height}}else return Mt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Yx=0,Wn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Yx++}),this.uuid=ni(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(dd(i[o].image)):r.push(dd(i[o]))}else r=dd(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function dd(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?ya.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Mt("Texture: Unable to serialize Texture."),{})}var _h=class extends Wn{constructor(t=null){pn('Source: "Source" has been renamed to "TextureSource". Please update your code to use "THREE.TextureSource" instead.'),super(t),this.isSource=!0}},Zx=0,fd=new D,Ze=class s extends zn{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=Pn,i=Pn,r=ke,o=Bi,a=Dn,l=Un,c=s.DEFAULT_ANISOTROPY,h=ki){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Zx++}),this.uuid=ni(),this.name="",this.source=new Wn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new et(0,0),this.repeat=new et(1,1),this.center=new et(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Qt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(fd).x}get height(){return this.source.getSize(fd).y}get depth(){return this.source.getSize(fd).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Mt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Mt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Tl)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ms:t.x=t.x-Math.floor(t.x);break;case Pn:t.x=t.x<0?0:1;break;case Xr:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ms:t.y=t.y-Math.floor(t.y);break;case Pn:t.y=t.y<0?0:1;break;case Xr:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ze.DEFAULT_IMAGE=null;Ze.DEFAULT_MAPPING=Tl;Ze.DEFAULT_ANISOTROPY=1;var op=class op{constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*i+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=Yt(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,l=t.elements,c=l[0],h=l[4],f=l[8],u=l[1],d=l[5],p=l[9],_=l[2],x=l[6],m=l[10];if(Math.abs(h-u)<.01&&Math.abs(f-_)<.01&&Math.abs(p-x)<.01){if(Math.abs(h+u)<.1&&Math.abs(f+_)<.1&&Math.abs(p+x)<.1&&Math.abs(c+d+m-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let M=(c+1)/2,y=(d+1)/2,v=(m+1)/2,b=(h+u)/4,g=(f+_)/4,w=(p+x)/4;return M>y&&M>v?M<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(M),i=b/n,r=g/n):y>v?y<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(y),n=b/i,r=w/i):v<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(v),n=g/r,i=w/r),this.set(n,i,r,e),this}let S=Math.sqrt((x-p)*(x-p)+(f-_)*(f-_)+(u-h)*(u-h));return Math.abs(S)<.001&&(S=1),this.x=(x-p)/S,this.y=(f-_)/S,this.z=(u-h)/S,this.w=Math.acos((c+d+m-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this.z=Yt(this.z,t.z,e.z),this.w=Yt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this.z=Yt(this.z,t,e),this.w=Yt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};op.prototype.isVector4=!0;var ye=op,jr=class extends zn{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ke,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new ye(0,0,t,e),this.scissorTest=!1,this.viewport=new ye(0,0,t,e),this.textures=[];let i=n.count;for(let r=0;r<i;r++)this.textures[r]=new Ze({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:ke,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let r=0,o=this.textures.length;r<o;r++){let a=this.textures[r],l=a.images?a.images[0]:a.image;l.width=t,l.height=e,l.depth=n,a.isData3DTexture!==!0&&(a.isArrayTexture=l.depth>1)}let i=this._depthTexture;this.textures.length===0&&i!==null&&i.renderTarget===this&&(i.image.width=t,i.image.height=e,i.image.depth=n),this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let i=Object.assign({},t.textures[e].image);this.textures[e].source=new Wn(i)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},wn=class extends jr{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},$s=class extends Ze{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=De,this.minFilter=De,this.wrapR=Pn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}},yh=class extends wn{constructor(t=1,e=1,n=1,i={}){super(t,e,i),this.isWebGLArrayRenderTarget=!0,this.depth=n,this.texture=new $s(null,t,e,n),this._setTextureOptions(i),this.texture.isRenderTargetTexture=!0}},Ks=class extends Ze{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=De,this.minFilter=De,this.wrapR=Pn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}},vh=class extends wn{constructor(t=1,e=1,n=1,i={}){super(t,e,i),this.isWebGL3DRenderTarget=!0,this.depth=n,this.texture=new Ks(null,t,e,n),this._setTextureOptions(i),this.texture.isRenderTargetTexture=!0}},bu=class bu{constructor(t,e,n,i,r,o,a,l,c,h,f,u,d,p,_,x){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c,h,f,u,d,p,_,x)}set(t,e,n,i,r,o,a,l,c,h,f,u,d,p,_,x){let m=this.elements;return m[0]=t,m[4]=e,m[8]=n,m[12]=i,m[1]=r,m[5]=o,m[9]=a,m[13]=l,m[2]=c,m[6]=h,m[10]=f,m[14]=u,m[3]=d,m[7]=p,m[11]=_,m[15]=x,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new bu().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/br.setFromMatrixColumn(t,0).length(),r=1/br.setFromMatrixColumn(t,1).length(),o=1/br.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),f=Math.sin(r);if(t.order==="XYZ"){let u=o*h,d=o*f,p=a*h,_=a*f;e[0]=l*h,e[4]=-l*f,e[8]=c,e[1]=d+p*c,e[5]=u-_*c,e[9]=-a*l,e[2]=_-u*c,e[6]=p+d*c,e[10]=o*l}else if(t.order==="YXZ"){let u=l*h,d=l*f,p=c*h,_=c*f;e[0]=u+_*a,e[4]=p*a-d,e[8]=o*c,e[1]=o*f,e[5]=o*h,e[9]=-a,e[2]=d*a-p,e[6]=_+u*a,e[10]=o*l}else if(t.order==="ZXY"){let u=l*h,d=l*f,p=c*h,_=c*f;e[0]=u-_*a,e[4]=-o*f,e[8]=p+d*a,e[1]=d+p*a,e[5]=o*h,e[9]=_-u*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let u=o*h,d=o*f,p=a*h,_=a*f;e[0]=l*h,e[4]=p*c-d,e[8]=u*c+_,e[1]=l*f,e[5]=_*c+u,e[9]=d*c-p,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let u=o*l,d=o*c,p=a*l,_=a*c;e[0]=l*h,e[4]=_-u*f,e[8]=p*f+d,e[1]=f,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=d*f+p,e[10]=u-_*f}else if(t.order==="XZY"){let u=o*l,d=o*c,p=a*l,_=a*c;e[0]=l*h,e[4]=-f,e[8]=c*h,e[1]=u*f+_,e[5]=o*h,e[9]=d*f-p,e[2]=p*f-d,e[6]=a*h,e[10]=_*f+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Jx,t,$x)}lookAt(t,e,n){let i=this.elements;return Vn.subVectors(t,e),Vn.lengthSq()===0&&(Vn.z=1),Vn.normalize(),ls.crossVectors(n,Vn),ls.lengthSq()===0&&(Math.abs(n.z)===1?Vn.x+=1e-4:Vn.z+=1e-4,Vn.normalize(),ls.crossVectors(n,Vn)),ls.normalize(),Sc.crossVectors(Vn,ls),i[0]=ls.x,i[4]=Sc.x,i[8]=Vn.x,i[1]=ls.y,i[5]=Sc.y,i[9]=Vn.y,i[2]=ls.z,i[6]=Sc.z,i[10]=Vn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],f=n[5],u=n[9],d=n[13],p=n[2],_=n[6],x=n[10],m=n[14],S=n[3],M=n[7],y=n[11],v=n[15],b=i[0],g=i[4],w=i[8],R=i[12],A=i[1],T=i[5],P=i[9],I=i[13],N=i[2],F=i[6],G=i[10],z=i[14],J=i[3],k=i[7],q=i[11],ot=i[15];return r[0]=o*b+a*A+l*N+c*J,r[4]=o*g+a*T+l*F+c*k,r[8]=o*w+a*P+l*G+c*q,r[12]=o*R+a*I+l*z+c*ot,r[1]=h*b+f*A+u*N+d*J,r[5]=h*g+f*T+u*F+d*k,r[9]=h*w+f*P+u*G+d*q,r[13]=h*R+f*I+u*z+d*ot,r[2]=p*b+_*A+x*N+m*J,r[6]=p*g+_*T+x*F+m*k,r[10]=p*w+_*P+x*G+m*q,r[14]=p*R+_*I+x*z+m*ot,r[3]=S*b+M*A+y*N+v*J,r[7]=S*g+M*T+y*F+v*k,r[11]=S*w+M*P+y*G+v*q,r[15]=S*R+M*I+y*z+v*ot,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],f=t[6],u=t[10],d=t[14],p=t[3],_=t[7],x=t[11],m=t[15],S=l*d-c*u,M=a*d-c*f,y=a*u-l*f,v=o*d-c*h,b=o*u-l*h,g=o*f-a*h;return e*(_*S-x*M+m*y)-n*(p*S-x*v+m*b)+i*(p*M-_*v+m*g)-r*(p*y-_*b+x*g)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],o=t[5],a=t[9],l=t[2],c=t[6],h=t[10];return e*(o*h-a*c)-n*(r*h-a*l)+i*(r*c-o*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],f=t[9],u=t[10],d=t[11],p=t[12],_=t[13],x=t[14],m=t[15],S=e*a-n*o,M=e*l-i*o,y=e*c-r*o,v=n*l-i*a,b=n*c-r*a,g=i*c-r*l,w=h*_-f*p,R=h*x-u*p,A=h*m-d*p,T=f*x-u*_,P=f*m-d*_,I=u*m-d*x,N=S*I-M*P+y*T+v*A-b*R+g*w;if(N===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let F=1/N;return t[0]=(a*I-l*P+c*T)*F,t[1]=(i*P-n*I-r*T)*F,t[2]=(_*g-x*b+m*v)*F,t[3]=(u*b-f*g-d*v)*F,t[4]=(l*A-o*I-c*R)*F,t[5]=(e*I-i*A+r*R)*F,t[6]=(x*y-p*g-m*M)*F,t[7]=(h*g-u*y+d*M)*F,t[8]=(o*P-a*A+c*w)*F,t[9]=(n*A-e*P-r*w)*F,t[10]=(p*b-_*y+m*S)*F,t[11]=(f*y-h*b-d*S)*F,t[12]=(a*R-o*T-l*w)*F,t[13]=(e*T-n*R+i*w)*F,t[14]=(_*M-p*v-x*S)*F,t[15]=(h*v-f*M+u*S)*F,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,o){return this.set(1,n,r,0,t,1,o,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,f=a+a,u=r*c,d=r*h,p=r*f,_=o*h,x=o*f,m=a*f,S=l*c,M=l*h,y=l*f,v=n.x,b=n.y,g=n.z;return i[0]=(1-(_+m))*v,i[1]=(d+y)*v,i[2]=(p-M)*v,i[3]=0,i[4]=(d-y)*b,i[5]=(1-(u+m))*b,i[6]=(x+S)*b,i[7]=0,i[8]=(p+M)*g,i[9]=(x-S)*g,i[10]=(1-(u+_))*g,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let o=br.set(i[0],i[1],i[2]).length(),a=br.set(i[4],i[5],i[6]).length(),l=br.set(i[8],i[9],i[10]).length();r<0&&(o=-o),li.copy(this);let c=1/o,h=1/a,f=1/l;return li.elements[0]*=c,li.elements[1]*=c,li.elements[2]*=c,li.elements[4]*=h,li.elements[5]*=h,li.elements[6]*=h,li.elements[8]*=f,li.elements[9]*=f,li.elements[10]*=f,e.setFromRotationMatrix(li),n.x=o,n.y=a,n.z=l,this}makePerspective(t,e,n,i,r,o,a=Bn,l=!1){let c=this.elements,h=2*r/(e-t),f=2*r/(n-i),u=(e+t)/(e-t),d=(n+i)/(n-i),p,_;if(l)p=r/(o-r),_=o*r/(o-r);else if(a===Bn)p=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===gs)p=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=f,c[9]=d,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,i,r,o,a=Bn,l=!1){let c=this.elements,h=2/(e-t),f=2/(n-i),u=-(e+t)/(e-t),d=-(n+i)/(n-i),p,_;if(l)p=1/(o-r),_=o/(o-r);else if(a===Bn)p=-2/(o-r),_=-(o+r)/(o-r);else if(a===gs)p=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=u,c[1]=0,c[5]=f,c[9]=0,c[13]=d,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}};bu.prototype.isMatrix4=!0;var jt=bu,br=new D,li=new jt,Jx=new D(0,0,0),$x=new D(1,1,1),ls=new D,Sc=new D,Vn=new D,Wp=new jt,Xp=new un,Kn=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],f=i[2],u=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(Yt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Yt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(Yt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Yt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(u,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Yt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Yt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:Mt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Wp.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Wp,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Xp.setFromEuler(this),this.setFromQuaternion(Xp,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Kn.DEFAULT_ORDER="XYZ";var js=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Kx=0,qp=new D,wr=new un,Hi=new jt,bc=new D,Yo=new D,jx=new D,Qx=new un,Yp=new D(1,0,0),Zp=new D(0,1,0),Jp=new D(0,0,1),$p={type:"added"},t_={type:"removed"},Tr={type:"childadded",child:null},pd={type:"childremoved",child:null},md=!0,gd=!0,we=class s extends zn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Kx++}),this.uuid=ni(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new D,e=new Kn,n=new un,i=new D(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new jt},normalMatrix:{value:new Qt}}),this.matrix=new jt,this.matrixWorld=new jt,this.matrixAutoUpdate=md,this.matrixWorldAutoUpdate=gd,this.matrixWorldNeedsUpdate=!1,this.layers=new js,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return wr.setFromAxisAngle(t,e),this.quaternion.multiply(wr),this}rotateOnWorldAxis(t,e){return wr.setFromAxisAngle(t,e),this.quaternion.premultiply(wr),this}rotateX(t){return this.rotateOnAxis(Yp,t)}rotateY(t){return this.rotateOnAxis(Zp,t)}rotateZ(t){return this.rotateOnAxis(Jp,t)}translateOnAxis(t,e){return qp.copy(t).applyQuaternion(this.quaternion),this.position.add(qp.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Yp,t)}translateY(t){return this.translateOnAxis(Zp,t)}translateZ(t){return this.translateOnAxis(Jp,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Hi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?bc.copy(t):bc.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),Yo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Hi.lookAt(Yo,bc,this.up):Hi.lookAt(bc,Yo,this.up),this.quaternion.setFromRotationMatrix(Hi),i&&(Hi.extractRotation(i.matrixWorld),wr.setFromRotationMatrix(Hi),this.quaternion.premultiply(wr.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ot("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent($p),Tr.child=t,this.dispatchEvent(Tr),Tr.child=null):Ot("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(t_),pd.child=t,this.dispatchEvent(pd),pd.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Hi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Hi.multiply(t.parent.matrixWorld)),t.applyMatrix4(Hi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent($p),Tr.child=t,this.dispatchEvent(Tr),Tr.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Yo,t,jx),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Yo,Qx,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,i.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(i.count=this.count),this.isInstancedMesh&&(i.type="InstancedMesh",i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(i.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let f=l[c];r(t.shapes,f)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(r(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),f=o(t.shapes),u=o(t.skeletons),d=o(t.animations),p=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),u.length>0&&(n.skeletons=u),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return pn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),md}static set DEFAULT_MATRIX_AUTO_UPDATE(t){pn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),md=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return pn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),gd}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){pn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),gd=t}};we.DEFAULT_UP=new D(0,1,0);var fi=class extends we{constructor(){super(),this.isGroup=!0,this.type="Group"}},e_={type:"move"},Qs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new fi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new fi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new D,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new D),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new fi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new D,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new D,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(let _ of t.hand.values()){let x=e.getJointPose(_,n),m=this._getHandJoint(c,_);x!==null&&(m.matrix.fromArray(x.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=x.radius),m.visible=x!==null}let h=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],u=h.position.distanceTo(f.position),d=.02,p=.005;c.inputState.pinching&&u>d+p?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&u<=d-p&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));a!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(e_)))}return a!==null&&(a.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new fi;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},Q0={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ci={h:0,s:0,l:0},Fs={h:0,s:0,l:0};function xd(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var Ct=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=fn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,pe.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=pe.workingColorSpace){return this.r=t,this.g=e,this.b=n,pe.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=pe.workingColorSpace){if(t=Yf(t,1),e=Yt(e,0,1),n=Yt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=xd(o,r,t+1/3),this.g=xd(o,r,t),this.b=xd(o,r,t-1/3)}return pe.colorSpaceToWorking(this,i),this}setStyle(t,e=fn){function n(r){r!==void 0&&parseFloat(r)<1&&Mt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Mt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);Mt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=fn){let n=Q0[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Mt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=$i(t.r),this.g=$i(t.g),this.b=$i(t.b),this}copyLinearToSRGB(t){return this.r=Wr(t.r),this.g=Wr(t.g),this.b=Wr(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=fn){return pe.workingToColorSpace(Sn.copy(this),t),Math.round(Yt(Sn.r*255,0,255))*65536+Math.round(Yt(Sn.g*255,0,255))*256+Math.round(Yt(Sn.b*255,0,255))}getHexString(t=fn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=pe.workingColorSpace){pe.workingToColorSpace(Sn.copy(this),e);let n=Sn.r,i=Sn.g,r=Sn.b,o=Math.max(n,i,r),a=Math.min(n,i,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let f=o-a;switch(c=h<=.5?f/(o+a):f/(2-o-a),o){case n:l=(i-r)/f+(i<r?6:0);break;case i:l=(r-n)/f+2;break;case r:l=(n-i)/f+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=pe.workingColorSpace){return pe.workingToColorSpace(Sn.copy(this),e),t.r=Sn.r,t.g=Sn.g,t.b=Sn.b,t}getStyle(t=fn){pe.workingToColorSpace(Sn.copy(this),t);let e=Sn.r,n=Sn.g,i=Sn.b;return t!==fn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ci),this.setHSL(ci.h+t,ci.s+e,ci.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ci),t.getHSL(Fs),ci.s===0&&(ci.h=Fs.h),Fs.s===0&&(Fs.h=ci.h);let n=la(ci.h,Fs.h,e),i=la(ci.s,Fs.s,e),r=la(ci.l,Fs.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Sn=new Ct;Ct.NAMES=Q0;var va=class s{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Ct(t),this.density=e}clone(){return new s(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},Ma=class s{constructor(t,e=1,n=1e3){this.isFog=!0,this.name="",this.color=new Ct(t),this.near=e,this.far=n}clone(){return new s(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Sa=class extends we{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Kn,this.environmentIntensity=1,this.environmentRotation=new Kn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},hi=new D,Wi=new D,_d=new D,Xi=new D,Ar=new D,Er=new D,Kp=new D,yd=new D,vd=new D,Md=new D,Sd=new ye,bd=new ye,wd=new ye,_s=class s{constructor(t=new D,e=new D,n=new D){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),hi.subVectors(t,e),i.cross(hi);let r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){hi.subVectors(i,e),Wi.subVectors(n,e),_d.subVectors(t,e);let o=hi.dot(hi),a=hi.dot(Wi),l=hi.dot(_d),c=Wi.dot(Wi),h=Wi.dot(_d),f=o*c-a*a;if(f===0)return r.set(0,0,0),null;let u=1/f,d=(c*l-a*h)*u,p=(o*h-a*l)*u;return r.set(1-d-p,p,d)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,Xi)===null?!1:Xi.x>=0&&Xi.y>=0&&Xi.x+Xi.y<=1}static getInterpolation(t,e,n,i,r,o,a,l){return this.getBarycoord(t,e,n,i,Xi)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Xi.x),l.addScaledVector(o,Xi.y),l.addScaledVector(a,Xi.z),l)}static getInterpolatedAttribute(t,e,n,i,r,o){return Sd.setScalar(0),bd.setScalar(0),wd.setScalar(0),Sd.fromBufferAttribute(t,e),bd.fromBufferAttribute(t,n),wd.fromBufferAttribute(t,i),o.setScalar(0),o.addScaledVector(Sd,r.x),o.addScaledVector(bd,r.y),o.addScaledVector(wd,r.z),o}static isFrontFacing(t,e,n,i){return hi.subVectors(n,e),Wi.subVectors(t,e),hi.cross(Wi).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return hi.subVectors(this.c,this.b),Wi.subVectors(this.a,this.b),hi.cross(Wi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return s.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return s.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return s.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return s.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return s.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,i=this.b,r=this.c,o,a;Ar.subVectors(i,n),Er.subVectors(r,n),yd.subVectors(t,n);let l=Ar.dot(yd),c=Er.dot(yd);if(l<=0&&c<=0)return e.copy(n);vd.subVectors(t,i);let h=Ar.dot(vd),f=Er.dot(vd);if(h>=0&&f<=h)return e.copy(i);let u=l*f-h*c;if(u<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),e.copy(n).addScaledVector(Ar,o);Md.subVectors(t,r);let d=Ar.dot(Md),p=Er.dot(Md);if(p>=0&&d<=p)return e.copy(r);let _=d*c-l*p;if(_<=0&&c>=0&&p<=0)return a=c/(c-p),e.copy(n).addScaledVector(Er,a);let x=h*p-d*f;if(x<=0&&f-h>=0&&d-p>=0)return Kp.subVectors(r,i),a=(f-h)/(f-h+(d-p)),e.copy(i).addScaledVector(Kp,a);let m=1/(x+_+u);return o=_*m,a=u*m,e.copy(n).addScaledVector(Ar,o).addScaledVector(Er,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},on=class{constructor(t=new D(1/0,1/0,1/0),e=new D(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(ui.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(ui.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=ui.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,ui):ui.fromBufferAttribute(r,o),ui.applyMatrix4(t.matrixWorld),this.expandByPoint(ui);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),wc.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),wc.copy(n.boundingBox)),wc.applyMatrix4(t.matrixWorld),this.union(wc)}let i=t.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,ui),ui.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(Zo),Tc.subVectors(this.max,Zo),Rr.subVectors(t.a,Zo),Cr.subVectors(t.b,Zo),Ir.subVectors(t.c,Zo),!Td(n_,Rr,Cr,Ir,Tc)))return!1;cs.subVectors(Cr,Rr),hs.subVectors(Ir,Cr),Os.subVectors(Rr,Ir);let e=[0,-cs.z,cs.y,0,-hs.z,hs.y,0,-Os.z,Os.y,cs.z,0,-cs.x,hs.z,0,-hs.x,Os.z,0,-Os.x,-cs.y,cs.x,0,-hs.y,hs.x,0,-Os.y,Os.x,0];return Td(e,Rr,Cr,Ir,Tc)?(Ac.crossVectors(cs,hs),e=[Ac.x,Ac.y,Ac.z],Td(e,Rr,Cr,Ir,Tc)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,ui).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(ui).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(qi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),qi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),qi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),qi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),qi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),qi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),qi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),qi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(qi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},qi=[new D,new D,new D,new D,new D,new D,new D,new D],ui=new D,wc=new on,Rr=new D,Cr=new D,Ir=new D,cs=new D,hs=new D,Os=new D,Zo=new D,Tc=new D,Ac=new D,Bs=new D,n_=[1,0,0,0,1,0,0,0,1];function Td(s,t,e,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){Bs.fromArray(s,r);let a=i.x*Math.abs(Bs.x)+i.y*Math.abs(Bs.y)+i.z*Math.abs(Bs.z),l=t.dot(Bs),c=e.dot(Bs),h=n.dot(Bs);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}var je=new D,Ec=new et,i_=0,Se=class extends zn{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:i_++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=hc,this.updateRanges=[],this.gpuType=an,this.version=0,this._normalizationScale=t!==void 0?Ju(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Ec.fromBufferAttribute(this,e),Ec.applyMatrix3(t),this.setXY(e,Ec.x,Ec.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)je.fromBufferAttribute(this,e),je.applyMatrix3(t),this.setXYZ(e,je.x,je.y,je.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)je.fromBufferAttribute(this,e),je.applyMatrix4(t),this.setXYZ(e,je.x,je.y,je.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)je.fromBufferAttribute(this,e),je.applyNormalMatrix(t),this.setXYZ(e,je.x,je.y,je.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)je.fromBufferAttribute(this,e),je.transformDirection(t),this.setXYZ(e,je.x,je.y,je.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Zf(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Jf(t,this.array)}},Mh=class extends Se{constructor(t,e,n){super(new Int8Array(t),e,n)}},Sh=class extends Se{constructor(t,e,n){super(new Uint8Array(t),e,n)}},bh=class extends Se{constructor(t,e,n){super(new Uint8ClampedArray(t),e,n)}},wh=class extends Se{constructor(t,e,n){super(new Int16Array(t),e,n)}},tr=class extends Se{constructor(t,e,n){super(new Uint16Array(t),e,n)}},Th=class extends Se{constructor(t,e,n){super(new Int32Array(t),e,n)}},er=class extends Se{constructor(t,e,n){super(new Uint32Array(t),e,n)}},Ah=class extends Se{constructor(t,e,n){typeof Float16Array<"u"?super(new Float16Array(t),e,n):(pn("Float16BufferAttribute: Float16Array is not supported. Falling back to Float32Array."),super(new Float32Array(t),e,n)),this.isFloat16BufferAttribute=!0}},At=class extends Se{constructor(t,e,n){super(new Float32Array(t),e,n)}},s_=new on,Jo=new D,Ad=new D,Qe=class{constructor(t=new D,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):s_.setFromPoints(t).getCenter(n);let i=0;for(let r=0,o=t.length;r<o;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Jo.subVectors(t,this.center);let e=Jo.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Jo,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ad.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Jo.copy(t.center).add(Ad)),this.expandByPoint(Jo.copy(t.center).sub(Ad))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},r_=0,Zn=new jt,Ed=new we,Pr=new D,Hn=new on,$o=new on,Ai=new D,Rc=new D,Cc=new D,$t=class s extends zn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:r_++}),this.uuid=ni(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Ix(t)?er:tr)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Qt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Zn.makeRotationFromQuaternion(t),this.applyMatrix4(Zn),this}rotateX(t){return Zn.makeRotationX(t),this.applyMatrix4(Zn),this}rotateY(t){return Zn.makeRotationY(t),this.applyMatrix4(Zn),this}rotateZ(t){return Zn.makeRotationZ(t),this.applyMatrix4(Zn),this}translate(t,e,n){return Zn.makeTranslation(t,e,n),this.applyMatrix4(Zn),this}scale(t,e,n){return Zn.makeScale(t,e,n),this.applyMatrix4(Zn),this}lookAt(t){return Ed.lookAt(t),Ed.updateMatrix(),this.applyMatrix4(Ed.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Pr).negate(),this.translate(Pr.x,Pr.y,Pr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let o=t[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new At(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Mt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new on);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ot("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new D(-1/0,-1/0,-1/0),new D(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];Hn.setFromBufferAttribute(r),this.morphTargetsRelative?(Rc.addVectors(this.boundingBox.min,Hn.min),Cc.addVectors(this.boundingBox.max,Hn.max),this.boundingBox.expandByPoint(Rc),this.boundingBox.expandByPoint(Cc)):(this.boundingBox.expandByPoint(Hn.min),this.boundingBox.expandByPoint(Hn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ot('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Qe);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ot("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new D,1/0);return}if(t){let n=this.boundingSphere.center;if(Hn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];$o.setFromBufferAttribute(a),this.morphTargetsRelative?(Rc.addVectors(Hn.min,$o.min),Cc.addVectors(Hn.max,$o.max),Hn.expandByPoint(Rc),Hn.expandByPoint(Cc)):(Hn.expandByPoint($o.min),Hn.expandByPoint($o.max))}Hn.getCenter(n);let i=0;for(let r=0,o=t.count;r<o;r++)Ai.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Ai));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Ai.fromBufferAttribute(a,c),l&&(Pr.fromBufferAttribute(t,c),Ai.add(Pr)),i=Math.max(i,n.distanceToSquared(Ai))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&Ot('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ot("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Se(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let R=0;R<n.count;R++)a[R]=new D,l[R]=new D;let h=new D,f=new D,u=new D,d=new et,p=new et,_=new et,x=new D,m=new D;function S(R,A,T){c[R]=c[A]=c[T]=1,h.fromBufferAttribute(n,R),f.fromBufferAttribute(n,A),u.fromBufferAttribute(n,T),d.fromBufferAttribute(r,R),p.fromBufferAttribute(r,A),_.fromBufferAttribute(r,T),f.sub(h),u.sub(h),p.sub(d),_.sub(d);let P=1/(p.x*_.y-_.x*p.y);isFinite(P)&&(x.copy(f).multiplyScalar(_.y).addScaledVector(u,-p.y).multiplyScalar(P),m.copy(u).multiplyScalar(p.x).addScaledVector(f,-_.x).multiplyScalar(P),a[R].add(x),a[A].add(x),a[T].add(x),l[R].add(m),l[A].add(m),l[T].add(m))}let M=this.groups;M.length===0&&(M=[{start:0,count:t.count}]);for(let R=0,A=M.length;R<A;++R){let T=M[R],P=T.start,I=T.count;for(let N=P,F=Math.min(t.count,P+I);N<F;N+=3)S(t.getX(N+0),t.getX(N+1),t.getX(N+2))}let y=new D,v=new D,b=new D,g=new D;function w(R){b.fromBufferAttribute(i,R),g.copy(b);let A=a[R];y.copy(A),y.sub(b.multiplyScalar(b.dot(A))).normalize(),y.lengthSq()===0&&(Math.abs(g.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(g,y).normalize()),v.crossVectors(g,A);let P=v.dot(l[R])<0?-1:1;o.setXYZW(R,y.x,y.y,y.z,P)}for(let R=0,A=n.count;R<A;++R)c[R]&&w(R);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Se(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,d=n.count;u<d;u++)n.setXYZ(u,0,0,0);let i=new D,r=new D,o=new D,a=new D,l=new D,c=new D,h=new D,f=new D;if(t)for(let u=0,d=t.count;u<d;u+=3){let p=t.getX(u+0),_=t.getX(u+1),x=t.getX(u+2);i.fromBufferAttribute(e,p),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,x),h.subVectors(o,r),f.subVectors(i,r),h.cross(f),a.fromBufferAttribute(n,p),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,x),a.add(h),l.add(h),c.add(h),n.setXYZ(p,a.x,a.y,a.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(x,c.x,c.y,c.z)}else for(let u=0,d=e.count;u<d;u+=3)i.fromBufferAttribute(e,u+0),r.fromBufferAttribute(e,u+1),o.fromBufferAttribute(e,u+2),h.subVectors(o,r),f.subVectors(i,r),h.cross(f),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ai.fromBufferAttribute(t,e),Ai.normalize(),t.setXYZ(e,Ai.x,Ai.y,Ai.z)}toNonIndexed(){function t(a,l){let c=a.array,h=a.itemSize,f=a.normalized,u=new c.constructor(l.length*h),d=0,p=0;for(let _=0,x=l.length;_<x;_++){a.isInterleavedBufferAttribute?d=l[_]*a.data.stride+a.offset:d=l[_]*h;for(let m=0;m<h;m++)u[p++]=c[d++]}return new Se(u,h,f)}if(this.index===null)return Mt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let a in i){let l=i[a],c=t(l,n);e.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,f=c.length;h<f;h++){let u=c[h],d=t(u,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let i={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let f=0,u=c.length;f<u;f++){let d=c[f];h.push(d.toJSON(t.data))}h.length>0&&(i[l]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let c in i){let h=i[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],f=r[c];for(let u=0,d=f.length;u<d;u++)h.push(f[u].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let c=0,h=o.length;c<h;c++){let f=o[c];this.addGroup(f.start,f.count,f.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},ys=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=hc,this.updateRanges=[],this.version=0,this.uuid=ni()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,n){t*=this.stride,n*=e.stride;for(let i=0,r=this.stride;i<r;i++)this.array[t+i]=e.array[n+i];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=jp(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=this.array.slice(0).buffer);let n=new this.array.constructor(t.arrayBuffers[e]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=jp(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:e,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function jp(s){return s.buffer._uuid===void 0&&(s.buffer._uuid=ni()),s.byteOffset===0&&s.byteLength===s.buffer.byteLength?s.buffer._uuid:s.buffer._uuid+":"+s.byteOffset+":"+s.byteLength}var In=new D,Ki=class s{constructor(t,e,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=n,this.normalized=i,this._normalizationScale=t!==void 0?Ju(t.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,n=this.data.count;e<n;e++)In.fromBufferAttribute(this,e),In.applyMatrix4(t),this.setXYZ(e,In.x,In.y,In.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)In.fromBufferAttribute(this,e),In.applyNormalMatrix(t),this.setXYZ(e,In.x,In.y,In.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)In.fromBufferAttribute(this,e),In.transformDirection(t),this.setXYZ(e,In.x,In.y,In.z);return this}getComponent(t,e){let n=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.data.array[t*this.data.stride+this.offset+e]=n,this}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=this._denormalize(e)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=this._denormalize(e)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=this._denormalize(e)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=this._denormalize(e)),e}setXY(t,e,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.data.array[t+0]=e,this.data.array[t+1]=n,this}setXYZ(t,e,n,i){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=i,this.data.array[t+3]=r,this}clone(t){if(t===void 0){Kr("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[i+r])}return new Se(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new s(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){Kr("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[i+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Zf(t,this.data.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Jf(t,this.data.array)}},Rd=new D,o_=new D,a_=new Qt,Jn=class{constructor(t=new D(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=Rd.subVectors(n,e).cross(o_.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(Rd),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let o=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:e.copy(t.start).addScaledVector(i,o)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||a_.getNormalMatrix(t),i=this.coplanarPoint(Rd).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},l_=0,tn=class extends zn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:l_++}),this.uuid=ni(),this.name="",this.type="Material",this.blending=mr,this.side=es,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Ru,this.blendDst=Cu,this.blendEquation=Rs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ct(0,0,0),this.blendAlpha=0,this.depthFunc=Zs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=kf,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=aa,this.stencilZFail=aa,this.stencilZPass=aa,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Mt(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Mt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(e){let r=i(t.textures),o=i(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Ct().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Jn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new et().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new et().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Qr=class extends tn{constructor(t){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Ct(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Lr,Ko=new D,Dr=new D,Nr=new D,Ur=new et,jo=new et,tg=new jt,Ic=new D,Qo=new D,Pc=new D,Qp=new et,Cd=new et,tm=new et,ba=class extends we{constructor(t=new Qr){if(super(),this.isSprite=!0,this.type="Sprite",Lr===void 0){Lr=new $t;let e=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new ys(e,5);Lr.setIndex([0,1,2,0,2,3]),Lr.setAttribute("position",new Ki(n,3,0,!1)),Lr.setAttribute("uv",new Ki(n,2,3,!1))}this.geometry=Lr,this.material=t,this.center=new et(.5,.5),this.count=1}intersectsFrustum(t){return t.intersectsSprite(this)}raycast(t,e){t.camera===null&&Ot('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Dr.setFromMatrixScale(this.matrixWorld),tg.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),Nr.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Dr.multiplyScalar(-Nr.z);let n=this.material.rotation,i,r;n!==0&&(r=Math.cos(n),i=Math.sin(n));let o=this.center;Lc(Ic.set(-.5,-.5,0),Nr,o,Dr,i,r),Lc(Qo.set(.5,-.5,0),Nr,o,Dr,i,r),Lc(Pc.set(.5,.5,0),Nr,o,Dr,i,r),Qp.set(0,0),Cd.set(1,0),tm.set(1,1);let a=t.ray.intersectTriangle(Ic,Qo,Pc,!1,Ko);if(a===null&&(Lc(Qo.set(-.5,.5,0),Nr,o,Dr,i,r),Cd.set(0,1),a=t.ray.intersectTriangle(Ic,Pc,Qo,!1,Ko),a===null))return;let l=t.ray.origin.distanceTo(Ko);l<t.near||l>t.far||e.push({distance:l,point:Ko.clone(),uv:_s.getInterpolation(Ko,Ic,Qo,Pc,Qp,Cd,tm,new et),face:null,object:this})}copy(t,e){return super.copy(t,e),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this.count=t.count,this}toJSON(t){let e=super.toJSON(t);return e.object.center=this.center.toArray(),e.object.count=this.count,e}};function Lc(s,t,e,n,i,r){Ur.subVectors(s,e).addScalar(.5).multiply(n),i!==void 0?(jo.x=r*Ur.x-i*Ur.y,jo.y=i*Ur.x+r*Ur.y):jo.copy(Ur),s.copy(t),s.x+=jo.x,s.y+=jo.y,s.applyMatrix4(tg)}var Dc=new D,em=new D,wa=class extends we{constructor(){super(),this.isLOD=!0,this._currentLevel=0,this._transitionProgress=0,this.type="LOD",Object.defineProperties(this,{levels:{enumerable:!0,value:[]}}),this.autoUpdate=!0,this.transition=!1}copy(t){super.copy(t,!1);let e=t.levels;for(let n=0,i=e.length;n<i;n++){let r=e[n];this.addLevel(r.object.clone(),r.distance,r.hysteresis)}return this.autoUpdate=t.autoUpdate,this.transition=t.transition,this}addLevel(t,e=0,n=0){e=Math.abs(e);let i=this.levels,r;for(r=0;r<i.length&&!(e<i[r].distance);r++);return i.splice(r,0,{distance:e,hysteresis:n,object:t}),this.add(t),this}removeLevel(t){let e=this.levels;for(let n=0;n<e.length;n++)if(e[n].distance===t){let i=e.splice(n,1);return this.remove(i[0].object),!0}return!1}getCurrentLevel(){return this._currentLevel}getTransitionProgress(){return this._transitionProgress}getObjectForDistance(t){let e=this.levels;if(e.length>0){let n,i;for(n=1,i=e.length;n<i;n++){let r=e[n].distance;if(e[n].object.visible&&this.transition===!1&&(r-=r*e[n].hysteresis),t<r)break}return e[n-1].object}return null}raycast(t,e){if(this.levels.length>0){Dc.setFromMatrixPosition(this.matrixWorld);let i=t.ray.origin.distanceTo(Dc);this.getObjectForDistance(i).raycast(t,e)}}update(t){let e=this.levels;if(e.length>1){Dc.setFromMatrixPosition(t.matrixWorld),em.setFromMatrixPosition(this.matrixWorld);let n=Dc.distanceTo(em)/t.zoom;e[0].object.visible=!0;let i,r;for(i=1,r=e.length;i<r;i++){let o=e[i].distance;if(e[i].object.visible&&this.transition===!1&&(o-=o*e[i].hysteresis),n>=o)e[i-1].object.visible=!1,e[i].object.visible=!0;else break}if(this._currentLevel=i-1,this._transitionProgress=0,this.transition===!0&&i<r&&e[i].hysteresis>0){let o=e[i].distance,a=o*(1-Math.min(e[i].hysteresis,1));n>a&&(e[i].object.visible=!0,this._transitionProgress=(n-a)/(o-a),i++)}for(;i<r;i++)e[i].object.visible=!1}}toJSON(t){let e=super.toJSON(t);e.object.autoUpdate=this.autoUpdate,e.object.transition=this.transition,e.object.levels=[];let n=this.levels;for(let i=0,r=n.length;i<r;i++){let o=n[i];e.object.levels.push({object:o.object.uuid,distance:o.distance,hysteresis:o.hysteresis})}return e}},Yi=new D,Id=new D,Nc=new D,Uc=new D,ji=class{constructor(t=new D,e=new D(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Yi)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Yi.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Yi.copy(this.origin).addScaledVector(this.direction,e),Yi.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Id.copy(t).add(e).multiplyScalar(.5),Nc.copy(e).sub(t).normalize(),Uc.copy(this.origin).sub(Id);let r=t.distanceTo(e)*.5,o=-this.direction.dot(Nc),a=Uc.dot(this.direction),l=-Uc.dot(Nc),c=Uc.lengthSq(),h=Math.abs(1-o*o),f,u,d,p;if(h>0)if(f=o*l-a,u=o*a-l,p=r*h,f>=0)if(u>=-p)if(u<=p){let _=1/h;f*=_,u*=_,d=f*(f+o*u+2*a)+u*(o*f+u+2*l)+c}else u=r,f=Math.max(0,-(o*u+a)),d=-f*f+u*(u+2*l)+c;else u=-r,f=Math.max(0,-(o*u+a)),d=-f*f+u*(u+2*l)+c;else u<=-p?(f=Math.max(0,-(-o*r+a)),u=f>0?-r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c):u<=p?(f=0,u=Math.min(Math.max(-r,-l),r),d=u*(u+2*l)+c):(f=Math.max(0,-(o*r+a)),u=f>0?r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c);else u=o>0?-r:r,f=Math.max(0,-(o*u+a)),d=-f*f+u*(u+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,f),i&&i.copy(Id).addScaledVector(Nc,u),d}intersectSphere(t,e){if(t.radius<0)return null;Yi.subVectors(t.center,this.origin);let n=Yi.dot(this.direction),i=Yi.dot(Yi)-n*n,r=t.radius*t.radius;if(i>r)return null;let o=Math.sqrt(r-i),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,u=this.origin;return c>=0?(n=(t.min.x-u.x)*c,i=(t.max.x-u.x)*c):(n=(t.max.x-u.x)*c,i=(t.min.x-u.x)*c),h>=0?(r=(t.min.y-u.y)*h,o=(t.max.y-u.y)*h):(r=(t.max.y-u.y)*h,o=(t.min.y-u.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),f>=0?(a=(t.min.z-u.z)*f,l=(t.max.z-u.z)*f):(a=(t.max.z-u.z)*f,l=(t.min.z-u.z)*f),n>l||a>i)||((a>n||n!==n)&&(n=a),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,Yi)!==null}intersectTriangle(t,e,n,i,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,f=t.x-o.x,u=t.y-o.y,d=t.z-o.z,p=e.x-o.x,_=e.y-o.y,x=e.z-o.z,m=n.x-o.x,S=n.y-o.y,M=n.z-o.z,y=Math.abs(l),v=Math.abs(c),b=Math.abs(h),g,w,R,A,T,P,I,N,F,G,z,J;if(y>=v&&y>=b?(R=l,P=f,F=p,J=m,l>=0?(g=c,w=h,A=u,T=d,I=_,N=x,G=S,z=M):(g=h,w=c,A=d,T=u,I=x,N=_,G=M,z=S)):v>=b?(R=c,P=u,F=_,J=S,c>=0?(g=h,w=l,A=d,T=f,I=x,N=p,G=M,z=m):(g=l,w=h,A=f,T=d,I=p,N=x,G=m,z=M)):(R=h,P=d,F=x,J=M,h>=0?(g=l,w=c,A=f,T=u,I=p,N=_,G=m,z=S):(g=c,w=l,A=u,T=f,I=_,N=p,G=S,z=m)),R===0)return null;let k=g/R,q=w/R,ot=1/R,pt=A-k*P,Vt=T-q*P,Y=I-k*F,ut=N-q*F,It=G-k*J,Gt=z-q*J,yt=It*ut-Gt*Y,Wt=pt*Gt-Vt*It,Be=Y*Vt-ut*pt;if(i){if(yt<0||Wt<0||Be<0)return null}else if((yt<0||Wt<0||Be<0)&&(yt>0||Wt>0||Be>0))return null;let Xt=yt+Wt+Be;if(Xt===0)return null;let ae=ot*(yt*P+Wt*F+Be*J);return(Xt>0?ae<0:ae>0)?null:this.at(ae/Xt,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Ii=class extends tn{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ct(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.combine=Co,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},nm=new jt,zs=new ji,Fc=new Qe,im=new D,Oc=new D,Bc=new D,zc=new D,sm=new D,rm=new D,om=new D,kc=new et,Gc=new et,Vc=new et,Pd=new ye,Hc=new ye,am=new D,Wc=new D,We=class extends we{constructor(t=new $t,e=new Ii){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this.count=t.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){return this.getVertexAttribute("position",t,e)}getVertexAttribute(t,e,n){let i=this.geometry,r=i.attributes[t],o=i.morphAttributes[t],a=i.morphTargetsRelative;n.fromBufferAttribute(r,e);let l=this.morphTargetInfluences;if(o&&l){Hc.setScalar(0);for(let c=0,h=o.length;c<h;c++){let f=l[c];f!==0&&(Pd.fromBufferAttribute(o[c],e),a?Hc.addScaledVector(Pd,f):Hc.addScaledVector(Pd.sub(n),f))}n.add(Hc)}return n}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Fc.copy(n.boundingSphere),Fc.applyMatrix4(r),zs.copy(t.ray).recast(t.near),!(Fc.containsPoint(zs.origin)===!1&&(zs.intersectSphere(Fc,im)===null||zs.origin.distanceToSquared(im)>(t.far-t.near)**2))&&(nm.copy(r).invert(),zs.copy(t.ray).applyMatrix4(nm),!(n.boundingBox!==null&&zs.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,zs)))}_computeIntersections(t,e,n){let i,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,u=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let p=0,_=u.length;p<_;p++){let x=u[p],m=o[x.materialIndex],S=Math.max(x.start,d.start),M=Math.min(a.count,Math.min(x.start+x.count,d.start+d.count));for(let y=S,v=M;y<v;y+=3){let b=a.getX(y),g=a.getX(y+1),w=a.getX(y+2);i=Xc(this,m,t,n,c,h,f,b,g,w),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=x.materialIndex,e.push(i))}}else{let p=Math.max(0,d.start),_=Math.min(a.count,d.start+d.count);for(let x=p,m=_;x<m;x+=3){let S=a.getX(x),M=a.getX(x+1),y=a.getX(x+2);i=Xc(this,o,t,n,c,h,f,S,M,y),i&&(i.faceIndex=Math.floor(x/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(o))for(let p=0,_=u.length;p<_;p++){let x=u[p],m=o[x.materialIndex],S=Math.max(x.start,d.start),M=Math.min(l.count,Math.min(x.start+x.count,d.start+d.count));for(let y=S,v=M;y<v;y+=3){let b=y,g=y+1,w=y+2;i=Xc(this,m,t,n,c,h,f,b,g,w),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=x.materialIndex,e.push(i))}}else{let p=Math.max(0,d.start),_=Math.min(l.count,d.start+d.count);for(let x=p,m=_;x<m;x+=3){let S=x,M=x+1,y=x+2;i=Xc(this,o,t,n,c,h,f,S,M,y),i&&(i.faceIndex=Math.floor(x/3),e.push(i))}}}};function c_(s,t,e,n,i,r,o,a){let l;if(t.side===Tn?l=n.intersectTriangle(o,r,i,!0,a):l=n.intersectTriangle(i,r,o,t.side===es,a),l===null)return null;Wc.copy(a),Wc.applyMatrix4(s.matrixWorld);let c=e.ray.origin.distanceTo(Wc);return c<e.near||c>e.far?null:{distance:c,point:Wc.clone(),object:s}}function Xc(s,t,e,n,i,r,o,a,l,c){s.getVertexAttribute("position",a,Oc),s.getVertexAttribute("position",l,Bc),s.getVertexAttribute("position",c,zc);let h=c_(s,t,e,n,Oc,Bc,zc,am);if(h){let f=new D;_s.getBarycoord(am,Oc,Bc,zc,f),i&&(s.getVertexAttribute("uv",a,kc),s.getVertexAttribute("uv",l,Gc),s.getVertexAttribute("uv",c,Vc),h.uv=new et().addScaledVector(kc,f.x).addScaledVector(Gc,f.y).addScaledVector(Vc,f.z)),r&&(s.getVertexAttribute("uv1",a,kc),s.getVertexAttribute("uv1",l,Gc),s.getVertexAttribute("uv1",c,Vc),h.uv1=new et().addScaledVector(kc,f.x).addScaledVector(Gc,f.y).addScaledVector(Vc,f.z)),o&&(s.getVertexAttribute("normal",a,sm),s.getVertexAttribute("normal",l,rm),s.getVertexAttribute("normal",c,om),h.normal=new D().addScaledVector(sm,f.x).addScaledVector(rm,f.y).addScaledVector(om,f.z),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let u={a,b:l,c,normal:new D,materialIndex:0};_s.getNormal(Oc,Bc,zc,u.normal),h.face=u,h.barycoord=f}return h}var ta=new ye,lm=new ye,cm=new ye,hm=new ye,ea=new ye,qc=new D,Ld=new Qe,um=new jt,Dd=new ji,Ta=class extends We{constructor(t,e){super(t,e),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=gh,this.bindMatrix=new jt,this.bindMatrixInverse=new jt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let t=this.geometry;this.boundingBox===null&&(this.boundingBox=new on),this.boundingBox.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,qc),this.boundingBox.expandByPoint(qc)}computeBoundingSphere(){let t=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new Qe),this.boundingSphere.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,qc),this.boundingSphere.expandByPoint(qc)}copy(t,e){return super.copy(t,e),this.bindMode=t.bindMode,this.bindMatrix.copy(t.bindMatrix),this.bindMatrixInverse.copy(t.bindMatrixInverse),this.skeleton=t.skeleton,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}raycast(t,e){let n=this.material,i=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ld.copy(this.boundingSphere),Ld.applyMatrix4(i),t.ray.intersectsSphere(Ld)!==!1&&(um.copy(i).invert(),Dd.copy(t.ray).applyMatrix4(um),!(this.boundingBox!==null&&Dd.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(t,e,Dd)))}getVertexAttribute(t,e,n){return super.getVertexAttribute(t,e,n),t==="position"?this.applyBoneTransform(e,n):(t==="normal"||t==="tangent")&&(ea.set(n.x,n.y,n.z,0),this.applyBoneTransform(e,ea),n.x=ea.x,n.y=ea.y,n.z=ea.z),n}bind(t,e){this.skeleton=t,e===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),e=this.matrixWorld),this.bindMatrix.copy(e),this.bindMatrixInverse.copy(e).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let t=new ye,e=this.geometry.attributes.skinWeight;for(let n=0,i=e.count;n<i;n++){t.fromBufferAttribute(e,n);let r=1/t.manhattanLength();r!==1/0?t.multiplyScalar(r):t.set(1,0,0,0),e.setXYZW(n,t.x,t.y,t.z,t.w)}}updateMatrixWorld(t){super.updateMatrixWorld(t),this.bindMode===gh?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Pf?this.bindMatrixInverse.copy(this.bindMatrix).invert():Mt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(t,e){let n=this.skeleton,i=this.geometry;lm.fromBufferAttribute(i.attributes.skinIndex,t),cm.fromBufferAttribute(i.attributes.skinWeight,t),e.isVector4?(ta.copy(e),e.set(0,0,0,0)):(ta.set(e.x,e.y,e.z,1),e.set(0,0,0)),ta.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=cm.getComponent(r);if(o!==0){let a=lm.getComponent(r);hm.copy(ta).applyMatrix4(n.boneInverses[a]).applyMatrix4(n.bones[a].matrixWorld),e.addScaledVector(hm,o)}}return e.isVector4&&(e.w=ta.w),e.applyMatrix4(this.bindMatrixInverse)}},to=class extends we{constructor(){super(),this.isBone=!0,this.type="Bone"}},Ln=class extends Ze{constructor(t=null,e=1,n=1,i,r,o,a,l,c=De,h=De,f,u){super(null,o,a,l,c,h,i,r,f,u),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},dm=new jt,h_=new jt,Aa=class s{constructor(t=[],e=[]){this.uuid=ni(),this.bones=t.slice(0),this.boneInverses=e,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let t=this.bones,e=this.boneInverses;if(this.boneMatrices=new Float32Array(t.length*16),e.length===0)this.calculateInverses();else if(t.length!==e.length){Mt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,i=this.bones.length;n<i;n++)this.boneInverses.push(new jt)}}calculateInverses(){this.boneInverses.length=0;for(let t=0,e=this.bones.length;t<e;t++){let n=new jt;this.bones[t]&&n.copy(this.bones[t].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&n.matrixWorld.copy(this.boneInverses[t]).invert()}for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let t=this.bones,e=this.boneInverses,n=this.boneMatrices,i=this.boneTexture;for(let r=0,o=t.length;r<o;r++){let a=t[r]?t[r].matrixWorld:h_;dm.multiplyMatrices(a,e[r]),dm.toArray(n,r*16)}i!==null&&(i.needsUpdate=!0)}clone(){return new s(this.bones,this.boneInverses)}computeBoneTexture(){let t=Math.sqrt(this.bones.length*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);let e=new Float32Array(t*t*4);e.set(this.boneMatrices);let n=new Ln(e,t,t,Dn,an);return n.needsUpdate=!0,this.boneMatrices=e,this.boneTexture=n,this}getBoneByName(t){for(let e=0,n=this.bones.length;e<n;e++){let i=this.bones[e];if(i.name===t)return i}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(t,e){this.uuid=t.uuid;for(let n=0,i=t.bones.length;n<i;n++){let r=t.bones[n],o=e[r];o===void 0&&(Mt("Skeleton: No bone found with UUID:",r),o=new to),this.bones.push(o),this.boneInverses.push(new jt().fromArray(t.boneInverses[n]))}return this.init(),this}toJSON(){let t={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};t.uuid=this.uuid;let e=this.bones,n=this.boneInverses;for(let i=0,r=e.length;i<r;i++){let o=e[i];t.bones.push(o.uuid);let a=n[i];t.boneInverses.push(a.toArray())}return t}},Pi=class extends Se{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},Fr=new jt,fm=new jt,Yc=[],pm=new on,u_=new jt,na=new We,ia=new Qe,nr=class extends We{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new Pi(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,u_)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new on),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Fr),pm.copy(t.boundingBox).applyMatrix4(Fr),this.boundingBox.union(pm)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Qe),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Fr),ia.copy(t.boundingSphere).applyMatrix4(Fr),this.boundingSphere.union(ia)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),this.morphTexture=t.morphTexture!==null?t.morphTexture.clone():null,this.instanceColor=t.instanceColor!==null?t.instanceColor.clone():null,this.count=t.count,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}getColorAt(t,e){return this.instanceColor===null?e.setRGB(1,1,1):e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){return e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,o=t*r+1;for(let a=0;a<n.length;a++)n[a]=i[o+a]}raycast(t,e){let n=this.matrixWorld,i=this.count;if(na.geometry=this.geometry,na.material=this.material,na.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ia.copy(this.boundingSphere),ia.applyMatrix4(n),t.ray.intersectsSphere(ia)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,Fr),fm.multiplyMatrices(n,Fr),na.matrixWorld=fm,na.raycast(t,Yc);for(let o=0,a=Yc.length;o<a;o++){let l=Yc[o];l.instanceId=r,l.object=this,e.push(l)}Yc.length=0}}setColorAt(t,e){return this.instanceColor===null&&(this.instanceColor=new Pi(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3),this}setMatrixAt(t,e){return e.toArray(this.instanceMatrix.array,t*16),this}setMorphAt(t,e){let n=e.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Ln(new Float32Array(i*this.count),i,this.count,Il,an));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=i*t;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},ks=new Qe,d_=new et(.5,.5),Zc=new D,Li=class{constructor(t=new Jn,e=new Jn,n=new Jn,i=new Jn,r=new Jn,o=new Jn){this.planes=[t,e,n,i,r,o]}set(t,e,n,i,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Bn,n=!1){let i=this.planes,r=t.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],f=r[5],u=r[6],d=r[7],p=r[8],_=r[9],x=r[10],m=r[11],S=r[12],M=r[13],y=r[14],v=r[15];if(i[0].setComponents(c-o,d-h,m-p,v-S).normalize(),i[1].setComponents(c+o,d+h,m+p,v+S).normalize(),i[2].setComponents(c+a,d+f,m+_,v+M).normalize(),i[3].setComponents(c-a,d-f,m-_,v-M).normalize(),n)i[4].setComponents(l,u,x,y).normalize(),i[5].setComponents(c-l,d-u,m-x,v-y).normalize();else if(i[4].setComponents(c-l,d-u,m-x,v-y).normalize(),e===Bn)i[5].setComponents(c+l,d+u,m+x,v+y).normalize();else if(e===gs)i[5].setComponents(l,u,x,y).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),ks.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),ks.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(ks)}intersectsSprite(t){ks.center.set(0,0,0);let e=d_.distanceTo(t.center);return ks.radius=.7071067811865476+e,ks.applyMatrix4(t.matrixWorld),this.intersectsSphere(ks)}intersectsSphere(t){let e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let i=e[n];if(Zc.x=i.normal.x>0?t.max.x:t.min.x,Zc.y=i.normal.y>0?t.max.y:t.min.y,Zc.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(Zc)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},mm=new jt,eo=class s{constructor(){this.coordinateSystem=Bn,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let i=0;i<e.length;i++){let r=e[i];mm.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[i]===void 0&&(n[i]=new Li),n[i].setFromProjectionMatrix(mm,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let i=0;i<t._count;i++)e[i]===void 0&&(e[i]=new Li),e[i].copy(n[i]);return this._count=t._count,this}clone(){return new s().copy(this)}};function f_(s,t){return s-t}function p_(s,t){return s.z-t.z}function m_(s,t){return t.z-s.z}var Zd=class{constructor(){this.index=0,this.pool=[],this.list=[]}push(t,e,n,i){let r=this.pool,o=this.list;this.index>=r.length&&r.push({start:-1,count:-1,z:-1,index:-1});let a=r[this.index];o.push(a),this.index++,a.start=t,a.count=e,a.z=n,a.index=i}reset(){this.list.length=0,this.index=0}},On=new jt,g_=new Ct(1,1,1),x_=new Li,__=new eo,Jc=new on,Ei=new Qe,Nd=new D,gm=new D,xm=new D,y_=new D,Ud=new Zd,bn=new We,$c=[];function v_(s,t,e=0){let n=t.itemSize;if(s.isInterleavedBufferAttribute||s.array.constructor!==t.array.constructor){let i=s.count;for(let r=0;r<i;r++)for(let o=0;o<n;o++)t.setComponent(r+e,o,s.getComponent(r,o))}else t.array.set(s.array,e*n);t.needsUpdate=!0}function Ri(s,t){if(s.constructor!==t.constructor){let e=Math.min(s.length,t.length);for(let n=0;n<e;n++)t[n]=s[n]}else{let e=Math.min(s.length,t.length);t.set(new s.constructor(s.buffer,0,e))}}var Ea=class extends We{constructor(t,e,n=e*2,i){super(new $t,i),this.isBatchedMesh=!0,this.perObjectFrustumCulled=!0,this.sortObjects=!0,this.boundingBox=null,this.boundingSphere=null,this.customSort=null,this._instanceInfo=[],this._geometryInfo=[],this._availableInstanceIds=[],this._availableGeometryIds=[],this._nextIndexStart=0,this._nextVertexStart=0,this._geometryCount=0,this._visibilityChanged=!0,this._geometryInitialized=!1,this._maxInstanceCount=t,this._maxVertexCount=e,this._maxIndexCount=n,this._multiDrawCounts=new Int32Array(t),this._multiDrawStarts=new Int32Array(t),this._multiDrawCount=0,this._multiDrawBytesPerElement=1,this._mergedDrawCounts=new Int32Array(t),this._mergedDrawStarts=new Int32Array(t),this._mergedDrawInstanceCounts=new Int32Array(t),this._mergedDrawCount=0,this._matricesTexture=null,this._colorsTexture=null,this._indirectTexture=this._createIndirectTexture(),this._indirectTextures=[],this._previousMatricesTexture=null,this._initMatricesTexture()}get maxInstanceCount(){return this._maxInstanceCount}get instanceCount(){return this._instanceInfo.length-this._availableInstanceIds.length}get unusedVertexCount(){return this._maxVertexCount-this._nextVertexStart}get unusedIndexCount(){return this._maxIndexCount-this._nextIndexStart}_getIndirectTexture(t){if(t===0)return this._indirectTexture;let e=this._indirectTextures,n=e[t-1];return n===void 0&&(n=this._createIndirectTexture(),e[t-1]=n),n}_createIndirectTexture(){let t=Math.sqrt(this._maxInstanceCount);t=Math.ceil(t);let e=new Uint32Array(t*t);return new Ln(e,t,t,Po,qn)}_initMatricesTexture(){let t=Math.sqrt(this._maxInstanceCount*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);let e=new Float32Array(t*t*4),n=new Ln(e,t,t,Dn,an);this._matricesTexture=n}_initColorsTexture(){let t=Math.sqrt(this._maxInstanceCount);t=Math.ceil(t);let e=new Float32Array(t*t*4).fill(1),n=new Ln(e,t,t,Dn,an);n.colorSpace=pe.workingColorSpace,this._colorsTexture=n}_initializeGeometry(t){let e=this.geometry,n=this._maxVertexCount,i=this._maxIndexCount;if(this._geometryInitialized===!1){for(let r in t.attributes){let o=t.getAttribute(r),{array:a,itemSize:l,normalized:c}=o,h=new a.constructor(n*l),f=new Se(h,l,c);e.setAttribute(r,f)}if(t.getIndex()!==null){let r=n>65535?new Uint32Array(i):new Uint16Array(i);e.setIndex(new Se(r,1))}this._geometryInitialized=!0}}_validateGeometry(t){let e=this.geometry;if(!!t.getIndex()!=!!e.getIndex())throw new Error('THREE.BatchedMesh: All geometries must consistently have "index".');for(let n in e.attributes){if(!t.hasAttribute(n))throw new Error(`THREE.BatchedMesh: Added geometry missing "${n}". All geometries must have consistent attributes.`);let i=t.getAttribute(n),r=e.getAttribute(n);if(i.itemSize!==r.itemSize||i.normalized!==r.normalized)throw new Error(`THREE.BatchedMesh: Added geometry attribute "${n}" has an inconsistent itemSize or normalized value.`)}}validateInstanceId(t){let e=this._instanceInfo;if(t<0||t>=e.length||e[t].active===!1)throw new Error(`THREE.BatchedMesh: Invalid instanceId ${t}. Instance is either out of range or has been deleted.`)}validateGeometryId(t){let e=this._geometryInfo;if(t<0||t>=e.length||e[t].active===!1)throw new Error(`THREE.BatchedMesh: Invalid geometryId ${t}. Geometry is either out of range or has been deleted.`)}setCustomSort(t){return this.customSort=t,this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new on);let t=this.boundingBox,e=this._instanceInfo;t.makeEmpty();for(let n=0,i=e.length;n<i;n++){if(e[n].active===!1)continue;let r=e[n].geometryIndex;this.getMatrixAt(n,On),this.getBoundingBoxAt(r,Jc).applyMatrix4(On),t.union(Jc)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Qe);let t=this.boundingSphere,e=this._instanceInfo;t.makeEmpty();for(let n=0,i=e.length;n<i;n++){if(e[n].active===!1)continue;let r=e[n].geometryIndex;this.getMatrixAt(n,On),this.getBoundingSphereAt(r,Ei).applyMatrix4(On),t.union(Ei)}}addInstance(t){if(this._instanceInfo.length>=this.maxInstanceCount&&this._availableInstanceIds.length===0)throw new Error("THREE.BatchedMesh: Maximum item count reached.");let n={visible:!0,active:!0,geometryIndex:t},i=null;this._availableInstanceIds.length>0?(i=Bp(this._availableInstanceIds),this._instanceInfo[i]=n):(i=this._instanceInfo.length,this._instanceInfo.push(n));let r=this._matricesTexture;On.identity().toArray(r.image.data,i*16),r.needsUpdate=!0;let o=this._colorsTexture;return o&&(g_.toArray(o.image.data,i*4),o.needsUpdate=!0),this._visibilityChanged=!0,i}addGeometry(t,e=-1,n=-1){this._initializeGeometry(t),this._validateGeometry(t);let i={vertexStart:-1,vertexCount:-1,reservedVertexCount:-1,indexStart:-1,indexCount:-1,reservedIndexCount:-1,start:-1,count:-1,boundingBox:null,boundingSphere:null,active:!0},r=this._geometryInfo;i.vertexStart=this._nextVertexStart,i.reservedVertexCount=e===-1?t.getAttribute("position").count:e;let o=t.getIndex();if(o!==null&&(i.indexStart=this._nextIndexStart,i.reservedIndexCount=n===-1?o.count:n),i.indexStart!==-1&&i.indexStart+i.reservedIndexCount>this._maxIndexCount||i.vertexStart+i.reservedVertexCount>this._maxVertexCount)throw new Error("THREE.BatchedMesh: Reserved space request exceeds the maximum buffer size.");let l;return this._availableGeometryIds.length>0?(l=Bp(this._availableGeometryIds),r[l]=i):(l=this._geometryCount,this._geometryCount++,r.push(i)),this.setGeometryAt(l,t),this._nextIndexStart=i.indexStart+i.reservedIndexCount,this._nextVertexStart=i.vertexStart+i.reservedVertexCount,l}setGeometryAt(t,e){if(t>=this._geometryCount)throw new Error("THREE.BatchedMesh: Maximum geometry count reached.");this._validateGeometry(e);let n=this.geometry,i=n.getIndex()!==null,r=n.getIndex(),o=e.getIndex(),a=this._geometryInfo[t];if(i&&o.count>a.reservedIndexCount||e.attributes.position.count>a.reservedVertexCount)throw new Error("THREE.BatchedMesh: Reserved space not large enough for provided geometry.");let l=a.vertexStart,c=a.reservedVertexCount;a.vertexCount=e.getAttribute("position").count;for(let h in n.attributes){let f=e.getAttribute(h),u=n.getAttribute(h);v_(f,u,l);let d=f.itemSize;for(let p=f.count,_=c;p<_;p++){let x=l+p;for(let m=0;m<d;m++)u.setComponent(x,m,0)}u.needsUpdate=!0,u.addUpdateRange(l*d,c*d)}if(i){let h=a.indexStart,f=a.reservedIndexCount;a.indexCount=e.getIndex().count;for(let u=0;u<o.count;u++)r.setX(h+u,l+o.getX(u));for(let u=o.count,d=f;u<d;u++)r.setX(h+u,l);r.needsUpdate=!0,r.addUpdateRange(h,a.reservedIndexCount)}return a.start=i?a.indexStart:a.vertexStart,a.count=i?a.indexCount:a.vertexCount,a.boundingBox=null,e.boundingBox!==null&&(a.boundingBox=e.boundingBox.clone()),a.boundingSphere=null,e.boundingSphere!==null&&(a.boundingSphere=e.boundingSphere.clone()),this._visibilityChanged=!0,t}deleteGeometry(t){let e=this._geometryInfo;if(t>=e.length||e[t].active===!1)return this;let n=this._instanceInfo;for(let i=0,r=n.length;i<r;i++)n[i].active&&n[i].geometryIndex===t&&this.deleteInstance(i);return e[t].active=!1,Op(this._availableGeometryIds,t),this._visibilityChanged=!0,this}deleteInstance(t){return this.validateInstanceId(t),this._instanceInfo[t].active=!1,Op(this._availableInstanceIds,t),this._visibilityChanged=!0,this}optimize(){let t=0,e=0,n=this._geometryInfo,i=n.map((o,a)=>a).sort((o,a)=>n[o].vertexStart-n[a].vertexStart),r=this.geometry;for(let o=0,a=n.length;o<a;o++){let l=i[o],c=n[l];if(c.active!==!1){if(r.index!==null){if(c.indexStart!==e){let{indexStart:h,vertexStart:f,reservedIndexCount:u}=c,d=r.index,p=d.array,_=t-f;for(let x=h;x<h+u;x++)p[x]=p[x]+_;d.array.copyWithin(e,h,h+u),d.addUpdateRange(e,u),d.needsUpdate=!0,c.indexStart=e}e+=c.reservedIndexCount}if(c.vertexStart!==t){let{vertexStart:h,reservedVertexCount:f}=c,u=r.attributes;for(let d in u){let p=u[d],{array:_,itemSize:x}=p;_.copyWithin(t*x,h*x,(h+f)*x),p.addUpdateRange(t*x,f*x),p.needsUpdate=!0}c.vertexStart=t}t+=c.reservedVertexCount,c.start=r.index?c.indexStart:c.vertexStart}}return this._nextIndexStart=e,this._nextVertexStart=t,this._visibilityChanged=!0,this}getBoundingBoxAt(t,e){if(t>=this._geometryCount)return null;let n=this.geometry,i=this._geometryInfo[t];if(i.boundingBox===null){let r=new on,o=n.index,a=n.attributes.position;for(let l=i.start,c=i.start+i.count;l<c;l++){let h=l;o&&(h=o.getX(h)),r.expandByPoint(Nd.fromBufferAttribute(a,h))}i.boundingBox=r}return e.copy(i.boundingBox),e}getBoundingSphereAt(t,e){if(t>=this._geometryCount)return null;let n=this.geometry,i=this._geometryInfo[t];if(i.boundingSphere===null){let r=new Qe;this.getBoundingBoxAt(t,Jc),Jc.getCenter(r.center);let o=n.index,a=n.attributes.position,l=0;for(let c=i.start,h=i.start+i.count;c<h;c++){let f=c;o&&(f=o.getX(f)),Nd.fromBufferAttribute(a,f),l=Math.max(l,r.center.distanceToSquared(Nd))}r.radius=Math.sqrt(l),i.boundingSphere=r}return e.copy(i.boundingSphere),e}setMatrixAt(t,e){this.validateInstanceId(t);let n=this._matricesTexture,i=this._matricesTexture.image.data;return e.toArray(i,t*16),n.needsUpdate=!0,this}getMatrixAt(t,e){return this.validateInstanceId(t),e.fromArray(this._matricesTexture.image.data,t*16)}setColorAt(t,e){return this.validateInstanceId(t),this._colorsTexture===null&&this._initColorsTexture(),e.toArray(this._colorsTexture.image.data,t*4),this._colorsTexture.needsUpdate=!0,this}getColorAt(t,e){return this.validateInstanceId(t),this._colorsTexture===null?e.isVector4?e.set(1,1,1,1):e.setRGB(1,1,1):e.fromArray(this._colorsTexture.image.data,t*4)}setVisibleAt(t,e){return this.validateInstanceId(t),this._instanceInfo[t].visible===e?this:(this._instanceInfo[t].visible=e,this._visibilityChanged=!0,this)}getVisibleAt(t){return this.validateInstanceId(t),this._instanceInfo[t].visible}setGeometryIdAt(t,e){return this.validateInstanceId(t),this.validateGeometryId(e),this._instanceInfo[t].geometryIndex=e,this._visibilityChanged=!0,this}getGeometryIdAt(t){return this.validateInstanceId(t),this._instanceInfo[t].geometryIndex}getGeometryRangeAt(t,e={}){this.validateGeometryId(t);let n=this._geometryInfo[t];return e.vertexStart=n.vertexStart,e.vertexCount=n.vertexCount,e.reservedVertexCount=n.reservedVertexCount,e.indexStart=n.indexStart,e.indexCount=n.indexCount,e.reservedIndexCount=n.reservedIndexCount,e.start=n.start,e.count=n.count,e}setInstanceCount(t){let e=this._availableInstanceIds,n=this._instanceInfo;for(e.sort(f_);e[e.length-1]===n.length-1;)n.pop(),e.pop();if(t<n.length)throw new Error(`THREE.BatchedMesh: Instance ids outside the range ${t} are being used. Cannot shrink instance count.`);let i=new Int32Array(t),r=new Int32Array(t);Ri(this._multiDrawCounts,i),Ri(this._multiDrawStarts,r),this._multiDrawCounts=i,this._multiDrawStarts=r;let o=new Int32Array(t),a=new Int32Array(t),l=new Int32Array(t);Ri(this._mergedDrawCounts,o),Ri(this._mergedDrawStarts,a),Ri(this._mergedDrawInstanceCounts,l),this._mergedDrawCounts=o,this._mergedDrawStarts=a,this._mergedDrawInstanceCounts=l,this._maxInstanceCount=t;let c=this._indirectTexture,h=this._matricesTexture,f=this._colorsTexture;c.dispose(),this._indirectTexture=this._createIndirectTexture(),Ri(c.image.data,this._indirectTexture.image.data),this._disposeIndirectTextures(),h.dispose(),this._initMatricesTexture(),Ri(h.image.data,this._matricesTexture.image.data),f&&(f.dispose(),this._initColorsTexture(),Ri(f.image.data,this._colorsTexture.image.data)),this._previousMatricesTexture!==null&&(this._previousMatricesTexture.dispose(),this._previousMatricesTexture=null)}setGeometrySize(t,e){let n=[...this._geometryInfo].filter(a=>a.active);if(Math.max(...n.map(a=>a.vertexStart+a.reservedVertexCount))>t)throw new Error(`THREE.BatchedMesh: Geometry vertex values are being used outside the range ${t}. Cannot shrink further.`);if(this.geometry.index&&Math.max(...n.map(l=>l.indexStart+l.reservedIndexCount))>e)throw new Error(`THREE.BatchedMesh: Geometry index values are being used outside the range ${e}. Cannot shrink further.`);let r=this.geometry;r.dispose(),this._maxVertexCount=t,this._maxIndexCount=e,this._geometryInitialized&&(this._geometryInitialized=!1,this.geometry=new $t,this._initializeGeometry(r));let o=this.geometry;r.index&&Ri(r.index.array,o.index.array);for(let a in r.attributes)Ri(r.attributes[a].array,o.attributes[a].array);this._visibilityChanged=!0}raycast(t,e){let n=this._instanceInfo,i=this._geometryInfo,r=this.matrixWorld,o=this.geometry;if(this.boundingSphere===null&&this.computeBoundingSphere(),Ei.copy(this.boundingSphere),Ei.applyMatrix4(r),t.ray.intersectsSphere(Ei)!==!1){bn.material=this.material,bn.geometry.index=o.index,bn.geometry.attributes=o.attributes,bn.geometry.boundingBox===null&&(bn.geometry.boundingBox=new on),bn.geometry.boundingSphere===null&&(bn.geometry.boundingSphere=new Qe);for(let a=0,l=n.length;a<l;a++){if(!n[a].visible||!n[a].active)continue;let c=n[a].geometryIndex,h=i[c];bn.geometry.setDrawRange(h.start,h.count),this.getMatrixAt(a,bn.matrixWorld).premultiply(r),this.getBoundingBoxAt(c,bn.geometry.boundingBox),this.getBoundingSphereAt(c,bn.geometry.boundingSphere),bn.raycast(t,$c);for(let f=0,u=$c.length;f<u;f++){let d=$c[f];d.object=this,d.batchId=a,e.push(d)}$c.length=0}bn.material=null,bn.geometry.index=null,bn.geometry.attributes={},bn.geometry.setDrawRange(0,1/0)}}copy(t,e){return super.copy(t,e),this.geometry=t.geometry.clone(),this.perObjectFrustumCulled=t.perObjectFrustumCulled,this.sortObjects=t.sortObjects,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this.customSort=t.customSort,this._geometryInfo=t._geometryInfo.map(n=>({...n,boundingBox:n.boundingBox!==null?n.boundingBox.clone():null,boundingSphere:n.boundingSphere!==null?n.boundingSphere.clone():null})),this._instanceInfo=t._instanceInfo.map(n=>({...n})),this._availableInstanceIds=t._availableInstanceIds.slice(),this._availableGeometryIds=t._availableGeometryIds.slice(),this._nextIndexStart=t._nextIndexStart,this._nextVertexStart=t._nextVertexStart,this._geometryCount=t._geometryCount,this._visibilityChanged=!0,this._maxInstanceCount=t._maxInstanceCount,this._maxVertexCount=t._maxVertexCount,this._maxIndexCount=t._maxIndexCount,this._geometryInitialized=t._geometryInitialized,this._multiDrawCounts=t._multiDrawCounts.slice(),this._multiDrawStarts=t._multiDrawStarts.slice(),this._multiDrawBytesPerElement=t._multiDrawBytesPerElement,this._mergedDrawCounts=t._mergedDrawCounts.slice(),this._mergedDrawStarts=t._mergedDrawStarts.slice(),this._mergedDrawInstanceCounts=t._mergedDrawInstanceCounts.slice(),this._multiDrawCount=t._multiDrawCount,this._mergedDrawCount=t._mergedDrawCount,this._indirectTexture=t._indirectTexture.clone(),this._indirectTexture.image.data=this._indirectTexture.image.data.slice(),this._matricesTexture=t._matricesTexture.clone(),this._matricesTexture.image.data=this._matricesTexture.image.data.slice(),t._colorsTexture!==null?(this._colorsTexture=t._colorsTexture.clone(),this._colorsTexture.image.data=this._colorsTexture.image.data.slice()):this._colorsTexture=null,this}dispose(){super.dispose(),this.geometry.dispose(),this._matricesTexture.dispose(),this._matricesTexture=null,this._indirectTexture.dispose(),this._indirectTexture=null,this._colorsTexture!==null&&(this._colorsTexture.dispose(),this._colorsTexture=null),this._previousMatricesTexture!==null&&(this._previousMatricesTexture.dispose(),this._previousMatricesTexture=null),this._disposeIndirectTextures()}_disposeIndirectTextures(){for(let t of this._indirectTextures)t!==void 0&&t.dispose();this._indirectTextures=[]}_updateDrawParameters(t,e,n,i="multiDraw",r=this._indirectTexture){if(!this._visibilityChanged&&!this.perObjectFrustumCulled&&!this.sortObjects)return;let o=e.getIndex(),a=o===null?1:o.array.BYTES_PER_ELEMENT,l=1;n.wireframe&&(l=2,a=e.attributes.position.count>65535?4:2);let c=this._instanceInfo,h=this._multiDrawStarts,f=this._multiDrawCounts,u=this._mergedDrawStarts,d=this._mergedDrawCounts,p=this._mergedDrawInstanceCounts,_=this._geometryInfo,x=this.perObjectFrustumCulled,m=r.image.data,S=t.isArrayCamera?__:x_;x&&(t.isArrayCamera?S.setFromArrayCamera(t):(On.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).multiply(this.matrixWorld),S.setFromProjectionMatrix(On,t.coordinateSystem,t.reversedDepth)));let M=0,y=0;if(this.sortObjects){On.copy(this.matrixWorld).invert(),gm.setFromMatrixPosition(t.matrixWorld).applyMatrix4(On),xm.set(0,0,-1).transformDirection(t.matrixWorld).transformDirection(On);for(let g=0,w=c.length;g<w;g++)if(c[g].visible&&c[g].active){let R=c[g].geometryIndex;this.getMatrixAt(g,On),this.getBoundingSphereAt(R,Ei).applyMatrix4(On);let A=!1;if(x&&(A=!S.intersectsSphere(Ei)),!A){let T=_[R],P=y_.subVectors(Ei.center,gm).dot(xm);Ud.push(T.start,T.count,P,g)}}let v=Ud.list,b=this.customSort;b===null?v.sort(n.transparent?m_:p_):b.call(this,v,t);for(let g=0,w=v.length;g<w;g++){let R=v[g],A=R.start*a*l,T=R.count*l;i==="merged"?y>0&&u[y-1]===A&&d[y-1]===T?p[y-1]++:(u[y]=A,d[y]=T,p[y]=1,y++):(h[M]=A,f[M]=T),m[M]=R.index,M++}Ud.reset()}else for(let v=0,b=c.length;v<b;v++)if(c[v].visible&&c[v].active){let g=c[v].geometryIndex,w=!1;if(x&&(this.getMatrixAt(v,On),this.getBoundingSphereAt(g,Ei).applyMatrix4(On),w=!S.intersectsSphere(Ei)),!w){let R=_[g],A=R.start*a*l,T=R.count*l;i==="merged"?y>0&&u[y-1]===A&&d[y-1]===T?p[y-1]++:(u[y]=A,d[y]=T,p[y]=1,y++):(h[M]=A,f[M]=T),m[M]=v,M++}}r.needsUpdate=!0,this._multiDrawCount=M,this._mergedDrawCount=y,this._multiDrawBytesPerElement=a,this._visibilityChanged=!1}onBeforeRender(t,e,n,i,r){t.isWebGPURenderer===!0?(this._visibilityChanged||this.perObjectFrustumCulled||this.sortObjects)&&(this._indirectTexture.needsUpdate=!0):this._updateDrawParameters(n,i,r)}onBeforeShadow(t,e,n,i,r,o){t.isWebGPURenderer!==!0&&this._updateDrawParameters(i,r,o)}},dn=class extends tn{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Ct(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},Eh=new D,Rh=new D,_m=new jt,sa=new ji,Kc=new Qe,Fd=new D,ym=new D,gi=class extends we{constructor(t=new $t,e=new dn){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let i=1,r=e.count;i<r;i++)Eh.fromBufferAttribute(e,i-1),Rh.fromBufferAttribute(e,i),n[i]=n[i-1],n[i]+=Eh.distanceTo(Rh);t.setAttribute("lineDistance",new At(n,1))}else Mt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.matrixWorld,r=t.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Kc.copy(n.boundingSphere),Kc.applyMatrix4(i),Kc.radius+=r,t.ray.intersectsSphere(Kc)===!1)return;_m.copy(i).invert(),sa.copy(t.ray).applyMatrix4(_m);let a=r/i.getMaxScaleOnAxis(),l=a*a,c=this.isLineSegments?2:1,h=n.index,u=n.attributes.position;if(h!==null){let d=Math.max(0,o.start),p=Math.min(h.count,o.start+o.count);for(let _=d,x=p-1;_<x;_+=c){let m=h.getX(_),S=h.getX(_+1),M=jc(this,t,sa,l,m,S,_);M&&e.push(M)}if(this.isLineLoop){let _=h.getX(p-1),x=h.getX(d),m=jc(this,t,sa,l,_,x,p-1);m&&e.push(m)}}else{let d=Math.max(0,o.start),p=Math.min(u.count,o.start+o.count);for(let _=d,x=p-1;_<x;_+=c){let m=jc(this,t,sa,l,_,_+1,_);m&&e.push(m)}if(this.isLineLoop){let _=jc(this,t,sa,l,p-1,d,p-1);_&&e.push(_)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function jc(s,t,e,n,i,r,o){let a=s.geometry.attributes.position;if(Eh.fromBufferAttribute(a,i),Rh.fromBufferAttribute(a,r),e.distanceSqToSegment(Eh,Rh,Fd,ym)>n)return;Fd.applyMatrix4(s.matrixWorld);let c=t.ray.origin.distanceTo(Fd);if(!(c<t.near||c>t.far))return{distance:c,point:ym.clone().applyMatrix4(s.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:s}}var vm=new D,Mm=new D,Xn=class extends gi{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let i=0,r=e.count;i<r;i+=2)vm.fromBufferAttribute(e,i),Mm.fromBufferAttribute(e,i+1),n[i]=i===0?0:n[i-1],n[i+1]=n[i]+vm.distanceTo(Mm);t.setAttribute("lineDistance",new At(n,1))}else Mt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},Ra=class extends gi{constructor(t,e){super(t,e),this.isLineLoop=!0,this.type="LineLoop"}},no=class extends tn{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ct(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Sm=new jt,Jd=new ji,Qc=new Qe,th=new D,Ca=class extends we{constructor(t=new $t,e=new no){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.matrixWorld,r=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Qc.copy(n.boundingSphere),Qc.applyMatrix4(i),Qc.radius+=r,t.ray.intersectsSphere(Qc)===!1)return;Sm.copy(i).invert(),Jd.copy(t.ray).applyMatrix4(Sm);let a=r/i.getMaxScaleOnAxis(),l=a*a,c=n.index,f=n.attributes.position;if(c!==null){let u=Math.max(0,o.start),d=Math.min(c.count,o.start+o.count);for(let p=u,_=d;p<_;p++){let x=c.getX(p);th.fromBufferAttribute(f,x),bm(th,x,l,i,t,e,this)}}else{let u=Math.max(0,o.start),d=Math.min(f.count,o.start+o.count);for(let p=u,_=d;p<_;p++)th.fromBufferAttribute(f,p),bm(th,p,l,i,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function bm(s,t,e,n,i,r,o){let a=Jd.distanceSqToPoint(s);if(a<e){let l=new D;Jd.closestPointToPoint(s,l),l.applyMatrix4(n);let c=i.ray.origin.distanceTo(l);if(c<i.near||c>i.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var Ia=class extends Ze{constructor(t,e,n,i,r=ke,o=ke,a,l,c){super(t,e,n,i,r,o,a,l,c),this.isVideoTexture=!0,this.generateMipmaps=!1,this._requestVideoFrameCallbackId=0;let h=this;function f(){h.needsUpdate=!0,h._requestVideoFrameCallbackId=t.requestVideoFrameCallback(f)}"requestVideoFrameCallback"in t&&(this._requestVideoFrameCallbackId=t.requestVideoFrameCallback(f))}clone(){return new this.constructor(this.image).copy(this)}update(){let t=this.image;"requestVideoFrameCallback"in t===!1&&t.readyState>=t.HAVE_CURRENT_DATA&&(this.needsUpdate=!0)}dispose(){this._requestVideoFrameCallbackId!==0&&(this.source.data.cancelVideoFrameCallback(this._requestVideoFrameCallbackId),this._requestVideoFrameCallbackId=0),super.dispose()}},Ch=class extends Ia{constructor(t,e,n,i,r,o,a,l){super({},t,e,n,i,r,o,a,l),this.isVideoFrameTexture=!0}update(){}clone(){return new this.constructor().copy(this)}setFrame(t){this.image=t,this.needsUpdate=!0}},Ih=class extends Ze{constructor(t,e){super({width:t,height:e}),this.isFramebufferTexture=!0,this.magFilter=De,this.minFilter=De,this.generateMipmaps=!1,this.needsUpdate=!0}copy(t){return super.copy(t),this.source=new Wn(Object.assign({},t.image)),this}},ir=class extends Ze{constructor(t=[],e,n,i,r,o,a,l,c,h,f,u){super(null,o,a,l,c,h,i,r,f,u),this.isCompressedTexture=!0,this.image={width:e,height:n},this.mipmaps=t,this.flipY=!1,this.generateMipmaps=!1}},Ph=class extends ir{constructor(t,e,n,i,r,o){super(t,e,n,r,o),this.isCompressedArrayTexture=!0,this.image.depth=i,this.wrapR=Pn,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}},Lh=class extends ir{constructor(t,e,n){super(void 0,t[0].width,t[0].height,e,n,ti),this.isCompressedCubeTexture=!0,this.isCubeTexture=!0,this.image=t}},vs=class extends Ze{constructor(t=[],e=ti,n,i,r,o,a,l,c,h){super(t,e,n,i,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},io=class extends Ze{constructor(t,e,n,i,r,o,a,l,c){super(t,e,n,i,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Dh=class extends Ze{constructor(t,e,n,i,r,o,a,l,c){super(t,e,n,i,r,o,a,l,c),this.isHTMLTexture=!0,this.generateMipmaps=!1,this.needsUpdate=!0;let h=t?t.parentNode:null;h!==null&&"requestPaint"in h&&(h.onpaint=()=>{this.needsUpdate=!0},h.requestPaint())}dispose(){let t=this.image?this.image.parentNode:null;t!==null&&"onpaint"in t&&(t.onpaint=null),super.dispose()}},Di=class extends Ze{constructor(t,e,n=qn,i,r,o,a=De,l=De,c,h=mi,f=1){if(h!==mi&&h!==vi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let u={width:t,height:e,depth:f};super(u,i,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Wn(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},so=class extends Di{constructor(t,e=qn,n=ti,i,r,o=De,a=De,l,c=mi){let h={width:t,height:t,depth:1},f=[h,h,h,h,h,h];super(t,t,e,n,i,r,o,a,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},ro=class extends Ze{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},Ni=class s extends $t{constructor(t=1,e=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};let a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],f=[],u=0,d=0;p("z","y","x",-1,-1,n,e,t,o,r,0),p("z","y","x",1,-1,n,e,-t,o,r,1),p("x","z","y",1,1,t,n,e,i,o,2),p("x","z","y",1,-1,t,n,-e,i,o,3),p("x","y","z",1,-1,t,e,n,i,r,4),p("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new At(c,3)),this.setAttribute("normal",new At(h,3)),this.setAttribute("uv",new At(f,2));function p(_,x,m,S,M,y,v,b,g,w,R){let A=y/g,T=v/w,P=y/2,I=v/2,N=b/2,F=g+1,G=w+1,z=0,J=0,k=new D;for(let q=0;q<G;q++){let ot=q*T-I;for(let pt=0;pt<F;pt++){let Vt=pt*A-P;k[_]=Vt*S,k[x]=ot*M,k[m]=N,c.push(k.x,k.y,k.z),k[_]=0,k[x]=0,k[m]=b>0?1:-1,h.push(k.x,k.y,k.z),f.push(pt/g),f.push(1-q/w),z+=1}}for(let q=0;q<w;q++)for(let ot=0;ot<g;ot++){let pt=u+ot+F*q,Vt=u+ot+F*(q+1),Y=u+(ot+1)+F*(q+1),ut=u+(ot+1)+F*q;l.push(pt,Vt,ut),l.push(Vt,Y,ut),J+=6}a.addGroup(d,J,R),d+=J,u+=z}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Pa=class s extends $t{constructor(t=1,e=1,n=4,i=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:t,height:e,capSegments:n,radialSegments:i,heightSegments:r},e=Math.max(0,e),n=Math.max(1,Math.floor(n)),i=Math.max(3,Math.floor(i)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=e/2,f=Math.PI/2*t,u=e,d=2*f+u,p=n*2+r,_=i+1,x=new D,m=new D;for(let S=0;S<=p;S++){let M=0,y=0,v=0,b=0;if(S<=n){let R=S/n,A=R*Math.PI/2;y=-h-t*Math.cos(A),v=t*Math.sin(A),b=-t*Math.cos(A),M=R*f}else if(S<=n+r){let R=(S-n)/r;y=-h+R*e,v=t,b=0,M=f+R*u}else{let R=(S-n-r)/n,A=R*Math.PI/2;y=h+t*Math.sin(A),v=t*Math.cos(A),b=t*Math.sin(A),M=f+u+R*f}let g=Math.max(0,Math.min(1,M/d)),w=0;S===0?w=-.5/i:S===p&&(w=.5/i);for(let R=0;R<=i;R++){let A=R/i,T=A*Math.PI*2,P=Math.sin(T),I=Math.cos(T);m.x=-v*I,m.y=y,m.z=v*P,a.push(m.x,m.y,m.z),x.set(-v*I,b,v*P),x.normalize(),l.push(x.x,x.y,x.z),c.push(A+w,g)}if(S>0){let R=(S-1)*_;for(let A=0;A<i;A++){let T=R+A,P=R+A+1,I=S*_+A,N=S*_+A+1;o.push(T,P,I),o.push(P,N,I)}}}this.setIndex(o),this.setAttribute("position",new At(a,3)),this.setAttribute("normal",new At(l,3)),this.setAttribute("uv",new At(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}},La=class s extends $t{constructor(t=1,e=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:i},e=Math.max(3,e);let r=[],o=[],a=[],l=[],c=new D,h=new et;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let f=0,u=3;f<=e;f++,u+=3){let d=n+f/e*i;c.x=t*Math.cos(d),c.y=t*Math.sin(d),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[u]/t+1)/2,h.y=(o[u+1]/t+1)/2,l.push(h.x,h.y)}for(let f=1;f<=e;f++)r.push(f,f+1,0);this.setIndex(r),this.setAttribute("position",new At(o,3)),this.setAttribute("normal",new At(a,3)),this.setAttribute("uv",new At(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.segments,t.thetaStart,t.thetaLength)}},oo=class s extends $t{constructor(t=1,e=1,n=1,i=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;i=Math.floor(i),r=Math.floor(r);let h=[],f=[],u=[],d=[],p=0,_=[],x=n/2,m=0;S(),o===!1&&(t>0&&M(!0),e>0&&M(!1)),this.setIndex(h),this.setAttribute("position",new At(f,3)),this.setAttribute("normal",new At(u,3)),this.setAttribute("uv",new At(d,2));function S(){let y=new D,v=new D,b=0,g=(e-t)/n;for(let w=0;w<=r;w++){let R=[],A=w/r,T=A*(e-t)+t;for(let P=0;P<=i;P++){let I=P/i,N=I*l+a,F=Math.sin(N),G=Math.cos(N);v.x=T*F,v.y=-A*n+x,v.z=T*G,f.push(v.x,v.y,v.z),y.set(F,g,G).normalize(),u.push(y.x,y.y,y.z),d.push(I,1-A),R.push(p++)}_.push(R)}for(let w=0;w<i;w++)for(let R=0;R<r;R++){let A=_[R][w],T=_[R+1][w],P=_[R+1][w+1],I=_[R][w+1];(t>0||R!==0)&&(h.push(A,T,I),b+=3),(e>0||R!==r-1)&&(h.push(T,P,I),b+=3)}c.addGroup(m,b,0),m+=b}function M(y){let v=p,b=new et,g=new D,w=0,R=y===!0?t:e,A=y===!0?1:-1;for(let P=1;P<=i;P++)f.push(0,x*A,0),u.push(0,A,0),d.push(.5,.5),p++;let T=p;for(let P=0;P<=i;P++){let N=P/i*l+a,F=Math.cos(N),G=Math.sin(N);g.x=R*G,g.y=x*A,g.z=R*F,f.push(g.x,g.y,g.z),u.push(0,A,0),b.x=F*.5+.5,b.y=G*.5*A+.5,d.push(b.x,b.y),p++}for(let P=0;P<i;P++){let I=v+P,N=T+P;y===!0?h.push(N,N+1,I):h.push(N+1,N,I),w+=3}c.addGroup(m,w,y===!0?1:2),m+=w}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},ao=class s extends oo{constructor(t=1,e=1,n=32,i=1,r=!1,o=0,a=Math.PI*2){super(0,t,e,n,i,r,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(t){return new s(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Qi=class s extends $t{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let r=[],o=[];a(i),c(n),h(),this.setAttribute("position",new At(r,3)),this.setAttribute("normal",new At(r.slice(),3)),this.setAttribute("uv",new At(o,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(S){let M=new D,y=new D,v=new D;for(let b=0;b<e.length;b+=3)d(e[b+0],M),d(e[b+1],y),d(e[b+2],v),l(M,y,v,S)}function l(S,M,y,v){let b=v+1,g=[];for(let w=0;w<=b;w++){g[w]=[];let R=S.clone().lerp(y,w/b),A=M.clone().lerp(y,w/b),T=b-w;for(let P=0;P<=T;P++)P===0&&w===b?g[w][P]=R:g[w][P]=R.clone().lerp(A,P/T)}for(let w=0;w<b;w++)for(let R=0;R<2*(b-w)-1;R++){let A=Math.floor(R/2);R%2===0?(u(g[w][A+1]),u(g[w+1][A]),u(g[w][A])):(u(g[w][A+1]),u(g[w+1][A+1]),u(g[w+1][A]))}}function c(S){let M=new D;for(let y=0;y<r.length;y+=3)M.x=r[y+0],M.y=r[y+1],M.z=r[y+2],M.normalize().multiplyScalar(S),r[y+0]=M.x,r[y+1]=M.y,r[y+2]=M.z}function h(){let S=new D;for(let M=0;M<r.length;M+=3){S.x=r[M+0],S.y=r[M+1],S.z=r[M+2];let y=x(S)/2/Math.PI+.5,v=m(S)/Math.PI+.5;o.push(y,1-v)}p(),f()}function f(){for(let S=0;S<o.length;S+=6){let M=o[S+0],y=o[S+2],v=o[S+4],b=Math.max(M,y,v),g=Math.min(M,y,v);b>.9&&g<.1&&(M<.2&&(o[S+0]+=1),y<.2&&(o[S+2]+=1),v<.2&&(o[S+4]+=1))}}function u(S){r.push(S.x,S.y,S.z)}function d(S,M){let y=S*3;M.x=t[y+0],M.y=t[y+1],M.z=t[y+2]}function p(){let S=new D,M=new D,y=new D,v=new D,b=new et,g=new et,w=new et;for(let R=0,A=0;R<r.length;R+=9,A+=6){S.set(r[R+0],r[R+1],r[R+2]),M.set(r[R+3],r[R+4],r[R+5]),y.set(r[R+6],r[R+7],r[R+8]),b.set(o[A+0],o[A+1]),g.set(o[A+2],o[A+3]),w.set(o[A+4],o[A+5]),v.copy(S).add(M).add(y).divideScalar(3);let T=x(v);_(b,A+0,S,T),_(g,A+2,M,T),_(w,A+4,y,T)}}function _(S,M,y,v){v<0&&S.x===1&&(o[M]=S.x-1),y.x===0&&y.z===0&&(o[M]=v/2/Math.PI+.5)}function x(S){return Math.atan2(S.z,-S.x)}function m(S){return Math.atan2(-S.y,Math.sqrt(S.x*S.x+S.z*S.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.vertices,t.indices,t.radius,t.detail)}},Da=class s extends Qi{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-i,-n,0,-i,n,0,i,-n,0,i,n,-i,-n,0,-i,n,0,i,-n,0,i,n,0,-n,0,-i,n,0,-i,-n,0,i,n,0,i],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}},eh=new D,nh=new D,Od=new D,ih=new _s,Na=class extends $t{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let i=Math.pow(10,4),r=Math.cos(Ys*e),o=t.getIndex(),a=t.getAttribute("position"),l=o?o.count:a.count,c=[0,0,0],h=["a","b","c"],f=new Array(3),u=new Map,d=[];for(let p=0;p<l;p+=3){o?(c[0]=o.getX(p),c[1]=o.getX(p+1),c[2]=o.getX(p+2)):(c[0]=p,c[1]=p+1,c[2]=p+2);let{a:_,b:x,c:m}=ih;if(_.fromBufferAttribute(a,c[0]),x.fromBufferAttribute(a,c[1]),m.fromBufferAttribute(a,c[2]),ih.getNormal(Od),f[0]=`${Math.round(_.x*i)},${Math.round(_.y*i)},${Math.round(_.z*i)}`,f[1]=`${Math.round(x.x*i)},${Math.round(x.y*i)},${Math.round(x.z*i)}`,f[2]=`${Math.round(m.x*i)},${Math.round(m.y*i)},${Math.round(m.z*i)}`,!(f[0]===f[1]||f[1]===f[2]||f[2]===f[0]))for(let S=0;S<3;S++){let M=(S+1)%3,y=f[S],v=f[M],b=ih[h[S]],g=ih[h[M]],w=`${y}_${v}`,R=`${v}_${y}`,A=u.get(R);A?(Od.dot(A.normal)<=r&&(d.push(b.x,b.y,b.z),d.push(g.x,g.y,g.z)),u.set(R,null)):u.has(w)||u.set(w,{index0:c[S],index1:c[M],normal:Od.clone()})}}for(let p of u.values())if(p){let{index0:_,index1:x}=p;eh.fromBufferAttribute(a,_),nh.fromBufferAttribute(a,x),d.push(eh.x,eh.y,eh.z),d.push(nh.x,nh.y,nh.z)}this.setAttribute("position",new At(d,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}},kn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Mt("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,i=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(i),e.push(r),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),i=0,r=n.length,o;e?o=e:o=t*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(i=Math.floor(a+(l-a)/2),c=n[i]-o,c<0)a=i+1;else if(c>0)l=i-1;else{l=i;break}if(i=l,n[i]===o)return i/(r-1);let h=n[i],u=n[i+1]-h,d=(o-h)/u;return(i+d)/(r-1)}getTangent(t,e){let i=t-1e-4,r=t+1e-4;i<0&&(i=0),r>1&&(r=1);let o=this.getPoint(i),a=this.getPoint(r),l=e||(o.isVector2?new et:new D);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new D,i=[],r=[],o=[],a=new D,l=new jt;for(let d=0;d<=t;d++){let p=d/t;i[d]=this.getTangentAt(p,new D)}r[0]=new D,o[0]=new D;let c=Number.MAX_VALUE,h=Math.abs(i[0].x),f=Math.abs(i[0].y),u=Math.abs(i[0].z);h<=c&&(c=h,n.set(1,0,0)),f<=c&&(c=f,n.set(0,1,0)),u<=c&&n.set(0,0,1),a.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],a),o[0].crossVectors(i[0],r[0]);for(let d=1;d<=t;d++){if(r[d]=r[d-1].clone(),o[d]=o[d-1].clone(),a.crossVectors(i[d-1],i[d]),a.length()>Number.EPSILON){a.normalize();let p=Math.acos(Yt(i[d-1].dot(i[d]),-1,1));r[d].applyMatrix4(l.makeRotationAxis(a,p))}o[d].crossVectors(i[d],r[d])}if(e===!0){let d=Math.acos(Yt(r[0].dot(r[t]),-1,1));d/=t,i[0].dot(a.crossVectors(r[0],r[t]))>0&&(d=-d);for(let p=1;p<=t;p++)r[p].applyMatrix4(l.makeRotationAxis(i[p],d*p)),o[p].crossVectors(i[p],r[p])}return{tangents:i,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}},sr=class extends kn{constructor(t=0,e=0,n=1,i=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=i,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new et){let n=e,i=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=i;for(;r>i;)r-=i;r<Number.EPSILON&&(o?r=0:r=i),this.aClockwise===!0&&!o&&(r===i?r=-i:r=r-i);let a=this.aStartAngle+t*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),f=Math.sin(this.aRotation),u=l-this.aX,d=c-this.aY;l=u*h-d*f+this.aX,c=u*f+d*h+this.aY}return n.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},Ua=class extends sr{constructor(t,e,n,i,r,o){super(t,e,n,n,i,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Kf(){let s=0,t=0,e=0,n=0;function i(r,o,a,l){s=r,t=a,e=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){i(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,f){let u=(o-r)/c-(a-r)/(c+h)+(a-o)/h,d=(a-o)/h-(l-o)/(h+f)+(l-a)/f;u*=h,d*=h,i(o,a,u,d)},calc:function(r){let o=r*r,a=o*r;return s+t*r+e*o+n*a}}}var wm=new D,Tm=new D,Bd=new Kf,zd=new Kf,kd=new Kf,Ms=class extends kn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new D){let n=e,i=this.points,r=i.length,o=(r-(this.closed?0:1))*t,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=i[(a-1)%r]:(Tm.subVectors(i[0],i[1]).add(i[0]),c=Tm);let f=i[a%r],u=i[(a+1)%r];if(this.closed||a+2<r?h=i[(a+2)%r]:(wm.subVectors(i[r-1],i[r-2]).add(i[r-1]),h=wm),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(c.distanceToSquared(f),d),_=Math.pow(f.distanceToSquared(u),d),x=Math.pow(u.distanceToSquared(h),d);_<1e-4&&(_=1),p<1e-4&&(p=_),x<1e-4&&(x=_),Bd.initNonuniformCatmullRom(c.x,f.x,u.x,h.x,p,_,x),zd.initNonuniformCatmullRom(c.y,f.y,u.y,h.y,p,_,x),kd.initNonuniformCatmullRom(c.z,f.z,u.z,h.z,p,_,x)}else this.curveType==="catmullrom"&&(Bd.initCatmullRom(c.x,f.x,u.x,h.x,this.tension),zd.initCatmullRom(c.y,f.y,u.y,h.y,this.tension),kd.initCatmullRom(c.z,f.z,u.z,h.z,this.tension));return n.set(Bd.calc(l),zd.calc(l),kd.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new D().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function Am(s,t,e,n,i){let r=(n-t)*.5,o=(i-e)*.5,a=s*s,l=s*a;return(2*e-2*n+r+o)*l+(-3*e+3*n-2*r-o)*a+r*s+e}function M_(s,t){let e=1-s;return e*e*t}function S_(s,t){return 2*(1-s)*s*t}function b_(s,t){return s*s*t}function ca(s,t,e,n){return M_(s,t)+S_(s,e)+b_(s,n)}function w_(s,t){let e=1-s;return e*e*e*t}function T_(s,t){let e=1-s;return 3*e*e*s*t}function A_(s,t){return 3*(1-s)*s*s*t}function E_(s,t){return s*s*s*t}function ha(s,t,e,n,i){return w_(s,t)+T_(s,e)+A_(s,n)+E_(s,i)}var lo=class extends kn{constructor(t=new et,e=new et,n=new et,i=new et){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new et){let n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ha(t,i.x,r.x,o.x,a.x),ha(t,i.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Fa=class extends kn{constructor(t=new D,e=new D,n=new D,i=new D){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new D){let n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ha(t,i.x,r.x,o.x,a.x),ha(t,i.y,r.y,o.y,a.y),ha(t,i.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},co=class extends kn{constructor(t=new et,e=new et){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new et){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new et){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Oa=class extends kn{constructor(t=new D,e=new D){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new D){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new D){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},ho=class extends kn{constructor(t=new et,e=new et,n=new et){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new et){let n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(ca(t,i.x,r.x,o.x),ca(t,i.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},uo=class extends kn{constructor(t=new D,e=new D,n=new D){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new D){let n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(ca(t,i.x,r.x,o.x),ca(t,i.y,r.y,o.y),ca(t,i.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},fo=class extends kn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new et){let n=e,i=this.points,r=(i.length-1)*t,o=Math.floor(r),a=r-o,l=i[o===0?o:o-1],c=i[o],h=i[o>i.length-2?i.length-1:o+1],f=i[o>i.length-3?i.length-1:o+2];return n.set(Am(a,l.x,c.x,h.x,f.x),Am(a,l.y,c.y,h.y,f.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new et().fromArray(i))}return this}},Nh=Object.freeze({__proto__:null,ArcCurve:Ua,CatmullRomCurve3:Ms,CubicBezierCurve:lo,CubicBezierCurve3:Fa,EllipseCurve:sr,LineCurve:co,LineCurve3:Oa,QuadraticBezierCurve:ho,QuadraticBezierCurve3:uo,SplineCurve:fo}),Ba=class extends kn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(t){this.curves.push(t)}closePath(){let t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){let n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Nh[n](e,t))}return this}getPoint(t,e){let n=t*this.getLength(),i=this.getCurveLengths(),r=0;for(;r<i.length;){if(i[r]>=n){let o=i[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,e)}r++}return null}getLength(){let t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let t=[],e=0;for(let n=0,i=this.curves.length;n<i;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){let e=[],n;for(let i=0,r=this.curves;i<r.length;i++){let o=r[i],a=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let i=t.curves[e];this.curves.push(i.clone())}return this.autoClose=t.autoClose,this.cacheLengths=null,this}toJSON(){let t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){let i=this.curves[e];t.curves.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let i=t.curves[e];this.curves.push(new Nh[i.type]().fromJSON(i))}return this.cacheLengths=null,this}},Ss=class extends Ba{constructor(t){super(),this.type="Path",this.currentPoint=new et,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){let n=new co(this.currentPoint.clone(),new et(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,i){let r=new ho(this.currentPoint.clone(),new et(t,e),new et(n,i));return this.curves.push(r),this.currentPoint.set(n,i),this}bezierCurveTo(t,e,n,i,r,o){let a=new lo(this.currentPoint.clone(),new et(t,e),new et(n,i),new et(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(t){let e=[this.currentPoint.clone()].concat(t),n=new fo(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,i,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(t+a,e+l,n,i,r,o),this}absarc(t,e,n,i,r,o){return this.absellipse(t,e,n,n,i,r,o),this}ellipse(t,e,n,i,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+c,e+h,n,i,r,o,a,l),this}absellipse(t,e,n,i,r,o,a,l){let c=new sr(t,e,n,i,r,o,a,l);if(this.curves.length>0){let f=c.getPoint(0);f.equals(this.currentPoint)||this.lineTo(f.x,f.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){let t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}},bs=class extends Ss{constructor(t){super(t),this.uuid=ni(),this.type="Shape",this.holes=[]}getPointsHoles(t){let e=[];for(let n=0,i=this.holes.length;n<i;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let i=t.holes[e];this.holes.push(i.clone())}return this}toJSON(){let t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){let i=this.holes[e];t.holes.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let i=t.holes[e];this.holes.push(new Ss().fromJSON(i))}return this}};function R_(s,t,e=2){let n=t&&t.length,i=n?t[0]*e:s.length,r=eg(s,0,i,e,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=D_(s,t,r,e)),s.length>80*e){a=s[0],l=s[1];let h=a,f=l;for(let u=e;u<i;u+=e){let d=s[u],p=s[u+1];d<a&&(a=d),p<l&&(l=p),d>h&&(h=d),p>f&&(f=p)}c=Math.max(h-a,f-l),c=c!==0?32767/c:0}return za(r,o,e,a,l,c,0),o}function eg(s,t,e,n,i){let r;if(i===W_(s,t,e,n)>0)for(let o=t;o<e;o+=n)r=Em(o/n|0,s[o],s[o+1],r);else for(let o=e-n;o>=t;o-=n)r=Em(o/n|0,s[o],s[o+1],r);return r&&po(r,r.next)&&(Ga(r),r=r.next),r}function rr(s,t){if(!s)return s;t||(t=s);let e=s,n;do if(n=!1,!e.steiner&&(po(e,e.next)||He(e.prev,e,e.next)===0)){if(Ga(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function za(s,t,e,n,i,r,o){if(!s)return;!o&&r&&B_(s,n,i,r);let a=s;for(;s.prev!==s.next;){let l=s.prev,c=s.next;if(r?I_(s,n,i,r):C_(s)){t.push(l.i,s.i,c.i),Ga(s),s=c.next,a=c.next;continue}if(s=c,s===a){o?o===1?(s=P_(rr(s),t),za(s,t,e,n,i,r,2)):o===2&&L_(s,t,e,n,i,r):za(rr(s),t,e,n,i,r,1);break}}}function C_(s){let t=s.prev,e=s,n=s.next;if(He(t,e,n)>=0)return!1;let i=t.x,r=e.x,o=n.x,a=t.y,l=e.y,c=n.y,h=Math.min(i,r,o),f=Math.min(a,l,c),u=Math.max(i,r,o),d=Math.max(a,l,c),p=n.next;for(;p!==t;){if(p.x>=h&&p.x<=u&&p.y>=f&&p.y<=d&&ra(i,a,r,l,o,c,p.x,p.y)&&He(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function I_(s,t,e,n){let i=s.prev,r=s,o=s.next;if(He(i,r,o)>=0)return!1;let a=i.x,l=r.x,c=o.x,h=i.y,f=r.y,u=o.y,d=Math.min(a,l,c),p=Math.min(h,f,u),_=Math.max(a,l,c),x=Math.max(h,f,u),m=$d(d,p,t,e,n),S=$d(_,x,t,e,n),M=s.prevZ,y=s.nextZ;for(;M&&M.z>=m&&y&&y.z<=S;){if(M.x>=d&&M.x<=_&&M.y>=p&&M.y<=x&&M!==i&&M!==o&&ra(a,h,l,f,c,u,M.x,M.y)&&He(M.prev,M,M.next)>=0||(M=M.prevZ,y.x>=d&&y.x<=_&&y.y>=p&&y.y<=x&&y!==i&&y!==o&&ra(a,h,l,f,c,u,y.x,y.y)&&He(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;M&&M.z>=m;){if(M.x>=d&&M.x<=_&&M.y>=p&&M.y<=x&&M!==i&&M!==o&&ra(a,h,l,f,c,u,M.x,M.y)&&He(M.prev,M,M.next)>=0)return!1;M=M.prevZ}for(;y&&y.z<=S;){if(y.x>=d&&y.x<=_&&y.y>=p&&y.y<=x&&y!==i&&y!==o&&ra(a,h,l,f,c,u,y.x,y.y)&&He(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function P_(s,t){let e=s;do{let n=e.prev,i=e.next.next;!po(n,i)&&ig(n,e,e.next,i)&&ka(n,i)&&ka(i,n)&&(t.push(n.i,e.i,i.i),Ga(e),Ga(e.next),e=s=i),e=e.next}while(e!==s);return rr(e)}function L_(s,t,e,n,i,r){let o=s;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&G_(o,a)){let l=sg(o,a);o=rr(o,o.next),l=rr(l,l.next),za(o,t,e,n,i,r,0),za(l,t,e,n,i,r,0);return}a=a.next}o=o.next}while(o!==s)}function D_(s,t,e,n){let i=[];for(let r=0,o=t.length;r<o;r++){let a=t[r]*n,l=r<o-1?t[r+1]*n:s.length,c=eg(s,a,l,n,!1);c===c.next&&(c.steiner=!0),i.push(k_(c))}i.sort(N_);for(let r=0;r<i.length;r++)e=U_(i[r],e);return e}function N_(s,t){let e=s.x-t.x;if(e===0&&(e=s.y-t.y,e===0)){let n=(s.next.y-s.y)/(s.next.x-s.x),i=(t.next.y-t.y)/(t.next.x-t.x);e=n-i}return e}function U_(s,t){let e=F_(s,t);if(!e)return t;let n=sg(e,s);return rr(n,n.next),rr(e,e.next)}function F_(s,t){let e=t,n=s.x,i=s.y,r=-1/0,o;if(po(s,e))return e;do{if(po(s,e.next))return e.next;if(i<=e.y&&i>=e.next.y&&e.next.y!==e.y){let f=e.x+(i-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(f<=n&&f>r&&(r=f,o=e.x<e.next.x?e:e.next,f===n))return o}e=e.next}while(e!==t);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;e=o;do{if(n>=e.x&&e.x>=l&&n!==e.x&&ng(i<c?n:r,i,l,c,i<c?r:n,i,e.x,e.y)){let f=Math.abs(i-e.y)/(n-e.x);ka(e,s)&&(f<h||f===h&&(e.x>o.x||e.x===o.x&&O_(o,e)))&&(o=e,h=f)}e=e.next}while(e!==a);return o}function O_(s,t){return He(s.prev,s,t.prev)<0&&He(t.next,s,s.next)<0}function B_(s,t,e,n){let i=s;do i.z===0&&(i.z=$d(i.x,i.y,t,e,n)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==s);i.prevZ.nextZ=null,i.prevZ=null,z_(i)}function z_(s){let t,e=1;do{let n=s,i;s=null;let r=null;for(t=0;n;){t++;let o=n,a=0;for(let c=0;c<e&&(a++,o=o.nextZ,!!o);c++);let l=e;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(i=n,n=n.nextZ,a--):(i=o,o=o.nextZ,l--),r?r.nextZ=i:s=i,i.prevZ=r,r=i;n=o}r.nextZ=null,e*=2}while(t>1);return s}function $d(s,t,e,n,i){return s=(s-e)*i|0,t=(t-n)*i|0,s=(s|s<<8)&16711935,s=(s|s<<4)&252645135,s=(s|s<<2)&858993459,s=(s|s<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,s|t<<1}function k_(s){let t=s,e=s;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==s);return e}function ng(s,t,e,n,i,r,o,a){return(i-o)*(t-a)>=(s-o)*(r-a)&&(s-o)*(n-a)>=(e-o)*(t-a)&&(e-o)*(r-a)>=(i-o)*(n-a)}function ra(s,t,e,n,i,r,o,a){return!(s===o&&t===a)&&ng(s,t,e,n,i,r,o,a)}function G_(s,t){return s.next.i!==t.i&&s.prev.i!==t.i&&!V_(s,t)&&(ka(s,t)&&ka(t,s)&&H_(s,t)&&(He(s.prev,s,t.prev)||He(s,t.prev,t))||po(s,t)&&He(s.prev,s,s.next)>0&&He(t.prev,t,t.next)>0)}function He(s,t,e){return(t.y-s.y)*(e.x-t.x)-(t.x-s.x)*(e.y-t.y)}function po(s,t){return s.x===t.x&&s.y===t.y}function ig(s,t,e,n){let i=rh(He(s,t,e)),r=rh(He(s,t,n)),o=rh(He(e,n,s)),a=rh(He(e,n,t));return!!(i!==r&&o!==a||i===0&&sh(s,e,t)||r===0&&sh(s,n,t)||o===0&&sh(e,s,n)||a===0&&sh(e,t,n))}function sh(s,t,e){return t.x<=Math.max(s.x,e.x)&&t.x>=Math.min(s.x,e.x)&&t.y<=Math.max(s.y,e.y)&&t.y>=Math.min(s.y,e.y)}function rh(s){return s>0?1:s<0?-1:0}function V_(s,t){let e=s;do{if(e.i!==s.i&&e.next.i!==s.i&&e.i!==t.i&&e.next.i!==t.i&&ig(e,e.next,s,t))return!0;e=e.next}while(e!==s);return!1}function ka(s,t){return He(s.prev,s,s.next)<0?He(s,t,s.next)>=0&&He(s,s.prev,t)>=0:He(s,t,s.prev)<0||He(s,s.next,t)<0}function H_(s,t){let e=s,n=!1,i=(s.x+t.x)/2,r=(s.y+t.y)/2;do e.y>r!=e.next.y>r&&e.next.y!==e.y&&i<(e.next.x-e.x)*(r-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==s);return n}function sg(s,t){let e=Kd(s.i,s.x,s.y),n=Kd(t.i,t.x,t.y),i=s.next,r=t.prev;return s.next=t,t.prev=s,e.next=i,i.prev=e,n.next=e,e.prev=n,r.next=n,n.prev=r,n}function Em(s,t,e,n){let i=Kd(s,t,e);return n?(i.next=n.next,i.prev=n,n.next.prev=i,n.next=i):(i.prev=i,i.next=i),i}function Ga(s){s.next.prev=s.prev,s.prev.next=s.next,s.prevZ&&(s.prevZ.nextZ=s.nextZ),s.nextZ&&(s.nextZ.prevZ=s.prevZ)}function Kd(s,t,e){return{i:s,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function W_(s,t,e,n){let i=0;for(let r=t,o=e-n;r<e;r+=n)i+=(s[o]-s[r])*(s[r+1]+s[o+1]),o=r;return i}var jd=class{static triangulate(t,e,n=2){return R_(t,e,n)}},$n=class s{static area(t){let e=t.length,n=0;for(let i=e-1,r=0;r<e;i=r++)n+=t[i].x*t[r].y-t[r].x*t[i].y;return n*.5}static isClockWise(t){return s.area(t)<0}static triangulateShape(t,e){let n=[],i=[],r=[];Rm(t),Cm(n,t);let o=t.length;e.forEach(Rm);for(let l=0;l<e.length;l++)i.push(o),o+=e[l].length,Cm(n,e[l]);let a=jd.triangulate(n,i);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};function Rm(s){let t=s.length;t>2&&s[t-1].equals(s[0])&&s.pop()}function Cm(s,t){for(let e=0;e<t.length;e++)s.push(t[e].x),s.push(t[e].y)}var Va=class s extends $t{constructor(t=new bs([new et(.5,.5),new et(-.5,.5),new et(-.5,-.5),new et(.5,-.5)]),e={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:e},t=Array.isArray(t)?t:[t];let n=this,i=[],r=[];for(let a=0,l=t.length;a<l;a++){let c=t[a];o(c)}this.setAttribute("position",new At(i,3)),this.setAttribute("uv",new At(r,2)),this.computeVertexNormals();function o(a){let l=[],c=e.curveSegments!==void 0?e.curveSegments:12,h=e.steps!==void 0?e.steps:1,f=e.depth!==void 0?e.depth:1,u=e.bevelEnabled!==void 0?e.bevelEnabled:!0,d=e.bevelThickness!==void 0?e.bevelThickness:.2,p=e.bevelSize!==void 0?e.bevelSize:d-.1,_=e.bevelOffset!==void 0?e.bevelOffset:0,x=e.bevelSegments!==void 0?e.bevelSegments:3,m=e.extrudePath,S=e.UVGenerator!==void 0?e.UVGenerator:X_,M,y=!1,v,b,g,w;if(m){M=m.getSpacedPoints(h),y=!0,u=!1;let tt=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(h,tt),b=new D,g=new D,w=new D}u||(x=0,d=0,p=0,_=0);let R=a.extractPoints(c),A=R.shape,T=R.holes;!$n.isClockWise(A)&&(A=A.reverse());for(let tt=0,dt=T.length;tt<dt;tt++){let lt=T[tt];$n.isClockWise(lt)&&(T[tt]=lt.reverse())}function I(tt){let lt=10000000000000001e-36,Lt=tt[0];for(let _t=1;_t<=tt.length;_t++){let ne=_t%tt.length,kt=tt[ne],ue=kt.x-Lt.x,ge=kt.y-Lt.y,be=ue*ue+ge*ge,B=Math.max(Math.abs(kt.x),Math.abs(kt.y),Math.abs(Lt.x),Math.abs(Lt.y)),$e=lt*B*B;if(be<=$e){tt.splice(ne,1),_t--;continue}Lt=kt}}I(A),T.forEach(I);let N=T.length,F=A;for(let tt=0;tt<N;tt++){let dt=T[tt];A=A.concat(dt)}function G(tt,dt,lt){return dt||Ot("ExtrudeGeometry: vec does not exist"),tt.clone().addScaledVector(dt,lt)}let z=A.length;function J(tt,dt,lt){let Lt,_t,ne,kt=tt.x-dt.x,ue=tt.y-dt.y,ge=lt.x-tt.x,be=lt.y-tt.y,B=kt*kt+ue*ue,$e=kt*be-ue*ge;if(Math.abs($e)>Number.EPSILON){let de=Math.sqrt(B),Pe=Math.sqrt(ge*ge+be*be),ct=dt.x-ue/de,Xe=dt.y+kt/de,qt=lt.x-be/Pe,Kt=lt.y+ge/Pe,L=((qt-ct)*be-(Kt-Xe)*ge)/(kt*be-ue*ge);Lt=ct+kt*L-tt.x,_t=Xe+ue*L-tt.y;let E=Lt*Lt+_t*_t;if(E<=2)return new et(Lt,_t);ne=Math.sqrt(E/2)}else{let de=!1;kt>Number.EPSILON?ge>Number.EPSILON&&(de=!0):kt<-Number.EPSILON?ge<-Number.EPSILON&&(de=!0):Math.sign(ue)===Math.sign(be)&&(de=!0),de?(Lt=-ue,_t=kt,ne=Math.sqrt(B)):(Lt=kt,_t=ue,ne=Math.sqrt(B/2))}return new et(Lt/ne,_t/ne)}let k=[];for(let tt=0,dt=F.length,lt=dt-1,Lt=tt+1;tt<dt;tt++,lt++,Lt++)lt===dt&&(lt=0),Lt===dt&&(Lt=0),k[tt]=J(F[tt],F[lt],F[Lt]);let q=[],ot,pt=k.concat();for(let tt=0,dt=N;tt<dt;tt++){let lt=T[tt];ot=[];for(let Lt=0,_t=lt.length,ne=_t-1,kt=Lt+1;Lt<_t;Lt++,ne++,kt++)ne===_t&&(ne=0),kt===_t&&(kt=0),ot[Lt]=J(lt[Lt],lt[ne],lt[kt]);q.push(ot),pt=pt.concat(ot)}let Vt;if(x===0)Vt=$n.triangulateShape(F,T);else{let tt=[],dt=[];for(let lt=0;lt<x;lt++){let Lt=lt/x,_t=d*Math.cos(Lt*Math.PI/2),ne=p*Math.sin(Lt*Math.PI/2)+_;for(let kt=0,ue=F.length;kt<ue;kt++){let ge=G(F[kt],k[kt],ne);Wt(ge.x,ge.y,-_t),Lt===0&&tt.push(ge)}for(let kt=0,ue=N;kt<ue;kt++){let ge=T[kt];ot=q[kt];let be=[];for(let B=0,$e=ge.length;B<$e;B++){let de=G(ge[B],ot[B],ne);Wt(de.x,de.y,-_t),Lt===0&&be.push(de)}Lt===0&&dt.push(be)}}Vt=$n.triangulateShape(tt,dt)}let Y=Vt.length,ut=p+_;for(let tt=0;tt<z;tt++){let dt=u?G(A[tt],pt[tt],ut):A[tt];y?(g.copy(v.normals[0]).multiplyScalar(dt.x),b.copy(v.binormals[0]).multiplyScalar(dt.y),w.copy(M[0]).add(g).add(b),Wt(w.x,w.y,w.z)):Wt(dt.x,dt.y,0)}for(let tt=1;tt<=h;tt++)for(let dt=0;dt<z;dt++){let lt=u?G(A[dt],pt[dt],ut):A[dt];y?(g.copy(v.normals[tt]).multiplyScalar(lt.x),b.copy(v.binormals[tt]).multiplyScalar(lt.y),w.copy(M[tt]).add(g).add(b),Wt(w.x,w.y,w.z)):Wt(lt.x,lt.y,f/h*tt)}for(let tt=x-1;tt>=0;tt--){let dt=tt/x,lt=d*Math.cos(dt*Math.PI/2),Lt=p*Math.sin(dt*Math.PI/2)+_;for(let _t=0,ne=F.length;_t<ne;_t++){let kt=G(F[_t],k[_t],Lt);Wt(kt.x,kt.y,f+lt)}for(let _t=0,ne=T.length;_t<ne;_t++){let kt=T[_t];ot=q[_t];for(let ue=0,ge=kt.length;ue<ge;ue++){let be=G(kt[ue],ot[ue],Lt);y?Wt(be.x,be.y+M[h-1].y,M[h-1].x+lt):Wt(be.x,be.y,f+lt)}}}It(),Gt();function It(){let tt=i.length/3;if(u){let dt=0,lt=z*dt;for(let Lt=0;Lt<Y;Lt++){let _t=Vt[Lt];Be(_t[2]+lt,_t[1]+lt,_t[0]+lt)}dt=h+x*2,lt=z*dt;for(let Lt=0;Lt<Y;Lt++){let _t=Vt[Lt];Be(_t[0]+lt,_t[1]+lt,_t[2]+lt)}}else{for(let dt=0;dt<Y;dt++){let lt=Vt[dt];Be(lt[2],lt[1],lt[0])}for(let dt=0;dt<Y;dt++){let lt=Vt[dt];Be(lt[0]+z*h,lt[1]+z*h,lt[2]+z*h)}}n.addGroup(tt,i.length/3-tt,0)}function Gt(){let tt=i.length/3,dt=0;yt(F,dt),dt+=F.length;for(let lt=0,Lt=T.length;lt<Lt;lt++){let _t=T[lt];yt(_t,dt),dt+=_t.length}n.addGroup(tt,i.length/3-tt,1)}function yt(tt,dt){let lt=tt.length;for(;--lt>=0;){let Lt=lt,_t=lt-1;_t<0&&(_t=tt.length-1);for(let ne=0,kt=h+x*2;ne<kt;ne++){let ue=z*ne,ge=z*(ne+1),be=dt+Lt+ue,B=dt+_t+ue,$e=dt+_t+ge,de=dt+Lt+ge;Xt(be,B,$e,de)}}}function Wt(tt,dt,lt){l.push(tt),l.push(dt),l.push(lt)}function Be(tt,dt,lt){ae(tt),ae(dt),ae(lt);let Lt=i.length/3,_t=S.generateTopUV(n,i,Lt-3,Lt-2,Lt-1);_e(_t[0]),_e(_t[1]),_e(_t[2])}function Xt(tt,dt,lt,Lt){ae(tt),ae(dt),ae(Lt),ae(dt),ae(lt),ae(Lt);let _t=i.length/3,ne=S.generateSideWallUV(n,i,_t-6,_t-3,_t-2,_t-1);_e(ne[0]),_e(ne[1]),_e(ne[3]),_e(ne[1]),_e(ne[2]),_e(ne[3])}function ae(tt){i.push(l[tt*3+0]),i.push(l[tt*3+1]),i.push(l[tt*3+2])}function _e(tt){r.push(tt.x),r.push(tt.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes,n=this.parameters.options;return q_(e,n,t)}static fromJSON(t,e){let n=[];for(let r=0,o=t.shapes.length;r<o;r++){let a=e[t.shapes[r]];n.push(a)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new Nh[i.type]().fromJSON(i)),new s(n,t.options)}},X_={generateTopUV:function(s,t,e,n,i){let r=t[e*3],o=t[e*3+1],a=t[n*3],l=t[n*3+1],c=t[i*3],h=t[i*3+1];return[new et(r,o),new et(a,l),new et(c,h)]},generateSideWallUV:function(s,t,e,n,i,r){let o=t[e*3],a=t[e*3+1],l=t[e*3+2],c=t[n*3],h=t[n*3+1],f=t[n*3+2],u=t[i*3],d=t[i*3+1],p=t[i*3+2],_=t[r*3],x=t[r*3+1],m=t[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new et(o,1-l),new et(c,1-f),new et(u,1-p),new et(_,1-m)]:[new et(a,1-l),new et(h,1-f),new et(d,1-p),new et(x,1-m)]}};function q_(s,t,e){if(e.shapes=[],Array.isArray(s))for(let n=0,i=s.length;n<i;n++){let r=s[n];e.shapes.push(r.uuid)}else e.shapes.push(s.uuid);return e.options=Object.assign({},t),t.extrudePath!==void 0&&(e.options.extrudePath=t.extrudePath.toJSON()),e}var Ha=class s extends Qi{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}},or=class s extends $t{constructor(t=[new et(0,-.5),new et(.5,0),new et(0,.5)],e=12,n=0,i=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:i},e=Math.floor(e),i=Yt(i,0,Math.PI*2);let r=[],o=[],a=[],l=[],c=[],h=1/e,f=new D,u=new et,d=new D,p=new D,_=new D,x=0,m=0;for(let S=0;S<=t.length-1;S++)switch(S){case 0:x=t[S+1].x-t[S].x,m=t[S+1].y-t[S].y,d.x=m*1,d.y=-x,d.z=m*0,_.copy(d),d.normalize(),l.push(d.x,d.y,d.z);break;case t.length-1:_.normalize(),l.push(_.x,_.y,_.z);break;default:x=t[S+1].x-t[S].x,m=t[S+1].y-t[S].y,d.x=m*1,d.y=-x,d.z=m*0,p.copy(d),d.x+=_.x,d.y+=_.y,d.z+=_.z,d.normalize(),l.push(d.x,d.y,d.z),_.copy(p)}for(let S=0;S<=e;S++){let M=n+S*h*i,y=Math.sin(M),v=Math.cos(M);for(let b=0;b<=t.length-1;b++){f.x=t[b].x*y,f.y=t[b].y,f.z=t[b].x*v,o.push(f.x,f.y,f.z),u.x=S/e,u.y=b/(t.length-1),a.push(u.x,u.y);let g=l[3*b+0]*y,w=l[3*b+1],R=l[3*b+0]*v;c.push(g,w,R)}}for(let S=0;S<e;S++)for(let M=0;M<t.length-1;M++){let y=M+S*t.length,v=y,b=y+t.length,g=y+t.length+1,w=y+1;r.push(v,b,w),r.push(g,w,b)}this.setIndex(r),this.setAttribute("position",new At(o,3)),this.setAttribute("uv",new At(a,2)),this.setAttribute("normal",new At(c,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.points,t.segments,t.phiStart,t.phiLength)}},mo=class s extends Qi{constructor(t=1,e=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],i=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,i,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}},ar=class s extends $t{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};let r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(i),c=a+1,h=l+1,f=t/a,u=e/l,d=[],p=[],_=[],x=[];for(let m=0;m<h;m++){let S=m*u-o;for(let M=0;M<c;M++){let y=M*f-r;p.push(y,-S,0),_.push(0,0,1),x.push(M/a),x.push(1-m/l)}}for(let m=0;m<l;m++)for(let S=0;S<a;S++){let M=S+c*m,y=S+c*(m+1),v=S+1+c*(m+1),b=S+1+c*m;d.push(M,y,b),d.push(y,v,b)}this.setIndex(d),this.setAttribute("position",new At(p,3)),this.setAttribute("normal",new At(_,3)),this.setAttribute("uv",new At(x,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.widthSegments,t.heightSegments)}},Wa=class s extends $t{constructor(t=.5,e=1,n=32,i=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:o},n=Math.max(3,n),i=Math.max(1,i);let a=[],l=[],c=[],h=[],f=t,u=(e-t)/i,d=new D,p=new et;for(let _=0;_<=i;_++){for(let x=0;x<=n;x++){let m=r+x/n*o;d.x=f*Math.cos(m),d.y=f*Math.sin(m),l.push(d.x,d.y,d.z),c.push(0,0,1),p.x=(d.x/e+1)/2,p.y=(d.y/e+1)/2,h.push(p.x,p.y)}f+=u}for(let _=0;_<i;_++){let x=_*(n+1);for(let m=0;m<n;m++){let S=m+x,M=S,y=S+n+1,v=S+n+2,b=S+1;a.push(M,y,b),a.push(y,v,b)}}this.setIndex(a),this.setAttribute("position",new At(l,3)),this.setAttribute("normal",new At(c,3)),this.setAttribute("uv",new At(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},Xa=class s extends $t{constructor(t=new bs([new et(0,.5),new et(-.5,-.5),new et(.5,-.5)]),e=12){super(),this.type="ShapeGeometry",this.parameters={shapes:t,curveSegments:e};let n=[],i=[],r=[],o=[],a=0,l=0;if(Array.isArray(t)===!1)c(t);else for(let h=0;h<t.length;h++)c(t[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new At(i,3)),this.setAttribute("normal",new At(r,3)),this.setAttribute("uv",new At(o,2));function c(h){let f=i.length/3,u=h.extractPoints(e),d=u.shape,p=u.holes;$n.isClockWise(d)===!1&&(d=d.reverse());for(let x=0,m=p.length;x<m;x++){let S=p[x];$n.isClockWise(S)===!0&&(p[x]=S.reverse())}let _=$n.triangulateShape(d,p);for(let x=0,m=p.length;x<m;x++){let S=p[x];d=d.concat(S)}for(let x=0,m=d.length;x<m;x++){let S=d[x];i.push(S.x,S.y,0),r.push(0,0,1),o.push(S.x,S.y)}for(let x=0,m=_.length;x<m;x++){let S=_[x],M=S[0]+f,y=S[1]+f,v=S[2]+f;n.push(M,y,v),l+=3}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes;return Y_(e,t)}static fromJSON(t,e){let n=[];for(let i=0,r=t.shapes.length;i<r;i++){let o=e[t.shapes[i]];n.push(o)}return new s(n,t.curveSegments)}};function Y_(s,t){if(t.shapes=[],Array.isArray(s))for(let e=0,n=s.length;e<n;e++){let i=s[e];t.shapes.push(i.uuid)}else t.shapes.push(s.uuid);return t}var go=class s extends $t{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],f=new D,u=new D,d=[],p=[],_=[],x=[];for(let m=0;m<=n;m++){let S=[],M=m/n,y=o+M*a,v=t*Math.cos(y),b=Math.sqrt(t*t-v*v),g=0;m===0&&o===0?g=.5/e:m===n&&l===Math.PI&&(g=-.5/e);for(let w=0;w<=e;w++){let R=w/e,A=i+R*r;f.x=-b*Math.cos(A),f.y=v,f.z=b*Math.sin(A),p.push(f.x,f.y,f.z),u.copy(f).normalize(),_.push(u.x,u.y,u.z),x.push(R+g,1-M),S.push(c++)}h.push(S)}for(let m=0;m<n;m++)for(let S=0;S<e;S++){let M=h[m][S+1],y=h[m][S],v=h[m+1][S],b=h[m+1][S+1];(m!==0||o>0)&&d.push(M,y,b),(m!==n-1||l<Math.PI)&&d.push(y,v,b)}this.setIndex(d),this.setAttribute("position",new At(p,3)),this.setAttribute("normal",new At(_,3)),this.setAttribute("uv",new At(x,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},qa=class s extends Qi{constructor(t=1,e=0){let n=[1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],i=[2,1,0,0,3,2,1,3,0,2,3,1];super(n,i,t,e),this.type="TetrahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}},Ya=class s extends $t{constructor(t=1,e=.4,n=12,i=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:i,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),i=Math.floor(i);let l=[],c=[],h=[],f=[],u=new D,d=new D,p=new D;for(let _=0;_<=n;_++){let x=o+_/n*a;for(let m=0;m<=i;m++){let S=m/i*r;d.x=(t+e*Math.cos(x))*Math.cos(S),d.y=(t+e*Math.cos(x))*Math.sin(S),d.z=e*Math.sin(x),c.push(d.x,d.y,d.z),u.x=t*Math.cos(S),u.y=t*Math.sin(S),p.subVectors(d,u).normalize(),h.push(p.x,p.y,p.z),f.push(m/i),f.push(_/n)}}for(let _=1;_<=n;_++)for(let x=1;x<=i;x++){let m=(i+1)*_+x-1,S=(i+1)*(_-1)+x-1,M=(i+1)*(_-1)+x,y=(i+1)*_+x;l.push(m,S,y),l.push(S,M,y)}this.setIndex(l),this.setAttribute("position",new At(c,3)),this.setAttribute("normal",new At(h,3)),this.setAttribute("uv",new At(f,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}},Za=class s extends $t{constructor(t=1,e=.4,n=64,i=8,r=2,o=3){super(),this.type="TorusKnotGeometry",this.parameters={radius:t,tube:e,tubularSegments:n,radialSegments:i,p:r,q:o},n=Math.floor(n),i=Math.floor(i);let a=[],l=[],c=[],h=[],f=new D,u=new D,d=new D,p=new D,_=new D,x=new D,m=new D;for(let M=0;M<=n;++M){let y=M/n*r*Math.PI*2;S(y,r,o,t,d),S(y+.01,r,o,t,p),x.subVectors(p,d),m.addVectors(p,d),_.crossVectors(x,m),m.crossVectors(_,x),_.normalize(),m.normalize();for(let v=0;v<=i;++v){let b=v/i*Math.PI*2,g=-e*Math.cos(b),w=e*Math.sin(b);f.x=d.x+(g*m.x+w*_.x),f.y=d.y+(g*m.y+w*_.y),f.z=d.z+(g*m.z+w*_.z),l.push(f.x,f.y,f.z),u.subVectors(f,d).normalize(),c.push(u.x,u.y,u.z),h.push(M/n),h.push(v/i)}}for(let M=1;M<=n;M++)for(let y=1;y<=i;y++){let v=(i+1)*(M-1)+(y-1),b=(i+1)*M+(y-1),g=(i+1)*M+y,w=(i+1)*(M-1)+y;a.push(v,b,w),a.push(b,g,w)}this.setIndex(a),this.setAttribute("position",new At(l,3)),this.setAttribute("normal",new At(c,3)),this.setAttribute("uv",new At(h,2));function S(M,y,v,b,g){let w=Math.cos(M),R=Math.sin(M),A=v/y*M,T=Math.cos(A);g.x=b*(2+T)*.5*w,g.y=b*(2+T)*R*.5,g.z=b*Math.sin(A)*.5}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.tube,t.tubularSegments,t.radialSegments,t.p,t.q)}},Ja=class s extends $t{constructor(t=new uo(new D(-1,-1,0),new D(-1,1,0),new D(1,1,0)),e=64,n=1,i=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:i,closed:r};let o=t.computeFrenetFrames(e,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new D,l=new D,c=new et,h=new D,f=[],u=[],d=[],p=[];_(),this.setIndex(p),this.setAttribute("position",new At(f,3)),this.setAttribute("normal",new At(u,3)),this.setAttribute("uv",new At(d,2));function _(){for(let M=0;M<e;M++)x(M);x(r===!1?e:0),S(),m()}function x(M){h=t.getPointAt(M/e,h);let y=o.normals[M],v=o.binormals[M];for(let b=0;b<=i;b++){let g=b/i*Math.PI*2,w=Math.sin(g),R=-Math.cos(g);l.x=R*y.x+w*v.x,l.y=R*y.y+w*v.y,l.z=R*y.z+w*v.z,l.normalize(),u.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,f.push(a.x,a.y,a.z)}}function m(){for(let M=1;M<=e;M++)for(let y=1;y<=i;y++){let v=(i+1)*(M-1)+(y-1),b=(i+1)*M+(y-1),g=(i+1)*M+y,w=(i+1)*(M-1)+y;p.push(v,b,w),p.push(b,g,w)}}function S(){for(let M=0;M<=e;M++)for(let y=0;y<=i;y++)c.x=M/e,c.y=y/i,d.push(c.x,c.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this.tangents=t.tangents,this.normals=t.normals,this.binormals=t.binormals,this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new s(new Nh[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}},$a=class extends $t{constructor(t=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:t},t!==null){let e=[],n=new Set,i=new D,r=new D;if(t.index!==null){let o=t.attributes.position,a=t.index,l=t.groups;l.length===0&&(l=[{start:0,count:a.count,materialIndex:0}]);for(let c=0,h=l.length;c<h;++c){let f=l[c],u=f.start,d=f.count;for(let p=u,_=Math.min(a.count,u+d);p<_;p+=3)for(let x=0;x<3;x++){let m=a.getX(p+x),S=a.getX(p+(x+1)%3);i.fromBufferAttribute(o,m),r.fromBufferAttribute(o,S),Im(i,r,n)===!0&&(e.push(i.x,i.y,i.z),e.push(r.x,r.y,r.z))}}}else{let o=t.attributes.position;for(let a=0,l=o.count/3;a<l;a++)for(let c=0;c<3;c++){let h=3*a+c,f=3*a+(c+1)%3;i.fromBufferAttribute(o,h),r.fromBufferAttribute(o,f),Im(i,r,n)===!0&&(e.push(i.x,i.y,i.z),e.push(r.x,r.y,r.z))}}this.setAttribute("position",new At(e,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};function Im(s,t,e){let n=`${s.x},${s.y},${s.z}-${t.x},${t.y},${t.z}`,i=`${t.x},${t.y},${t.z}-${s.x},${s.y},${s.z}`;return e.has(n)===!0||e.has(i)===!0?!1:(e.add(n),e.add(i),!0)}var Pm=Object.freeze({__proto__:null,BoxGeometry:Ni,CapsuleGeometry:Pa,CircleGeometry:La,ConeGeometry:ao,CylinderGeometry:oo,DodecahedronGeometry:Da,EdgesGeometry:Na,ExtrudeGeometry:Va,IcosahedronGeometry:Ha,LatheGeometry:or,OctahedronGeometry:mo,PlaneGeometry:ar,PolyhedronGeometry:Qi,RingGeometry:Wa,ShapeGeometry:Xa,SphereGeometry:go,TetrahedronGeometry:qa,TorusGeometry:Ya,TorusKnotGeometry:Za,TubeGeometry:Ja,WireframeGeometry:$a}),Ka=class extends tn{constructor(t){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new Ct(0),this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.fog=t.fog,this}};function yr(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(Lm(i))i.isRenderTargetTexture?(Mt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(Lm(i[0])){let r=[];for(let o=0,a=i.length;o<a;o++)r[o]=i[o].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function An(s){let t={};for(let e=0;e<s.length;e++){let n=yr(s[e]);for(let i in n)t[i]=n[i]}return t}function Lm(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function Z_(s){let t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function jf(s){let t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:pe.workingColorSpace}var Qf={clone:yr,merge:An},J_=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,$_=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,jn=class extends tn{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=J_,this.fragmentShader=$_,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=yr(t.uniforms),this.uniformsGroups=Z_(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.linewidth=t.linewidth,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let i in this.uniforms){let o=this.uniforms[i].value;o&&o.isTexture?e.uniforms[i]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[i]={type:"m4",value:o.toArray()}:e.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let i=t.uniforms[n];switch(this.uniforms[n]={},i.type){case"t":this.uniforms[n].value=e[i.value]||null;break;case"c":this.uniforms[n].value=new Ct().setHex(i.value);break;case"v2":this.uniforms[n].value=new et().fromArray(i.value);break;case"v3":this.uniforms[n].value=new D().fromArray(i.value);break;case"v4":this.uniforms[n].value=new ye().fromArray(i.value);break;case"m3":this.uniforms[n].value=new Qt().fromArray(i.value);break;case"m4":this.uniforms[n].value=new jt().fromArray(i.value);break;default:this.uniforms[n].value=i.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},xo=class extends jn{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},_o=class extends tn{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ct(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ct(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},ws=class extends _o{constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new et(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new Ct(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Ct(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Ct(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(t){this._diffuseRoughness>0!=t>0&&this.version++,this._diffuseRoughness=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get reflectivity(){return Yt(2.5*(this.ior-1)/(this.ior+1),0,1)}set reflectivity(t){this.ior=(1+.4*t)/(1-.4*t)}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(t){this._retroreflectivity>0!=t>0&&this.version++,this._retroreflectivity=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}get iridescenceThicknessRange(){return pn('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(t){pn('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=t[0],this.iridescenceThicknessMaximum=t[1]}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.diffuseRoughness=t.diffuseRoughness,this.diffuseRoughnessMap=t.diffuseRoughnessMap,this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum,this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.retroreflectivity=t.retroreflectivity,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}},ja=class extends tn{constructor(t){super(),this.isMeshPhongMaterial=!0,this.type="MeshPhongMaterial",this.color=new Ct(16777215),this.specular=new Ct(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ct(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.combine=Co,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.specular.copy(t.specular),this.shininess=t.shininess,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.envMapIntensity=t.envMapIntensity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},Qa=class extends tn{constructor(t){super(),this.isMeshToonMaterial=!0,this.defines={TOON:""},this.type="MeshToonMaterial",this.color=new Ct(16777215),this.map=null,this.gradientMap=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ct(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.alphaMap=null,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.gradientMap=t.gradientMap,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.alphaMap=t.alphaMap,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},tl=class extends tn{constructor(t){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(t)}copy(t){return super.copy(t),this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.flatShading=t.flatShading,this}},el=class extends tn{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Ct(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ct(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.combine=Co,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.envMapIntensity=t.envMapIntensity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},yo=class extends tn{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Bf,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},vo=class extends tn{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},nl=class extends tn{constructor(t){super(),this.isMeshMatcapMaterial=!0,this.defines={MATCAP:""},this.type="MeshMatcapMaterial",this.color=new Ct(16777215),this.matcap=null,this.map=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=zi,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.alphaMap=null,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={MATCAP:""},this.color.copy(t.color),this.matcap=t.matcap,this.map=t.map,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.alphaMap=t.alphaMap,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.flatShading=t.flatShading,this.fog=t.fog,this}},il=class extends dn{constructor(t){super(),this.isLineDashedMaterial=!0,this.type="LineDashedMaterial",this.scale=1,this.dashSize=3,this.gapSize=1,this.setValues(t)}copy(t){return super.copy(t),this.scale=t.scale,this.dashSize=t.dashSize,this.gapSize=t.gapSize,this}};function di(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function Hr(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}function rg(s){function t(i,r){return s[i]-s[r]}let e=s.length,n=new Array(e);for(let i=0;i!==e;++i)n[i]=i;return n.sort(t),n}function Qd(s,t,e){let n=s.length,i=new s.constructor(n);for(let r=0,o=0;o!==n;++r){let a=e[r]*t;for(let l=0;l!==t;++l)i[o++]=s[a+l]}return i}function og(s,t,e,n){let i=1,r=s[0];for(;r!==void 0&&r[n]===void 0;)r=s[i++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(t.push(r.time),e.push(...o)),r=s[i++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(t.push(r.time),o.toArray(e,e.length)),r=s[i++];while(r!==void 0);else do o=r[n],o!==void 0&&(t.push(r.time),e.push(o)),r=s[i++];while(r!==void 0)}function K_(s,t,e,n,i=30){let r=s.clone();r.name=t;let o=[];for(let l=0;l<r.tracks.length;++l){let c=r.tracks[l],h=c.getValueSize(),f=[],u=[];for(let d=0;d<c.times.length;++d){let p=c.times[d]*i;if(!(p<e||p>=n)){f.push(c.times[d]);for(let _=0;_<h;++_)u.push(c.values[d*h+_])}}f.length!==0&&(c.times=di(f,c.times.constructor),c.values=di(u,c.values.constructor),o.push(c))}r.tracks=o;let a=1/0;for(let l=0;l<r.tracks.length;++l)a>r.tracks[l].times[0]&&(a=r.tracks[l].times[0]);for(let l=0;l<r.tracks.length;++l)r.tracks[l].shift(-1*a);return r.resetDuration(),r}function j_(s,t=0,e=s,n=30){n<=0&&(n=30);let i=e.tracks.length,r=t/n;for(let o=0;o<i;++o){let a=e.tracks[o],l=a.ValueTypeName;if(l==="bool"||l==="string")continue;let c=s.tracks.find(function(m){return m.name===a.name&&m.ValueTypeName===l});if(c===void 0)continue;let h=0,f=a.getValueSize();a.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline&&(h=f/3);let u=0,d=c.getValueSize();c.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline&&(u=d/3);let p=a.times.length-1,_;if(r<=a.times[0]){let m=h,S=f-h;_=a.values.slice(m,S)}else if(r>=a.times[p]){let m=p*f+h,S=m+f-h;_=a.values.slice(m,S)}else{let m=a.createInterpolant();m.evaluate(r),_=m.resultBuffer.slice()}l==="quaternion"&&new un().fromArray(_).normalize().conjugate().toArray(_);let x=c.times.length;for(let m=0;m<x;++m)if(l==="quaternion")for(let S=0;S<d;S+=4){let M=m*d+S;un.multiplyQuaternionsFlat(c.values,M,_,0,c.values,M)}else{let S=m*d+u,M=d-u*2;for(let y=0;y<M;++y)c.values[S+y]-=_[y]}}return s.blendMode=Wu,s}var Uh=class{static convertArray(t,e){return di(t,e)}static isTypedArray(t){return Y0(t)}static hasTangents(t){return Hr(t)}static getKeyframeOrder(t){return rg(t)}static sortedArray(t,e,n){return Qd(t,e,n)}static flattenJSON(t,e,n,i){og(t,e,n,i)}static subclip(t,e,n,i,r=30){return K_(t,e,n,i,r)}static makeClipAdditive(t,e=0,n=t,i=30){return j_(t,e,n,i)}},ts=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];t:{e:{let o;n:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=e[++n],t<i)break e}o=e.length;break n}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=e[--n-1],t>=r)break e}o=n,n=0;break n}break t}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let o=0;o!==i;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},sl=class extends ts{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:fs,endingEnd:fs}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,o=t+1,a=i[r],l=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case ps:r=t,a=2*e-n;break;case Yr:r=i.length-2,a=e+i[r]-i[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ps:o=t,l=2*n-e;break;case Yr:o=1,l=n+i[1]-i[0];break;default:o=t-1,l=e}let c=(n-e)*.5,h=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this._offsetPrev,f=this._offsetNext,u=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),_=p*p,x=_*p,m=-u*x+2*u*_-u*p,S=(1+u)*x+(-1.5-2*u)*_+(-.5+u)*p+1,M=(-1-d)*x+(1.5+d)*_+.5*p,y=d*x-d*_;for(let v=0;v!==a;++v)r[v]=m*o[h+v]+S*o[c+v]+M*o[l+v]+y*o[f+v];return r}},Mo=class extends ts{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=(n-e)/(i-e),f=1-h;for(let u=0;u!==a;++u)r[u]=o[c+u]*f+o[l+u]*h;return r}},rl=class extends ts{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},ol=class extends ts{interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this.inTangents,f=this.outTangents;if(!h||!f){let p=(n-e)/(i-e),_=1-p;for(let x=0;x!==a;++x)r[x]=o[c+x]*_+o[l+x]*p;return r}let u=a*2,d=t-1;for(let p=0;p!==a;++p){let _=o[c+p],x=o[l+p],m=d*u+p*2,S=f[m],M=f[m+1],y=t*u+p*2,v=h[y],b=h[y+1],g=t1(n,e,S,v,i);r[p]=ag(g,_,M,b,x)}return r}};function ag(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function Q_(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function t1(s,t,e,n,i){let r=(s-t)/(i-t);for(let o=0;o<8;o++){let a=ag(r,t,e,n,i)-s;if(Math.abs(a)<1e-10)break;let l=Q_(r,t,e,n,i);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var Nn=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=di(e,this.TimeBufferType),this.values=di(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:di(t.times,Array),values:di(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),Hr(t.settings)&&(n.settings={inTangents:di(t.settings.inTangents,Array),outTangents:di(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new rl(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Mo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new sl(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new ol(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case qr:e=this.InterpolantFactoryMethodDiscrete;break;case _a:e=this.InterpolantFactoryMethodLinear;break;case oa:e=this.InterpolantFactoryMethodSmooth;break;case xh:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Mt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return qr;case this.InterpolantFactoryMethodLinear:return _a;case this.InterpolantFactoryMethodSmooth:return oa;case this.InterpolantFactoryMethodBezier:return xh}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;Hr(this.settings)&&(Dm(this.settings.inTangents,t),Dm(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;Hr(this.settings)&&(Nm(this.settings.inTangents,t),Nm(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,o=i-1;for(;r!==i&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ot("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(Ot("KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Ot("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){Ot("KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(i!==void 0&&Y0(i))for(let a=0,l=i.length;a!==l;++a){let c=i[a];if(isNaN(c)){Ot("KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===oa,r=t.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=t[a],h=t[a+1];if(c!==h&&(a!==1||c!==t[0]))if(i)l=!0;else{let f=a*n,u=f-n,d=f+n;for(let p=0;p!==n;++p){let _=e[f+p];if(_!==e[u+p]||_!==e[d+p]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let f=a*n,u=o*n;for(let d=0;d!==n;++d)e[u+d]=e[f+d]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,Hr(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Dm(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function Nm(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Nn.prototype.ValueTypeName="";Nn.prototype.TimeBufferType=Float32Array;Nn.prototype.ValueBufferType=Float32Array;Nn.prototype.DefaultInterpolation=_a;var Ui=class extends Nn{constructor(t,e,n){super(t,e,n)}};Ui.prototype.ValueTypeName="bool";Ui.prototype.ValueBufferType=Array;Ui.prototype.DefaultInterpolation=qr;Ui.prototype.InterpolantFactoryMethodLinear=void 0;Ui.prototype.InterpolantFactoryMethodSmooth=void 0;var So=class extends Nn{constructor(t,e,n,i){super(t,e,n,i)}};So.prototype.ValueTypeName="color";var lr=class extends Nn{constructor(t,e,n,i){super(t,e,n,i)}};lr.prototype.ValueTypeName="number";var al=class extends ts{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-e)/(i-e),c=t*a;for(let h=c+a;c!==h;c+=4)un.slerpFlat(r,0,o,c-a,o,c,l);return r}},cr=class extends Nn{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new al(this.times,this.values,this.getValueSize(),t)}};cr.prototype.ValueTypeName="quaternion";cr.prototype.InterpolantFactoryMethodSmooth=void 0;var Fi=class extends Nn{constructor(t,e,n){super(t,e,n)}};Fi.prototype.ValueTypeName="string";Fi.prototype.ValueBufferType=Array;Fi.prototype.DefaultInterpolation=qr;Fi.prototype.InterpolantFactoryMethodLinear=void 0;Fi.prototype.InterpolantFactoryMethodSmooth=void 0;var bo=class extends Nn{constructor(t,e,n,i){super(t,e,n,i)}};bo.prototype.ValueTypeName="vector";var Ts=class{constructor(t="",e=-1,n=[],i=cc){this.name=t,this.tracks=n,this.duration=e,this.blendMode=i,this.uuid=ni(),this.userData={},this.duration<0&&this.resetDuration()}static parse(t){let e=[],n=t.tracks,i=1/(t.fps||1);for(let o=0,a=n.length;o!==a;++o)e.push(n1(n[o]).scale(i));let r=new this(t.name,t.duration,e,t.blendMode);return r.uuid=t.uuid,r.userData=JSON.parse(t.userData||"{}"),r}static toJSON(t){let e=[],n=t.tracks,i={name:t.name,duration:t.duration,tracks:e,uuid:t.uuid,blendMode:t.blendMode,userData:JSON.stringify(t.userData)};for(let r=0,o=n.length;r!==o;++r)e.push(Nn.toJSON(n[r]));return i}static CreateFromMorphTargetSequence(t,e,n,i){let r=e.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=rg(l);l=Qd(l,1,h),c=Qd(c,1,h),!i&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new lr(".morphTargetInfluences["+e[a].name+"]",l,c).scale(1/n))}return new this(t,-1,o)}static findByName(t,e){let n=t;if(!Array.isArray(t)){let i=t;n=i.geometry&&i.geometry.animations||i.animations}for(let i=0;i<n.length;i++)if(n[i].name===e)return n[i];return null}static CreateClipsFromMorphTargetSequences(t,e,n){let i={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=t.length;a<l;a++){let c=t[a],h=c.name.match(r);if(h&&h.length>1){let f=h[1],u=i[f];u||(i[f]=u=[]),u.push(c)}}let o=[];for(let a in i)o.push(this.CreateFromMorphTargetSequence(a,i[a],e,n));return o}resetDuration(){let t=this.tracks,e=0;for(let n=0,i=t.length;n!==i;++n){let r=this.tracks[n];e=Math.max(e,r.times[r.times.length-1])}return this.duration=e,this}trim(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].trim(0,this.duration);return this}validate(){let t=!0;for(let e=0;e<this.tracks.length;e++)t=t&&this.tracks[e].validate();return t}optimize(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].optimize();return this}clone(){let t=[];for(let n=0;n<this.tracks.length;n++)t.push(this.tracks[n].clone());let e=new this.constructor(this.name,this.duration,t,this.blendMode);return e.userData=JSON.parse(JSON.stringify(this.userData)),e}toJSON(){return this.constructor.toJSON(this)}};function e1(s){switch(s.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return lr;case"vector":case"vector2":case"vector3":case"vector4":return bo;case"color":return So;case"quaternion":return cr;case"bool":case"boolean":return Ui;case"string":return Fi}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+s)}function n1(s){if(s.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let t=e1(s.type);if(s.times===void 0){let n=[],i=[];og(s.keys,n,i,"value"),s.times=n,s.values=i}let e;return t.parse!==void 0?e=t.parse(s):e=new t(s.name,s.times,s.values,s.interpolation),Hr(s.settings)&&(e.settings={inTangents:di(s.settings.inTangents,Float32Array),outTangents:di(s.settings.outTangents,Float32Array)}),e}var pi={enabled:!1,files:{},add:function(s,t){this.enabled!==!1&&(Um(s)||(this.files[s]=t))},get:function(s){if(this.enabled!==!1&&!Um(s))return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};function Um(s){try{let t=s.slice(s.indexOf(":")+1);return new URL(t).protocol==="blob:"}catch{return!1}}var wo=class{constructor(t,e,n){let i=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&i.onStart!==void 0&&i.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,a),o===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return c.push(h,f),this},this.removeHandler=function(h){let f=c.indexOf(h);return f!==-1&&c.splice(f,2),this},this.getHandler=function(h){for(let f=0,u=c.length;f<u;f+=2){let d=c[f],p=c[f+1];if(d.global&&(d.lastIndex=0),d.test(h))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},tp=new wo,mn=class{constructor(t){this.manager=t!==void 0?t:tp,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};mn.DEFAULT_MATERIAL_NAME="__DEFAULT";var Zi={},tf=class extends Error{constructor(t,e){super(t),this.response=e}},Qn=class extends mn{constructor(t){super(t),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(t,e,n,i){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=pi.get(`file:${t}`);if(r!==void 0){this.manager.itemStart(t),setTimeout(()=>{e&&e(r),this.manager.itemEnd(t)},0);return}if(Zi[t]!==void 0){Zi[t].push({onLoad:e,onProgress:n,onError:i});return}Zi[t]=[],Zi[t].push({onLoad:e,onProgress:n,onError:i});let o=new Request(t,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&Mt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=Zi[t],f=c.body.getReader(),u=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),d=u?parseInt(u):0,p=d!==0,_=0,x=new ReadableStream({start(m){S();function S(){f.read().then(({done:M,value:y})=>{if(M)m.close();else{_+=y.byteLength;let v=new ProgressEvent("progress",{lengthComputable:p,loaded:_,total:d});for(let b=0,g=h.length;b<g;b++){let w=h[b];w.onProgress&&w.onProgress(v)}m.enqueue(y),S()}},M=>{m.error(M)})}}});return new Response(x)}else throw new tf(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let f=/charset="?([^;"\s]*)"?/i.exec(a),u=f&&f[1]?f[1].toLowerCase():void 0,d=new TextDecoder(u);return c.arrayBuffer().then(p=>d.decode(p))}}}).then(c=>{pi.add(`file:${t}`,c);let h=Zi[t];delete Zi[t];for(let f=0,u=h.length;f<u;f++){let d=h[f];d.onLoad&&d.onLoad(c)}}).catch(c=>{let h=Zi[t];if(h===void 0)throw this.manager.itemError(t),c;delete Zi[t];for(let f=0,u=h.length;f<u;f++){let d=h[f];d.onError&&d.onError(c)}this.manager.itemError(t)}).finally(()=>{this.manager.itemEnd(t)}),this.manager.itemStart(t)}setResponseType(t){return this.responseType=t,this}setMimeType(t){return this.mimeType=t,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Fh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=new Qn(this.manager);o.setPriority(this.priority),o.setCache(this.cache),o.setPath(this.path),o.setRequestHeader(this.requestHeader),o.setWithCredentials(this.withCredentials),o.load(t,function(a){try{e(r.parse(JSON.parse(a)))}catch(l){i?i(l):Ot(l),r.manager.itemError(t)}},n,i)}parse(t){let e=[];for(let n=0;n<t.length;n++){let i=Ts.parse(t[n]);e.push(i)}return e}},Oh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=[],a=new ir,l=new Qn(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(r.withCredentials);let c=0;function h(f){l.load(t[f],function(u){let d=r.parse(u,!0);o[f]={width:d.width,height:d.height,format:d.format,mipmaps:d.mipmaps},c+=1,c===6&&(d.mipmapCount===1&&(a.minFilter=ke),a.image=o,a.format=d.format,a.needsUpdate=!0,e&&e(a))},n,i)}if(Array.isArray(t))for(let f=0,u=t.length;f<u;++f)h(f);else l.load(t,function(f){let u=r.parse(f,!0);if(u.isCubemap){let d=u.mipmaps.length/u.mipmapCount;for(let p=0;p<d;p++){o[p]={mipmaps:[]};for(let _=0;_<u.mipmapCount;_++)o[p].mipmaps.push(u.mipmaps[p*u.mipmapCount+_]),o[p].format=u.format,o[p].width=u.width,o[p].height=u.height}a.image=o}else a.image.width=u.width,a.image.height=u.height,a.mipmaps=u.mipmaps;u.mipmapCount===1&&(a.minFilter=ke),a.format=u.format,a.needsUpdate=!0,e&&e(a)},n,i);return a}},Or=new WeakMap,As=class extends mn{constructor(t){super(t)}load(t,e,n,i){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=pi.get(`image:${t}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0);else{let f=Or.get(o);f===void 0&&(f=[],Or.set(o,f)),f.push({onLoad:e,onError:i})}return o}let a=$r("img");function l(){h(),e&&e(this);let f=Or.get(this)||[];for(let u=0;u<f.length;u++){let d=f[u];d.onLoad&&d.onLoad(this)}Or.delete(this),r.manager.itemEnd(t)}function c(f){h(),i&&i(f),pi.remove(`image:${t}`);let u=Or.get(this)||[];for(let d=0;d<u.length;d++){let p=u[d];p.onError&&p.onError(f)}Or.delete(this),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),pi.add(`image:${t}`,a),r.manager.itemStart(t),a.fetchPriority=this.priority,a.src=t,a}},Bh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=new vs;r.colorSpace=fn;let o=new As(this.manager);o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path);let a=0;function l(c){o.load(t[c],function(h){r.images[c]=h,a++,a===6&&(r.needsUpdate=!0,e&&e(r))},void 0,i)}for(let c=0;c<t.length;++c)l(c);return r}},zh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=new Ln,a=new Qn(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setResponseType("arraybuffer"),a.setRequestHeader(this.requestHeader),a.setPath(this.path),a.setWithCredentials(r.withCredentials),a.load(t,function(l){let c;try{c=r.parse(l)}catch(h){i!==void 0?i(h):Ot(h);return}r._applyTexData(o,c),e&&e(o,c)},n,i),o}createDataTexture(t){let e=new Ln;return this._applyTexData(e,this.parse(t)),e}_applyTexData(t,e){e.image!==void 0?t.image=e.image:e.data!==void 0&&(t.image.width=e.width,t.image.height=e.height,t.image.data=e.data),t.wrapS=e.wrapS!==void 0?e.wrapS:Pn,t.wrapT=e.wrapT!==void 0?e.wrapT:Pn,t.magFilter=e.magFilter!==void 0?e.magFilter:ke,t.minFilter=e.minFilter!==void 0?e.minFilter:ke,t.anisotropy=e.anisotropy!==void 0?e.anisotropy:1,e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.mipmaps!==void 0&&(t.mipmaps=e.mipmaps,t.minFilter=Bi),e.mipmapCount===1&&(t.minFilter=ke),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),t.needsUpdate=!0}},kh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=new Ze,o=new As(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},n,i),r}},xi=class extends we{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Ct(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},ll=class extends xi{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(we.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ct(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},Gd=new jt,Fm=new D,Om=new D,hr=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new et(512,512),this.mapType=Un,this.map=null,this.mapPass=null,this.matrix=new jt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Li,this._frameExtents=new et(1,1),this._viewportCount=1,this._viewports=[new ye(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;Fm.setFromMatrixPosition(t.matrixWorld),e.position.copy(Fm),Om.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Om),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,i){Gd.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(Gd,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,o=i?i.z/r.x:1,a=i?i.w/r.y:1,l=i?i.x/r.x:0,c=i?i.y/r.y:0;t.coordinateSystem===gs||t.reversedDepth?e.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):e.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),e.multiply(Gd)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this.filterNode=t.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.autoUpdate=this.autoUpdate,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},oh=new D,ah=new un,Ci=new D,ur=class extends we{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new jt,this.projectionMatrix=new jt,this.projectionMatrixInverse=new jt,this.coordinateSystem=Bn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(oh,ah,Ci),Ci.x===1&&Ci.y===1&&Ci.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(oh,ah,Ci.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){let i=super.updateWorldMatrix(t,e,n);return this.matrixWorld.decompose(oh,ah,Ci),Ci.x===1&&Ci.y===1&&Ci.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(oh,ah,Ci.set(1,1,1)).invert(),i}clone(){return new this.constructor().copy(this)}},us=new D,Bm=new et,zm=new et,rn=class extends ur{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Js*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Ys*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Js*2*Math.atan(Math.tan(Ys*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){us.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(us.x,us.y).multiplyScalar(-t/us.z),us.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(us.x,us.y).multiplyScalar(-t/us.z)}getViewSize(t,e){return this.getViewBounds(t,Bm,zm),e.subVectors(zm,Bm)}setViewOffset(t,e,n,i,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Ys*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*i/l,e-=o.offsetY*n/c,i*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},ef=class extends hr{constructor(){super(new rn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(t){let e=this.camera,n=Js*2*t.angle*this.focus,i=this.mapSize.width/this.mapSize.height*this.aspect,r=t.distance||e.far;(n!==e.fov||i!==e.aspect||r!==e.far)&&(e.fov=n,e.aspect=i,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this.aspect=t.aspect,this}toJSON(){let t=super.toJSON();return t.focus=this.focus,t.aspect=this.aspect,t}},cl=class extends xi{constructor(t,e,n=0,i=Math.PI/3,r=0,o=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(we.DEFAULT_UP),this.updateMatrix(),this.target=new we,this.distance=n,this.angle=i,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new ef}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.map=t.map,this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.distance=this.distance,e.object.angle=this.angle,e.object.decay=this.decay,e.object.penumbra=this.penumbra,e.object.target=this.target.uuid,this.map&&this.map.isTexture&&(e.object.map=this.map.toJSON(t).uuid),e.object.shadow=this.shadow.toJSON(),e}},nf=class extends hr{constructor(){super(new rn(90,1,.5,500)),this.isPointLightShadow=!0}},hl=class extends xi{constructor(t,e,n=0,i=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new nf}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.distance=this.distance,e.object.decay=this.decay,e.object.shadow=this.shadow.toJSON(),e}},dr=class extends ur{constructor(t=-1,e=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2,r=n-t,o=n+t,a=i+e,l=i-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},sf=class extends hr{constructor(){super(new dr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ul=class extends xi{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(we.DEFAULT_UP),this.updateMatrix(),this.target=new we,this.shadow=new sf}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}},dl=class extends xi{constructor(t,e){super(t,e),this.isAmbientLight=!0,this.type="AmbientLight"}},fl=class extends xi{constructor(t,e,n=10,i=10){super(t,e),this.isRectAreaLight=!0,this.type="RectAreaLight",this.width=n,this.height=i}get power(){return this.intensity*this.width*this.height*Math.PI}set power(t){this.intensity=t/(this.width*this.height*Math.PI)}copy(t,e){return super.copy(t,e),this.width=t.width,this.height=t.height,this}toJSON(t){let e=super.toJSON(t);return e.object.width=this.width,e.object.height=this.height,e}},To=class{constructor(){this.isSphericalHarmonics3=!0,this.coefficients=[];for(let t=0;t<9;t++)this.coefficients.push(new D)}set(t){for(let e=0;e<9;e++)this.coefficients[e].copy(t[e]);return this}zero(){for(let t=0;t<9;t++)this.coefficients[t].set(0,0,0);return this}getAt(t,e){let n=t.x,i=t.y,r=t.z,o=this.coefficients;return e.copy(o[0]).multiplyScalar(.282095),e.addScaledVector(o[1],.488603*i),e.addScaledVector(o[2],.488603*r),e.addScaledVector(o[3],.488603*n),e.addScaledVector(o[4],1.092548*(n*i)),e.addScaledVector(o[5],1.092548*(i*r)),e.addScaledVector(o[6],.315392*(3*r*r-1)),e.addScaledVector(o[7],1.092548*(n*r)),e.addScaledVector(o[8],.546274*(n*n-i*i)),e}getIrradianceAt(t,e){let n=t.x,i=t.y,r=t.z,o=this.coefficients;return e.copy(o[0]).multiplyScalar(.886227),e.addScaledVector(o[1],2*.511664*i),e.addScaledVector(o[2],2*.511664*r),e.addScaledVector(o[3],2*.511664*n),e.addScaledVector(o[4],2*.429043*n*i),e.addScaledVector(o[5],2*.429043*i*r),e.addScaledVector(o[6],.743125*r*r-.247708),e.addScaledVector(o[7],2*.429043*n*r),e.addScaledVector(o[8],.429043*(n*n-i*i)),e}add(t){for(let e=0;e<9;e++)this.coefficients[e].add(t.coefficients[e]);return this}addScaledSH(t,e){for(let n=0;n<9;n++)this.coefficients[n].addScaledVector(t.coefficients[n],e);return this}scale(t){for(let e=0;e<9;e++)this.coefficients[e].multiplyScalar(t);return this}lerp(t,e){for(let n=0;n<9;n++)this.coefficients[n].lerp(t.coefficients[n],e);return this}equals(t){for(let e=0;e<9;e++)if(!this.coefficients[e].equals(t.coefficients[e]))return!1;return!0}copy(t){return this.set(t.coefficients)}clone(){return new this.constructor().copy(this)}fromArray(t,e=0){let n=this.coefficients;for(let i=0;i<9;i++)n[i].fromArray(t,e+i*3);return this}toArray(t=[],e=0){let n=this.coefficients;for(let i=0;i<9;i++)n[i].toArray(t,e+i*3);return t}static getBasisAt(t,e){let n=t.x,i=t.y,r=t.z;e[0]=.282095,e[1]=.488603*i,e[2]=.488603*r,e[3]=.488603*n,e[4]=1.092548*n*i,e[5]=1.092548*i*r,e[6]=.315392*(3*r*r-1),e[7]=1.092548*n*r,e[8]=.546274*(n*n-i*i)}},pl=class extends xi{constructor(t=new To,e=1){super(void 0,e),pn('LightProbe: "LightProbe" has been removed. Use "LightProbeGrid" or "Scene.environment" instead.'),this.isLightProbe=!0,this.type="LightProbe",this.sh=t}copy(t,e){return super.copy(t,e),this.sh.copy(t.sh),this}toJSON(t){let e=super.toJSON(t);return e.object.sh=this.sh.toArray(),e}},km={},ml=class s extends mn{constructor(t){super(t),this.textures={}}load(t,e,n,i){let r=this,o=new Qn(r.manager);o.setPriority(r.priority),o.setCache(r.cache),o.setPath(r.path),o.setRequestHeader(r.requestHeader),o.setWithCredentials(r.withCredentials),o.load(t,function(a){try{e(r.parse(JSON.parse(a)))}catch(l){i?i(l):Ot(l),r.manager.itemError(t)}},n,i)}parse(t){let e=this.createMaterialFromType(t.type);return e.fromJSON(t,this.textures),e}setTextures(t){return this.textures=t,this}createMaterialFromType(t){return s.createMaterialFromType(t)}static createMaterialFromType(t){let n={ShadowMaterial:Ka,SpriteMaterial:Qr,RawShaderMaterial:xo,ShaderMaterial:jn,PointsMaterial:no,MeshPhysicalMaterial:ws,MeshStandardMaterial:_o,MeshPhongMaterial:ja,MeshToonMaterial:Qa,MeshNormalMaterial:tl,MeshLambertMaterial:el,MeshDepthMaterial:yo,MeshDistanceMaterial:vo,MeshBasicMaterial:Ii,MeshMatcapMaterial:nl,LineDashedMaterial:il,LineBasicMaterial:dn,Material:tn,...km}[t],i;return n===void 0?(pn(`MaterialLoader: Unknown material type "${t}". Use .registerMaterial() before starting the deserialization process.`),i=new tn):i=new n,i}static registerMaterial(t,e){km[t]=e}},Ao=class{static extractUrlBase(t){let e=t.lastIndexOf("/");return e===-1?"./":t.slice(0,e+1)}static resolveURL(t,e){return typeof t!="string"||t===""?"":(/^https?:\/\//i.test(e)&&/^\//.test(t)&&(e=e.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(t)||/^data:.*,.*$/i.test(t)||/^blob:.*$/i.test(t)?t:e+t)}},gl=class extends $t{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}},xl=class extends ys{constructor(t,e,n=1){super(t,e),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=n}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}clone(t){let e=super.clone(t);return e.meshPerAttribute=this.meshPerAttribute,e}toJSON(t){let e=super.toJSON(t);return e.isInstancedInterleavedBuffer=!0,e.meshPerAttribute=this.meshPerAttribute,e}},_l=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=new Qn(r.manager);o.setPriority(r.priority),o.setCache(r.cache),o.setPath(r.path),o.setRequestHeader(r.requestHeader),o.setWithCredentials(r.withCredentials),o.load(t,function(a){try{e(r.parse(JSON.parse(a)))}catch(l){i?i(l):Ot(l),r.manager.itemError(t)}},n,i)}parse(t){let e={},n={};function i(d,p){if(e[p]!==void 0)return e[p];let x=d.interleavedBuffers[p],m=r(d,x.buffer),S=Vr(x.type,m),M;return x.isInstancedInterleavedBuffer?M=new xl(S,x.stride,x.meshPerAttribute):M=new ys(S,x.stride),M.uuid=x.uuid,x.usage!==void 0&&M.setUsage(x.usage),e[p]=M,M}function r(d,p){if(n[p]!==void 0)return n[p];let x=d.arrayBuffers[p],m=new Uint32Array(x).buffer;return n[p]=m,m}let o=t.isInstancedBufferGeometry?new gl:new $t;t.isInstancedBufferGeometry&&typeof t.instanceCount=="number"&&(o.instanceCount=t.instanceCount);let a=t.data.index;if(a!==void 0){let d=Vr(a.type,a.array);o.setIndex(new Se(d,1))}let l=t.data.attributes;for(let d in l){let p=l[d],_;if(p.isInterleavedBufferAttribute){let x=i(t.data,p.data);_=new Ki(x,p.itemSize,p.offset,p.normalized)}else{let x=Vr(p.type,p.array);p.isInstancedBufferAttribute?_=new Pi(x,p.itemSize,p.normalized,p.meshPerAttribute):_=new Se(x,p.itemSize,p.normalized)}p.name!==void 0&&(_.name=p.name),p.usage!==void 0&&_.setUsage(p.usage),p.gpuType!==void 0&&(_.gpuType=p.gpuType),o.setAttribute(d,_)}let c=t.data.morphAttributes;if(c)for(let d in c){let p=c[d],_=[];for(let x=0,m=p.length;x<m;x++){let S=p[x],M;if(S.isInterleavedBufferAttribute){let y=i(t.data,S.data);M=new Ki(y,S.itemSize,S.offset,S.normalized)}else{let y=Vr(S.type,S.array);M=new Se(y,S.itemSize,S.normalized)}S.name!==void 0&&(M.name=S.name),S.usage!==void 0&&M.setUsage(S.usage),S.gpuType!==void 0&&(M.gpuType=S.gpuType),_.push(M)}o.morphAttributes[d]=_}t.data.morphTargetsRelative&&(o.morphTargetsRelative=!0);let f=t.data.groups||t.data.drawcalls||t.data.offsets;if(f!==void 0)for(let d=0,p=f.length;d!==p;++d){let _=f[d],x=_.count===null?1/0:_.count;o.addGroup(_.start,x,_.materialIndex)}let u=t.data.boundingSphere;return u!==void 0&&(o.boundingSphere=new Qe().fromJSON(u)),t.name&&(o.name=t.name),t.userData&&(o.userData=t.userData),o}},Vd={},Gh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=this.path===""?Ao.extractUrlBase(t):this.path;this.resourcePath=this.resourcePath||o;let a=new Qn(this.manager);a.setPriority(this.priority),a.setCache(this.cache),a.setPath(this.path),a.setRequestHeader(this.requestHeader),a.setWithCredentials(this.withCredentials),a.load(t,function(l){let c=null;try{c=JSON.parse(l)}catch(f){i!==void 0&&i(f),Ot("ObjectLoader: Can't parse "+t+".",f.message);return}let h=c.metadata;if(h===void 0||h.type===void 0||h.type.toLowerCase()==="geometry"){i!==void 0&&i(new Error("THREE.ObjectLoader: Can't load "+t)),Ot("ObjectLoader: Can't load "+t);return}r.parse(c,e)},n,i)}async loadAsync(t,e){let n=this,i=this.path===""?Ao.extractUrlBase(t):this.path;this.resourcePath=this.resourcePath||i;let r=new Qn(this.manager);r.setPriority(this.priority),r.setCache(this.cache),r.setPath(this.path),r.setRequestHeader(this.requestHeader),r.setWithCredentials(this.withCredentials);let o=await r.loadAsync(t,e),a;try{a=JSON.parse(o)}catch(c){throw new Error("THREE.ObjectLoader: Can't parse "+t+". "+c.message)}let l=a.metadata;if(l===void 0||l.type===void 0||l.type.toLowerCase()==="geometry")throw new Error("THREE.ObjectLoader: Can't load "+t);return await n.parseAsync(a)}parse(t,e){let n=this.parseAnimations(t.animations),i=this.parseShapes(t.shapes),r=this.parseGeometries(t.geometries,i),o=this.parseImages(t.images,function(){e!==void 0&&e(c)}),a=this.parseTextures(t.textures,o),l=this.parseMaterials(t.materials,a),c=this.parseObject(t.object,r,l,a,n),h=this.parseSkeletons(t.skeletons,c);if(this.bindSkeletons(c,h),this.bindLightTargets(c),e!==void 0){let f=!1;for(let u in o)if(o[u].data instanceof HTMLImageElement){f=!0;break}f===!1&&e(c)}return c}async parseAsync(t){let e=this.parseAnimations(t.animations),n=this.parseShapes(t.shapes),i=this.parseGeometries(t.geometries,n),r=await this.parseImagesAsync(t.images),o=this.parseTextures(t.textures,r),a=this.parseMaterials(t.materials,o),l=this.parseObject(t.object,i,a,o,e),c=this.parseSkeletons(t.skeletons,l);return this.bindSkeletons(l,c),this.bindLightTargets(l),l}static registerGeometry(t,e){Vd[t]=e}parseShapes(t){let e={};if(t!==void 0)for(let n=0,i=t.length;n<i;n++){let r=new bs().fromJSON(t[n]);e[r.uuid]=r}return e}parseSkeletons(t,e){let n={},i={};if(e.traverse(function(r){r.isBone&&(i[r.uuid]=r)}),t!==void 0)for(let r=0,o=t.length;r<o;r++){let a=new Aa().fromJSON(t[r],i);n[a.uuid]=a}return n}parseGeometries(t,e){let n={};if(t!==void 0){let i=new _l;for(let r=0,o=t.length;r<o;r++){let a,l=t[r];switch(l.type){case"BufferGeometry":case"InstancedBufferGeometry":a=i.parse(l);break;default:l.type in Pm?a=Pm[l.type].fromJSON(l,e):l.type in Vd?a=Vd[l.type].fromJSON(l,e):Mt(`ObjectLoader: Unknown geometry type "${l.type}". Use .registerGeometry() before starting the deserialization process.`)}a.uuid=l.uuid,l.name!==void 0&&(a.name=l.name),l.userData!==void 0&&(a.userData=l.userData),n[l.uuid]=a}}return n}parseMaterials(t,e){let n={},i={};if(t!==void 0){let r=new ml;r.setTextures(e);for(let o=0,a=t.length;o<a;o++){let l=t[o];n[l.uuid]===void 0&&(n[l.uuid]=r.parse(l)),i[l.uuid]=n[l.uuid]}}return i}parseAnimations(t){let e={};if(t!==void 0)for(let n=0;n<t.length;n++){let i=t[n],r=Ts.parse(i);e[r.uuid]=r}return e}parseImages(t,e){let n=this,i={},r;function o(l){return l=n.manager.resolveURL(l),n.manager.itemStart(l),r.load(l,function(){n.manager.itemEnd(l)},void 0,function(){n.manager.itemError(l),n.manager.itemEnd(l)})}function a(l){if(typeof l=="string"){let c=l,h=/^(\/\/)|([a-z]+:(\/\/)?)/i.test(c)?c:n.resourcePath+c;return o(h)}else return l.data?{data:Vr(l.type,l.data),width:l.width,height:l.height}:null}if(t!==void 0&&t.length>0){let l=new wo(e);r=new As(l),r.setPriority(this.priority),r.setCache(this.cache),r.setCrossOrigin(this.crossOrigin);for(let c=0,h=t.length;c<h;c++){let f=t[c],u=f.url;if(Array.isArray(u)){let d=[];for(let p=0,_=u.length;p<_;p++){let x=u[p],m=a(x);m!==null&&(m instanceof HTMLImageElement?d.push(m):d.push(new Ln(m.data,m.width,m.height)))}i[f.uuid]=new Wn(d)}else{let d=a(f.url);i[f.uuid]=new Wn(d)}}}return i}async parseImagesAsync(t){let e=this,n={},i;async function r(o){if(typeof o=="string"){let a=o,l=/^(\/\/)|([a-z]+:(\/\/)?)/i.test(a)?a:e.resourcePath+a;return await i.loadAsync(l)}else return o.data?{data:Vr(o.type,o.data),width:o.width,height:o.height}:null}if(t!==void 0&&t.length>0){i=new As(this.manager),i.setPriority(this.priority),i.setCache(this.cache),i.setCrossOrigin(this.crossOrigin);for(let o=0,a=t.length;o<a;o++){let l=t[o],c=l.url;if(Array.isArray(c)){let h=[];for(let f=0,u=c.length;f<u;f++){let d=c[f],p=await r(d);p!==null&&(p instanceof HTMLImageElement?h.push(p):h.push(new Ln(p.data,p.width,p.height)))}n[l.uuid]=new Wn(h)}else{let h=await r(l.url);n[l.uuid]=new Wn(h)}}}return n}parseTextures(t,e){function n(r,o){return typeof r=="number"?r:(Mt("ObjectLoader.parseTexture: Constant should be in numeric form.",r),o[r])}let i={};if(t!==void 0)for(let r=0,o=t.length;r<o;r++){let a=t[r];a.image===void 0&&Mt('ObjectLoader: No "image" specified for',a.uuid),e[a.image]===void 0&&Mt("ObjectLoader: Undefined image",a.image);let l=e[a.image],c=l.data,h;Array.isArray(c)?(h=new vs,c.length===6&&(h.needsUpdate=!0)):(c&&c.data?h=new Ln:h=new Ze,c&&(h.needsUpdate=!0)),h.source=l,h.uuid=a.uuid,a.name!==void 0&&(h.name=a.name),a.mapping!==void 0&&(h.mapping=n(a.mapping,i1)),a.channel!==void 0&&(h.channel=a.channel),a.offset!==void 0&&h.offset.fromArray(a.offset),a.repeat!==void 0&&h.repeat.fromArray(a.repeat),a.center!==void 0&&h.center.fromArray(a.center),a.rotation!==void 0&&(h.rotation=a.rotation),a.wrap!==void 0&&(h.wrapS=n(a.wrap[0],Gm),h.wrapT=n(a.wrap[1],Gm)),a.format!==void 0&&(h.format=a.format),a.internalFormat!==void 0&&(h.internalFormat=a.internalFormat),a.type!==void 0&&(h.type=a.type),a.colorSpace!==void 0&&(h.colorSpace=a.colorSpace),a.minFilter!==void 0&&(h.minFilter=n(a.minFilter,Vm)),a.magFilter!==void 0&&(h.magFilter=n(a.magFilter,Vm)),a.anisotropy!==void 0&&(h.anisotropy=a.anisotropy),a.flipY!==void 0&&(h.flipY=a.flipY),a.generateMipmaps!==void 0&&(h.generateMipmaps=a.generateMipmaps),a.mipmapsAutoUpdate!==void 0&&(h.mipmapsAutoUpdate=a.mipmapsAutoUpdate),a.premultiplyAlpha!==void 0&&(h.premultiplyAlpha=a.premultiplyAlpha),a.unpackAlignment!==void 0&&(h.unpackAlignment=a.unpackAlignment),a.compareFunction!==void 0&&(h.compareFunction=a.compareFunction),a.normalized!==void 0&&(h.normalized=a.normalized),a.userData!==void 0&&(h.userData=a.userData),i[a.uuid]=h}return i}parseObject(t,e,n,i,r){let o;function a(u){return e[u]===void 0&&Mt("ObjectLoader: Undefined geometry",u),e[u]}function l(u){if(u!==void 0){if(Array.isArray(u)){let d=[];for(let p=0,_=u.length;p<_;p++){let x=u[p];n[x]===void 0&&Mt("ObjectLoader: Undefined material",x),d.push(n[x])}return d}return n[u]===void 0&&Mt("ObjectLoader: Undefined material",u),n[u]}}function c(u){return i[u]===void 0&&Mt("ObjectLoader: Undefined texture",u),i[u]}let h,f;switch(t.type){case"Scene":o=new Sa,t.background!==void 0&&(Number.isInteger(t.background)?o.background=new Ct(t.background):o.background=c(t.background)),t.environment!==void 0&&(o.environment=c(t.environment)),t.fog!==void 0&&(t.fog.type==="Fog"?o.fog=new Ma(t.fog.color,t.fog.near,t.fog.far):t.fog.type==="FogExp2"&&(o.fog=new va(t.fog.color,t.fog.density)),t.fog.name!==""&&(o.fog.name=t.fog.name)),t.backgroundBlurriness!==void 0&&(o.backgroundBlurriness=t.backgroundBlurriness),t.backgroundIntensity!==void 0&&(o.backgroundIntensity=t.backgroundIntensity),t.backgroundRotation!==void 0&&o.backgroundRotation.fromArray(t.backgroundRotation),t.environmentIntensity!==void 0&&(o.environmentIntensity=t.environmentIntensity),t.environmentRotation!==void 0&&o.environmentRotation.fromArray(t.environmentRotation);break;case"PerspectiveCamera":o=new rn(t.fov,t.aspect,t.near,t.far),t.focus!==void 0&&(o.focus=t.focus),t.zoom!==void 0&&(o.zoom=t.zoom),t.filmGauge!==void 0&&(o.filmGauge=t.filmGauge),t.filmOffset!==void 0&&(o.filmOffset=t.filmOffset),t.view!==void 0&&(o.view=Object.assign({},t.view)),o.updateProjectionMatrix();break;case"OrthographicCamera":o=new dr(t.left,t.right,t.top,t.bottom,t.near,t.far),t.zoom!==void 0&&(o.zoom=t.zoom),t.view!==void 0&&(o.view=Object.assign({},t.view)),o.updateProjectionMatrix();break;case"AmbientLight":o=new dl(t.color,t.intensity);break;case"DirectionalLight":o=new ul(t.color,t.intensity),o.target=t.target||"";break;case"PointLight":o=new hl(t.color,t.intensity,t.distance,t.decay);break;case"RectAreaLight":o=new fl(t.color,t.intensity,t.width,t.height);break;case"SpotLight":o=new cl(t.color,t.intensity,t.distance,t.angle,t.penumbra,t.decay),o.target=t.target||"",t.map!==void 0&&(o.map=c(t.map));break;case"HemisphereLight":o=new ll(t.color,t.groundColor,t.intensity);break;case"LightProbe":let u=new To().fromArray(t.sh);o=new pl(u,t.intensity);break;case"SkinnedMesh":h=a(t.geometry),f=l(t.material),o=new Ta(h,f),t.bindMode!==void 0&&(o.bindMode=t.bindMode),t.bindMatrix!==void 0&&o.bindMatrix.fromArray(t.bindMatrix),t.skeleton!==void 0&&(o.skeleton=t.skeleton);break;case"Mesh":h=a(t.geometry),f=l(t.material),o=new We(h,f);break;case"InstancedMesh":h=a(t.geometry),f=l(t.material);let d=t.count,p=t.instanceMatrix,_=t.instanceColor;o=new nr(h,f,d),o.instanceMatrix=new Pi(new Float32Array(p.array),16),_!==void 0&&(o.instanceColor=new Pi(new Float32Array(_.array),_.itemSize)),t.morphTexture!==void 0&&(o.morphTexture=c(t.morphTexture.uuid));break;case"BatchedMesh":h=a(t.geometry),f=l(t.material),o=new Ea(t.maxInstanceCount,t.maxVertexCount,t.maxIndexCount,f),o.geometry=h,o.perObjectFrustumCulled=t.perObjectFrustumCulled,o.sortObjects=t.sortObjects,o._drawRanges=t.drawRanges,o._reservedRanges=t.reservedRanges,o._geometryInfo=t.geometryInfo.map(x=>{let m=null,S=null;return x.boundingBox!==void 0&&(m=new on().fromJSON(x.boundingBox)),x.boundingSphere!==void 0&&(S=new Qe().fromJSON(x.boundingSphere)),{...x,boundingBox:m,boundingSphere:S}}),o._instanceInfo=t.instanceInfo,o._availableInstanceIds=t.availableInstanceIds.slice().sort((x,m)=>x-m),o._availableGeometryIds=t.availableGeometryIds.slice().sort((x,m)=>x-m),o._nextIndexStart=t.nextIndexStart,o._nextVertexStart=t.nextVertexStart,o._geometryCount=t.geometryCount,o._maxInstanceCount=t.maxInstanceCount,o._maxVertexCount=t.maxVertexCount,o._maxIndexCount=t.maxIndexCount,o._geometryInitialized=t.geometryInitialized,o._matricesTexture=c(t.matricesTexture.uuid),o._indirectTexture=c(t.indirectTexture.uuid),t.colorsTexture!==void 0&&(o._colorsTexture=c(t.colorsTexture.uuid)),t.boundingSphere!==void 0&&(o.boundingSphere=new Qe().fromJSON(t.boundingSphere)),t.boundingBox!==void 0&&(o.boundingBox=new on().fromJSON(t.boundingBox));break;case"LOD":o=new wa;break;case"Line":o=new gi(a(t.geometry),l(t.material));break;case"LineLoop":o=new Ra(a(t.geometry),l(t.material));break;case"LineSegments":o=new Xn(a(t.geometry),l(t.material));break;case"PointCloud":case"Points":o=new Ca(a(t.geometry),l(t.material));break;case"Sprite":o=new ba(l(t.material)),t.center!==void 0&&o.center.fromArray(t.center);break;case"Group":o=new fi;break;case"Bone":o=new to;break;default:o=new we}if(o.uuid=t.uuid,t.name!==void 0&&(o.name=t.name),t.pivot!==void 0&&(o.pivot=new D().fromArray(t.pivot)),t.matrix!==void 0?(o.matrix.fromArray(t.matrix),t.matrixAutoUpdate!==void 0&&(o.matrixAutoUpdate=t.matrixAutoUpdate),o.matrixAutoUpdate&&(o.matrix.decompose(o.position,o.quaternion,o.scale),o.pivot!==null&&o.position.copy(o.pivot).applyMatrix4(o.matrix).sub(o.pivot))):(t.position!==void 0&&o.position.fromArray(t.position),t.rotation!==void 0&&o.rotation.fromArray(t.rotation),t.quaternion!==void 0&&o.quaternion.fromArray(t.quaternion),t.scale!==void 0&&o.scale.fromArray(t.scale)),t.matrixWorldAutoUpdate!==void 0&&(o.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate),t.up!==void 0&&o.up.fromArray(t.up),t.morphTargetDictionary!==void 0&&(o.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),t.morphTargetInfluences!==void 0&&(o.morphTargetInfluences=t.morphTargetInfluences.slice()),t.castShadow!==void 0&&(o.castShadow=t.castShadow),t.receiveShadow!==void 0&&(o.receiveShadow=t.receiveShadow),t.shadow&&(t.shadow.intensity!==void 0&&(o.shadow.intensity=t.shadow.intensity),t.shadow.bias!==void 0&&(o.shadow.bias=t.shadow.bias),t.shadow.normalBias!==void 0&&(o.shadow.normalBias=t.shadow.normalBias),t.shadow.radius!==void 0&&(o.shadow.radius=t.shadow.radius),t.shadow.autoUpdate!==void 0&&(o.shadow.autoUpdate=t.shadow.autoUpdate),t.shadow.blurSamples!==void 0&&(o.shadow.blurSamples=t.shadow.blurSamples),t.shadow.focus!==void 0&&(o.shadow.focus=t.shadow.focus),t.shadow.aspect!==void 0&&(o.shadow.aspect=t.shadow.aspect),t.shadow.mapSize!==void 0&&o.shadow.mapSize.fromArray(t.shadow.mapSize),t.shadow.mapType!==void 0&&(o.shadow.mapType=t.shadow.mapType),t.shadow.camera!==void 0&&(o.shadow.camera=this.parseObject(t.shadow.camera))),t.visible!==void 0&&(o.visible=t.visible),t.frustumCulled!==void 0&&(o.frustumCulled=t.frustumCulled),t.renderOrder!==void 0&&(o.renderOrder=t.renderOrder),t.static!==void 0&&(o.static=t.static),t.count!==void 0&&(o.count=t.count),t.userData!==void 0&&(o.userData=t.userData),t.layers!==void 0&&(o.layers.mask=t.layers),t.children!==void 0){let u=t.children;for(let d=0;d<u.length;d++)o.add(this.parseObject(u[d],e,n,i,r))}if(t.animations!==void 0){let u=t.animations;for(let d=0;d<u.length;d++){let p=u[d];o.animations.push(r[p])}}if(t.type==="LOD"){t.autoUpdate!==void 0&&(o.autoUpdate=t.autoUpdate),t.transition!==void 0&&(o.transition=t.transition);let u=t.levels;for(let d=0;d<u.length;d++){let p=u[d],_=o.getObjectByProperty("uuid",p.object);_!==void 0&&o.addLevel(_,p.distance,p.hysteresis)}}return o}bindSkeletons(t,e){Object.keys(e).length!==0&&t.traverse(function(n){if(n.isSkinnedMesh===!0&&n.skeleton!==void 0){let i=e[n.skeleton];i===void 0?Mt("ObjectLoader: No skeleton found with UUID:",n.skeleton):n.bind(i,n.bindMatrix)}})}bindLightTargets(t){t.traverse(function(e){if(e.isDirectionalLight||e.isSpotLight){let n=e.target,i=t.getObjectByProperty("uuid",n);i!==void 0?e.target=i:e.target=new we}})}},i1={UVMapping:Tl,CubeReflectionMapping:ti,CubeRefractionMapping:Oi,EquirectangularReflectionMapping:gr,EquirectangularRefractionMapping:xr},Gm={RepeatWrapping:ms,ClampToEdgeWrapping:Pn,MirroredRepeatWrapping:Xr},Vm={NearestFilter:De,NearestMipmapNearestFilter:Io,NearestMipmapLinearFilter:Al,LinearFilter:ke,LinearMipmapNearestFilter:Ou,LinearMipmapLinearFilter:Bi},Hd=new WeakMap,Vh=class extends mn{constructor(t){super(t),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&Mt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&Mt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(t){return this.options=t,this}load(t,e,n,i){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=pi.get(`image-bitmap:${t}`);if(o!==void 0){if(r.manager.itemStart(t),o.then){o.then(c=>{Hd.has(o)===!0?(i&&i(Hd.get(o)),r.manager.itemError(t),r.manager.itemEnd(t)):(e&&e(c),r.manager.itemEnd(t))});return}setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(t,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return pi.add(`image-bitmap:${t}`,c),e&&e(c),r.manager.itemEnd(t),c}).catch(function(c){i&&i(c),Hd.set(l,c),pi.remove(`image-bitmap:${t}`),r.manager.itemError(t),r.manager.itemEnd(t)});pi.add(`image-bitmap:${t}`,l),r.manager.itemStart(t)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},lh,Eo=class{static getContext(){return lh===void 0&&(lh=new(window.AudioContext||window.webkitAudioContext)),lh}static setContext(t){lh=t}},Hh=class extends mn{constructor(t){super(t)}load(t,e,n,i){let r=this,o=new Qn(this.manager);o.setPriority(this.priority),o.setCache(this.cache),o.setResponseType("arraybuffer"),o.setPath(this.path),o.setRequestHeader(this.requestHeader),o.setWithCredentials(this.withCredentials),o.load(t,function(l){try{let c=l.slice(0),h=Eo.getContext(),f=t+"#decode";r.manager.itemStart(f),h.decodeAudioData(c,function(u){e(u),r.manager.itemEnd(f)}).catch(function(u){a(u),r.manager.itemEnd(f)})}catch(c){a(c)}},n,i);function a(l){i?i(l):Ot(l),r.manager.itemError(t)}}},Hm=new jt,Wm=new jt,Gs=new jt,Wh=class{constructor(){this.type="StereoCamera",this.aspect=1,this.eyeSep=.064,this.cameraL=new rn,this.cameraL.layers.enable(1),this.cameraL.matrixAutoUpdate=!1,this.cameraR=new rn,this.cameraR.layers.enable(2),this.cameraR.matrixAutoUpdate=!1,this._cache={focus:null,fov:null,aspect:null,near:null,far:null,zoom:null,eyeSep:null}}update(t){let e=this._cache;if(e.focus!==t.focus||e.fov!==t.fov||e.aspect!==t.aspect*this.aspect||e.near!==t.near||e.far!==t.far||e.zoom!==t.zoom||e.eyeSep!==this.eyeSep){e.focus=t.focus,e.fov=t.fov,e.aspect=t.aspect*this.aspect,e.near=t.near,e.far=t.far,e.zoom=t.zoom,e.eyeSep=this.eyeSep,Gs.copy(t.projectionMatrix);let i=e.eyeSep/2,r=i*e.near/e.focus,o=e.near*Math.tan(Ys*e.fov*.5)/e.zoom,a,l;Wm.elements[12]=-i,Hm.elements[12]=i,a=-o*e.aspect+r,l=o*e.aspect+r,Gs.elements[0]=2*e.near/(l-a),Gs.elements[8]=(l+a)/(l-a),this.cameraL.projectionMatrix.copy(Gs),a=-o*e.aspect-r,l=o*e.aspect-r,Gs.elements[0]=2*e.near/(l-a),Gs.elements[8]=(l+a)/(l-a),this.cameraR.projectionMatrix.copy(Gs)}this.cameraL.matrix.copy(t.matrixWorld).multiply(Wm),this.cameraL.matrixWorldNeedsUpdate=!0,this.cameraR.matrix.copy(t.matrixWorld).multiply(Hm),this.cameraR.matrixWorldNeedsUpdate=!0}},Br=-90,zr=1,fr=class extends we{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let i=new rn(Br,zr,t,e);i.layers=this.layers,this.add(i);let r=new rn(Br,zr,t,e);r.layers=this.layers,this.add(r);let o=new rn(Br,zr,t,e);o.layers=this.layers,this.add(o);let a=new rn(Br,zr,t,e);a.layers=this.layers,this.add(a);let l=new rn(Br,zr,t,e);l.layers=this.layers,this.add(l);let c=new rn(Br,zr,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,i,r,o,a,l]=e;for(let c of e)this.remove(c);if(t===Bn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===gs)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,f=t.getRenderTarget(),u=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let x=!1;t.isWebGLRenderer===!0?x=t.state.buffers.depth.getReversed():x=t.reversedDepthBuffer,t.setRenderTarget(n,0,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,2,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,3,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),n.texture.mipmapsAutoUpdate=_,t.setRenderTarget(n,5,i),x&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(f,u,d),t.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},yl=class extends rn{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}},vl=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(t){this._document=t,t.hidden!==void 0&&(this._pageVisibilityHandler=s1.bind(this),t.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(t){return this._timescale=t,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(t){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(t!==void 0?t:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};function s1(){this._document.hidden===!1&&this.reset()}var Vs=new D,Wd=new un,r1=new D,Hs=new D,Ws=new D,Xh=class extends we{constructor(){super(),this.type="AudioListener",this.context=Eo.getContext(),this.gain=this.context.createGain(),this.gain.connect(this.context.destination),this.filter=null,this.timeDelta=0,this._timer=new vl}getInput(){return this.gain}removeFilter(){return this.filter!==null&&(this.gain.disconnect(this.filter),this.filter.disconnect(this.context.destination),this.gain.connect(this.context.destination),this.filter=null),this}getFilter(){return this.filter}setFilter(t){return this.filter!==null?(this.gain.disconnect(this.filter),this.filter.disconnect(this.context.destination)):this.gain.disconnect(this.context.destination),this.filter=t,this.gain.connect(this.filter),this.filter.connect(this.context.destination),this}getMasterVolume(){return this.gain.gain.value}setMasterVolume(t){return this.gain.gain.setTargetAtTime(t,this.context.currentTime,.01),this}updateMatrixWorld(t){super.updateMatrixWorld(t),this._timer.update();let e=this.context.listener;if(this.timeDelta=this._timer.getDelta(),this.matrixWorld.decompose(Vs,Wd,r1),Hs.set(0,0,-1).applyQuaternion(Wd),Ws.set(0,1,0).applyQuaternion(Wd),e.positionX){let n=this.context.currentTime+this.timeDelta;e.positionX.linearRampToValueAtTime(Vs.x,n),e.positionY.linearRampToValueAtTime(Vs.y,n),e.positionZ.linearRampToValueAtTime(Vs.z,n),e.forwardX.linearRampToValueAtTime(Hs.x,n),e.forwardY.linearRampToValueAtTime(Hs.y,n),e.forwardZ.linearRampToValueAtTime(Hs.z,n),e.upX.linearRampToValueAtTime(Ws.x,n),e.upY.linearRampToValueAtTime(Ws.y,n),e.upZ.linearRampToValueAtTime(Ws.z,n)}else e.setPosition(Vs.x,Vs.y,Vs.z),e.setOrientation(Hs.x,Hs.y,Hs.z,Ws.x,Ws.y,Ws.z)}},Ml=class extends we{constructor(t){super(),this.type="Audio",this.listener=t,this.context=t.context,this.gain=this.context.createGain(),this.gain.connect(t.getInput()),this.autoplay=!1,this.buffer=null,this.detune=0,this.loop=!1,this.loopStart=0,this.loopEnd=0,this.offset=0,this.duration=void 0,this.playbackRate=1,this.isPlaying=!1,this.hasPlaybackControl=!0,this.source=null,this.sourceType="empty",this._startedAt=0,this._progress=0,this._connected=!1,this.filters=[]}getOutput(){return this.gain}setNodeSource(t){return this.hasPlaybackControl=!1,this.sourceType="audioNode",this.source=t,this.connect(),this}setMediaElementSource(t){return this.hasPlaybackControl=!1,this.sourceType="mediaNode",this.source=this.context.createMediaElementSource(t),this.connect(),this}setMediaStreamSource(t){return this.hasPlaybackControl=!1,this.sourceType="mediaStreamNode",this.source=this.context.createMediaStreamSource(t),this.connect(),this}setBuffer(t){return this.buffer=t,this.sourceType="buffer",this.autoplay&&this.play(),this}play(t=0){if(this.isPlaying===!0){Mt("Audio: Audio is already playing.");return}if(this.hasPlaybackControl===!1){Mt("Audio: this Audio has no playback control.");return}this._startedAt=this.context.currentTime+t;let e=this.context.createBufferSource();return e.buffer=this.buffer,e.loop=this.loop,e.loopStart=this.loopStart,e.loopEnd=this.loopEnd,e.onended=this.onEnded.bind(this),e.start(this._startedAt,this._progress+this.offset,this.duration),this.isPlaying=!0,this.source=e,this.setDetune(this.detune),this.setPlaybackRate(this.playbackRate),this.connect()}pause(){if(this.hasPlaybackControl===!1){Mt("Audio: this Audio has no playback control.");return}return this.isPlaying===!0&&(this._progress+=Math.max(this.context.currentTime-this._startedAt,0)*this.playbackRate,this.loop===!0&&(this._progress=this._progress%(this.duration||this.buffer.duration)),this.source.stop(),this.source.onended=null,this.isPlaying=!1),this}stop(t=0){if(this.hasPlaybackControl===!1){Mt("Audio: this Audio has no playback control.");return}return this._progress=0,this.source!==null&&(this.source.stop(this.context.currentTime+t),this.source.onended=null),this.isPlaying=!1,this}connect(){if(this.filters.length>0){this.source.connect(this.filters[0]);for(let t=1,e=this.filters.length;t<e;t++)this.filters[t-1].connect(this.filters[t]);this.filters[this.filters.length-1].connect(this.getOutput())}else this.source.connect(this.getOutput());return this._connected=!0,this}disconnect(){if(this._connected!==!1){if(this.filters.length>0){this.source.disconnect(this.filters[0]);for(let t=1,e=this.filters.length;t<e;t++)this.filters[t-1].disconnect(this.filters[t]);this.filters[this.filters.length-1].disconnect(this.getOutput())}else this.source.disconnect(this.getOutput());return this._connected=!1,this}}getFilters(){return this.filters}setFilters(t){return t||(t=[]),this._connected===!0?(this.disconnect(),this.filters=t.slice(),this.connect()):this.filters=t.slice(),this}setDetune(t){return this.detune=t,this.isPlaying===!0&&this.source.detune!==void 0&&this.source.detune.setTargetAtTime(this.detune,this.context.currentTime,.01),this}getDetune(){return this.detune}getFilter(){return this.getFilters()[0]}setFilter(t){return this.setFilters(t?[t]:[])}setPlaybackRate(t){if(this.hasPlaybackControl===!1){Mt("Audio: this Audio has no playback control.");return}return this.playbackRate=t,this.isPlaying===!0&&this.source.playbackRate.setTargetAtTime(this.playbackRate,this.context.currentTime,.01),this}getPlaybackRate(){return this.playbackRate}onEnded(){this.isPlaying=!1,this._progress=0}getLoop(){return this.hasPlaybackControl===!1?(Mt("Audio: this Audio has no playback control."),!1):this.loop}setLoop(t){if(this.hasPlaybackControl===!1){Mt("Audio: this Audio has no playback control.");return}return this.loop=t,this.isPlaying===!0&&(this.source.loop=this.loop),this}setLoopStart(t){return this.loopStart=t,this}setLoopEnd(t){return this.loopEnd=t,this}getVolume(){return this.gain.gain.value}setVolume(t){return this.gain.gain.setTargetAtTime(t,this.context.currentTime,.01),this}copy(t,e){return super.copy(t,e),t.sourceType!=="buffer"?(Mt("Audio: Audio source type cannot be copied."),this):(this.autoplay=t.autoplay,this.buffer=t.buffer,this.detune=t.detune,this.loop=t.loop,this.loopStart=t.loopStart,this.loopEnd=t.loopEnd,this.offset=t.offset,this.duration=t.duration,this.playbackRate=t.playbackRate,this.hasPlaybackControl=t.hasPlaybackControl,this.sourceType=t.sourceType,this.filters=t.filters.slice(),this)}clone(t){return new this.constructor(this.listener).copy(this,t)}},Xs=new D,Xm=new un,o1=new D,qs=new D,qh=class extends Ml{constructor(t){super(t),this.panner=this.context.createPanner(),this.panner.panningModel="HRTF",this.panner.connect(this.gain)}connect(){return super.connect(),this.panner.connect(this.gain),this}disconnect(){return super.disconnect(),this.panner.disconnect(this.gain),this}getOutput(){return this.panner}getRefDistance(){return this.panner.refDistance}setRefDistance(t){return this.panner.refDistance=t,this}getRolloffFactor(){return this.panner.rolloffFactor}setRolloffFactor(t){return this.panner.rolloffFactor=t,this}getDistanceModel(){return this.panner.distanceModel}setDistanceModel(t){return this.panner.distanceModel=t,this}getMaxDistance(){return this.panner.maxDistance}setMaxDistance(t){return this.panner.maxDistance=t,this}setDirectionalCone(t,e,n){return this.panner.coneInnerAngle=t,this.panner.coneOuterAngle=e,this.panner.coneOuterGain=n,this}updateMatrixWorld(t){if(super.updateMatrixWorld(t),this.hasPlaybackControl===!0&&this.isPlaying===!1)return;this.matrixWorld.decompose(Xs,Xm,o1),qs.set(0,0,1).applyQuaternion(Xm);let e=this.panner;if(e.positionX){let n=this.context.currentTime+this.listener.timeDelta;e.positionX.linearRampToValueAtTime(Xs.x,n),e.positionY.linearRampToValueAtTime(Xs.y,n),e.positionZ.linearRampToValueAtTime(Xs.z,n),e.orientationX.linearRampToValueAtTime(qs.x,n),e.orientationY.linearRampToValueAtTime(qs.y,n),e.orientationZ.linearRampToValueAtTime(qs.z,n)}else e.setPosition(Xs.x,Xs.y,Xs.z),e.setOrientation(qs.x,qs.y,qs.z)}},Yh=class{constructor(t,e=2048){this.analyser=t.context.createAnalyser(),this.analyser.fftSize=e,this.data=new Uint8Array(this.analyser.frequencyBinCount),t.getOutput().connect(this.analyser)}getFrequencyData(){return this.analyser.getByteFrequencyData(this.data),this.data}getAverageFrequency(){let t=0,e=this.getFrequencyData();for(let n=0;n<e.length;n++)t+=e[n];return t/e.length}},Sl=class{constructor(t,e,n){this.binding=t,this.valueSize=n;let i,r,o;switch(e){case"quaternion":i=this._slerp,r=this._slerpAdditive,o=this._setAdditiveIdentityQuaternion,this.buffer=new Float64Array(n*6),this._workIndex=5;break;case"string":case"bool":i=this._select,r=this._select,o=this._setAdditiveIdentityOther,this.buffer=new Array(n*5);break;default:i=this._lerp,r=this._lerpAdditive,o=this._setAdditiveIdentityNumeric,this.buffer=new Float64Array(n*5)}this._mixBufferRegion=i,this._mixBufferRegionAdditive=r,this._setIdentity=o,this._origIndex=3,this._addIndex=4,this.cumulativeWeight=0,this.cumulativeWeightAdditive=0,this.useCount=0,this.referenceCount=0}accumulate(t,e){let n=this.buffer,i=this.valueSize,r=t*i+i,o=this.cumulativeWeight;if(o===0){for(let a=0;a!==i;++a)n[r+a]=n[a];o=e}else{o+=e;let a=e/o;this._mixBufferRegion(n,r,0,a,i)}this.cumulativeWeight=o}accumulateAdditive(t){let e=this.buffer,n=this.valueSize,i=n*this._addIndex;this.cumulativeWeightAdditive===0&&this._setIdentity(),this._mixBufferRegionAdditive(e,i,0,t,n),this.cumulativeWeightAdditive+=t}apply(t){let e=this.valueSize,n=this.buffer,i=t*e+e,r=this.cumulativeWeight,o=this.cumulativeWeightAdditive,a=this.binding;if(this.cumulativeWeight=0,this.cumulativeWeightAdditive=0,r<1){let l=e*this._origIndex;this._mixBufferRegion(n,i,l,1-r,e)}o>0&&this._mixBufferRegionAdditive(n,i,this._addIndex*e,1,e);for(let l=e,c=e+e;l!==c;++l)if(n[l]!==n[l+e]){a.setValue(n,i);break}}saveOriginalState(){let t=this.binding,e=this.buffer,n=this.valueSize,i=n*this._origIndex;t.getValue(e,i);for(let r=n,o=i;r!==o;++r)e[r]=e[i+r%n];this._setIdentity(),this.cumulativeWeight=0,this.cumulativeWeightAdditive=0}restoreOriginalState(){let t=this.valueSize*3;this.binding.setValue(this.buffer,t)}_setAdditiveIdentityNumeric(){let t=this._addIndex*this.valueSize,e=t+this.valueSize;for(let n=t;n<e;n++)this.buffer[n]=0}_setAdditiveIdentityQuaternion(){this._setAdditiveIdentityNumeric(),this.buffer[this._addIndex*this.valueSize+3]=1}_setAdditiveIdentityOther(){let t=this._origIndex*this.valueSize,e=this._addIndex*this.valueSize;for(let n=0;n<this.valueSize;n++)this.buffer[e+n]=this.buffer[t+n]}_select(t,e,n,i,r){if(i>=.5)for(let o=0;o!==r;++o)t[e+o]=t[n+o]}_slerp(t,e,n,i){un.slerpFlat(t,e,t,e,t,n,i)}_slerpAdditive(t,e,n,i,r){let o=this._workIndex*r;un.multiplyQuaternionsFlat(t,o,t,e,t,n),un.slerpFlat(t,e,t,e,t,o,i)}_lerp(t,e,n,i,r){let o=1-i;for(let a=0;a!==r;++a){let l=e+a;t[l]=t[l]*o+t[n+a]*i}}_lerpAdditive(t,e,n,i,r){for(let o=0;o!==r;++o){let a=e+o;t[a]=t[a]+t[n+o]*i}}},ep="\\[\\]\\.:\\/",a1=new RegExp("["+ep+"]","g"),np="[^"+ep+"]",l1="[^"+ep.replace("\\.","")+"]",c1=/((?:WC+[\/:])*)/.source.replace("WC",np),h1=/(WCOD+)?/.source.replace("WCOD",l1),u1=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",np),d1=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",np),f1=new RegExp("^"+c1+h1+u1+d1+"$"),p1=["material","materials","bones","map"],ch=["__proto__","constructor","prototype"],rf=class{constructor(t,e,n){let i=n||Ee.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},Ee=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(a1,"")}static parseTrackName(t){let e=f1.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);p1.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Mt("PropertyBinding: No target node found for track: "+this.path+".");return}if(ch.includes(n)||ch.includes(e.objectIndex)||ch.includes(i)||ch.includes(r)){Ot("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){Ot("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ot("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ot("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ot("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ot("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Ot("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){Ot("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let o=t[i];if(o===void 0){let c=e.nodeName;Ot("PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){Ot("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ot("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}if(o[r]===void 0){Ot("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ee.Composite=rf;Ee.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ee.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ee.prototype.GetterByBindingType=[Ee.prototype._getValue_direct,Ee.prototype._getValue_array,Ee.prototype._getValue_arrayElement,Ee.prototype._getValue_toArray];Ee.prototype.SetterByBindingTypeAndVersioning=[[Ee.prototype._setValue_direct,Ee.prototype._setValue_direct_setNeedsUpdate,Ee.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ee.prototype._setValue_array,Ee.prototype._setValue_array_setNeedsUpdate,Ee.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ee.prototype._setValue_arrayElement,Ee.prototype._setValue_arrayElement_setNeedsUpdate,Ee.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ee.prototype._setValue_fromArray,Ee.prototype._setValue_fromArray_setNeedsUpdate,Ee.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Zh=class{constructor(){this.isAnimationObjectGroup=!0,this.uuid=ni(),this._objects=Array.prototype.slice.call(arguments),this.nCachedObjects_=0;let t={};this._indicesByUUID=t;for(let n=0,i=arguments.length;n!==i;++n)t[arguments[n].uuid]=n;this._paths=[],this._parsedPaths=[],this._bindings=[],this._bindingsIndicesByPath={};let e=this;this.stats={objects:{get total(){return e._objects.length},get inUse(){return this.total-e.nCachedObjects_}},get bindingsPerObject(){return e._bindings.length}}}add(){let t=this._objects,e=this._indicesByUUID,n=this._paths,i=this._parsedPaths,r=this._bindings,o=r.length,a,l=t.length,c=this.nCachedObjects_;for(let h=0,f=arguments.length;h!==f;++h){let u=arguments[h],d=u.uuid,p=e[d];if(p===void 0){p=l++,e[d]=p,t.push(u);for(let _=0,x=o;_!==x;++_)r[_].push(new Ee(u,n[_],i[_]))}else if(p<c){a=t[p];let _=--c,x=t[_];e[x.uuid]=p,t[p]=x,e[d]=_,t[_]=u;for(let m=0,S=o;m!==S;++m){let M=r[m],y=M[_],v=M[p];M[p]=y,v===void 0&&(v=new Ee(u,n[m],i[m])),M[_]=v}}else t[p]!==a&&Ot("AnimationObjectGroup: Different objects with the same UUID detected. Clean the caches or recreate your infrastructure when reloading scenes.")}this.nCachedObjects_=c}remove(){let t=this._objects,e=this._indicesByUUID,n=this._bindings,i=n.length,r=this.nCachedObjects_;for(let o=0,a=arguments.length;o!==a;++o){let l=arguments[o],c=l.uuid,h=e[c];if(h!==void 0&&h>=r){let f=r++,u=t[f];e[u.uuid]=h,t[h]=u,e[c]=f,t[f]=l;for(let d=0,p=i;d!==p;++d){let _=n[d],x=_[f],m=_[h];_[h]=x,_[f]=m}}}this.nCachedObjects_=r}uncache(){let t=this._objects,e=this._indicesByUUID,n=this._bindings,i=n.length,r=this.nCachedObjects_,o=t.length;for(let a=0,l=arguments.length;a!==l;++a){let c=arguments[a],h=c.uuid,f=e[h];if(f!==void 0)if(delete e[h],f<r){let u=--r,d=t[u],p=--o,_=t[p];f!==u&&(e[d.uuid]=f),t[f]=d,u!==p&&(e[_.uuid]=u),t[u]=_,t.pop();for(let x=0,m=i;x!==m;++x){let S=n[x],M=S[u],y=S[p];S[f]=M,S[u]=y,S.pop()}}else{let u=--o,d=t[u];f!==u&&(e[d.uuid]=f),t[f]=d,t.pop();for(let p=0,_=i;p!==_;++p){let x=n[p];x[f]=x[u],x.pop()}}}this.nCachedObjects_=r}subscribe_(t,e){let n=this._bindingsIndicesByPath,i=n[t],r=this._bindings;if(i!==void 0)return r[i];let o=this._paths,a=this._parsedPaths,l=this._objects,c=l.length,h=this.nCachedObjects_,f=new Array(c);i=r.length,n[t]=i,o.push(t),a.push(e),r.push(f);for(let u=h,d=l.length;u!==d;++u){let p=l[u];f[u]=new Ee(p,t,e)}return f}unsubscribe_(t){let e=this._bindingsIndicesByPath,n=e[t];if(n!==void 0){let i=this._paths,r=this._parsedPaths,o=this._bindings,a=o.length-1,l=o[a],c=i[a];e[c]=n,o[n]=l,o.pop(),r[n]=r[a],r.pop(),i[n]=i[a],i.pop()}}},bl=class{constructor(t,e,n=null,i=e.blendMode){this._mixer=t,this._clip=e,this._localRoot=n,this.blendMode=i;let r=e.tracks,o=r.length,a=new Array(o),l={endingStart:fs,endingEnd:fs};for(let c=0;c!==o;++c){let h=r[c].createInterpolant(null);a[c]=h,h.settings=l}this._interpolantSettings=l,this._interpolants=a,this._propertyBindings=new Array(o),this._cacheIndex=null,this._byClipCacheIndex=null,this._timeScaleInterpolant=null,this._restoreTimeScale=null,this._weightInterpolant=null,this.loop=Df,this._loopCount=-1,this._startTime=null,this.time=0,this.timeScale=1,this._effectiveTimeScale=1,this.weight=1,this._effectiveWeight=1,this.repetitions=1/0,this.paused=!1,this.enabled=!0,this.clampWhenFinished=!1,this.zeroSlopeAtStart=!0,this.zeroSlopeAtEnd=!0}play(){return this._mixer._activateAction(this),this}stop(){return this._mixer._deactivateAction(this),this.reset()}reset(){return this.paused=!1,this.enabled=!0,this.time=0,this._loopCount=-1,this._startTime=null,this.stopFading().stopWarping()}isRunning(){return this.enabled&&!this.paused&&this.timeScale!==0&&this._startTime===null&&this._mixer._isActiveAction(this)}isScheduled(){return this._mixer._isActiveAction(this)}startAt(t){return this._startTime=t,this}setLoop(t,e){return this.loop=t,this.repetitions=e,this}setEffectiveWeight(t){return this.weight=t,this._effectiveWeight=this.enabled?t:0,this.stopFading()}getEffectiveWeight(){return this._effectiveWeight}fadeIn(t){return this._scheduleFading(t,0,1)}fadeOut(t){return this._scheduleFading(t,1,0)}crossFadeFrom(t,e,n=!1){if(t.fadeOut(e),this.fadeIn(e),n===!0){let i=this._clip.duration,r=t._clip.duration,o=r/i,a=i/r;t._restoreTimeScale=t.timeScale,this._restoreTimeScale=this.timeScale,t.warp(1,o,e),this.warp(a,1,e)}return this}crossFadeTo(t,e,n=!1){return t.crossFadeFrom(this,e,n)}stopFading(){let t=this._weightInterpolant;return t!==null&&(this._weightInterpolant=null,this._mixer._takeBackControlInterpolant(t)),this}setEffectiveTimeScale(t){return this.timeScale=t,this._effectiveTimeScale=this.paused?0:t,this.stopWarping()}getEffectiveTimeScale(){return this._effectiveTimeScale}setDuration(t){return this.timeScale=this._clip.duration/t,this.stopWarping()}syncWith(t){return this.time=t.time,this.timeScale=t.timeScale,this.stopWarping()}halt(t){return this.warp(this._effectiveTimeScale,0,t)}warp(t,e,n){let i=this._mixer,r=i.time,o=this.timeScale,a=this._timeScaleInterpolant;a===null&&(a=i._lendControlInterpolant(),this._timeScaleInterpolant=a);let l=a.parameterPositions,c=a.sampleValues;return l[0]=r,l[1]=r+n,c[0]=t/o,c[1]=e/o,this}stopWarping(){let t=this._timeScaleInterpolant;return t!==null&&(this._timeScaleInterpolant=null,this._mixer._takeBackControlInterpolant(t)),this._restoreTimeScale=null,this}getMixer(){return this._mixer}getClip(){return this._clip}getRoot(){return this._localRoot||this._mixer._root}_update(t,e,n,i){if(!this.enabled){this._updateWeight(t);return}let r=this._startTime;if(r!==null){let l=(t-r)*n;l<0||n===0?e=0:(this._startTime=null,e=n*l)}e*=this._updateTimeScale(t);let o=this._updateTime(e),a=this._updateWeight(t);if(a>0){let l=this._interpolants,c=this._propertyBindings;switch(this.blendMode){case Wu:for(let h=0,f=l.length;h!==f;++h)l[h].evaluate(o),c[h].accumulateAdditive(a);break;case cc:default:for(let h=0,f=l.length;h!==f;++h)l[h].evaluate(o),c[h].accumulate(i,a)}}}_updateWeight(t){let e=0;if(this.enabled){e=this.weight;let n=this._weightInterpolant;if(n!==null){let i=n.evaluate(t)[0];e*=i,t>n.parameterPositions[1]&&(this.stopFading(),i===0&&(this.enabled=!1))}}return this._effectiveWeight=e,e}_updateTimeScale(t){let e=0;if(!this.paused){e=this.timeScale;let n=this._timeScaleInterpolant;if(n!==null){let i=n.evaluate(t)[0];e*=i,t>n.parameterPositions[1]&&(e===0?this.paused=!0:(this._restoreTimeScale!==null&&(e=this._restoreTimeScale),this.timeScale=e),this.stopWarping())}}return this._effectiveTimeScale=e,e}_updateTime(t){let e=this._clip.duration,n=this.loop,i=this.time+t,r=this._loopCount,o=n===Nf;if(t===0)return r===-1?i:o&&(r&1)===1?e-i:i;if(n===Lf){r===-1&&(this._loopCount=0,this._setEndings(!0,!0,!1));t:{if(i>=e)i=e;else if(i<0)i=0;else{this.time=i;break t}this.clampWhenFinished?this.paused=!0:this.enabled=!1,this.time=i,this._mixer.dispatchEvent({type:"finished",action:this,direction:t<0?-1:1})}}else{if(r===-1&&(t>=0?(r=0,this._setEndings(!0,this.repetitions===0,o)):this._setEndings(this.repetitions===0,!0,o)),i>=e||i<0){let a=Math.floor(i/e);i-=e*a,r+=Math.abs(a);let l=this.repetitions-r;if(l<=0)this.clampWhenFinished?this.paused=!0:this.enabled=!1,i=t>0?e:0,this.time=i,this._mixer.dispatchEvent({type:"finished",action:this,direction:t>0?1:-1});else{if(l===1){let c=t<0;this._setEndings(c,!c,o)}else this._setEndings(!1,!1,o);this._loopCount=r,this.time=i,this._mixer.dispatchEvent({type:"loop",action:this,loopDelta:a})}}else this._loopCount=r,this.time=i;if(o&&(r&1)===1)return e-i}return i}_setEndings(t,e,n){let i=this._interpolantSettings,r=i.endingStart,o=i.endingEnd;if(n?(i.endingStart=ps,i.endingEnd=ps):(t?i.endingStart=this.zeroSlopeAtStart?ps:fs:i.endingStart=Yr,e?i.endingEnd=this.zeroSlopeAtEnd?ps:fs:i.endingEnd=Yr),i.endingStart!==r||i.endingEnd!==o){let a=this._interpolants;for(let l=0,c=a.length;l!==c;++l)a[l]._cachedIndex=0}}_scheduleFading(t,e,n){let i=this._mixer,r=i.time,o=this._weightInterpolant;o===null&&(o=i._lendControlInterpolant(),this._weightInterpolant=o);let a=o.parameterPositions,l=o.sampleValues;return a[0]=r,l[0]=e,a[1]=r+t,l[1]=n,this}},m1=new Float32Array(1),Jh=class extends zn{constructor(t){super(),this._root=t,this._initMemoryManager(),this._accuIndex=0,this.time=0,this.timeScale=1,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}_bindAction(t,e){let n=t._localRoot||this._root,i=t._clip.tracks,r=i.length,o=t._propertyBindings,a=t._interpolants,l=n.uuid,c=this._bindingsByRootAndName,h=c.get(l);h===void 0&&(h=new Map,c.set(l,h));for(let f=0;f!==r;++f){let u=i[f],d=u.name,p=h.get(d);if(p!==void 0)++p.referenceCount,o[f]=p;else{if(p=o[f],p!==void 0){p._cacheIndex===null&&(++p.referenceCount,this._addInactiveBinding(p,l,d));continue}let _=e&&e._propertyBindings[f].binding.parsedPath;p=new Sl(Ee.create(n,d,_),u.ValueTypeName,u.getValueSize()),++p.referenceCount,this._addInactiveBinding(p,l,d),o[f]=p}a[f].resultBuffer=p.buffer}}_activateAction(t){if(!this._isActiveAction(t)){if(t._cacheIndex===null){let n=(t._localRoot||this._root).uuid,i=t._clip.uuid,r=this._actionsByClip.get(i);this._bindAction(t,r&&r.knownActions[0]),this._addInactiveAction(t,i,n)}let e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){let r=e[n];r.useCount++===0&&(this._lendBinding(r),r.saveOriginalState())}this._lendAction(t)}}_deactivateAction(t){if(this._isActiveAction(t)){let e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){let r=e[n];--r.useCount===0&&(r.restoreOriginalState(),this._takeBackBinding(r))}this._takeBackAction(t)}}_initMemoryManager(){this._actions=[],this._nActiveActions=0,this._actionsByClip=new Map,this._bindings=[],this._nActiveBindings=0,this._bindingsByRootAndName=new Map,this._controlInterpolants=[],this._nActiveControlInterpolants=0;let t=this;this.stats={actions:{get total(){return t._actions.length},get inUse(){return t._nActiveActions}},bindings:{get total(){return t._bindings.length},get inUse(){return t._nActiveBindings}},controlInterpolants:{get total(){return t._controlInterpolants.length},get inUse(){return t._nActiveControlInterpolants}}}}_isActiveAction(t){let e=t._cacheIndex;return e!==null&&e<this._nActiveActions}_addInactiveAction(t,e,n){let i=this._actions,r=this._actionsByClip,o=r.get(e);if(o===void 0)o={knownActions:[t],actionByRoot:new Map},t._byClipCacheIndex=0,r.set(e,o);else{let a=o.knownActions;t._byClipCacheIndex=a.length,a.push(t)}t._cacheIndex=i.length,i.push(t),o.actionByRoot.set(n,t)}_removeInactiveAction(t){let e=this._actions,n=e[e.length-1],i=t._cacheIndex;n._cacheIndex=i,e[i]=n,e.pop(),t._cacheIndex=null;let r=t._clip.uuid,o=this._actionsByClip,a=o.get(r),l=a.knownActions,c=l[l.length-1],h=t._byClipCacheIndex;c._byClipCacheIndex=h,l[h]=c,l.pop(),t._byClipCacheIndex=null;let f=a.actionByRoot,u=(t._localRoot||this._root).uuid;f.delete(u),l.length===0&&o.delete(r),this._removeInactiveBindingsForAction(t)}_removeInactiveBindingsForAction(t){let e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){let r=e[n];--r.referenceCount===0&&this._removeInactiveBinding(r)}}_lendAction(t){let e=this._actions,n=t._cacheIndex,i=this._nActiveActions++,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_takeBackAction(t){let e=this._actions,n=t._cacheIndex,i=--this._nActiveActions,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_addInactiveBinding(t,e,n){let i=this._bindingsByRootAndName,r=this._bindings,o=i.get(e);o===void 0&&(o=new Map,i.set(e,o)),o.set(n,t),t._cacheIndex=r.length,r.push(t)}_removeInactiveBinding(t){let e=this._bindings,n=t.binding,i=n.rootNode.uuid,r=n.path,o=this._bindingsByRootAndName,a=o.get(i),l=e[e.length-1],c=t._cacheIndex;l._cacheIndex=c,e[c]=l,e.pop(),a.delete(r),a.size===0&&o.delete(i)}_lendBinding(t){let e=this._bindings,n=t._cacheIndex,i=this._nActiveBindings++,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_takeBackBinding(t){let e=this._bindings,n=t._cacheIndex,i=--this._nActiveBindings,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_lendControlInterpolant(){let t=this._controlInterpolants,e=this._nActiveControlInterpolants++,n=t[e];return n===void 0&&(n=new Mo(new Float32Array(2),new Float32Array(2),1,m1),n.__cacheIndex=e,t[e]=n),n}_takeBackControlInterpolant(t){let e=this._controlInterpolants,n=t.__cacheIndex,i=--this._nActiveControlInterpolants,r=e[i];t.__cacheIndex=i,e[i]=t,r.__cacheIndex=n,e[n]=r}clipAction(t,e,n){let i=e||this._root,r=i.uuid,o=typeof t=="string"?Ts.findByName(i,t):t,a=o!==null?o.uuid:t,l=this._actionsByClip.get(a),c=null;if(n===void 0&&(o!==null?n=o.blendMode:n=cc),l!==void 0){let f=l.actionByRoot.get(r);if(f!==void 0&&f.blendMode===n)return f;c=l.knownActions[0],o===null&&(o=c._clip)}if(o===null)return null;let h=new bl(this,o,e,n);return this._bindAction(h,c),this._addInactiveAction(h,a,r),h}existingAction(t,e){let n=e||this._root,i=n.uuid,r=typeof t=="string"?Ts.findByName(n,t):t,o=r?r.uuid:t,a=this._actionsByClip.get(o);return a!==void 0&&a.actionByRoot.get(i)||null}stopAllAction(){let t=this._actions,e=this._nActiveActions;for(let n=e-1;n>=0;--n)t[n].stop();return this}update(t){t*=this.timeScale;let e=this._actions,n=this._nActiveActions,i=this.time+=t,r=Math.sign(t),o=this._accuIndex^=1;for(let c=0;c!==n;++c)e[c]._update(i,t,r,o);let a=this._bindings,l=this._nActiveBindings;for(let c=0;c!==l;++c)a[c].apply(o);return this}setTime(t){this.time=0;for(let e=0;e<this._actions.length;e++)this._actions[e].time=0,this._actions[e]._loopCount=-1;return this.update(t)}getRoot(){return this._root}uncacheClip(t){let e=this._actions,n=t.uuid,i=this._actionsByClip,r=i.get(n);if(r!==void 0){let o=r.knownActions;for(let a=0,l=o.length;a!==l;++a){let c=o[a];this._deactivateAction(c);let h=c._cacheIndex,f=e[e.length-1];c._cacheIndex=null,c._byClipCacheIndex=null,f._cacheIndex=h,e[h]=f,e.pop(),this._removeInactiveBindingsForAction(c)}i.delete(n)}}uncacheRoot(t){let e=t.uuid,n=this._actionsByClip;for(let o of n.values()){let a=o.actionByRoot.get(e);a!==void 0&&(this._deactivateAction(a),this._removeInactiveAction(a))}let i=this._bindingsByRootAndName,r=i.get(e);if(r!==void 0)for(let o of r.values())o.restoreOriginalState(),this._removeInactiveBinding(o)}uncacheAction(t,e){let n=this.existingAction(t,e);n!==null&&(this._deactivateAction(n),this._removeInactiveAction(n))}},$h=class extends jr{constructor(t=1,e=1,n=1,i={}){super(t,e,i),this.isRenderTarget3D=!0,this.depth=n;for(let r=0;r<this.textures.length;r++){let o=new Ks(null,t,e,n);o.isRenderTargetTexture=!0,o.renderTarget=this,this.textures[r]=o}this._setTextureOptions(i)}},Kh=class s{constructor(t){this.value=t}clone(){return new s(this.value.clone===void 0?this.value:this.value.clone())}},g1=0,jh=class extends zn{constructor(){super(),this.isUniformsGroup=!0,Object.defineProperty(this,"id",{value:g1++}),this.name="",this.usage=hc,this.uniforms=[]}add(t){return this.uniforms.push(t),this}remove(t){let e=this.uniforms.indexOf(t);return e!==-1&&this.uniforms.splice(e,1),this}setName(t){return this.name=t,this}setUsage(t){return this.usage=t,this}dispose(){this.dispatchEvent({type:"dispose"})}copy(t){this.name=t.name,this.usage=t.usage;let e=t.uniforms;this.uniforms.length=0;for(let n=0,i=e.length;n<i;n++){let r=e[n];Array.isArray(r)?this.uniforms.push(r.map(o=>o.clone())):this.uniforms.push(r.clone())}return this}clone(){return new this.constructor().copy(this)}},Qh=class{constructor(t,e,n,i,r,o=!1){this.isGLBufferAttribute=!0,this.name="",this.buffer=t,this.type=e,this.itemSize=n,this.elementSize=i,this.count=r,this.normalized=o,this.version=0}set needsUpdate(t){t===!0&&this.version++}setBuffer(t){return this.buffer=t,this}setType(t,e){return this.type=t,this.elementSize=e,this}setItemSize(t){return this.itemSize=t,this}setCount(t){return this.count=t,this}},qm=new jt,tu=class{constructor(t,e,n=0,i=1/0){this.ray=new ji(t,e),this.near=n,this.far=i,this.camera=null,this.layers=new js,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,e.projectionMatrix.elements[14]).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):Ot("Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return qm.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(qm),this}intersectObject(t,e=!0,n=[]){return of(t,this,n,e),n.sort(Ym),n}intersectObjects(t,e=!0,n=[]){for(let i=0,r=t.length;i<r;i++)of(t[i],this,n,e);return n.sort(Ym),n}};function Ym(s,t){return s.distance-t.distance}function of(s,t,e,n){let i=!0;if(s.layers.test(t.layers)&&s.raycast(t,e)===!1&&(i=!1),i===!0&&n===!0){let r=s.children;for(let o=0,a=r.length;o<a;o++)of(r[o],t,e,!0)}}var eu=class{constructor(t=!0){this.autoStart=t,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,Mt("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let t=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){let e=performance.now();t=(e-this.oldTime)/1e3,this.oldTime=e,this.elapsedTime+=t}return t}},nu=class{constructor(t=1,e=0,n=0){this.radius=t,this.phi=e,this.theta=n}set(t,e,n){return this.radius=t,this.phi=e,this.theta=n,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=Yt(this.phi,1e-6,Math.PI-1e-6),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,n){return this.radius=Math.sqrt(t*t+e*e+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,n),this.phi=Math.acos(Yt(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}},iu=class{constructor(t=1,e=0,n=0){this.radius=t,this.theta=e,this.y=n}set(t,e,n){return this.radius=t,this.theta=e,this.y=n,this}copy(t){return this.radius=t.radius,this.theta=t.theta,this.y=t.y,this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,n){return this.radius=Math.sqrt(t*t+n*n),this.theta=Math.atan2(t,n),this.y=e,this}clone(){return new this.constructor().copy(this)}},ap=class ap{constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};ap.prototype.isMatrix2=!0;var su=ap,Zm=new et,wl=class{constructor(t=new et(1/0,1/0),e=new et(-1/0,-1/0)){this.isBox2=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Zm.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=1/0,this.max.x=this.max.y=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y}getCenter(t){return this.isEmpty()?t.set(0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Zm).distanceTo(t)}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},Jm=new D,hh=new D,kr=new D,Gr=new D,Xd=new D,x1=new D,_1=new D,ru=class{constructor(t=new D,e=new D){this.start=t,this.end=e}set(t,e){return this.start.copy(t),this.end.copy(e),this}copy(t){return this.start.copy(t.start),this.end.copy(t.end),this}getCenter(t){return t.addVectors(this.start,this.end).multiplyScalar(.5)}delta(t){return t.subVectors(this.end,this.start)}distanceSq(){return this.start.distanceToSquared(this.end)}distance(){return this.start.distanceTo(this.end)}at(t,e){return this.delta(e).multiplyScalar(t).add(this.start)}closestPointToPointParameter(t,e){Jm.subVectors(t,this.start),hh.subVectors(this.end,this.start);let n=hh.dot(hh);if(n===0)return 0;let r=hh.dot(Jm)/n;return e&&(r=Yt(r,0,1)),r}closestPointToPoint(t,e,n){let i=this.closestPointToPointParameter(t,e);return this.delta(n).multiplyScalar(i).add(this.start)}distanceSqToLine3(t,e=x1,n=_1){let i=10000000000000001e-32,r,o,a=this.start,l=t.start,c=this.end,h=t.end;kr.subVectors(c,a),Gr.subVectors(h,l),Xd.subVectors(a,l);let f=kr.dot(kr),u=Gr.dot(Gr),d=Gr.dot(Xd);if(f<=i&&u<=i)return e.copy(a),n.copy(l),e.distanceToSquared(n);if(f<=i)r=0,o=d/u,o=Yt(o,0,1);else{let p=kr.dot(Xd);if(u<=i)o=0,r=Yt(-p/f,0,1);else{let _=kr.dot(Gr),x=f*u-_*_;x!==0?r=Yt((_*d-p*u)/x,0,1):r=0,o=(_*r+d)/u,o<0?(o=0,r=Yt(-p/f,0,1)):o>1&&(o=1,r=Yt((_-p)/f,0,1))}}return e.copy(a).addScaledVector(kr,r),n.copy(l).addScaledVector(Gr,o),e.distanceToSquared(n)}applyMatrix4(t){return this.start.applyMatrix4(t),this.end.applyMatrix4(t),this}equals(t){return t.start.equals(this.start)&&t.end.equals(this.end)}clone(){return new this.constructor().copy(this)}},$m=new D,ou=class extends we{constructor(t,e){super(),this.light=t,this.matrixAutoUpdate=!1,this.color=e,this.type="SpotLightHelper";let n=new $t,i=[0,0,0,0,0,1,0,0,0,1,0,1,0,0,0,-1,0,1,0,0,0,0,1,1,0,0,0,0,-1,1];for(let o=0,a=1,l=32;o<l;o++,a++){let c=o/l*Math.PI*2,h=a/l*Math.PI*2;i.push(Math.cos(c),Math.sin(c),1,Math.cos(h),Math.sin(h),1)}n.setAttribute("position",new At(i,3));let r=new dn({fog:!1,toneMapped:!1});this.cone=new Xn(n,r),this.add(this.cone),this.update()}dispose(){super.dispose(),this.cone.geometry.dispose(),this.cone.material.dispose()}update(){this.light.updateWorldMatrix(!0,!1),this.light.target.updateWorldMatrix(!0,!1),this.parent?(this.parent.updateWorldMatrix(!0),this.matrix.copy(this.parent.matrixWorld).invert().multiply(this.light.matrixWorld)):this.matrix.copy(this.light.matrixWorld),this.matrixWorldNeedsUpdate=!0;let t=this.light.distance?this.light.distance:1e3,e=t*Math.tan(this.light.angle);this.cone.scale.set(e,e,t),$m.setFromMatrixPosition(this.light.target.matrixWorld),this.cone.lookAt($m),this.color!==void 0?this.cone.material.color.set(this.color):this.cone.material.color.copy(this.light.color)}},ds=new D,uh=new jt,qd=new jt,au=class extends Xn{constructor(t){let e=lg(t),n=new $t,i=[],r=[];for(let c=0;c<e.length;c++){let h=e[c];h.parent&&h.parent.isBone&&(i.push(0,0,0),i.push(0,0,0),r.push(0,0,0),r.push(0,0,0))}n.setAttribute("position",new At(i,3)),n.setAttribute("color",new At(r,3));let o=new dn({vertexColors:!0,depthTest:!1,depthWrite:!1,toneMapped:!1,transparent:!0});super(n,o),this.isSkeletonHelper=!0,this.type="SkeletonHelper",this.root=t,this.bones=e,this.matrix=t.matrixWorld,this.matrixAutoUpdate=!1;let a=new Ct(255),l=new Ct(65280);this.setColors(a,l)}updateMatrixWorld(t){let e=this.bones,n=this.geometry,i=n.getAttribute("position");qd.copy(this.root.matrixWorld).invert();for(let r=0,o=0;r<e.length;r++){let a=e[r];a.parent&&a.parent.isBone&&(uh.multiplyMatrices(qd,a.matrixWorld),ds.setFromMatrixPosition(uh),i.setXYZ(o,ds.x,ds.y,ds.z),uh.multiplyMatrices(qd,a.parent.matrixWorld),ds.setFromMatrixPosition(uh),i.setXYZ(o+1,ds.x,ds.y,ds.z),o+=2)}n.getAttribute("position").needsUpdate=!0,super.updateMatrixWorld(t)}setColors(t,e){let i=this.geometry.getAttribute("color");for(let r=0;r<i.count;r+=2)i.setXYZ(r,t.r,t.g,t.b),i.setXYZ(r+1,e.r,e.g,e.b);return i.needsUpdate=!0,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};function lg(s){let t=[];s.isBone===!0&&t.push(s);for(let e=0;e<s.children.length;e++)t.push(...lg(s.children[e]));return t}var lu=class extends We{constructor(t,e,n){let i=new go(e,4,2),r=new Ii({wireframe:!0,fog:!1,toneMapped:!1});super(i,r),this.light=t,this.color=n,this.type="PointLightHelper",this.matrix=this.light.matrixWorld,this.matrixAutoUpdate=!1,this.update()}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}update(){this.matrixWorldNeedsUpdate=!0,this.light.updateWorldMatrix(!0,!1),this.color!==void 0?this.material.color.set(this.color):this.material.color.copy(this.light.color)}},y1=new D,Km=new Ct,jm=new Ct,cu=class extends we{constructor(t,e,n){super(),this.light=t,this.matrix=t.matrixWorld,this.matrixAutoUpdate=!1,this.color=n,this.type="HemisphereLightHelper";let i=new mo(e);i.rotateY(Math.PI*.5),this.material=new Ii({wireframe:!0,fog:!1,toneMapped:!1}),this.color===void 0&&(this.material.vertexColors=!0);let r=i.getAttribute("position"),o=new Float32Array(r.count*3);i.setAttribute("color",new Se(o,3)),this.add(new We(i,this.material)),this.update()}dispose(){super.dispose(),this.children[0].geometry.dispose(),this.children[0].material.dispose()}update(){let t=this.children[0];if(this.color!==void 0)this.material.color.set(this.color);else{let e=t.geometry.getAttribute("color");Km.copy(this.light.color),jm.copy(this.light.groundColor);for(let n=0,i=e.count;n<i;n++){let r=n<i/2?Km:jm;e.setXYZ(n,r.r,r.g,r.b)}e.needsUpdate=!0}this.matrixWorldNeedsUpdate=!0,this.light.updateWorldMatrix(!0,!1),t.lookAt(y1.setFromMatrixPosition(this.light.matrixWorld).negate())}},hu=class extends Xn{constructor(t=10,e=10,n=4473924,i=8947848){n=new Ct(n),i=new Ct(i);let r=e/2,o=t/e,a=t/2,l=[],c=[];for(let u=0,d=0,p=-a;u<=e;u++,p+=o){l.push(-a,0,p,a,0,p),l.push(p,0,-a,p,0,a);let _=u===r?n:i;_.toArray(c,d),d+=3,_.toArray(c,d),d+=3,_.toArray(c,d),d+=3,_.toArray(c,d),d+=3}let h=new $t;h.setAttribute("position",new At(l,3)),h.setAttribute("color",new At(c,3));let f=new dn({vertexColors:!0,toneMapped:!1});super(h,f),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},uu=class extends Xn{constructor(t=10,e=16,n=8,i=64,r=4473924,o=8947848){r=new Ct(r),o=new Ct(o);let a=[],l=[];if(e>1)for(let f=0;f<e;f++){let u=f/e*(Math.PI*2),d=Math.sin(u)*t,p=Math.cos(u)*t;a.push(0,0,0),a.push(d,0,p);let _=f&1?r:o;l.push(_.r,_.g,_.b),l.push(_.r,_.g,_.b)}for(let f=0;f<n;f++){let u=f&1?r:o,d=t-t/n*f;for(let p=0;p<i;p++){let _=p/i*(Math.PI*2),x=Math.sin(_)*d,m=Math.cos(_)*d;a.push(x,0,m),l.push(u.r,u.g,u.b),_=(p+1)/i*(Math.PI*2),x=Math.sin(_)*d,m=Math.cos(_)*d,a.push(x,0,m),l.push(u.r,u.g,u.b)}}let c=new $t;c.setAttribute("position",new At(a,3)),c.setAttribute("color",new At(l,3));let h=new dn({vertexColors:!0,toneMapped:!1});super(c,h),this.type="PolarGridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},Qm=new D,dh=new D,t0=new D,du=class extends we{constructor(t,e,n){super(),this.light=t,this.matrix=t.matrixWorld,this.matrixAutoUpdate=!1,this.color=n,this.type="DirectionalLightHelper",e===void 0&&(e=1);let i=new $t;i.setAttribute("position",new At([-e,e,0,e,e,0,e,-e,0,-e,-e,0,-e,e,0],3));let r=new dn({fog:!1,toneMapped:!1});this.lightPlane=new gi(i,r),this.add(this.lightPlane),i=new $t,i.setAttribute("position",new At([0,0,0,0,0,1],3)),this.targetLine=new gi(i,r),this.add(this.targetLine),this.update()}dispose(){super.dispose(),this.lightPlane.geometry.dispose(),this.lightPlane.material.dispose(),this.targetLine.geometry.dispose(),this.targetLine.material.dispose()}update(){this.matrixWorldNeedsUpdate=!0,this.light.updateWorldMatrix(!0,!1),this.light.target.updateWorldMatrix(!0,!1),Qm.setFromMatrixPosition(this.light.matrixWorld),dh.setFromMatrixPosition(this.light.target.matrixWorld),t0.subVectors(dh,Qm),this.lightPlane.lookAt(dh),this.color!==void 0?(this.lightPlane.material.color.set(this.color),this.targetLine.material.color.set(this.color)):(this.lightPlane.material.color.copy(this.light.color),this.targetLine.material.color.copy(this.light.color)),this.targetLine.lookAt(dh),this.targetLine.scale.z=t0.length()}},fh=new D,Ye=new ur,fu=class extends Xn{constructor(t){let e=new $t,n=new dn({color:16777215,vertexColors:!0,toneMapped:!1}),i=[],r=[],o={};a("n1","n2"),a("n2","n4"),a("n4","n3"),a("n3","n1"),a("f1","f2"),a("f2","f4"),a("f4","f3"),a("f3","f1"),a("n1","f1"),a("n2","f2"),a("n3","f3"),a("n4","f4"),a("p","n1"),a("p","n2"),a("p","n3"),a("p","n4"),a("u1","u2"),a("u2","u3"),a("u3","u1"),a("c","t"),a("p","c"),a("cn1","cn2"),a("cn3","cn4"),a("cf1","cf2"),a("cf3","cf4");function a(p,_){l(p),l(_)}function l(p){i.push(0,0,0),r.push(0,0,0),o[p]===void 0&&(o[p]=[]),o[p].push(i.length/3-1)}e.setAttribute("position",new At(i,3)),e.setAttribute("color",new At(r,3)),super(e,n),this.type="CameraHelper",this.camera=t,this.camera.updateProjectionMatrix&&this.camera.updateProjectionMatrix(),this.matrix=t.matrixWorld,this.matrixAutoUpdate=!1,this.pointMap=o,this.update();let c=new Ct(16755200),h=new Ct(16711680),f=new Ct(43775),u=new Ct(16777215),d=new Ct(3355443);this.setColors(c,h,f,u,d)}setColors(t,e,n,i,r){let a=this.geometry.getAttribute("color");return a.setXYZ(0,t.r,t.g,t.b),a.setXYZ(1,t.r,t.g,t.b),a.setXYZ(2,t.r,t.g,t.b),a.setXYZ(3,t.r,t.g,t.b),a.setXYZ(4,t.r,t.g,t.b),a.setXYZ(5,t.r,t.g,t.b),a.setXYZ(6,t.r,t.g,t.b),a.setXYZ(7,t.r,t.g,t.b),a.setXYZ(8,t.r,t.g,t.b),a.setXYZ(9,t.r,t.g,t.b),a.setXYZ(10,t.r,t.g,t.b),a.setXYZ(11,t.r,t.g,t.b),a.setXYZ(12,t.r,t.g,t.b),a.setXYZ(13,t.r,t.g,t.b),a.setXYZ(14,t.r,t.g,t.b),a.setXYZ(15,t.r,t.g,t.b),a.setXYZ(16,t.r,t.g,t.b),a.setXYZ(17,t.r,t.g,t.b),a.setXYZ(18,t.r,t.g,t.b),a.setXYZ(19,t.r,t.g,t.b),a.setXYZ(20,t.r,t.g,t.b),a.setXYZ(21,t.r,t.g,t.b),a.setXYZ(22,t.r,t.g,t.b),a.setXYZ(23,t.r,t.g,t.b),a.setXYZ(24,e.r,e.g,e.b),a.setXYZ(25,e.r,e.g,e.b),a.setXYZ(26,e.r,e.g,e.b),a.setXYZ(27,e.r,e.g,e.b),a.setXYZ(28,e.r,e.g,e.b),a.setXYZ(29,e.r,e.g,e.b),a.setXYZ(30,e.r,e.g,e.b),a.setXYZ(31,e.r,e.g,e.b),a.setXYZ(32,n.r,n.g,n.b),a.setXYZ(33,n.r,n.g,n.b),a.setXYZ(34,n.r,n.g,n.b),a.setXYZ(35,n.r,n.g,n.b),a.setXYZ(36,n.r,n.g,n.b),a.setXYZ(37,n.r,n.g,n.b),a.setXYZ(38,i.r,i.g,i.b),a.setXYZ(39,i.r,i.g,i.b),a.setXYZ(40,r.r,r.g,r.b),a.setXYZ(41,r.r,r.g,r.b),a.setXYZ(42,r.r,r.g,r.b),a.setXYZ(43,r.r,r.g,r.b),a.setXYZ(44,r.r,r.g,r.b),a.setXYZ(45,r.r,r.g,r.b),a.setXYZ(46,r.r,r.g,r.b),a.setXYZ(47,r.r,r.g,r.b),a.setXYZ(48,r.r,r.g,r.b),a.setXYZ(49,r.r,r.g,r.b),a.needsUpdate=!0,this}update(){let t=this.geometry,e=this.pointMap,n=1,i=1,r,o;if(Ye.projectionMatrixInverse.copy(this.camera.projectionMatrixInverse),this.camera.reversedDepth===!0)r=1,o=0;else if(this.camera.coordinateSystem===Bn)r=-1,o=1;else if(this.camera.coordinateSystem===gs)r=0,o=1;else throw new Error("THREE.CameraHelper.update(): Invalid coordinate system: "+this.camera.coordinateSystem);Je("c",e,t,Ye,0,0,r),Je("t",e,t,Ye,0,0,o),Je("n1",e,t,Ye,-n,-i,r),Je("n2",e,t,Ye,n,-i,r),Je("n3",e,t,Ye,-n,i,r),Je("n4",e,t,Ye,n,i,r),Je("f1",e,t,Ye,-n,-i,o),Je("f2",e,t,Ye,n,-i,o),Je("f3",e,t,Ye,-n,i,o),Je("f4",e,t,Ye,n,i,o),Je("u1",e,t,Ye,n*.7,i*1.1,r),Je("u2",e,t,Ye,-n*.7,i*1.1,r),Je("u3",e,t,Ye,0,i*2,r),Je("cf1",e,t,Ye,-n,0,o),Je("cf2",e,t,Ye,n,0,o),Je("cf3",e,t,Ye,0,-i,o),Je("cf4",e,t,Ye,0,i,o),Je("cn1",e,t,Ye,-n,0,r),Je("cn2",e,t,Ye,n,0,r),Je("cn3",e,t,Ye,0,-i,r),Je("cn4",e,t,Ye,0,i,r),t.getAttribute("position").needsUpdate=!0}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};function Je(s,t,e,n,i,r,o){fh.set(i,r,o).unproject(n);let a=t[s];if(a!==void 0){let l=e.getAttribute("position");for(let c=0,h=a.length;c<h;c++)l.setXYZ(a[c],fh.x,fh.y,fh.z)}}var ph=new on,pu=class extends Xn{constructor(t,e=16776960){let n=new Uint16Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]),i=new Float32Array(24),r=new $t;r.setIndex(new Se(n,1)),r.setAttribute("position",new Se(i,3)),super(r,new dn({color:e,toneMapped:!1})),this.object=t,this.type="BoxHelper",this.matrixAutoUpdate=!1,this.update()}update(){if(this.object!==void 0&&ph.setFromObject(this.object),ph.isEmpty())return;let t=ph.min,e=ph.max,n=this.geometry.attributes.position,i=n.array;i[0]=e.x,i[1]=e.y,i[2]=e.z,i[3]=t.x,i[4]=e.y,i[5]=e.z,i[6]=t.x,i[7]=t.y,i[8]=e.z,i[9]=e.x,i[10]=t.y,i[11]=e.z,i[12]=e.x,i[13]=e.y,i[14]=t.z,i[15]=t.x,i[16]=e.y,i[17]=t.z,i[18]=t.x,i[19]=t.y,i[20]=t.z,i[21]=e.x,i[22]=t.y,i[23]=t.z,n.needsUpdate=!0,this.geometry.computeBoundingSphere()}setFromObject(t){return this.object=t,this.update(),this}copy(t,e){return super.copy(t,e),this.object=t.object,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},mu=class extends Xn{constructor(t,e=16776960){let n=new Uint16Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]),i=[1,1,1,-1,1,1,-1,-1,1,1,-1,1,1,1,-1,-1,1,-1,-1,-1,-1,1,-1,-1],r=new $t;r.setIndex(new Se(n,1)),r.setAttribute("position",new At(i,3)),super(r,new dn({color:e,toneMapped:!1})),this.box=t,this.type="Box3Helper",this.geometry.computeBoundingSphere()}updateMatrixWorld(t){let e=this.box;e.isEmpty()||(e.getCenter(this.position),e.getSize(this.scale),this.scale.multiplyScalar(.5),super.updateMatrixWorld(t))}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},gu=class extends gi{constructor(t,e=1,n=16776960){let i=n,r=[1,-1,0,-1,1,0,-1,-1,0,1,1,0,-1,1,0,-1,-1,0,1,-1,0,1,1,0],o=new $t;o.setAttribute("position",new At(r,3)),o.computeBoundingSphere(),super(o,new dn({color:i,toneMapped:!1})),this.type="PlaneHelper",this.plane=t,this.size=e;let a=[1,1,0,-1,1,0,-1,-1,0,1,1,0,-1,-1,0,1,-1,0],l=new $t;l.setAttribute("position",new At(a,3)),l.computeBoundingSphere(),this.add(new We(l,new Ii({color:i,opacity:.2,transparent:!0,depthWrite:!1,toneMapped:!1})))}updateMatrixWorld(t){this.position.set(0,0,0),this.scale.set(.5*this.size,.5*this.size,1),this.lookAt(this.plane.normal),this.translateZ(-this.plane.constant),super.updateMatrixWorld(t)}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose(),this.children[0].geometry.dispose(),this.children[0].material.dispose()}},e0=new D,mh,Yd,xu=class extends we{constructor(t=new D(0,0,1),e=new D(0,0,0),n=1,i=16776960,r=n*.2,o=r*.2){super(),this.type="ArrowHelper",mh===void 0&&(mh=new $t,mh.setAttribute("position",new At([0,0,0,0,1,0],3)),Yd=new ao(.5,1,5,1),Yd.translate(0,-.5,0)),this.position.copy(e),this.line=new gi(mh,new dn({color:i,toneMapped:!1})),this.line.matrixAutoUpdate=!1,this.add(this.line),this.cone=new We(Yd,new Ii({color:i,toneMapped:!1})),this.cone.matrixAutoUpdate=!1,this.add(this.cone),this.setDirection(t),this.setLength(n,r,o)}setDirection(t){if(t.y>.99999)this.quaternion.set(0,0,0,1);else if(t.y<-.99999)this.quaternion.set(1,0,0,0);else{e0.set(t.z,0,-t.x).normalize();let e=Math.acos(t.y);this.quaternion.setFromAxisAngle(e0,e)}}setLength(t,e=t*.2,n=e*.2){this.line.scale.set(1,Math.max(1e-4,t-e),1),this.line.updateMatrix(),this.cone.scale.set(n,e,n),this.cone.position.y=t,this.cone.updateMatrix()}setColor(t){this.line.material.color.set(t),this.cone.material.color.set(t)}copy(t){return super.copy(t,!1),this.line.copy(t.line),this.cone.copy(t.cone),this}dispose(){super.dispose(),this.line.geometry.dispose(),this.line.material.dispose(),this.cone.geometry.dispose(),this.cone.material.dispose()}},_u=class extends Xn{constructor(t=1){let e=[0,0,0,t,0,0,0,0,0,0,t,0,0,0,0,0,0,t],n=[1,0,0,1,.6,0,0,1,0,.6,1,0,0,0,1,0,.6,1],i=new $t;i.setAttribute("position",new At(e,3)),i.setAttribute("color",new At(n,3));let r=new dn({vertexColors:!0,toneMapped:!1});super(i,r),this.type="AxesHelper"}setColors(t,e,n){let i=new Ct,r=this.geometry.attributes.color.array;return i.set(t),i.toArray(r,0),i.toArray(r,3),i.set(e),i.toArray(r,6),i.toArray(r,9),i.set(n),i.toArray(r,12),i.toArray(r,15),this.geometry.attributes.color.needsUpdate=!0,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},yu=class{constructor(){this.type="ShapePath",this.color=new Ct,this.subPaths=[],this.currentPath=null,this.userData={}}moveTo(t,e){return this.currentPath=new Ss,this.subPaths.push(this.currentPath),this.currentPath.moveTo(t,e),this}lineTo(t,e){return this.currentPath.lineTo(t,e),this}quadraticCurveTo(t,e,n,i){return this.currentPath.quadraticCurveTo(t,e,n,i),this}bezierCurveTo(t,e,n,i,r,o){return this.currentPath.bezierCurveTo(t,e,n,i,r,o),this}splineThru(t){return this.currentPath.splineThru(t),this}toShapes(){function t(l,c){let h=!1,f=c.length;for(let u=0,d=f-1;u<f;d=u++){let p=c[u],_=c[d];p.y>l.y!=_.y>l.y&&l.x<(_.x-p.x)*(l.y-p.y)/(_.y-p.y)+p.x&&(h=!h)}return h}function e(l,c){let h=c.getCenter(new et);if(t(h,l))return h;let f=h.y,u=[],d=l.length;for(let p=0;p<d;p++){let _=l[p],x=l[(p+1)%d];if(_.y>f!=x.y>f){let m=_.x+(f-_.y)*(x.x-_.x)/(x.y-_.y);u.push(m)}}return u.length>1&&(u.sort((p,_)=>p-_),h.x=(u[0]+u[1])/2),h}let n=this.userData.style&&this.userData.style.fillRule||"nonzero";n!=="nonzero"&&n!=="evenodd"&&(Mt('Fill-rule "'+n+'" is not supported, falling back to "nonzero".'),n="nonzero");let i=n==="nonzero"?(l=>l!==0):(l=>(l&1)!==0),r=[];for(let l of this.subPaths){let c=l.getPoints();if(c.length<3)continue;let h=$n.area(c);if(h===0)continue;let f=new wl;for(let u=0;u<c.length;u++)f.expandByPoint(c[u]);r.push({subPath:l,points:c,boundingBox:f,interiorPoint:e(c,f),absArea:Math.abs(h),winding:h<0?-1:1,container:null,exclude:!1,role:null})}r.sort((l,c)=>c.absArea-l.absArea);for(let l=0;l<r.length;l++){let c=r[l],h=0;for(let f=l-1;f>=0;f--){let u=r[f];if(u.boundingBox.containsBox(c.boundingBox)&&t(c.interiorPoint,u.points)){c.container=u.exclude?u.container:u,h=u.winding,c.winding+=h;break}}i(c.winding)===i(h)&&(c.exclude=!0)}for(let l of r)l.exclude||(l.role=l.container===null||l.container.role==="hole"?"outer":"hole");let o=[],a=new Map;for(let l of r){if(l.exclude||l.role!=="outer")continue;let c=new bs;c.curves=l.subPath.curves,o.push(c),a.set(l,c)}for(let l of r){if(l.exclude||l.role!=="hole")continue;let c=a.get(l.container);if(!c)continue;let h=new Ss;h.curves=l.subPath.curves,c.holes.push(h)}return o}},vu=class extends zn{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(t){this.domElement!==null&&this.disconnect(),this.domElement=t}disconnect(){}dispose(){}update(){}},Ji=v1();function v1(){let s=new ArrayBuffer(4),t=new Float32Array(s),e=new Uint32Array(s),n=new Uint32Array(512),i=new Uint32Array(512);for(let l=0;l<256;++l){let c=l-127;c<-27?(n[l]=0,n[l|256]=32768,i[l]=24,i[l|256]=24):c<-14?(n[l]=1024>>-c-14,n[l|256]=1024>>-c-14|32768,i[l]=-c-1,i[l|256]=-c-1):c<=15?(n[l]=c+15<<10,n[l|256]=c+15<<10|32768,i[l]=13,i[l|256]=13):c<128?(n[l]=31744,n[l|256]=64512,i[l]=24,i[l|256]=24):(n[l]=31744,n[l|256]=64512,i[l]=13,i[l|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),a=new Uint32Array(64);for(let l=1;l<1024;++l){let c=l<<13,h=0;for(;(c&8388608)===0;)c<<=1,h-=8388608;c&=-8388609,h+=947912704,r[l]=c|h}for(let l=1024;l<2048;++l)r[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)o[l]=l<<23;o[31]=1199570944,o[32]=2147483648;for(let l=33;l<63;++l)o[l]=2147483648+(l-32<<23);o[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(a[l]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:i,mantissaTable:r,exponentTable:o,offsetTable:a}}function M1(s){Math.abs(s)>65504&&Mt("DataUtils.toHalfFloat(): Value out of range."),s=Yt(s,-65504,65504),Ji.floatView[0]=s;let t=Ji.uint32View[0],e=t>>23&511;return Ji.baseTable[e]+((t&8388607)>>Ji.shiftTable[e])}function S1(s){let t=s>>10;return Ji.uint32View[0]=Ji.mantissaTable[Ji.offsetTable[t]+(s&1023)]+Ji.exponentTable[t],Ji.floatView[0]}var Mu=class{static toHalfFloat(t){return M1(t)}static fromHalfFloat(t){return S1(t)}};function b1(s,t){let e=s.image&&s.image.width?s.image.width/s.image.height:1;return e>t?(s.repeat.x=1,s.repeat.y=e/t,s.offset.x=0,s.offset.y=(1-s.repeat.y)/2):(s.repeat.x=t/e,s.repeat.y=1,s.offset.x=(1-s.repeat.x)/2,s.offset.y=0),s}function w1(s,t){let e=s.image&&s.image.width?s.image.width/s.image.height:1;return e>t?(s.repeat.x=t/e,s.repeat.y=1,s.offset.x=(1-s.repeat.x)/2,s.offset.y=0):(s.repeat.x=1,s.repeat.y=e/t,s.offset.x=0,s.offset.y=(1-s.repeat.y)/2),s}function T1(s){return s.repeat.x=1,s.repeat.y=1,s.offset.x=0,s.offset.y=0,s}function $u(s,t,e,n){let i=A1(n);switch(e){case Vu:return s*t;case Il:return s*t/i.components*i.byteLength;case Po:return s*t/i.components*i.byteLength;case ns:return s*t*2/i.components*i.byteLength;case Pl:return s*t*2/i.components*i.byteLength;case Hu:return s*t*3/i.components*i.byteLength;case Dn:return s*t*4/i.components*i.byteLength;case Ll:return s*t*4/i.components*i.byteLength;case Lo:case Do:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case No:case Uo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Nl:case Fl:return Math.max(s,16)*Math.max(t,8)/4;case Dl:case Ul:return Math.max(s,8)*Math.max(t,8)/2;case Ol:case Bl:case kl:case Gl:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case zl:case Fo:case Vl:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Hl:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Wl:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case Xl:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case ql:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case Yl:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case Zl:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case Jl:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case $l:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case Kl:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case jl:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case Ql:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case tc:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case ec:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case nc:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case ic:case sc:case rc:return Math.ceil(s/4)*Math.ceil(t/4)*16;case oc:case ac:return Math.ceil(s/4)*Math.ceil(t/4)*8;case Oo:case lc:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function A1(s){switch(s){case Un:case Bu:return{byteLength:1,components:1};case _r:case zu:case ei:return{byteLength:2,components:1};case Rl:case Cl:return{byteLength:2,components:4};case qn:case El:case an:return{byteLength:4,components:1};case ku:case Gu:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}var Su=class{static contain(t,e){return b1(t,e)}static cover(t,e){return w1(t,e)}static fill(t){return T1(t)}static getByteLength(t,e,n,i){return $u(t,e,n,i)}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?Mt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188");function Ig(){let s=null,t=!1,e=null,n=null;function i(r,o){n=s.requestAnimationFrame(i),e(r,o)}return{start:function(){t!==!0&&e!==null&&s!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function E1(s){let t=new WeakMap;function e(l,c){let h=l.array,f=l.usage,u=h.byteLength,d=s.createBuffer();s.bindBuffer(c,d),s.bufferData(c,h,f),l.onUploadCallback();let p;if(h instanceof Float32Array)p=s.FLOAT;else if(typeof Float16Array<"u"&&h instanceof Float16Array)p=s.HALF_FLOAT;else if(h instanceof Uint16Array)p=s.UNSIGNED_SHORT;else if(h instanceof Int16Array)p=s.SHORT;else if(h instanceof Uint32Array)p=s.UNSIGNED_INT;else if(h instanceof Int32Array)p=s.INT;else if(h instanceof Int8Array)p=s.BYTE;else if(h instanceof Uint8Array)p=s.UNSIGNED_BYTE;else if(h instanceof Uint8ClampedArray)p=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+h);return{buffer:d,type:p,bytesPerElement:h.BYTES_PER_ELEMENT,version:l.version,size:u}}function n(l,c,h){let f=c.array,u=c.updateRanges;if(s.bindBuffer(h,l),u.length===0)s.bufferSubData(h,0,f);else{u.sort(i);let d=0;for(let p=1;p<u.length;p++){let _=u[d],x=u[p];x.start<=_.start+_.count+1?_.count=Math.max(_.count,x.start+x.count-_.start):(++d,u[d]=x)}u.length=d+1;for(let p=0,_=u.length;p<_;p++){let x=u[p];s.bufferSubData(h,x.start*f.BYTES_PER_ELEMENT,f,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function i(l,c){return l.start-c.start}function r(l){return l.isInterleavedBufferAttribute&&(l=l.data),t.get(l)}function o(l){l.isInterleavedBufferAttribute&&(l=l.data);let c=t.get(l);c&&(s.deleteBuffer(c.buffer),t.delete(l))}function a(l,c){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){let f=t.get(l);(!f||f.version<l.version)&&t.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}let h=t.get(l);if(h===void 0)t.set(l,e(l,c));else if(h.version<l.version){if(h.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(h.buffer,l,c),h.version=l.version}}return{get:r,remove:o,update:a}}var R1=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,C1=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,I1=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,P1=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,L1=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,D1=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,N1=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,U1=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,F1=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,O1=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,B1=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,z1=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,k1=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,G1=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,V1=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,H1=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,W1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,X1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,q1=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Y1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Z1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,J1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,$1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,K1=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,j1=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Q1=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,ty=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,ey=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ny=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,iy="gl_FragColor = linearToOutputTexel( gl_FragColor );",sy=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ry=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,oy=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,ay=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,ly=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,cy=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,hy=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,uy=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,dy=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fy=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,py=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,my=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,gy=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,xy=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,_y=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,yy=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,vy=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,My=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Sy=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,by=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,wy=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Ty=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,Ay=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Ey=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Ry=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Cy=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Iy=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Py=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ly=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Dy=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Ny=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Uy=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Fy=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Oy=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,By=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,zy=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ky=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Gy=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Vy=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Hy=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Wy=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Xy=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,qy=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Yy=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Zy=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Jy=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,$y=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Ky=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,jy=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Qy=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,tv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ev=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,nv=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,iv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,sv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,rv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,ov=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,av=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,lv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,cv=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,hv=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,uv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,dv=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,fv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,pv=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,mv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,gv=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,xv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,_v=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,yv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,vv=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Mv=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Sv=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,bv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,wv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Tv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Av=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Ev=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Rv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Cv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Iv=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Pv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Lv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Nv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Uv=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Fv=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Ov=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Bv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zv=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,kv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Gv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Vv=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Hv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Wv=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xv=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,qv=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yv=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Zv=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Jv=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,$v=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kv=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,jv=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qv=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,tM=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,eM=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,nM=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,iM=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sM=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,rM=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,oM=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,re={alphahash_fragment:R1,alphahash_pars_fragment:C1,alphamap_fragment:I1,alphamap_pars_fragment:P1,alphatest_fragment:L1,alphatest_pars_fragment:D1,aomap_fragment:N1,aomap_pars_fragment:U1,batching_pars_vertex:F1,batching_vertex:O1,begin_vertex:B1,beginnormal_vertex:z1,bsdfs:k1,iridescence_fragment:G1,bumpmap_pars_fragment:V1,clipping_planes_fragment:H1,clipping_planes_pars_fragment:W1,clipping_planes_pars_vertex:X1,clipping_planes_vertex:q1,color_fragment:Y1,color_pars_fragment:Z1,color_pars_vertex:J1,color_vertex:$1,common:K1,defaultnormal_vertex:j1,displacementmap_pars_vertex:Q1,displacementmap_vertex:ty,emissivemap_fragment:ey,emissivemap_pars_fragment:ny,colorspace_fragment:iy,colorspace_pars_fragment:sy,envmap_fragment:ry,envmap_common_pars_fragment:oy,envmap_pars_fragment:ay,envmap_pars_vertex:ly,envmap_physical_pars_fragment:yy,envmap_vertex:cy,fog_vertex:hy,fog_pars_vertex:uy,fog_fragment:dy,fog_pars_fragment:fy,gradientmap_pars_fragment:py,lightmap_pars_fragment:my,lights_lambert_fragment:gy,lights_lambert_pars_fragment:xy,lights_pars_begin:_y,lights_toon_fragment:vy,lights_toon_pars_fragment:My,lights_phong_fragment:Sy,lights_phong_pars_fragment:by,lights_physical_fragment:wy,lights_physical_pars_fragment:Ty,lights_fragment_begin:Ay,lights_fragment_maps:Ey,lights_fragment_end:Ry,lightprobes_pars_fragment:Cy,logdepthbuf_fragment:Iy,logdepthbuf_pars_fragment:Py,logdepthbuf_pars_vertex:Ly,logdepthbuf_vertex:Dy,map_fragment:Ny,map_pars_fragment:Uy,map_particle_fragment:Fy,map_particle_pars_fragment:Oy,metalnessmap_fragment:By,metalnessmap_pars_fragment:zy,morphinstance_vertex:ky,morphcolor_vertex:Gy,morphnormal_vertex:Vy,morphtarget_pars_vertex:Hy,morphtarget_vertex:Wy,normal_fragment_begin:Xy,normal_fragment_maps:qy,normal_pars_fragment:Yy,normal_pars_vertex:Zy,normal_vertex:Jy,normalmap_pars_fragment:$y,clearcoat_normal_fragment_begin:Ky,clearcoat_normal_fragment_maps:jy,clearcoat_pars_fragment:Qy,iridescence_pars_fragment:tv,opaque_fragment:ev,packing:nv,premultiplied_alpha_fragment:iv,project_vertex:sv,dithering_fragment:rv,dithering_pars_fragment:ov,roughnessmap_fragment:av,roughnessmap_pars_fragment:lv,shadowmap_pars_fragment:cv,shadowmap_pars_vertex:hv,shadowmap_vertex:uv,shadowmask_pars_fragment:dv,skinbase_vertex:fv,skinning_pars_vertex:pv,skinning_vertex:mv,skinnormal_vertex:gv,specularmap_fragment:xv,specularmap_pars_fragment:_v,tonemapping_fragment:yv,tonemapping_pars_fragment:vv,transmission_fragment:Mv,transmission_pars_fragment:Sv,uv_pars_fragment:bv,uv_pars_vertex:wv,uv_vertex:Tv,worldpos_vertex:Av,background_vert:Ev,background_frag:Rv,backgroundCube_vert:Cv,backgroundCube_frag:Iv,cube_vert:Pv,cube_frag:Lv,depth_vert:Dv,depth_frag:Nv,distance_vert:Uv,distance_frag:Fv,equirect_vert:Ov,equirect_frag:Bv,linedashed_vert:zv,linedashed_frag:kv,meshbasic_vert:Gv,meshbasic_frag:Vv,meshlambert_vert:Hv,meshlambert_frag:Wv,meshmatcap_vert:Xv,meshmatcap_frag:qv,meshnormal_vert:Yv,meshnormal_frag:Zv,meshphong_vert:Jv,meshphong_frag:$v,meshphysical_vert:Kv,meshphysical_frag:jv,meshtoon_vert:Qv,meshtoon_frag:tM,points_vert:eM,points_frag:nM,shadow_vert:iM,shadow_frag:sM,sprite_vert:rM,sprite_frag:oM},zo=class extends wn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new vs(i),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Ni(5,5,5),r=new jn({name:"CubemapFromEquirect",uniforms:yr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Tn,blending:Es});r.uniforms.tEquirect.value=e;let o=new We(i,r),a=e.minFilter;return e.minFilter===Bi&&(e.minFilter=ke),new fr(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,i=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,i);t.setRenderTarget(r)}},Qu=class{constructor(t,e){this._renderer=t,this._name=e,this._cubeCamera=new fr(1,10,null),this._boxMesh=new We(new Ni(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(t,e){let n;return t.mapping===ti||t.mapping===Oi?(this._cubemapMaterial===null&&(this._cubemapMaterial=hg(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=cg(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=t,this.render(e,0,n),e}render(t,e,n){let i=this._boxMesh,r=this._cubeCamera;i.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let o=t.width>>e;t.viewport.set(0,0,o,o),r.update(this._renderer,i),t.viewport.set(0,0,t.width,t.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=hg(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=cg(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function td(s,t,e){return new zo(s,{minFilter:Bi,generateMipmaps:t,type:ei,colorSpace:Zr,depthBuffer:e})}function ko(s,t,e){return new jn({name:s,uniforms:t,vertexShader:re.cube_vert,fragmentShader:e,side:Tn,blending:Es,depthTest:!1,depthWrite:!1})}function cg(s){return ko(s+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function hg(s){return ko(s+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var aM=256,ug=256,lM=512,hp=class{constructor(t){this._cubeMapGenerator=new Qu(t,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(t,e,n=null){let i=e*9-1,r=(i<0?Math.max(i+1,0):Math.pow(2,i))/64,o=Math.min(Math.max(uc(6/r),16),aM),a=Math.min(2*o,ug),l=2/a,c=2/o,h=Math.max(Math.sqrt(Math.max(r*r-c*c/3-l*l/6,0)),.25*c);n!==null&&n.width!==o&&(n.dispose(),n=null),n===null&&(n=td(o,!1,!1),n.texture.minFilter=ke);let f=this._getSourceTarget(t);this._blurMaterial===null&&(this._blurMaterial=cM());let u=this._blurMaterial.uniforms;return u.envMap.value=f.texture,u.falloff.value=-.5/(h*h),u.level.value=Math.log2(f.width/a),u.sourceSize.value=a,u.radius.value=o>16?Math.ceil(4*h/l):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(t){let e=t.image,i=t.mapping===ti||t.mapping===Oi?e[0].width||e[0].image.width:e.width/8,r=Math.min(Math.max(uc(i),ug),lM);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=td(r,!0,!1)),this._cubeMapGenerator.fromTexture(t,this._sourceTarget),this._sourceTarget}};function cM(){return ko("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var wt={common:{diffuse:{value:new Ct(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Qt},alphaMap:{value:null},alphaMapTransform:{value:new Qt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Qt}},envmap:{envMap:{value:null},envMapRotation:{value:new Qt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Qt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Qt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Qt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Qt},normalScale:{value:new et(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Qt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Qt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Qt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Qt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ct(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new Ct(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Qt},alphaTest:{value:0},uvTransform:{value:new Qt}},sprite:{diffuse:{value:new Ct(16777215)},opacity:{value:1},center:{value:new et(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Qt},alphaMap:{value:null},alphaMapTransform:{value:new Qt},alphaTest:{value:0}}},Mi={basic:{uniforms:An([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.fog]),vertexShader:re.meshbasic_vert,fragmentShader:re.meshbasic_frag},lambert:{uniforms:An([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new Ct(0)},envMapIntensity:{value:1}}]),vertexShader:re.meshlambert_vert,fragmentShader:re.meshlambert_frag},phong:{uniforms:An([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new Ct(0)},specular:{value:new Ct(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:re.meshphong_vert,fragmentShader:re.meshphong_frag},standard:{uniforms:An([wt.common,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.roughnessmap,wt.metalnessmap,wt.fog,wt.lights,{emissive:{value:new Ct(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:re.meshphysical_vert,fragmentShader:re.meshphysical_frag},toon:{uniforms:An([wt.common,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.gradientmap,wt.fog,wt.lights,{emissive:{value:new Ct(0)}}]),vertexShader:re.meshtoon_vert,fragmentShader:re.meshtoon_frag},matcap:{uniforms:An([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,{matcap:{value:null}}]),vertexShader:re.meshmatcap_vert,fragmentShader:re.meshmatcap_frag},points:{uniforms:An([wt.points,wt.fog]),vertexShader:re.points_vert,fragmentShader:re.points_frag},dashed:{uniforms:An([wt.common,wt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:re.linedashed_vert,fragmentShader:re.linedashed_frag},depth:{uniforms:An([wt.common,wt.displacementmap]),vertexShader:re.depth_vert,fragmentShader:re.depth_frag},normal:{uniforms:An([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,{opacity:{value:1}}]),vertexShader:re.meshnormal_vert,fragmentShader:re.meshnormal_frag},sprite:{uniforms:An([wt.sprite,wt.fog]),vertexShader:re.sprite_vert,fragmentShader:re.sprite_frag},background:{uniforms:{uvTransform:{value:new Qt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:re.background_vert,fragmentShader:re.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Qt}},vertexShader:re.backgroundCube_vert,fragmentShader:re.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:re.cube_vert,fragmentShader:re.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:re.equirect_vert,fragmentShader:re.equirect_frag},distance:{uniforms:An([wt.common,wt.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:re.distance_vert,fragmentShader:re.distance_frag},shadow:{uniforms:An([wt.lights,wt.fog,{color:{value:new Ct(0)},opacity:{value:1}}]),vertexShader:re.shadow_vert,fragmentShader:re.shadow_frag}};Mi.physical={uniforms:An([Mi.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Qt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Qt},clearcoatNormalScale:{value:new et(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Qt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Qt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Qt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Qt},sheen:{value:0},sheenColor:{value:new Ct(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Qt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Qt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Qt},transmissionSamplerSize:{value:new et},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Qt},attenuationDistance:{value:0},attenuationColor:{value:new Ct(0)},specularColor:{value:new Ct(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Qt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Qt},anisotropyVector:{value:new et},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Qt}}]),vertexShader:re.meshphysical_vert,fragmentShader:re.meshphysical_frag};var Ku={r:0,b:0,g:0},hM=new jt,Pg=new Qt;Pg.set(-1,0,0,0,1,0,0,0,1);function uM(s,t,e,n,i,r){let o=new Ct(0),a=i===!0?0:1,l,c,h=null,f=0,u=null,d=new WeakMap,p=null;function _(v){let b=v.isScene===!0?v.background:null;if(b&&b.isTexture){let g=b.mapping;(g===ti||g===Oi||g===gr||g===xr)&&v.backgroundBlurriness>0&&b.isPMREMTexture===!1?b=x(v):b=t.get(b)}return b}function x(v){let b=v.background,g=d.get(v);g===void 0&&(g={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){g.texture.removeEventListener("dispose",g.onTextureDispose),g.texture=null,g.renderTarget.dispose(),g.renderTarget=null}},d.set(v,g));let w=v.backgroundBlurriness;if(g.texture!==b||g.version!==b.pmremVersion||g.blurriness!==w){let R=b.image;if(!(R&&(b.isCubeTexture===!0?R.length===6&&R.includes(void 0)===!1:R.height>0)))return null;p===null&&(p=new hp(s)),g.renderTarget=p.fromTexture(b,w,g.renderTarget),g.texture!==b&&(g.texture!==null&&g.texture.removeEventListener("dispose",g.onTextureDispose),b.addEventListener("dispose",g.onTextureDispose),g.texture=b),g.version=b.pmremVersion,g.blurriness=w}return g.renderTarget.texture}function m(v){let b=!1,g=_(v);g===null?M(o,a):g&&g.isColor&&(M(g,1),b=!0);let w=s.xr.getEnvironmentBlendMode();w==="additive"?e.buffers.color.setClear(0,0,0,1,r):w==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(s.autoClear||b)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function S(v,b){let g=_(b);g&&g.isCubeTexture?(c===void 0&&(c=new We(new Ni(1,1,1),new jn({name:"BackgroundCubeMaterial",uniforms:yr(Mi.backgroundCube.uniforms),vertexShader:Mi.backgroundCube.vertexShader,fragmentShader:Mi.backgroundCube.fragmentShader,side:Tn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(w,R,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=g,c.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(hM.makeRotationFromEuler(b.backgroundRotation)).transpose(),g.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Pg),c.material.toneMapped=pe.getTransfer(g.colorSpace)!==Ae,(h!==g||f!==g.version||u!==s.toneMapping)&&(c.material.needsUpdate=!0,h=g,f=g.version,u=s.toneMapping),c.layers.enableAll(),v.unshift(c,c.geometry,c.material,0,0,null)):g&&g.isTexture&&(l===void 0&&(l=new We(new ar(2,2),new jn({name:"BackgroundMaterial",uniforms:yr(Mi.background.uniforms),vertexShader:Mi.background.vertexShader,fragmentShader:Mi.background.fragmentShader,side:es,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=g,l.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,l.material.toneMapped=pe.getTransfer(g.colorSpace)!==Ae,g.matrixAutoUpdate===!0&&g.updateMatrix(),l.material.uniforms.uvTransform.value.copy(g.matrix),(h!==g||f!==g.version||u!==s.toneMapping)&&(l.material.needsUpdate=!0,h=g,f=g.version,u=s.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function M(v,b){v.getRGB(Ku,jf(s)),e.buffers.color.setClear(Ku.r,Ku.g,Ku.b,b,r)}function y(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),d=new WeakMap,p!==null&&(p.dispose(),p=null)}return{getClearColor:function(){return o},setClearColor:function(v,b=1){o.set(v),a=b,M(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(v){a=v,M(o,a)},render:m,addToRenderList:S,dispose:y}}function dM(s,t){let e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=u(null),r=i,o=!1;function a(T,P,I,N,F){let G=!1,z=f(T,N,I,P);r!==z&&(r=z,c(r.object)),G=d(T,N,I,F),G&&p(T,N,I,F),F!==null&&t.update(F,s.ELEMENT_ARRAY_BUFFER),(G||o)&&(o=!1,y(T,P,I,N),F!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(F).buffer))}function l(){return s.createVertexArray()}function c(T){return s.bindVertexArray(T)}function h(T){return s.deleteVertexArray(T)}function f(T,P,I,N){let F=N.wireframe===!0,G=n[P.id];G===void 0&&(G={},n[P.id]=G);let z=T.isInstancedMesh===!0?T.id:0,J=G[z];J===void 0&&(J={},G[z]=J);let k=J[I.id];k===void 0&&(k={},J[I.id]=k);let q=k[F];return q===void 0&&(q=u(l()),k[F]=q),q}function u(T){let P=[],I=[],N=[];for(let F=0;F<e;F++)P[F]=0,I[F]=0,N[F]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:I,attributeDivisors:N,object:T,attributes:{},index:null}}function d(T,P,I,N){let F=r.attributes,G=P.attributes,z=0,J=I.getAttributes();for(let k in J)if(J[k].location>=0){let ot=F[k],pt=G[k];if(pt===void 0&&(k==="instanceMatrix"&&T.instanceMatrix&&(pt=T.instanceMatrix),k==="instanceColor"&&T.instanceColor&&(pt=T.instanceColor)),ot===void 0||ot.attribute!==pt||pt&&ot.data!==pt.data)return!0;z++}return r.attributesNum!==z||r.index!==N}function p(T,P,I,N){let F={},G=P.attributes,z=0,J=I.getAttributes();for(let k in J)if(J[k].location>=0){let ot=G[k];ot===void 0&&(k==="instanceMatrix"&&T.instanceMatrix&&(ot=T.instanceMatrix),k==="instanceColor"&&T.instanceColor&&(ot=T.instanceColor));let pt={};pt.attribute=ot,ot&&ot.data&&(pt.data=ot.data),F[k]=pt,z++}r.attributes=F,r.attributesNum=z,r.index=N}function _(){let T=r.newAttributes;for(let P=0,I=T.length;P<I;P++)T[P]=0}function x(T){m(T,0)}function m(T,P){let I=r.newAttributes,N=r.enabledAttributes,F=r.attributeDivisors;I[T]=1,N[T]===0&&(s.enableVertexAttribArray(T),N[T]=1),F[T]!==P&&(s.vertexAttribDivisor(T,P),F[T]=P)}function S(){let T=r.newAttributes,P=r.enabledAttributes;for(let I=0,N=P.length;I<N;I++)P[I]!==T[I]&&(s.disableVertexAttribArray(I),P[I]=0)}function M(T,P,I,N,F,G,z){z===!0?s.vertexAttribIPointer(T,P,I,F,G):s.vertexAttribPointer(T,P,I,N,F,G)}function y(T,P,I,N){_();let F=N.attributes,G=I.getAttributes(),z=P.defaultAttributeValues;for(let J in G){let k=G[J];if(k.location>=0){let q=F[J];if(q===void 0&&(J==="instanceMatrix"&&T.instanceMatrix&&(q=T.instanceMatrix),J==="instanceColor"&&T.instanceColor&&(q=T.instanceColor)),q!==void 0){let ot=q.normalized,pt=q.itemSize,Vt=t.get(q);if(Vt===void 0)continue;let Y=Vt.buffer,ut=Vt.type,It=Vt.bytesPerElement,Gt=ut===s.INT||ut===s.UNSIGNED_INT||q.gpuType===El;if(q.isInterleavedBufferAttribute){let yt=q.data,Wt=yt.isInterleavedBuffer===!0?yt.stride:yt.itemSize,Be=q.offset;if(yt.isInstancedInterleavedBuffer||yt.isInstancedBufferAttribute){for(let Xt=0;Xt<k.locationSize;Xt++)m(k.location+Xt,yt.meshPerAttribute);T.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=yt.meshPerAttribute*yt.count)}else for(let Xt=0;Xt<k.locationSize;Xt++)x(k.location+Xt);s.bindBuffer(s.ARRAY_BUFFER,Y);for(let Xt=0;Xt<k.locationSize;Xt++)M(k.location+Xt,pt/k.locationSize,ut,ot,Wt*It,(Be+pt/k.locationSize*Xt)*It,Gt)}else{if(q.isInstancedBufferAttribute){for(let yt=0;yt<k.locationSize;yt++)m(k.location+yt,q.meshPerAttribute);T.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=q.meshPerAttribute*q.count)}else for(let yt=0;yt<k.locationSize;yt++)x(k.location+yt);s.bindBuffer(s.ARRAY_BUFFER,Y);for(let yt=0;yt<k.locationSize;yt++)M(k.location+yt,pt/k.locationSize,ut,ot,pt*It,pt/k.locationSize*yt*It,Gt)}}else if(z!==void 0){let ot=z[J];if(ot!==void 0)switch(ot.length){case 2:s.vertexAttrib2fv(k.location,ot);break;case 3:s.vertexAttrib3fv(k.location,ot);break;case 4:s.vertexAttrib4fv(k.location,ot);break;default:s.vertexAttrib1fv(k.location,ot)}}}}S()}function v(){R();for(let T in n){let P=n[T];for(let I in P){let N=P[I];for(let F in N){let G=N[F];for(let z in G)h(G[z].object),delete G[z];delete N[F]}}delete n[T]}}function b(T){if(n[T.id]===void 0)return;let P=n[T.id];for(let I in P){let N=P[I];for(let F in N){let G=N[F];for(let z in G)h(G[z].object),delete G[z];delete N[F]}}delete n[T.id]}function g(T){for(let P in n){let I=n[P];for(let N in I){let F=I[N];if(F[T.id]===void 0)continue;let G=F[T.id];for(let z in G)h(G[z].object),delete G[z];delete F[T.id]}}}function w(T){for(let P in n){let I=n[P],N=T.isInstancedMesh===!0?T.id:0,F=I[N];if(F!==void 0){for(let G in F){let z=F[G];for(let J in z)h(z[J].object),delete z[J];delete F[G]}delete I[N],Object.keys(I).length===0&&delete n[P]}}}function R(){A(),o=!0,r!==i&&(r=i,c(r.object))}function A(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:R,resetDefaultState:A,dispose:v,releaseStatesOfGeometry:b,releaseStatesOfObject:w,releaseStatesOfProgram:g,initAttributes:_,enableAttribute:x,disableUnusedAttributes:S}}function fM(s,t,e){let n;function i(l){n=l}function r(l,c){s.drawArrays(n,l,c),e.update(c,n,1)}function o(l,c,h){h!==0&&(s.drawArraysInstanced(n,l,c,h),e.update(c,n,h))}function a(l,c,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let u=0;for(let d=0;d<h;d++)u+=c[d];e.update(u,n,1)}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function pM(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){let g=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(g.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(g){return!(g!==Dn&&n.convert(g)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(g){let w=g===ei&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(g!==Un&&g!==an&&!w&&n.convert(g)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function l(g){if(g==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";g="mediump"}return g==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(Mt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),u=e.logarithmicDepthBuffer===!0&&f===!1;e.reversedDepthBuffer===!0&&f===!1&&Mt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&f===!0&&Mt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let d=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),p=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),x=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),m=s.getParameter(s.MAX_VERTEX_ATTRIBS),S=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),M=s.getParameter(s.MAX_VARYING_VECTORS),y=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),v=s.getParameter(s.MAX_SAMPLES),b=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:x,maxAttributes:m,maxVertexUniforms:S,maxVaryings:M,maxFragmentUniforms:y,maxSamples:v,samples:b}}function mM(s){let t=this,e=null,n=0,i=!1,r=!1,o=new Jn,a=new Qt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,u){let d=f.length!==0||u||n!==0||i;return i=u,n=f.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,u){e=h(f,u,0)},this.setState=function(f,u,d){let p=f.clippingPlanes,_=f.clipIntersection,x=f.clipShadows,m=s.get(f);if(!i||p===null||p.length===0||r&&!x)r?h(null):c();else{let S=r?0:n,M=S*4,y=m.clippingState||null;l.value=y,y=h(p,u,M,d);for(let v=0;v!==M;++v)y[v]=e[v];m.clippingState=y,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=S}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(f,u,d,p){let _=f!==null?f.length:0,x=null;if(_!==0){if(x=l.value,p!==!0||x===null){let m=d+_*4,S=u.matrixWorldInverse;a.getNormalMatrix(S),(x===null||x.length<m)&&(x=new Float32Array(m));for(let M=0,y=d;M!==_;++M,y+=4)o.copy(f[M]).applyMatrix4(S,a),o.normal.toArray(x,y),x[y+3]=o.constant}l.value=x,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,x}}var dg=256,gM=3,xM=20,Lg=256,Dg=16,_M=3,yM=new D,vM=new Ct,pc=class s{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Qu(t,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,i=100,r={}){let{size:o=256,position:a=yM}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);let f=l.autoClear,u=l.autoClearColor,d=l.autoClearDepth,p=l.autoClearStencil,_=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,_===null&&(t.background=l.getClearColor(vM));let x=new fr(n,i,h);return x.position.copy(a),x.update(l,t),l.autoClear=f,l.autoClearColor=u,l.autoClearDepth=d,l.autoClearStencil=p,t.background=_,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(dg,uc(t))}_fromTexture(t,e){t.mapping===ti||t.mapping===Oi?this._setSize(t.image.length===0?dg:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._cubeMapGenerator.fromTexture(t,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=td(t,!1,!1),n=Math.log2(t)-gM;for(let i=0;i<=n;i++)e.texture.mipmaps.push({width:t>>i,height:t>>i});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=td(e,!0,t)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=MM(),this._integrationMaterial=SM());let e=this._cubeSize,n=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/Dg);for(let o=0;o<=n;o++){let a=s.lodToRoughness(o,n);if(o>n-_M)r.roughness.value=a,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let l=a>0?Math.log2(e)+.5*Math.log2(6/(Lg*Math.pow(a,4)))+.5:0;i.roughness.value=a,i.lodBias.value=l,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=bM());let n=this._blurMaterial,i=n.uniforms,r=this._sourceTarget;i.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,i.envMap.value=r.texture,this._cubeMapGenerator.render(t,0,n),i.envMap.value=t.texture,this._cubeMapGenerator.render(r,0,n)}};function MM(){return ko("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Lg}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function SM(){return ko("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Dg}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function bM(){return ko("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${xM}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function wM(s){let t=new WeakMap,e=new WeakMap,n=null;function i(u,d=!1){return u==null?null:d?o(u):r(u)}function r(u){if(u&&u.isTexture){let d=u.mapping;if(d===gr||d===xr)if(t.has(u)){let p=t.get(u).texture;return a(p,u.mapping)}else{let p=u.image;if(p&&p.height>0){let _=new zo(p.height);return _.fromEquirectangularTexture(s,u),t.set(u,_),u.addEventListener("dispose",c),a(_.texture,u.mapping)}else return null}}return u}function o(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){let d=u.mapping,p=d===gr||d===xr,_=d===ti||d===Oi;if(p||_){let x=e.get(u),m=x!==void 0?x.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==m)return n===null&&(n=new pc(s)),x=p?n.fromEquirectangular(u,x):n.fromCubemap(u,x),x.texture.pmremVersion=u.pmremVersion,e.set(u,x),x.texture;if(x!==void 0)return x.texture;{let S=u.image;return p&&S&&S.height>0||_&&S&&l(S)?(n===null&&(n=new pc(s)),x=p?n.fromEquirectangular(u):n.fromCubemap(u),x.texture.pmremVersion=u.pmremVersion,e.set(u,x),u.addEventListener("dispose",h),x.texture):null}}}return u}function a(u,d){return d===gr?u.mapping=ti:d===xr&&(u.mapping=Oi),u}function l(u){let d=0,p=6;for(let _=0;_<p;_++)u[_]!==void 0&&d++;return d===p}function c(u){let d=u.target;d.removeEventListener("dispose",c);let p=t.get(d);p!==void 0&&(t.delete(d),p.dispose())}function h(u){let d=u.target;d.removeEventListener("dispose",h);let p=e.get(d);p!==void 0&&(e.delete(d),p.dispose())}function f(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:f}}function TM(s){let t={};function e(n){if(t[n]!==void 0)return t[n];let i=s.getExtension(n);return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let i=e(n);return i===null&&pn("WebGLRenderer: "+n+" extension not supported."),i}}}function AM(s,t,e,n){let i={},r=new WeakMap,o=new FinalizationRegistry(p=>delete i[p]);function a(p){l(p.target)}function l(p){p.index!==null&&t.remove(p.index);for(let x in p.attributes)t.remove(p.attributes[x]);p.removeEventListener("dispose",a),delete i[p.id],o.unregister(p);let _=r.get(p);_&&(t.remove(_),r.delete(p)),n.releaseStatesOfGeometry(p),p.isInstancedBufferGeometry===!0&&delete p._maxInstanceCount,e.memory.geometries--}function c(p,_){return i[_.id]!==void 0||(_.addEventListener("dispose",a),i[_.id]=new WeakRef(_),o.register(_,_.id,_),e.memory.geometries++),_}function h(p){let _=p.attributes;for(let x in _)t.update(_[x],s.ARRAY_BUFFER)}function f(p){let _=p.index,x=p.attributes.position,m=0;if(x===void 0)return;let S=_!==null?_.count:x.count-1,M=x.count>=65535?er:tr,y=new M(Math.ceil(S/3)*6,1),v=y.array;if(_!==null){let g=_.array;m=_.version;for(let w=0,R=0;w<S;w+=3){let A=g[w+0],T=g[w+1],P=g[w+2];v[R++]=A,v[R++]=T,v[R++]=T,v[R++]=P,v[R++]=P,v[R++]=A}}else{m=x.version;for(let g=0,w=0;g<S;g+=3){let R=g+0,A=g+1,T=g+2;v[w++]=R,v[w++]=A,v[w++]=A,v[w++]=T,v[w++]=T,v[w++]=R}}y.version=m;let b=r.get(p);b&&t.remove(b),r.set(p,y)}function u(p){let _=r.get(p);if(_){let x=p.index;x!==null&&_.version<x.version&&f(p)}else f(p);return r.get(p)}function d(){for(let p in i){let _=i[p].deref();_!==void 0&&l(_)}}return{get:c,update:h,getWireframeAttribute:u,dispose:d}}function EM(s,t,e){let n;function i(f){n=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function l(f,u){s.drawElements(n,u,r,f*o),e.update(u,n,1)}function c(f,u,d){d!==0&&(s.drawElementsInstanced(n,u,r,f*o,d),e.update(u,n,d))}function h(f,u,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,f,0,d);let _=0;for(let x=0;x<d;x++)_+=u[x];e.update(_,n,1)}this.setMode=i,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function RM(s){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case s.TRIANGLES:e.triangles+=a*(r/3);break;case s.LINES:e.lines+=a*(r/2);break;case s.LINE_STRIP:e.lines+=a*(r-1);break;case s.LINE_LOOP:e.lines+=a*r;break;case s.POINTS:e.points+=a*r;break;default:Ot("WebGLInfo: Unknown draw mode:",o);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function CM(s,t,e){let n=new WeakMap,i=new ye;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,f=h!==void 0?h.length:0,u=n.get(a);if(u===void 0||u.count!==f){let R=function(){g.dispose(),n.delete(a),a.removeEventListener("dispose",R)};u!==void 0&&u.texture.dispose();let d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,x=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],S=a.morphAttributes.color||[],M=0;d===!0&&(M=1),p===!0&&(M=2),_===!0&&(M=3);let y=a.attributes.position.count*M,v=1;y>t.maxTextureSize&&(v=Math.ceil(y/t.maxTextureSize),y=t.maxTextureSize);let b=new Float32Array(y*v*4*f),g=new $s(b,y,v,f);g.type=an,g.needsUpdate=!0;let w=M*4;for(let A=0;A<f;A++){let T=x[A],P=m[A],I=S[A],N=y*v*4*A;for(let F=0;F<T.count;F++){let G=F*w;d===!0&&(i.fromBufferAttribute(T,F),b[N+G+0]=i.x,b[N+G+1]=i.y,b[N+G+2]=i.z,b[N+G+3]=0),p===!0&&(i.fromBufferAttribute(P,F),b[N+G+4]=i.x,b[N+G+5]=i.y,b[N+G+6]=i.z,b[N+G+7]=0),_===!0&&(i.fromBufferAttribute(I,F),b[N+G+8]=i.x,b[N+G+9]=i.y,b[N+G+10]=i.z,b[N+G+11]=I.itemSize===4?i.w:1)}}u={count:f,texture:g,size:new et(y,v)},n.set(a,u),a.addEventListener("dispose",R)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,e);else{let d=0;for(let _=0;_<c.length;_++)d+=c[_];let p=a.morphTargetsRelative?1:1-d;l.getUniforms().setValue(s,"morphTargetBaseInfluence",p),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",u.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",u.size)}return{update:r}}function IM(s,t,e,n,i){let r=new WeakMap;function o(c){let h=i.render.frame,f=c.geometry,u=t.get(c,f);if(r.get(u)!==h&&(t.update(u),r.set(u,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(e.update(c.instanceMatrix,s.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,s.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let d=c.skeleton;r.get(d)!==h&&(d.update(),r.set(d,h))}return u}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:o,dispose:a}}var PM={[Iu]:"LINEAR_TONE_MAPPING",[Pu]:"REINHARD_TONE_MAPPING",[Lu]:"CINEON_TONE_MAPPING",[Du]:"ACES_FILMIC_TONE_MAPPING",[Uu]:"AGX_TONE_MAPPING",[Fu]:"NEUTRAL_TONE_MAPPING",[Nu]:"CUSTOM_TONE_MAPPING"};function LM(s,t,e,n,i,r){let o=new wn(t,e,{type:s,depthBuffer:i,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new $t;h.setAttribute("position",new At([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new At([0,2,0,0,2,0],2));let f=new xo({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new We(h,f),d=new dr(-1,1,1,-1,0,1),p=null,_=null,x=!1,m,S=null,M=[],y=!1,v=performance.now();this.setSize=function(b,g){o.setSize(b,g),a!==null&&a.setSize(b,g),l!==null&&l.setSize(b,g);for(let w=0;w<M.length;w++){let R=M[w];R.setSize&&R.setSize(b,g)}},this.setEffects=function(b){M=b,y=M.length>0&&M[0].isRenderPass===!0;let g=o.width,w=o.height;M.length>0&&a===null&&(a=new wn(g,w,{type:ei,depthBuffer:!1,stencilBuffer:!1}),l=new wn(g,w,{type:ei,depthBuffer:!1,stencilBuffer:!1}));let R=i===!0&&M.some(A=>A.needsDepthTexture===!0);R!==(o.depthTexture!==null)&&(R===!0&&c===null&&(c=new Di(g,w),r===!0&&(c.format=vi,c.type=Cs)),o.dispose(),o.depthTexture=R?c:null,o.resolveDepthBuffer=R,o.storeMultisampledDepthBuffer=R);for(let A=0;A<M.length;A++){let T=M[A];T.setSize&&T.setSize(g,w),R&&T.needsDepthTexture===!0&&T.setDepthTexture&&T.setDepthTexture(c)}},this.begin=function(b,g){if(x||b.toneMapping===yi&&M.length===0)return!1;if(S=g,g!==null){let w=g.width,R=g.height;(o.width!==w||o.height!==R)&&this.setSize(w,R)}return y===!1&&b.setRenderTarget(o),m=b.toneMapping,b.toneMapping=yi,!0},this.hasRenderPass=function(){return y},this.end=function(b){b.toneMapping=m,x=!0;let g=performance.now(),w=(g-v)/1e3;v=g;let R=o,A=a;for(let T=0;T<M.length;T++){let P=M[T];P.enabled!==!1&&(P.render(b,A,R,w),P.needsSwap!==!1&&(R=A,A=A===a?l:a))}if(p!==b.outputColorSpace||_!==b.toneMapping){p=b.outputColorSpace,_=b.toneMapping,f.defines={},pe.getTransfer(p)===Ae&&(f.defines.SRGB_TRANSFER="");let T=PM[_];T&&(f.defines[T]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=R.texture,b.setRenderTarget(S),b.render(u,d),S=null,x=!1},this.isCompositing=function(){return x},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),c!==null&&c.dispose(),h.dispose(),f.dispose()}}var Ng=new Ze,Ug=new Di(1,1),Fg=new so(1),Og=new $s,Bg=new Ks,zg=new vs,fg=[],pg=[],mg=new Float32Array(16),gg=new Float32Array(9),xg=new Float32Array(4);function Go(s,t,e){let n=s[0];if(n<=0||n>0)return s;let i=t*e,r=fg[i];if(r===void 0&&(r=new Float32Array(i),fg[i]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,s[o].toArray(r,a)}return r}function ln(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function cn(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function ed(s,t){let e=pg[t];e===void 0&&(e=new Int32Array(t),pg[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function DM(s,t){let e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function NM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ln(e,t))return;s.uniform2fv(this.addr,t),cn(e,t)}}function UM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(ln(e,t))return;s.uniform3fv(this.addr,t),cn(e,t)}}function FM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ln(e,t))return;s.uniform4fv(this.addr,t),cn(e,t)}}function OM(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(ln(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),cn(e,t)}else{if(ln(e,n))return;xg.set(n),s.uniformMatrix2fv(this.addr,!1,xg),cn(e,n)}}function BM(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(ln(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),cn(e,t)}else{if(ln(e,n))return;gg.set(n),s.uniformMatrix3fv(this.addr,!1,gg),cn(e,n)}}function zM(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(ln(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),cn(e,t)}else{if(ln(e,n))return;mg.set(n),s.uniformMatrix4fv(this.addr,!1,mg),cn(e,n)}}function kM(s,t){let e=this.cache;t=Number(t),e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function GM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ln(e,t))return;s.uniform2iv(this.addr,t),cn(e,t)}}function VM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ln(e,t))return;s.uniform3iv(this.addr,t),cn(e,t)}}function HM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ln(e,t))return;s.uniform4iv(this.addr,t),cn(e,t)}}function WM(s,t){let e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function XM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ln(e,t))return;s.uniform2uiv(this.addr,t),cn(e,t)}}function qM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ln(e,t))return;s.uniform3uiv(this.addr,t),cn(e,t)}}function YM(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ln(e,t))return;s.uniform4uiv(this.addr,t),cn(e,t)}}function nd(s){return s.version===0&&(s.compareFunction=Yu,s.needsUpdate=!0),s}function ZM(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?r=nd(Ug):r=Ng,e.setTexture2D(t||r,i)}function JM(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||Bg,i)}function $M(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=nd(Fg):r=zg,e.setTextureCube(t||r,i)}function KM(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||Og,i)}function jM(s){switch(s){case 5126:return DM;case 35664:return NM;case 35665:return UM;case 35666:return FM;case 35674:return OM;case 35675:return BM;case 35676:return zM;case 5124:case 35670:return kM;case 35667:case 35671:return GM;case 35668:case 35672:return VM;case 35669:case 35673:return HM;case 5125:return WM;case 36294:return XM;case 36295:return qM;case 36296:return YM;case 35678:case 36198:case 36298:case 36306:case 35682:return ZM;case 35679:case 36299:case 36307:return JM;case 35680:case 36300:case 36308:case 36293:return $M;case 36289:case 36303:case 36311:case 36292:return KM}}function QM(s,t){s.uniform1fv(this.addr,t)}function tS(s,t){let e=Go(t,this.size,2);s.uniform2fv(this.addr,e)}function eS(s,t){let e=Go(t,this.size,3);s.uniform3fv(this.addr,e)}function nS(s,t){let e=Go(t,this.size,4);s.uniform4fv(this.addr,e)}function iS(s,t){let e=Go(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function sS(s,t){let e=Go(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function rS(s,t){let e=Go(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function oS(s,t){s.uniform1iv(this.addr,t)}function aS(s,t){s.uniform2iv(this.addr,t)}function lS(s,t){s.uniform3iv(this.addr,t)}function cS(s,t){s.uniform4iv(this.addr,t)}function hS(s,t){s.uniform1uiv(this.addr,t)}function uS(s,t){s.uniform2uiv(this.addr,t)}function dS(s,t){s.uniform3uiv(this.addr,t)}function fS(s,t){s.uniform4uiv(this.addr,t)}function pS(s,t,e){let n=this.cache,i=t.length,r=ed(e,i);ln(n,r)||(s.uniform1iv(this.addr,r),cn(n,r));let o;this.type===s.SAMPLER_2D_SHADOW?o=nd(Ug):o=Ng;for(let a=0;a!==i;++a)e.setTexture2D(t[a]||o,r[a])}function mS(s,t,e){let n=this.cache,i=t.length,r=ed(e,i);ln(n,r)||(s.uniform1iv(this.addr,r),cn(n,r));for(let o=0;o!==i;++o)e.setTexture3D(t[o]||Bg,r[o])}function gS(s,t,e){let n=this.cache,i=t.length,r=ed(e,i);ln(n,r)||(s.uniform1iv(this.addr,r),cn(n,r));let o;this.type===s.SAMPLER_CUBE_SHADOW?o=nd(Fg):o=zg;for(let a=0;a!==i;++a)e.setTextureCube(t[a]||o,r[a])}function xS(s,t,e){let n=this.cache,i=t.length,r=ed(e,i);ln(n,r)||(s.uniform1iv(this.addr,r),cn(n,r));for(let o=0;o!==i;++o)e.setTexture2DArray(t[o]||Og,r[o])}function _S(s){switch(s){case 5126:return QM;case 35664:return tS;case 35665:return eS;case 35666:return nS;case 35674:return iS;case 35675:return sS;case 35676:return rS;case 5124:case 35670:return oS;case 35667:case 35671:return aS;case 35668:case 35672:return lS;case 35669:case 35673:return cS;case 5125:return hS;case 36294:return uS;case 36295:return dS;case 36296:return fS;case 35678:case 36198:case 36298:case 36306:case 35682:return pS;case 35679:case 36299:case 36307:return mS;case 35680:case 36300:case 36308:case 36293:return gS;case 36289:case 36303:case 36311:case 36292:return xS}}var up=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=jM(e.type)}},dp=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=_S(e.type)}},fp=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let i=this.seq;for(let r=0,o=i.length;r!==o;++r){let a=i[r];a.setValue(t,e[a.id],n)}}},lp=/(\w+)(\])?(\[|\.)?/g;function _g(s,t){s.seq.push(t),s.map[t.id]=t}function yS(s,t,e){let n=s.name,i=n.length;for(lp.lastIndex=0;;){let r=lp.exec(n),o=lp.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===i){_g(e,c===void 0?new up(a,s,t):new dp(a,s,t));break}else{let f=e.map[a];f===void 0&&(f=new fp(a),_g(e,f)),e=f}}}var Bo=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=t.getActiveUniform(e,o),l=t.getUniformLocation(e,a.name);yS(a,l,this)}let i=[],r=[];for(let o of this.seq)o.type===t.SAMPLER_2D_SHADOW||o.type===t.SAMPLER_CUBE_SHADOW||o.type===t.SAMPLER_2D_ARRAY_SHADOW?i.push(o):r.push(o);i.length>0&&(this.seq=i.concat(r))}setValue(t,e,n,i){let r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){let i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,o=e.length;r!==o;++r){let a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,i)}}static seqWithValue(t,e){let n=[];for(let i=0,r=t.length;i!==r;++i){let o=t[i];o.id in e&&n.push(o)}return n}};function yg(s,t,e){let n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}var vS=37297,MS=0;function SS(s,t){let e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=i;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var vg=new Qt;function bS(s){pe._getMatrix(vg,pe.workingColorSpace,s);let t=`mat3( ${vg.elements.map(e=>e.toFixed(4))} )`;switch(pe.getTransfer(s)){case Jr:return[t,"LinearTransferOETF"];case Ae:return[t,"sRGBTransferOETF"];default:return Mt("WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function Mg(s,t,e){let n=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+SS(s.getShaderSource(t),a)}else return r}function wS(s,t){let e=bS(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var TS={[Iu]:"Linear",[Pu]:"Reinhard",[Lu]:"Cineon",[Du]:"ACESFilmic",[Uu]:"AgX",[Fu]:"Neutral",[Nu]:"Custom"};function AS(s,t){let e=TS[t];return e===void 0?(Mt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var ju=new D;function ES(){pe.getLuminanceCoefficients(ju);let s=ju.x.toFixed(4),t=ju.y.toFixed(4),e=ju.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function RS(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(fc).join(`
`)}function CS(s){let t=[];for(let e in s){let n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function IS(s,t){let e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){let r=s.getActiveAttrib(t,i),o=r.name,a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:s.getAttribLocation(t,o),locationSize:a}}return e}function fc(s){return s!==""}function Sg(s,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function bg(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var PS=/^[ \t]*#include +<([\w\d./]+)>/gm;function pp(s){return s.replace(PS,LS)}function LS(s,t){let e=re[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return pp(e)}var DS=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function wg(s){return s.replace(DS,NS)}function NS(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function Tg(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var US={[Ro]:"SHADOWMAP_TYPE_PCF",[pr]:"SHADOWMAP_TYPE_VSM"};function FS(s){return US[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var OS={[Oi]:"ENVMAP_MODE_REFRACTION"};function BS(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":OS[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}var zS={[Co]:"ENVMAP_BLENDING_MULTIPLY",[Cf]:"ENVMAP_BLENDING_MIX",[If]:"ENVMAP_BLENDING_ADD"};function kS(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":zS[s.combine]||"ENVMAP_BLENDING_NONE"}function GS(s,t,e,n){let i=s.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,l=FS(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=BS(e),f=kS(e),u=RS(e),d=CS(r),p=i.createProgram(),_,x,m=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(_=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(fc).join(`
`),_.length>0&&(_+=`
`),x=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(fc).join(`
`),x.length>0&&(x+=`
`)):(_=[Tg(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(fc).join(`
`),x=[Tg(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+f:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==yi?"#define TONE_MAPPING":"",e.toneMapping!==yi?re.tonemapping_pars_fragment:"",e.toneMapping!==yi?AS("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",re.colorspace_pars_fragment,wS("linearToOutputTexel",e.outputColorSpace),ES(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(fc).join(`
`)),o=pp(o),o=Sg(o,e),o=bg(o,e),a=pp(a),a=Sg(a,e),a=bg(a,e),o=wg(o),a=wg(a),e.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,_=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,x=["#define varying in",e.glslVersion===Zu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Zu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+x);let S=m+_+o,M=m+x+a,y=yg(i,i.VERTEX_SHADER,S),v=yg(i,i.FRAGMENT_SHADER,M);i.attachShader(p,y),i.attachShader(p,v),e.index0AttributeName!==void 0?i.bindAttribLocation(p,0,e.index0AttributeName):e.hasPositionAttribute===!0&&i.bindAttribLocation(p,0,"position"),i.linkProgram(p);function b(A){if(s.debug.checkShaderErrors){let T=i.getProgramInfoLog(p)||"",P=i.getShaderInfoLog(y)||"",I=i.getShaderInfoLog(v)||"",N=T.trim(),F=P.trim(),G=I.trim(),z=!0,J=!0;if(i.getProgramParameter(p,i.LINK_STATUS)===!1)if(z=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,p,y,v);else{let k=Mg(i,y,"vertex"),q=Mg(i,v,"fragment");Ot("WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(p,i.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+N+`
`+k+`
`+q)}else N!==""?Mt("WebGLProgram: Program Info Log:",N):(F===""||G==="")&&(J=!1);J&&(A.diagnostics={runnable:z,programLog:N,vertexShader:{log:F,prefix:_},fragmentShader:{log:G,prefix:x}})}i.deleteShader(y),i.deleteShader(v),g=new Bo(i,p),w=IS(i,p)}let g;this.getUniforms=function(){return g===void 0&&b(this),g};let w;this.getAttributes=function(){return w===void 0&&b(this),w};let R=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return R===!1&&(R=i.getProgramParameter(p,vS)),R},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(p),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=MS++,this.cacheKey=t,this.usedTimes=1,this.program=p,this.vertexShader=y,this.fragmentShader=v,this}var VS=0,mp=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let i=this._getShaderCacheForMaterial(t);return i.has(e)===!1&&(i.add(e),e.usedTimes++),i.has(n)===!1&&(i.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new gp(t),e.set(t,n)),n}},gp=class{constructor(t){this.id=VS++,this.code=t,this.usedTimes=0}};function HS(s){return s===ns||s===Fo||s===Oo}function WS(s,t,e,n,i,r){let o=new js,a=new mp,l=new Set,c=[],h=new Map,f=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(g){return l.add(g),g===0?"uv":`uv${g}`}function p(g,w,R,A,T,P){let I=A.fog,N=T.geometry,F=g.isMeshStandardMaterial||g.isMeshLambertMaterial||g.isMeshPhongMaterial?A.environment:null,G=g.isMeshStandardMaterial||g.isMeshLambertMaterial&&!g.envMap||g.isMeshPhongMaterial&&!g.envMap,z=t.get(g.envMap||F,G),J=u[g.type],k=n.precision;g.precision!==null&&(k=n.getMaxPrecision(g.precision),k!==g.precision&&Mt("WebGLProgram.getParameters:",g.precision,"not supported, using",k,"instead."));let q=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,ot=q!==void 0?q.length:0,pt=0;N.morphAttributes.position!==void 0&&(pt=1),N.morphAttributes.normal!==void 0&&(pt=2),N.morphAttributes.color!==void 0&&(pt=3);let Vt,Y,ut,It;if(J){let bt=Mi[J];Vt=bt.vertexShader,Y=bt.fragmentShader}else{Vt=g.vertexShader,Y=g.fragmentShader;let bt=a.getVertexShaderStage(g),oe=a.getFragmentShaderStage(g);a.update(g,bt,oe),ut=bt.id,It=oe.id}let Gt=s.getRenderTarget(),yt=s.state.buffers.depth.getReversed(),Wt=T.isInstancedMesh===!0,Be=T.isBatchedMesh===!0,Xt=!!g.map,ae=!!g.matcap,_e=!!z,tt=_e&&z.isPMREMTexture===!0,dt=!!g.aoMap,lt=!!g.lightMap,Lt=!!g.bumpMap&&g.wireframe===!1,_t=!!g.normalMap,ne=!!g.displacementMap,kt=!!g.emissiveMap,ue=!!g.metalnessMap,ge=!!g.roughnessMap,be=g.anisotropy>0,B=g.clearcoat>0,$e=g.diffuseRoughness>0,de=g.dispersion>0,Pe=g.retroreflectivity>0,ct=g.iridescence>0,Xe=g.sheen>0,qt=g.transmission>0,Kt=be&&!!g.anisotropyMap,L=B&&!!g.clearcoatMap,E=B&&!!g.clearcoatNormalMap,V=B&&!!g.clearcoatRoughnessMap,it=$e&&!!g.diffuseRoughnessMap,Q=ct&&!!g.iridescenceMap,ht=ct&&!!g.iridescenceThicknessMap,mt=Xe&&!!g.sheenColorMap,K=Xe&&!!g.sheenRoughnessMap,j=!!g.specularMap,ft=!!g.specularColorMap,Dt=!!g.specularIntensityMap,U=qt&&!!g.transmissionMap,$=qt&&!!g.thicknessMap,st=!!g.gradientMap,at=!!g.alphaMap,vt=g.alphaTest>0,St=!!g.alphaHash,Zt=!!g.extensions,rt=yi;g.toneMapped&&(Gt===null||Gt.isXRRenderTarget===!0)&&(rt=s.toneMapping);let se=tt?z.isCompressedCubeTexture?z.image[0].mipmaps:z.mipmaps:null,zt={shaderID:J,shaderType:g.type,shaderName:g.name,vertexShader:Vt,fragmentShader:Y,defines:g.defines,customVertexShaderID:ut,customFragmentShaderID:It,isRawShaderMaterial:g.isRawShaderMaterial===!0,glslVersion:g.glslVersion,precision:k,batching:Be,batchingColor:Be&&T._colorsTexture!==null,instancing:Wt,instancingColor:Wt&&T.instanceColor!==null,instancingMorph:Wt&&T.morphTexture!==null,outputColorSpace:Gt===null?s.outputColorSpace:Gt.isXRRenderTarget===!0?Gt.texture.colorSpace:pe.workingColorSpace,alphaToCoverage:!!g.alphaToCoverage,map:Xt,matcap:ae,envMap:_e,envMapMode:_e&&z.mapping,envMapPMREM:tt,envMapMaxLod:tt?se.length-1:null,envMapSize:tt?se[0].width:null,aoMap:dt,lightMap:lt,bumpMap:Lt,normalMap:_t,displacementMap:ne,emissiveMap:kt,normalMapObjectSpace:_t&&g.normalMapType===zf,normalMapTangentSpace:_t&&g.normalMapType===zi,packedNormalMap:_t&&g.normalMapType===zi&&HS(g.normalMap.format),metalnessMap:ue,roughnessMap:ge,anisotropy:be,anisotropyMap:Kt,clearcoat:B,clearcoatMap:L,clearcoatNormalMap:E,clearcoatRoughnessMap:V,diffuseRoughness:$e,diffuseRoughnessMap:it,dispersion:de,retroreflection:Pe,iridescence:ct,iridescenceMap:Q,iridescenceThicknessMap:ht,sheen:Xe,sheenColorMap:mt,sheenRoughnessMap:K,specularMap:j,specularColorMap:ft,specularIntensityMap:Dt,transmission:qt,transmissionMap:U,thicknessMap:$,gradientMap:st,opaque:g.transparent===!1&&g.blending===mr&&g.alphaToCoverage===!1,alphaMap:at,alphaTest:vt,alphaHash:St,combine:g.combine,mapUv:Xt&&d(g.map.channel),aoMapUv:dt&&d(g.aoMap.channel),lightMapUv:lt&&d(g.lightMap.channel),bumpMapUv:Lt&&d(g.bumpMap.channel),normalMapUv:_t&&d(g.normalMap.channel),displacementMapUv:ne&&d(g.displacementMap.channel),emissiveMapUv:kt&&d(g.emissiveMap.channel),metalnessMapUv:ue&&d(g.metalnessMap.channel),roughnessMapUv:ge&&d(g.roughnessMap.channel),anisotropyMapUv:Kt&&d(g.anisotropyMap.channel),clearcoatMapUv:L&&d(g.clearcoatMap.channel),clearcoatNormalMapUv:E&&d(g.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:V&&d(g.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:it&&d(g.diffuseRoughnessMap.channel),iridescenceMapUv:Q&&d(g.iridescenceMap.channel),iridescenceThicknessMapUv:ht&&d(g.iridescenceThicknessMap.channel),sheenColorMapUv:mt&&d(g.sheenColorMap.channel),sheenRoughnessMapUv:K&&d(g.sheenRoughnessMap.channel),specularMapUv:j&&d(g.specularMap.channel),specularColorMapUv:ft&&d(g.specularColorMap.channel),specularIntensityMapUv:Dt&&d(g.specularIntensityMap.channel),transmissionMapUv:U&&d(g.transmissionMap.channel),thicknessMapUv:$&&d(g.thicknessMap.channel),alphaMapUv:at&&d(g.alphaMap.channel),vertexTangents:!!N.attributes.tangent&&(_t||be),vertexNormals:!!N.attributes.normal,vertexColors:g.vertexColors,vertexAlphas:g.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,pointsUvs:T.isPoints===!0&&!!N.attributes.uv&&(Xt||at),fog:!!I,useFog:g.fog===!0,fogExp2:!!I&&I.isFogExp2,flatShading:g.wireframe===!1&&(g.flatShading===!0||N.attributes.normal===void 0&&_t===!1&&(g.isMeshLambertMaterial||g.isMeshPhongMaterial||g.isMeshStandardMaterial||g.isMeshPhysicalMaterial)),sizeAttenuation:g.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:yt,skinning:T.isSkinnedMesh===!0,hasPositionAttribute:N.attributes.position!==void 0,morphTargets:N.morphAttributes.position!==void 0,morphNormals:N.morphAttributes.normal!==void 0,morphColors:N.morphAttributes.color!==void 0,morphTargetsCount:ot,morphTextureStride:pt,numSunLights:w.sun.length,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numSunLightShadows:w.sunShadowMap.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbeGrids:P.filter(bt=>bt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:g.dithering,shadowMapEnabled:s.shadowMap.enabled&&R.length>0,shadowMapType:s.shadowMap.type,toneMapping:rt,decodeVideoTexture:Xt&&g.map.isVideoTexture===!0&&pe.getTransfer(g.map.colorSpace)===Ae,decodeVideoTextureEmissive:kt&&g.emissiveMap.isVideoTexture===!0&&pe.getTransfer(g.emissiveMap.colorSpace)===Ae,premultipliedAlpha:g.premultipliedAlpha,doubleSided:g.side===_i,flipSided:g.side===Tn,useDepthPacking:g.depthPacking>=0,depthPacking:g.depthPacking||0,index0AttributeName:g.index0AttributeName,extensionClipCullDistance:Zt&&g.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Zt&&g.extensions.multiDraw===!0||Be)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:g.customProgramCacheKey()};return zt.vertexUv1s=l.has(1),zt.vertexUv2s=l.has(2),zt.vertexUv3s=l.has(3),l.clear(),zt}function _(g){let w=[];if(g.shaderID?w.push(g.shaderID):(w.push(g.customVertexShaderID),w.push(g.customFragmentShaderID)),g.defines!==void 0)for(let R in g.defines)w.push(R),w.push(g.defines[R]);return g.isRawShaderMaterial===!1&&(x(w,g),m(w,g)),w.push(g.customProgramCacheKey),w.join()}function x(g,w){g.push(w.precision),g.push(w.outputColorSpace),g.push(w.envMapMode),g.push(w.envMapPMREM),g.push(w.envMapMaxLod),g.push(w.envMapSize),g.push(w.mapUv),g.push(w.alphaMapUv),g.push(w.lightMapUv),g.push(w.aoMapUv),g.push(w.bumpMapUv),g.push(w.normalMapUv),g.push(w.displacementMapUv),g.push(w.emissiveMapUv),g.push(w.metalnessMapUv),g.push(w.roughnessMapUv),g.push(w.anisotropyMapUv),g.push(w.clearcoatMapUv),g.push(w.clearcoatNormalMapUv),g.push(w.clearcoatRoughnessMapUv),g.push(w.diffuseRoughnessMapUv),g.push(w.iridescenceMapUv),g.push(w.iridescenceThicknessMapUv),g.push(w.sheenColorMapUv),g.push(w.sheenRoughnessMapUv),g.push(w.specularMapUv),g.push(w.specularColorMapUv),g.push(w.specularIntensityMapUv),g.push(w.transmissionMapUv),g.push(w.thicknessMapUv),g.push(w.combine),g.push(w.fogExp2),g.push(w.sizeAttenuation),g.push(w.morphTargetsCount),g.push(w.numSunLights),g.push(w.numDirLights),g.push(w.numPointLights),g.push(w.numSpotLights),g.push(w.numSpotLightMaps),g.push(w.numHemiLights),g.push(w.numRectAreaLights),g.push(w.numSunLightShadows),g.push(w.numDirLightShadows),g.push(w.numPointLightShadows),g.push(w.numSpotLightShadows),g.push(w.numSpotLightShadowsWithMaps),g.push(w.numLightProbeGrids),g.push(w.shadowMapType),g.push(w.toneMapping),g.push(w.numClippingPlanes),g.push(w.numClipIntersection),g.push(w.depthPacking)}function m(g,w){o.disableAll(),w.instancing&&o.enable(0),w.instancingColor&&o.enable(1),w.instancingMorph&&o.enable(2),w.matcap&&o.enable(3),w.envMap&&o.enable(4),w.normalMapObjectSpace&&o.enable(5),w.normalMapTangentSpace&&o.enable(6),w.clearcoat&&o.enable(7),w.iridescence&&o.enable(8),w.alphaTest&&o.enable(9),w.vertexColors&&o.enable(10),w.vertexAlphas&&o.enable(11),w.vertexUv1s&&o.enable(12),w.vertexUv2s&&o.enable(13),w.vertexUv3s&&o.enable(14),w.vertexTangents&&o.enable(15),w.anisotropy&&o.enable(16),w.alphaHash&&o.enable(17),w.batching&&o.enable(18),w.dispersion&&o.enable(19),w.retroreflection&&o.enable(24),w.diffuseRoughness&&o.enable(25),w.batchingColor&&o.enable(20),w.gradientMap&&o.enable(21),w.packedNormalMap&&o.enable(22),w.vertexNormals&&o.enable(23),g.push(o.mask),o.disableAll(),w.fog&&o.enable(0),w.useFog&&o.enable(1),w.flatShading&&o.enable(2),w.logarithmicDepthBuffer&&o.enable(3),w.reversedDepthBuffer&&o.enable(4),w.skinning&&o.enable(5),w.morphTargets&&o.enable(6),w.morphNormals&&o.enable(7),w.morphColors&&o.enable(8),w.premultipliedAlpha&&o.enable(9),w.shadowMapEnabled&&o.enable(10),w.doubleSided&&o.enable(11),w.flipSided&&o.enable(12),w.useDepthPacking&&o.enable(13),w.dithering&&o.enable(14),w.transmission&&o.enable(15),w.sheen&&o.enable(16),w.opaque&&o.enable(17),w.pointsUvs&&o.enable(18),w.decodeVideoTexture&&o.enable(19),w.decodeVideoTextureEmissive&&o.enable(20),w.alphaToCoverage&&o.enable(21),w.numLightProbeGrids>0&&o.enable(22),w.hasPositionAttribute&&o.enable(23),g.push(o.mask)}function S(g){let w=u[g.type],R;if(w){let A=Mi[w];R=Qf.clone(A.uniforms)}else R=g.uniforms;return R}function M(g,w){let R=h.get(w);return R!==void 0?++R.usedTimes:(R=new GS(s,w,g,i),c.push(R),h.set(w,R)),R}function y(g){if(--g.usedTimes===0){let w=c.indexOf(g);c[w]=c[c.length-1],c.pop(),h.delete(g.cacheKey),g.destroy()}}function v(g){a.remove(g)}function b(){a.dispose()}return{getParameters:p,getProgramCacheKey:_,getUniforms:S,acquireProgram:M,releaseProgram:y,releaseShaderCache:v,programs:c,dispose:b}}function XS(){let s=new WeakMap;function t(o){return s.has(o)}function e(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function qS(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.materialVariant!==t.materialVariant?s.materialVariant-t.materialVariant:s.z!==t.z?s.z-t.z:s.id-t.id}function Ag(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function Eg(){let s=[],t=0,e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function o(u){let d=0;return u.isInstancedMesh&&(d+=2),u.isSkinnedMesh&&(d+=1),d}function a(u,d,p,_,x,m){let S=s[t];return S===void 0?(S={id:u.id,object:u,geometry:d,material:p,materialVariant:o(u),groupOrder:_,renderOrder:u.renderOrder,z:x,group:m},s[t]=S):(S.id=u.id,S.object=u,S.geometry=d,S.material=p,S.materialVariant=o(u),S.groupOrder=_,S.renderOrder=u.renderOrder,S.z=x,S.group=m),t++,S}function l(u,d,p,_,x,m,S){S.reversedDepth===!0&&(x=-x);let M=a(u,d,p,_,x,m);p.transmission>0?n.push(M):p.transparent===!0?i.push(M):e.push(M)}function c(u,d,p,_,x,m){let S=a(u,d,p,_,x,m);p.transmission>0?n.unshift(S):p.transparent===!0?i.unshift(S):e.unshift(S)}function h(u,d){e.length>1&&e.sort(u||qS),n.length>1&&n.sort(d||Ag),i.length>1&&i.sort(d||Ag)}function f(){for(let u=t,d=s.length;u<d;u++){let p=s[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:l,unshift:c,finish:f,sort:h}}function YS(){let s=new WeakMap;function t(n,i){let r=s.get(n),o;return r===void 0?(o=new Eg,s.set(n,[o])):i>=r.length?(o=new Eg,r.push(o)):o=r[i],o}function e(){s=new WeakMap}return{get:t,dispose:e}}function ZS(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new D,color:new Ct};break;case"SpotLight":e={position:new D,direction:new D,color:new Ct,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new D,color:new Ct,distance:0,decay:0};break;case"HemisphereLight":e={direction:new D,skyColor:new Ct,groundColor:new Ct};break;case"RectAreaLight":e={color:new Ct,position:new D,halfWidth:new D,halfHeight:new D};break}return s[t.id]=e,e}}}function JS(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new et};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new et};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new et,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}var $S=0;function KS(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function jS(s){let t=new ZS,e=JS(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new D,r=new jt,o=new jt;function a(c){let h=0,f=0,u=0,d=0,p=0,_=0,x=0,m=0,S=0,M=0,y=0,v=0,b=0,g=0,w=0,R=0;c.sort(KS);for(let T=0,P=c.length;T<P;T++){let I=c[T],N=I.color,F=I.intensity,G=I.distance,z=null;if(I.shadow&&I.shadow.map&&(I.shadow.map.texture.format===ns?z=I.shadow.map.texture:z=I.shadow.map.depthTexture||I.shadow.map.texture),I.isAmbientLight)h+=N.r*F,f+=N.g*F,u+=N.b*F;else if(I.isSunLight){let J=t.get(I);if(J.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let k=I.shadow,q=e.get(I);q.shadowIntensity=k.intensity,q.shadowBias=k.bias,q.shadowNormalBias=k.normalBias,q.shadowRadius=k.radius,q.shadowMapSize.copy(k.mapSize).multiply(k.getFrameExtents()),n.sunShadow[p]=q,n.sunShadowMap[p]=z;let ot=k.getViewportCount();for(let pt=0;pt<ot;pt++)n.sunShadowMatrix[_+pt]=k.getMatrix(pt),n.sunShadowCascade[_+pt]=k._cascadeData[pt];_+=ot,p++}n.sun[d]=J,d++}else if(I.isDirectionalLight){let J=t.get(I);if(J.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let k=I.shadow,q=e.get(I);q.shadowIntensity=k.intensity,q.shadowBias=k.bias,q.shadowNormalBias=k.normalBias,q.shadowRadius=k.radius,q.shadowMapSize=k.mapSize,n.directionalShadow[x]=q,n.directionalShadowMap[x]=z,n.directionalShadowMatrix[x]=I.shadow.matrix,v++}n.directional[x]=J,x++}else if(I.isSpotLight){let J=t.get(I);J.position.setFromMatrixPosition(I.matrixWorld),J.color.copy(N).multiplyScalar(F),J.distance=G,J.coneCos=Math.cos(I.angle),J.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),J.decay=I.decay,n.spot[S]=J;let k=I.shadow;if(I.map&&(n.spotLightMap[w]=I.map,w++,k.updateMatrices(I),I.castShadow&&R++),n.spotLightMatrix[S]=k.matrix,I.castShadow){let q=e.get(I);q.shadowIntensity=k.intensity,q.shadowBias=k.bias,q.shadowNormalBias=k.normalBias,q.shadowRadius=k.radius,q.shadowMapSize=k.mapSize,n.spotShadow[S]=q,n.spotShadowMap[S]=z,g++}S++}else if(I.isRectAreaLight){let J=t.get(I);J.color.copy(N).multiplyScalar(F),J.halfWidth.set(I.width*.5,0,0),J.halfHeight.set(0,I.height*.5,0),n.rectArea[M]=J,M++}else if(I.isPointLight){let J=t.get(I);if(J.color.copy(I.color).multiplyScalar(I.intensity),J.distance=I.distance,J.decay=I.decay,I.castShadow){let k=I.shadow,q=e.get(I);q.shadowIntensity=k.intensity,q.shadowBias=k.bias,q.shadowNormalBias=k.normalBias,q.shadowRadius=k.radius,q.shadowMapSize=k.mapSize,q.shadowCameraNear=k.camera.near,q.shadowCameraFar=k.camera.far,n.pointShadow[m]=q,n.pointShadowMap[m]=z,n.pointShadowMatrix[m]=I.shadow.matrix,b++}n.point[m]=J,m++}else if(I.isHemisphereLight){let J=t.get(I);J.skyColor.copy(I.color).multiplyScalar(F),J.groundColor.copy(I.groundColor).multiplyScalar(F),n.hemi[y]=J,y++}}M>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=wt.LTC_FLOAT_1,n.rectAreaLTC2=wt.LTC_FLOAT_2):(n.rectAreaLTC1=wt.LTC_HALF_1,n.rectAreaLTC2=wt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=f,n.ambient[2]=u;let A=n.hash;(A.sunLength!==d||A.directionalLength!==x||A.pointLength!==m||A.spotLength!==S||A.rectAreaLength!==M||A.hemiLength!==y||A.numSunShadows!==p||A.numDirectionalShadows!==v||A.numPointShadows!==b||A.numSpotShadows!==g||A.numSpotMaps!==w)&&(n.sun.length=d,n.directional.length=x,n.spot.length=S,n.rectArea.length=M,n.point.length=m,n.hemi.length=y,n.sunShadow.length=p,n.sunShadowMap.length=p,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=v,n.directionalShadowMap.length=v,n.directionalShadowMatrix.length=v,n.pointShadow.length=b,n.pointShadowMap.length=b,n.pointShadowMatrix.length=b,n.spotShadow.length=g,n.spotShadowMap.length=g,n.spotLightMatrix.length=g+w-R,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=R,A.sunLength=d,A.directionalLength=x,A.pointLength=m,A.spotLength=S,A.rectAreaLength=M,A.hemiLength=y,A.numSunShadows=p,A.numDirectionalShadows=v,A.numPointShadows=b,A.numSpotShadows=g,A.numSpotMaps=w,n.version=$S++)}function l(c,h){let f=0,u=0,d=0,p=0,_=0,x=0,m=h.matrixWorldInverse;for(let S=0,M=c.length;S<M;S++){let y=c[S];if(y.isSunLight){let v=n.sun[f];v.direction.setFromMatrixPosition(y.matrixWorld),v.direction.transformDirection(m),f++}else if(y.isDirectionalLight){let v=n.directional[u];v.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(i),v.direction.transformDirection(m),u++}else if(y.isSpotLight){let v=n.spot[p];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(i),v.direction.transformDirection(m),p++}else if(y.isRectAreaLight){let v=n.rectArea[_];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),o.identity(),r.copy(y.matrixWorld),r.premultiply(m),o.extractRotation(r),v.halfWidth.set(y.width*.5,0,0),v.halfHeight.set(0,y.height*.5,0),v.halfWidth.applyMatrix4(o),v.halfHeight.applyMatrix4(o),_++}else if(y.isPointLight){let v=n.point[d];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),d++}else if(y.isHemisphereLight){let v=n.hemi[x];v.direction.setFromMatrixPosition(y.matrixWorld),v.direction.transformDirection(m),x++}}}return{setup:a,setupView:l,state:n}}function Rg(s){let t=new jS(s),e=[],n=[],i=[];function r(f){h.camera=f,e.length=0,n.length=0,i.length=0}function o(f){f.isLightProbeGrid?i.push(f):e.push(f)}function a(f){n.push(f)}function l(){t.setup(e),i.sort((f,u)=>f.priority-u.priority||f.id-u.id)}function c(f){t.setupView(e,f)}let h={lightsArray:e,shadowsArray:n,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function QS(s){let t=new WeakMap;function e(i,r=0){let o=t.get(i),a;return o===void 0?(a=new Rg(s),t.set(i,[a])):r>=o.length?(a=new Rg(s),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var tb=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,eb=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,nb=[new D(1,0,0),new D(-1,0,0),new D(0,1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1)],ib=[new D(0,-1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1),new D(0,-1,0),new D(0,-1,0)],Cg=new jt,dc=new D,cp=new D;function sb(s,t,e){let n=new Li,i=new et,r=new et,o=new ye,a=new yo,l=new vo,c={},h=e.maxTextureSize,f={[es]:Tn,[Tn]:es,[_i]:_i},u=new jn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new et},radius:{value:4}},vertexShader:tb,fragmentShader:eb}),d=u.clone();d.defines.HORIZONTAL_PASS=1;let p=new $t;p.setAttribute("position",new Se(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new We(p,u),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Ro;let m=this.type;this.render=function(b,g,w){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||b.length===0)return;this.type===hf&&(Mt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Ro);let R=s.getRenderTarget(),A=s.getActiveCubeFace(),T=s.getActiveMipmapLevel(),P=s.state;P.setBlending(Es),P.buffers.depth.getReversed()===!0?P.buffers.color.setClear(0,0,0,0):P.buffers.color.setClear(1,1,1,1),P.buffers.depth.setTest(!0),P.setScissorTest(!1);let I=m!==this.type;I&&g.traverse(function(N){N.material&&(Array.isArray(N.material)?N.material.forEach(F=>F.needsUpdate=!0):N.material.needsUpdate=!0)});for(let N=0,F=b.length;N<F;N++){let G=b[N],z=G.shadow;if(z===void 0){Mt("WebGLShadowMap:",G,"has no shadow.");continue}if(z.autoUpdate===!1&&z.needsUpdate===!1)continue;i.copy(z.mapSize);let J=z.getFrameExtents();i.multiply(J),r.copy(z.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/J.x),i.x=r.x*J.x,z.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/J.y),i.y=r.y*J.y,z.mapSize.y=r.y));let k=s.state.buffers.depth.getReversed();if(z.camera._reversedDepth=k,z.map===null||I===!0){if(z.map!==null&&(z.map.depthTexture!==null&&(z.map.depthTexture.dispose(),z.map.depthTexture=null),z.map.dispose()),this.type===pr){if(G.isPointLight){Mt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}z.map=new wn(i.x,i.y,{format:ns,type:ei,minFilter:ke,magFilter:ke,generateMipmaps:!1}),z.map.texture.name=G.name+".shadowMap",z.map.depthTexture=new Di(i.x,i.y,an),z.map.depthTexture.name=G.name+".shadowMapDepth",z.map.depthTexture.format=mi,z.map.depthTexture.compareFunction=null,z.map.depthTexture.minFilter=De,z.map.depthTexture.magFilter=De}else G.isPointLight?(z.map=new zo(i.x),z.map.depthTexture=new so(i.x,qn)):(z.map=new wn(i.x,i.y),z.map.depthTexture=new Di(i.x,i.y,qn)),z.map.depthTexture.name=G.name+".shadowMap",z.map.depthTexture.format=mi,this.type===Ro?(z.map.depthTexture.compareFunction=k?qu:Xu,z.map.depthTexture.minFilter=ke,z.map.depthTexture.magFilter=ke):(z.map.depthTexture.compareFunction=null,z.map.depthTexture.minFilter=De,z.map.depthTexture.magFilter=De);z.camera.updateProjectionMatrix()}z.map.isWebGLCubeRenderTarget!==!0&&(z.map.width!==i.x||z.map.height!==i.y)&&z.map.setSize(i.x,i.y);let q=z.map.isWebGLCubeRenderTarget?6:z.getViewportCount();G.isPointLight!==!0&&z.updateMatrices(G,w);let ot=(z.camera.layers.mask&4294967294)!==0?z.camera.layers:w.layers;for(let pt=0;pt<q;pt++){let Vt=z.getCamera(pt);if(G.isPointLight){let Y=z.camera,ut=z.matrix,It=G.distance||Y.far;It!==Y.far&&(Y.far=It,Y.updateProjectionMatrix()),dc.setFromMatrixPosition(G.matrixWorld),Y.position.copy(dc),cp.copy(Y.position),cp.add(nb[pt]),Y.up.copy(ib[pt]),Y.lookAt(cp),Y.updateMatrixWorld(),ut.makeTranslation(-dc.x,-dc.y,-dc.z),Cg.multiplyMatrices(Y.projectionMatrix,Y.matrixWorldInverse),z._frustum.setFromProjectionMatrix(Cg,Y.coordinateSystem,Y.reversedDepth)}if(z.map.isWebGLCubeRenderTarget)s.setRenderTarget(z.map,pt),s.clear();else{pt===0&&(s.setRenderTarget(z.map),s.clear());let Y=z.getViewport(pt);o.set(r.x*Y.x,r.y*Y.y,r.x*Y.z,r.y*Y.w),P.viewport(o)}n=z.getFrustum(pt),y(g,w,Vt,G,ot,this.type)}z.isPointLightShadow!==!0&&this.type===pr&&S(z,w),z.needsUpdate=!1}m=this.type,x.needsUpdate=!1,s.setRenderTarget(R,A,T)};function S(b,g){let w=t.update(_);u.defines.VSM_SAMPLES!==b.blurSamples&&(u.defines.VSM_SAMPLES=b.blurSamples,d.defines.VSM_SAMPLES=b.blurSamples,u.needsUpdate=!0,d.needsUpdate=!0),b.mapPass===null?b.mapPass=new wn(i.x,i.y,{format:ns,type:ei}):(b.mapPass.width!==b.map.width||b.mapPass.height!==b.map.height)&&b.mapPass.setSize(b.map.width,b.map.height),u.uniforms.shadow_pass.value=b.map.depthTexture,u.uniforms.resolution.value.set(b.map.width,b.map.height),u.uniforms.radius.value=b.radius,s.setRenderTarget(b.mapPass),s.clear(),s.renderBufferDirect(g,null,w,u,_,null),d.uniforms.shadow_pass.value=b.mapPass.texture,d.uniforms.resolution.value.set(b.map.width,b.map.height),d.uniforms.radius.value=b.radius,s.setRenderTarget(b.map),s.clear(),s.renderBufferDirect(g,null,w,d,_,null)}function M(b,g,w,R){let A=null,T=w.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(T!==void 0)A=T;else if(A=w.isPointLight===!0?l:a,s.localClippingEnabled&&g.clipShadows===!0&&Array.isArray(g.clippingPlanes)&&g.clippingPlanes.length!==0||g.displacementMap&&g.displacementScale!==0||g.alphaMap&&g.alphaTest>0||g.map&&g.alphaTest>0||g.alphaToCoverage===!0){let P=A.uuid,I=g.uuid,N=c[P];N===void 0&&(N={},c[P]=N);let F=N[I];F===void 0&&(F=A.clone(),N[I]=F,g.addEventListener("dispose",v)),A=F}if(A.visible=g.visible,A.wireframe=g.wireframe,R===pr?A.side=g.shadowSide!==null?g.shadowSide:g.side:A.side=g.shadowSide!==null?g.shadowSide:f[g.side],A.alphaMap=g.alphaMap,A.alphaTest=g.alphaToCoverage===!0?.5:g.alphaTest,A.map=g.map,A.clipShadows=g.clipShadows,A.clippingPlanes=g.clippingPlanes,A.clipIntersection=g.clipIntersection,A.displacementMap=g.displacementMap,A.displacementScale=g.displacementScale,A.displacementBias=g.displacementBias,A.wireframeLinewidth=g.wireframeLinewidth,A.linewidth=g.linewidth,w.isPointLight===!0&&A.isMeshDistanceMaterial===!0){let P=s.properties.get(A);P.light=w}return A}function y(b,g,w,R,A,T){if(b.visible===!1)return;if(b.layers.test(A)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&T===pr)&&(!b.frustumCulled||b.intersectsFrustum(n))){b.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,b.matrixWorld);let N=t.update(b),F=b.material;if(Array.isArray(F)){let G=N.groups;for(let z=0,J=G.length;z<J;z++){let k=G[z],q=F[k.materialIndex];if(q&&q.visible){let ot=M(b,q,R,T);b.onBeforeShadow(s,b,g,w,N,ot,k),s.renderBufferDirect(w,null,N,ot,b,k),b.onAfterShadow(s,b,g,w,N,ot,k)}}}else if(F.visible){let G=M(b,F,R,T);b.onBeforeShadow(s,b,g,w,N,G,null),s.renderBufferDirect(w,null,N,G,b,null),b.onAfterShadow(s,b,g,w,N,G,null)}}let I=b.children;for(let N=0,F=I.length;N<F;N++)y(I[N],g,w,R,A,T)}function v(b){b.target.removeEventListener("dispose",v);for(let w in c){let R=c[w],A=b.target.uuid;A in R&&(R[A].dispose(),delete R[A])}}}function rb(s,t){function e(){let U=!1,$=new ye,st=null,at=new ye(0,0,0,0);return{setMask:function(vt){st!==vt&&!U&&(s.colorMask(vt,vt,vt,vt),st=vt)},setLocked:function(vt){U=vt},setClear:function(vt,St,Zt,rt,se){se===!0&&(vt*=rt,St*=rt,Zt*=rt),$.set(vt,St,Zt,rt),at.equals($)===!1&&(s.clearColor(vt,St,Zt,rt),at.copy($))},reset:function(){U=!1,st=null,at.set(-1,0,0,0)}}}function n(){let U=!1,$=!1,st=null,at=null,vt=null;return{setReversed:function(St){if($!==St){let Zt=t.get("EXT_clip_control");St?Zt.clipControlEXT(Zt.LOWER_LEFT_EXT,Zt.ZERO_TO_ONE_EXT):Zt.clipControlEXT(Zt.LOWER_LEFT_EXT,Zt.NEGATIVE_ONE_TO_ONE_EXT),$=St;let rt=vt;vt=null,this.setClear(rt)}},getReversed:function(){return $},setTest:function(St){St?yt(s.DEPTH_TEST):Wt(s.DEPTH_TEST)},setMask:function(St){st!==St&&!U&&(s.depthMask(St),st=St)},setFunc:function(St){if($&&(St=j0[St]),at!==St){switch(St){case ua:s.depthFunc(s.NEVER);break;case da:s.depthFunc(s.ALWAYS);break;case fa:s.depthFunc(s.LESS);break;case Zs:s.depthFunc(s.LEQUAL);break;case pa:s.depthFunc(s.EQUAL);break;case ma:s.depthFunc(s.GEQUAL);break;case ga:s.depthFunc(s.GREATER);break;case xa:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}at=St}},setLocked:function(St){U=St},setClear:function(St){vt!==St&&(vt=St,$&&(St=1-St),s.clearDepth(St))},reset:function(){U=!1,st=null,at=null,vt=null,$=!1}}}function i(){let U=!1,$=null,st=null,at=null,vt=null,St=null,Zt=null,rt=null,se=null;return{setTest:function(zt){U||(zt?yt(s.STENCIL_TEST):Wt(s.STENCIL_TEST))},setMask:function(zt){$!==zt&&!U&&(s.stencilMask(zt),$=zt)},setFunc:function(zt,bt,oe){(st!==zt||at!==bt||vt!==oe)&&(s.stencilFunc(zt,bt,oe),st=zt,at=bt,vt=oe)},setOp:function(zt,bt,oe){(St!==zt||Zt!==bt||rt!==oe)&&(s.stencilOp(zt,bt,oe),St=zt,Zt=bt,rt=oe)},setLocked:function(zt){U=zt},setClear:function(zt){se!==zt&&(s.clearStencil(zt),se=zt)},reset:function(){U=!1,$=null,st=null,at=null,vt=null,St=null,Zt=null,rt=null,se=null}}}let r=new e,o=new n,a=new i,l={},c=new WeakMap,h={},f={},u={},d=new WeakMap,p=[],_=null,x=!1,m=null,S=null,M=null,y=null,v=null,b=null,g=null,w=new Ct(0,0,0),R=0,A=!1,T=null,P=null,I=null,N=null,F=null,G=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS),z=!1,J=0,k=s.getParameter(s.VERSION);k.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec(k)[1]),z=J>=1):k.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec(k)[1]),z=J>=2);let q=null,ot={},pt=s.getParameter(s.SCISSOR_BOX),Vt=s.getParameter(s.VIEWPORT),Y=new ye().fromArray(pt),ut=new ye().fromArray(Vt);function It(U,$,st,at){let vt=new Uint8Array(4),St=s.createTexture();s.bindTexture(U,St),s.texParameteri(U,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(U,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Zt=0;Zt<st;Zt++)U===s.TEXTURE_3D||U===s.TEXTURE_2D_ARRAY?s.texImage3D($,0,s.RGBA,1,1,at,0,s.RGBA,s.UNSIGNED_BYTE,vt):s.texImage2D($+Zt,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,vt);return St}let Gt={};Gt[s.TEXTURE_2D]=It(s.TEXTURE_2D,s.TEXTURE_2D,1),Gt[s.TEXTURE_CUBE_MAP]=It(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),Gt[s.TEXTURE_2D_ARRAY]=It(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),Gt[s.TEXTURE_3D]=It(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),yt(s.DEPTH_TEST),o.setFunc(Zs),_t(!1),ne(wu),yt(s.CULL_FACE),lt(Es);function yt(U){h[U]!==!0&&(s.enable(U),h[U]=!0)}function Wt(U){h[U]!==!1&&(s.disable(U),h[U]=!1)}function Be(U,$){return U===s.FRAMEBUFFER?u[s.DRAW_FRAMEBUFFER]===$&&u[s.READ_FRAMEBUFFER]===$?!1:(s.bindFramebuffer(s.FRAMEBUFFER,$),u[s.DRAW_FRAMEBUFFER]=$,u[s.READ_FRAMEBUFFER]=$,!0):u[U]===$?!1:(s.bindFramebuffer(U,$),u[U]=$,!0)}function Xt(U){return U===s.FRAMEBUFFER&&(U=s.DRAW_FRAMEBUFFER),u[U]||null}function ae(U,$){let st=p,at=!1;if(U){st=d.get($),st===void 0&&(st=[],d.set($,st));let vt=U.textures;if(st.length!==vt.length||st[0]!==s.COLOR_ATTACHMENT0){for(let St=0,Zt=vt.length;St<Zt;St++)st[St]=s.COLOR_ATTACHMENT0+St;st.length=vt.length,at=!0}}else st[0]!==s.BACK&&(st[0]=s.BACK,at=!0);at&&s.drawBuffers(st)}function _e(U){return _!==U?(s.useProgram(U),_=U,!0):!1}let tt={[Rs]:s.FUNC_ADD,[df]:s.FUNC_SUBTRACT,[ff]:s.FUNC_REVERSE_SUBTRACT};tt[pf]=s.MIN,tt[mf]=s.MAX;let dt={[gf]:s.ZERO,[xf]:s.ONE,[_f]:s.SRC_COLOR,[Ru]:s.SRC_ALPHA,[wf]:s.SRC_ALPHA_SATURATE,[Sf]:s.DST_COLOR,[vf]:s.DST_ALPHA,[yf]:s.ONE_MINUS_SRC_COLOR,[Cu]:s.ONE_MINUS_SRC_ALPHA,[bf]:s.ONE_MINUS_DST_COLOR,[Mf]:s.ONE_MINUS_DST_ALPHA,[Tf]:s.CONSTANT_COLOR,[Af]:s.ONE_MINUS_CONSTANT_COLOR,[Ef]:s.CONSTANT_ALPHA,[Rf]:s.ONE_MINUS_CONSTANT_ALPHA};function lt(U,$,st,at,vt,St,Zt,rt,se,zt){if(U===Es){x===!0&&(Wt(s.BLEND),x=!1);return}if(x===!1&&(yt(s.BLEND),x=!0),U!==uf){if(U!==m||zt!==A){if((S!==Rs||v!==Rs)&&(s.blendEquation(s.FUNC_ADD),S=Rs,v=Rs),zt)switch(U){case mr:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Tu:s.blendFunc(s.ONE,s.ONE);break;case Au:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Eu:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:Ot("WebGLState: Invalid blending: ",U);break}else switch(U){case mr:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Tu:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case Au:Ot("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Eu:Ot("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ot("WebGLState: Invalid blending: ",U);break}M=null,y=null,b=null,g=null,w.set(0,0,0),R=0,m=U,A=zt}return}vt=vt||$,St=St||st,Zt=Zt||at,($!==S||vt!==v)&&(s.blendEquationSeparate(tt[$],tt[vt]),S=$,v=vt),(st!==M||at!==y||St!==b||Zt!==g)&&(s.blendFuncSeparate(dt[st],dt[at],dt[St],dt[Zt]),M=st,y=at,b=St,g=Zt),(rt.equals(w)===!1||se!==R)&&(s.blendColor(rt.r,rt.g,rt.b,se),w.copy(rt),R=se),m=U,A=!1}function Lt(U,$){U.side===_i?Wt(s.CULL_FACE):yt(s.CULL_FACE);let st=U.side===Tn;$&&(st=!st),_t(st),U.blending===mr&&U.transparent===!1?lt(Es):lt(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),o.setFunc(U.depthFunc),o.setTest(U.depthTest),o.setMask(U.depthWrite),r.setMask(U.colorWrite);let at=U.stencilWrite;a.setTest(at),at&&(a.setMask(U.stencilWriteMask),a.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),a.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),ue(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?yt(s.SAMPLE_ALPHA_TO_COVERAGE):Wt(s.SAMPLE_ALPHA_TO_COVERAGE)}function _t(U){T!==U&&(U?s.frontFace(s.CW):s.frontFace(s.CCW),T=U)}function ne(U){U!==lf?(yt(s.CULL_FACE),U!==P&&(U===wu?s.cullFace(s.BACK):U===cf?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Wt(s.CULL_FACE),P=U}function kt(U){U!==I&&(z&&s.lineWidth(U),I=U)}function ue(U,$,st){U?(yt(s.POLYGON_OFFSET_FILL),(N!==$||F!==st)&&(N=$,F=st,o.getReversed()&&($=-$,st=-st),s.polygonOffset($,st))):Wt(s.POLYGON_OFFSET_FILL)}function ge(U){U?yt(s.SCISSOR_TEST):Wt(s.SCISSOR_TEST)}function be(U){U===void 0&&(U=s.TEXTURE0+G-1),q!==U&&(s.activeTexture(U),q=U)}function B(U,$,st){st===void 0&&(q===null?st=s.TEXTURE0+G-1:st=q);let at=ot[st];at===void 0&&(at={type:void 0,texture:void 0},ot[st]=at),(at.type!==U||at.texture!==$)&&(q!==st&&(s.activeTexture(st),q=st),s.bindTexture(U,$||Gt[U]),at.type=U,at.texture=$)}function $e(){let U=ot[q];U!==void 0&&U.type!==void 0&&(s.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function de(){try{s.compressedTexImage2D(...arguments)}catch(U){Ot("WebGLState:",U)}}function Pe(){try{s.compressedTexImage3D(...arguments)}catch(U){Ot("WebGLState:",U)}}function ct(){try{s.texSubImage2D(...arguments)}catch(U){Ot("WebGLState:",U)}}function Xe(){try{s.texSubImage3D(...arguments)}catch(U){Ot("WebGLState:",U)}}function qt(){try{s.compressedTexSubImage2D(...arguments)}catch(U){Ot("WebGLState:",U)}}function Kt(){try{s.compressedTexSubImage3D(...arguments)}catch(U){Ot("WebGLState:",U)}}function L(){try{s.texStorage2D(...arguments)}catch(U){Ot("WebGLState:",U)}}function E(){try{s.texStorage3D(...arguments)}catch(U){Ot("WebGLState:",U)}}function V(){try{s.texImage2D(...arguments)}catch(U){Ot("WebGLState:",U)}}function it(){try{s.texImage3D(...arguments)}catch(U){Ot("WebGLState:",U)}}function Q(U){return f[U]!==void 0?f[U]:s.getParameter(U)}function ht(U,$){f[U]!==$&&(s.pixelStorei(U,$),f[U]=$)}function mt(U){Y.equals(U)===!1&&(s.scissor(U.x,U.y,U.z,U.w),Y.copy(U))}function K(U){ut.equals(U)===!1&&(s.viewport(U.x,U.y,U.z,U.w),ut.copy(U))}function j(U,$){let st=c.get($);st===void 0&&(st=new WeakMap,c.set($,st));let at=st.get(U);at===void 0&&(at=s.getUniformBlockIndex($,U.name),s.uniformBlockBinding($,at,at),st.set(U,at))}function ft(U,$,st){let vt=c.get($).get(U);l[vt]!==st&&(s.bindBufferBase(s.UNIFORM_BUFFER,vt,st),l[vt]=st)}function Dt(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),h={},f={},q=null,ot={},u={},l={},d=new WeakMap,p=[],_=null,x=!1,m=null,S=null,M=null,y=null,v=null,b=null,g=null,w=new Ct(0,0,0),R=0,A=!1,T=null,P=null,I=null,N=null,F=null,Y.set(0,0,s.canvas.width,s.canvas.height),ut.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:yt,disable:Wt,bindFramebuffer:Be,getBoundFramebuffer:Xt,drawBuffers:ae,useProgram:_e,setBlending:lt,setMaterial:Lt,setFlipSided:_t,setCullFace:ne,setLineWidth:kt,setPolygonOffset:ue,setScissorTest:ge,activeTexture:be,bindTexture:B,unbindTexture:$e,compressedTexImage2D:de,compressedTexImage3D:Pe,texImage2D:V,texImage3D:it,pixelStorei:ht,getParameter:Q,updateUBOMapping:j,uniformBlockBinding:ft,texStorage2D:L,texStorage3D:E,texSubImage2D:ct,texSubImage3D:Xe,compressedTexSubImage2D:qt,compressedTexSubImage3D:Kt,scissor:mt,viewport:K,reset:Dt}}function ob(s,t,e,n,i,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new et,h=new WeakMap,f=new Set,u,d=new WeakMap,p=new Set,_=new FinalizationRegistry(L=>p.delete(L)),x=!1;try{x=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(L,E){return x?new OffscreenCanvas(L,E):$r("canvas")}function S(L,E,V){let it=1,Q=Kt(L);if((Q.width>V||Q.height>V)&&(it=V/Math.max(Q.width,Q.height)),it<1)if(typeof HTMLImageElement<"u"&&L instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&L instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&L instanceof ImageBitmap||typeof VideoFrame<"u"&&L instanceof VideoFrame){let ht=Math.floor(it*Q.width),mt=Math.floor(it*Q.height);u===void 0&&(u=m(ht,mt));let K=E?m(ht,mt):u;return K.width=ht,K.height=mt,K.getContext("2d").drawImage(L,0,0,ht,mt),Mt("WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+ht+"x"+mt+")."),K}else return"data"in L&&Mt("WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),L;return L}function M(L){return L.type===an&&(t.has("OES_texture_float_linear")===!1||t.has("EXT_color_buffer_float")===!1)?!1:L.generateMipmaps}function y(L){s.generateMipmap(L)}function v(L){return L.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:L.isWebGL3DRenderTarget?s.TEXTURE_3D:L.isWebGLArrayRenderTarget||L.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function b(L,E,V,it,Q,ht=!1){if(L!==null){if(s[L]!==void 0)return s[L];Mt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+L+"'")}let mt;it&&(mt=t.get("EXT_texture_norm16"),mt||Mt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let K=E;if(E===s.RED&&(V===s.FLOAT&&(K=s.R32F),V===s.HALF_FLOAT&&(K=s.R16F),V===s.UNSIGNED_BYTE&&(K=s.R8),V===s.UNSIGNED_SHORT&&mt&&(K=mt.R16_EXT),V===s.SHORT&&mt&&(K=mt.R16_SNORM_EXT)),E===s.RED_INTEGER&&(V===s.UNSIGNED_BYTE&&(K=s.R8UI),V===s.UNSIGNED_SHORT&&(K=s.R16UI),V===s.UNSIGNED_INT&&(K=s.R32UI),V===s.BYTE&&(K=s.R8I),V===s.SHORT&&(K=s.R16I),V===s.INT&&(K=s.R32I)),E===s.RG&&(V===s.FLOAT&&(K=s.RG32F),V===s.HALF_FLOAT&&(K=s.RG16F),V===s.UNSIGNED_BYTE&&(K=s.RG8),V===s.UNSIGNED_SHORT&&mt&&(K=mt.RG16_EXT),V===s.SHORT&&mt&&(K=mt.RG16_SNORM_EXT)),E===s.RG_INTEGER&&(V===s.UNSIGNED_BYTE&&(K=s.RG8UI),V===s.UNSIGNED_SHORT&&(K=s.RG16UI),V===s.UNSIGNED_INT&&(K=s.RG32UI),V===s.BYTE&&(K=s.RG8I),V===s.SHORT&&(K=s.RG16I),V===s.INT&&(K=s.RG32I)),E===s.RGB_INTEGER&&(V===s.UNSIGNED_BYTE&&(K=s.RGB8UI),V===s.UNSIGNED_SHORT&&(K=s.RGB16UI),V===s.UNSIGNED_INT&&(K=s.RGB32UI),V===s.BYTE&&(K=s.RGB8I),V===s.SHORT&&(K=s.RGB16I),V===s.INT&&(K=s.RGB32I)),E===s.RGBA_INTEGER&&(V===s.UNSIGNED_BYTE&&(K=s.RGBA8UI),V===s.UNSIGNED_SHORT&&(K=s.RGBA16UI),V===s.UNSIGNED_INT&&(K=s.RGBA32UI),V===s.BYTE&&(K=s.RGBA8I),V===s.SHORT&&(K=s.RGBA16I),V===s.INT&&(K=s.RGBA32I)),E===s.RGB&&(V===s.UNSIGNED_SHORT&&mt&&(K=mt.RGB16_EXT),V===s.SHORT&&mt&&(K=mt.RGB16_SNORM_EXT),V===s.UNSIGNED_INT_5_9_9_9_REV&&(K=s.RGB9_E5),V===s.UNSIGNED_INT_10F_11F_11F_REV&&(K=s.R11F_G11F_B10F)),E===s.RGBA){let j=ht?Jr:pe.getTransfer(Q);V===s.FLOAT&&(K=s.RGBA32F),V===s.HALF_FLOAT&&(K=s.RGBA16F),V===s.UNSIGNED_BYTE&&(K=j===Ae?s.SRGB8_ALPHA8:s.RGBA8),V===s.UNSIGNED_SHORT&&mt&&(K=mt.RGBA16_EXT),V===s.SHORT&&mt&&(K=mt.RGBA16_SNORM_EXT),V===s.UNSIGNED_SHORT_4_4_4_4&&(K=s.RGBA4),V===s.UNSIGNED_SHORT_5_5_5_1&&(K=s.RGB5_A1)}return(K===s.R16F||K===s.R32F||K===s.RG16F||K===s.RG32F||K===s.RGBA16F||K===s.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function g(L,E){let V;return L?E===null||E===qn||E===Cs?V=s.DEPTH24_STENCIL8:E===an?V=s.DEPTH32F_STENCIL8:E===_r&&(V=s.DEPTH24_STENCIL8,Mt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===qn||E===Cs?V=s.DEPTH_COMPONENT24:E===an?V=s.DEPTH_COMPONENT32F:E===_r&&(V=s.DEPTH_COMPONENT16),V}function w(L,E){return M(L)===!0||L.isFramebufferTexture&&L.minFilter!==De&&L.minFilter!==ke?Math.log2(Math.max(E.width,E.height))+1:L.mipmaps.length>0?L.mipmaps.length:L.isCompressedTexture&&Array.isArray(L.image)?E.mipmaps.length:1}function R(L){let E=new WeakRef(L);n.get(L).__ref=E,p.add(E),_.register(L,E,E)}function A(L){let E=n.get(L).__ref;E!==void 0&&(p.delete(E),_.unregister(E))}function T(L){I(L.target)}function P(L){N(L.target)}function I(L){L.removeEventListener("dispose",T),A(L),G(L),L.isVideoTexture&&h.delete(L),L.isHTMLTexture&&f.delete(L)}function N(L){L.removeEventListener("dispose",P),A(L),J(L)}function F(){for(let L of p){let E=L.deref();E!==void 0&&(E.isRenderTarget===!0?N(E):I(E))}p.clear(),f.clear()}function G(L){let E=n.get(L);if(E.__webglInit===void 0)return;let V=L.source,it=d.get(V);if(it){let Q=it[E.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&z(L),Object.keys(it).length===0&&d.delete(V)}n.remove(L)}function z(L){let E=n.get(L);s.deleteTexture(E.__webglTexture);let V=L.source,it=d.get(V);delete it[E.__cacheKey],o.memory.textures--}function J(L){let E=n.get(L);E.__depthDisposeCallback&&E.__depthDisposeCallback();let V=L.depthTexture;if(V&&V.renderTarget===L&&I(V),L.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(E.__webglFramebuffer[Q]))for(let ht=0;ht<E.__webglFramebuffer[Q].length;ht++)s.deleteFramebuffer(E.__webglFramebuffer[Q][ht]);else s.deleteFramebuffer(E.__webglFramebuffer[Q]);E.__webglDepthbuffer&&s.deleteRenderbuffer(E.__webglDepthbuffer[Q])}else{if(Array.isArray(E.__webglFramebuffer))for(let Q=0;Q<E.__webglFramebuffer.length;Q++)s.deleteFramebuffer(E.__webglFramebuffer[Q]);else s.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&s.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&s.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let Q=0;Q<E.__webglColorRenderbuffer.length;Q++)E.__webglColorRenderbuffer[Q]&&s.deleteRenderbuffer(E.__webglColorRenderbuffer[Q]);E.__webglDepthRenderbuffer&&s.deleteRenderbuffer(E.__webglDepthRenderbuffer)}let it=L.textures;for(let Q=0,ht=it.length;Q<ht;Q++){let mt=n.get(it[Q]);mt.__webglTexture&&(s.deleteTexture(mt.__webglTexture),o.memory.textures--),n.remove(it[Q])}n.remove(L)}let k=0;function q(){k=0}function ot(){return k}function pt(L){k=L}function Vt(){let L=k;return L>=i.maxTextures&&Mt("WebGLTextures: Trying to use "+(L+1)+" texture units while this GPU supports only "+i.maxTextures),k+=1,L}function Y(L){let E=[];return E.push(L.wrapS),E.push(L.wrapT),E.push(L.wrapR||0),E.push(L.magFilter),E.push(L.minFilter),E.push(L.anisotropy),E.push(L.internalFormat),E.push(L.format),E.push(L.type),E.push(L.generateMipmaps),E.push(L.mipmapsAutoUpdate),E.push(L.premultiplyAlpha),E.push(L.flipY),E.push(L.unpackAlignment),E.push(L.colorSpace),E.join()}function ut(L,E){let V=n.get(L);if(L.isVideoTexture&&Xe(L),L.isRenderTargetTexture===!1&&L.isExternalTexture!==!0&&L.version>0&&V.__version!==L.version){let it=L.image;if(it===null)Mt("WebGLRenderer: Texture marked for update but no image data found.");else if(it.complete===!1)Mt("WebGLRenderer: Texture marked for update but image is incomplete");else{lt(V,L,E);return}}else L.isExternalTexture&&(V.__webglTexture=L.sourceTexture?L.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,V.__webglTexture,s.TEXTURE0+E)}function It(L,E){let V=n.get(L);if(L.isRenderTargetTexture===!1&&L.version>0&&V.__version!==L.version){lt(V,L,E);return}else L.isExternalTexture&&(V.__webglTexture=L.sourceTexture?L.sourceTexture:null);e.bindTexture(s.TEXTURE_2D_ARRAY,V.__webglTexture,s.TEXTURE0+E)}function Gt(L,E){let V=n.get(L);if(L.isRenderTargetTexture===!1&&L.version>0&&V.__version!==L.version){lt(V,L,E);return}e.bindTexture(s.TEXTURE_3D,V.__webglTexture,s.TEXTURE0+E)}function yt(L,E){let V=n.get(L);if(L.version>0&&V.__version!==L.version){Lt(V,L,E);return}e.bindTexture(s.TEXTURE_CUBE_MAP,V.__webglTexture,s.TEXTURE0+E)}let Wt={[ms]:s.REPEAT,[Pn]:s.CLAMP_TO_EDGE,[Xr]:s.MIRRORED_REPEAT},Be={[De]:s.NEAREST,[Io]:s.NEAREST_MIPMAP_NEAREST,[Al]:s.NEAREST_MIPMAP_LINEAR,[ke]:s.LINEAR,[Ou]:s.LINEAR_MIPMAP_NEAREST,[Bi]:s.LINEAR_MIPMAP_LINEAR},Xt={[Gf]:s.NEVER,[Yu]:s.ALWAYS,[Vf]:s.LESS,[Xu]:s.LEQUAL,[Hf]:s.EQUAL,[qu]:s.GEQUAL,[Wf]:s.GREATER,[Xf]:s.NOTEQUAL};function ae(L,E){let V=E.magFilter,it=E.minFilter;if(E.type===an&&E.format!==mi&&E.format!==vi&&t.has("OES_texture_float_linear")===!1&&((V!==De||it!==De&&it!==Io)&&pn("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),V=De,it=it!==De&&it!==ke&&E.mipmaps.length>0?Io:De),s.texParameteri(L,s.TEXTURE_WRAP_S,Wt[E.wrapS]),s.texParameteri(L,s.TEXTURE_WRAP_T,Wt[E.wrapT]),(L===s.TEXTURE_3D||L===s.TEXTURE_2D_ARRAY)&&s.texParameteri(L,s.TEXTURE_WRAP_R,Wt[E.wrapR]),s.texParameteri(L,s.TEXTURE_MAG_FILTER,Be[V]),s.texParameteri(L,s.TEXTURE_MIN_FILTER,Be[it]),E.compareFunction&&(s.texParameteri(L,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(L,s.TEXTURE_COMPARE_FUNC,Xt[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===De||E.minFilter!==Al&&E.minFilter!==Bi||E.type===an&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||n.get(E).__currentAnisotropy){let Q=t.get("EXT_texture_filter_anisotropic");s.texParameterf(L,Q.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,i.getMaxAnisotropy())),n.get(E).__currentAnisotropy=E.anisotropy}}}function _e(L,E){let V=!1;L.__webglInit===void 0&&(L.__webglInit=!0,E.addEventListener("dispose",T),R(E));let it=E.source,Q=d.get(it);Q===void 0&&(Q={},d.set(it,Q));let ht=Y(E);if(ht!==L.__cacheKey){Q[ht]===void 0&&(Q[ht]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,V=!0),Q[ht].usedTimes++;let mt=Q[L.__cacheKey];mt!==void 0&&(Q[L.__cacheKey].usedTimes--,mt.usedTimes===0&&z(E)),L.__cacheKey=ht,L.__webglTexture=Q[ht].texture}return V}function tt(L,E,V){return Math.floor(Math.floor(L/V)/E)}function dt(L,E,V,it){let ht=L.updateRanges;if(ht.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,E.width,E.height,V,it,E.data);else{ht.sort((Dt,U)=>Dt.start-U.start);let mt=0;for(let Dt=1;Dt<ht.length;Dt++){let U=ht[mt],$=ht[Dt],st=U.start+U.count,at=tt($.start,E.width,4),vt=tt(U.start,E.width,4);$.start<=st+1&&at===vt&&tt($.start+$.count-1,E.width,4)===at?U.count=Math.max(U.count,$.start+$.count-U.start):(++mt,ht[mt]=$)}ht.length=mt+1;let K=e.getParameter(s.UNPACK_ROW_LENGTH),j=e.getParameter(s.UNPACK_SKIP_PIXELS),ft=e.getParameter(s.UNPACK_SKIP_ROWS);e.pixelStorei(s.UNPACK_ROW_LENGTH,E.width);for(let Dt=0,U=ht.length;Dt<U;Dt++){let $=ht[Dt],st=Math.floor($.start/4),at=Math.ceil($.count/4),vt=st%E.width,St=Math.floor(st/E.width),Zt=at,rt=1;e.pixelStorei(s.UNPACK_SKIP_PIXELS,vt),e.pixelStorei(s.UNPACK_SKIP_ROWS,St),e.texSubImage2D(s.TEXTURE_2D,0,vt,St,Zt,rt,V,it,E.data)}L.clearUpdateRanges(),e.pixelStorei(s.UNPACK_ROW_LENGTH,K),e.pixelStorei(s.UNPACK_SKIP_PIXELS,j),e.pixelStorei(s.UNPACK_SKIP_ROWS,ft)}}function lt(L,E,V){let it=s.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(it=s.TEXTURE_2D_ARRAY),E.isData3DTexture&&(it=s.TEXTURE_3D);let Q=_e(L,E),ht=E.source;e.bindTexture(it,L.__webglTexture,s.TEXTURE0+V);let mt=n.get(ht);if(ht.version!==mt.__version||Q===!0){if(e.activeTexture(s.TEXTURE0+V),(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)===!1){let rt=pe.getPrimaries(pe.workingColorSpace),se=E.colorSpace===ki?null:pe.getPrimaries(E.colorSpace),zt=E.colorSpace===ki||rt===se?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,zt)}e.pixelStorei(s.UNPACK_ALIGNMENT,E.unpackAlignment);let j=S(E.image,!1,i.maxTextureSize);j=qt(E,j);let ft=r.convert(E.format,E.colorSpace),Dt=r.convert(E.type),U=b(E.internalFormat,ft,Dt,E.normalized,E.colorSpace,E.isVideoTexture);ae(it,E);let $,st=E.mipmaps,at=E.isVideoTexture!==!0,vt=mt.__version===void 0||Q===!0,St=ht.dataReady,Zt=w(E,j);if(E.isDepthTexture)U=g(E.format===vi,E.type),vt&&(at?e.texStorage2D(s.TEXTURE_2D,1,U,j.width,j.height):e.texImage2D(s.TEXTURE_2D,0,U,j.width,j.height,0,ft,Dt,null));else if(E.isDataTexture)if(st.length>0){at&&vt&&e.texStorage2D(s.TEXTURE_2D,Zt,U,st[0].width,st[0].height);for(let rt=0,se=st.length;rt<se;rt++)$=st[rt],at?St&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,$.width,$.height,ft,Dt,$.data):e.texImage2D(s.TEXTURE_2D,rt,U,$.width,$.height,0,ft,Dt,$.data);E.generateMipmaps=!1}else at?(vt&&e.texStorage2D(s.TEXTURE_2D,Zt,U,j.width,j.height),St&&dt(E,j,ft,Dt)):e.texImage2D(s.TEXTURE_2D,0,U,j.width,j.height,0,ft,Dt,j.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){at&&vt&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Zt,U,st[0].width,st[0].height,j.depth);for(let rt=0,se=st.length;rt<se;rt++)if($=st[rt],E.format!==Dn)if(ft!==null)if(at){if(St)if(E.layerUpdates.size>0){let zt=$u($.width,$.height,E.format,E.type);for(let bt of E.layerUpdates){let oe=$.data.subarray(bt*zt/$.data.BYTES_PER_ELEMENT,(bt+1)*zt/$.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,bt,$.width,$.height,1,ft,oe)}}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,$.width,$.height,j.depth,ft,$.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,rt,U,$.width,$.height,j.depth,0,$.data,0,0);else Mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else at?St&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,$.width,$.height,j.depth,ft,Dt,$.data):e.texImage3D(s.TEXTURE_2D_ARRAY,rt,U,$.width,$.height,j.depth,0,ft,Dt,$.data);E.layerUpdates.size>0&&E.clearLayerUpdates()}else{at&&vt&&e.texStorage2D(s.TEXTURE_2D,Zt,U,st[0].width,st[0].height);for(let rt=0,se=st.length;rt<se;rt++)$=st[rt],E.format!==Dn?ft!==null?at?St&&e.compressedTexSubImage2D(s.TEXTURE_2D,rt,0,0,$.width,$.height,ft,$.data):e.compressedTexImage2D(s.TEXTURE_2D,rt,U,$.width,$.height,0,$.data):Mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):at?St&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,$.width,$.height,ft,Dt,$.data):e.texImage2D(s.TEXTURE_2D,rt,U,$.width,$.height,0,ft,Dt,$.data)}else if(E.isDataArrayTexture)if(at){if(vt&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Zt,U,j.width,j.height,j.depth),St)if(E.layerUpdates.size>0){let rt=$u(j.width,j.height,E.format,E.type);for(let se of E.layerUpdates){let zt=j.data.subarray(se*rt/j.data.BYTES_PER_ELEMENT,(se+1)*rt/j.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,se,j.width,j.height,1,ft,Dt,zt)}E.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,j.width,j.height,j.depth,ft,Dt,j.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,U,j.width,j.height,j.depth,0,ft,Dt,j.data);else if(E.isData3DTexture)at?(vt&&e.texStorage3D(s.TEXTURE_3D,Zt,U,j.width,j.height,j.depth),St&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,j.width,j.height,j.depth,ft,Dt,j.data)):e.texImage3D(s.TEXTURE_3D,0,U,j.width,j.height,j.depth,0,ft,Dt,j.data);else if(E.isFramebufferTexture){if(vt)if(at)e.texStorage2D(s.TEXTURE_2D,Zt,U,j.width,j.height);else{let rt=j.width,se=j.height;for(let zt=0;zt<Zt;zt++)e.texImage2D(s.TEXTURE_2D,zt,U,rt,se,0,ft,Dt,null),rt>>=1,se>>=1}}else if(E.isHTMLTexture){if(typeof s.texElementSubImage2D=="function"){let rt=s.canvas;if(rt.getAttribute("content")!=="drawable"&&rt.setAttribute("content","drawable"),j.hasAttribute("drawable")||j.setAttribute("drawable",""),j.parentNode!==rt){rt.appendChild(j),f.add(E),rt.onpaint=oe=>{let Ke=oe.changedElements;for(let oi of f)Ke.includes(oi.image)&&(oi.needsUpdate=!0)},rt.requestPaint();return}let se;try{se=rt.getElementImageDefaultSize(j)}catch(oe){if(oe.name!=="InvalidStateError")throw oe;rt.requestPaint();return}let zt=Math.ceil(se.width),bt=Math.ceil(se.height);if(zt===0||bt===0)return;(vt||L.__width!==zt||L.__height!==bt)&&(e.texImage2D(s.TEXTURE_2D,0,s.RGBA8,zt,bt,0,s.RGBA,s.UNSIGNED_BYTE,null),L.__width=zt,L.__height=bt),s.texElementSubImage2D(s.TEXTURE_2D,0,0,0,j,{width:zt,height:bt}),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(st.length>0){if(at&&vt){let rt=Kt(st[0]);e.texStorage2D(s.TEXTURE_2D,Zt,U,rt.width,rt.height)}for(let rt=0,se=st.length;rt<se;rt++)$=st[rt],at?St&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,ft,Dt,$):e.texImage2D(s.TEXTURE_2D,rt,U,ft,Dt,$);E.generateMipmaps=!1}else if(at){if(vt){let rt=Kt(j);e.texStorage2D(s.TEXTURE_2D,Zt,U,rt.width,rt.height)}St&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,ft,Dt,j)}else e.texImage2D(s.TEXTURE_2D,0,U,ft,Dt,j);M(E)&&E.mipmapsAutoUpdate===!0&&y(it),mt.__version=ht.version,E.onUpdate&&E.onUpdate(E)}L.__version=E.version}function Lt(L,E,V){if(E.image.length!==6)return;let it=_e(L,E),Q=E.source;e.bindTexture(s.TEXTURE_CUBE_MAP,L.__webglTexture,s.TEXTURE0+V);let ht=n.get(Q);if(Q.version!==ht.__version||it===!0){e.activeTexture(s.TEXTURE0+V);let mt=pe.getPrimaries(pe.workingColorSpace),K=E.colorSpace===ki?null:pe.getPrimaries(E.colorSpace),j=E.colorSpace===ki||mt===K?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(s.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,j);let ft=E.isCompressedTexture||E.image[0].isCompressedTexture,Dt=E.image[0]&&E.image[0].isDataTexture,U=[];for(let bt=0;bt<6;bt++)!ft&&!Dt?U[bt]=S(E.image[bt],!0,i.maxCubemapSize):U[bt]=Dt?E.image[bt].image:E.image[bt],U[bt]=qt(E,U[bt]);let $=U[0],st=r.convert(E.format,E.colorSpace),at=r.convert(E.type),vt=b(E.internalFormat,st,at,E.normalized,E.colorSpace),St=E.isVideoTexture!==!0,Zt=ht.__version===void 0||it===!0,rt=Q.dataReady,se=w(E,$);ae(s.TEXTURE_CUBE_MAP,E);let zt;if(E.isDepthTexture){if(vt=g(E.format===vi,E.type),Zt)if(St)e.texStorage2D(s.TEXTURE_CUBE_MAP,1,vt,$.width,$.height);else for(let bt=0;bt<6;bt++)e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,vt,$.width,$.height,0,st,at,null)}else if(ft){St&&Zt&&e.texStorage2D(s.TEXTURE_CUBE_MAP,se,vt,$.width,$.height);for(let bt=0;bt<6;bt++){zt=U[bt].mipmaps;for(let oe=0;oe<zt.length;oe++){let Ke=zt[oe];E.format!==Dn?st!==null?St?rt&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe,0,0,Ke.width,Ke.height,st,Ke.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe,vt,Ke.width,Ke.height,0,Ke.data):Mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):St?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe,0,0,Ke.width,Ke.height,st,at,Ke.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe,vt,Ke.width,Ke.height,0,st,at,Ke.data)}}}else{if(zt=E.mipmaps,St&&Zt){zt.length>0&&se++;let bt=Kt(U[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,se,vt,bt.width,bt.height)}for(let bt=0;bt<6;bt++)if(Dt){St?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,U[bt].width,U[bt].height,st,at,U[bt].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,vt,U[bt].width,U[bt].height,0,st,at,U[bt].data);for(let oe=0;oe<zt.length;oe++){let oi=zt[oe].image[bt].image;St?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe+1,0,0,oi.width,oi.height,st,at,oi.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe+1,vt,oi.width,oi.height,0,st,at,oi.data)}}else{St?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,st,at,U[bt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,vt,st,at,U[bt]);for(let oe=0;oe<zt.length;oe++){let Ke=zt[oe];St?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe+1,0,0,st,at,Ke.image[bt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+bt,oe+1,vt,st,at,Ke.image[bt])}}}M(E)&&E.mipmapsAutoUpdate===!0&&y(s.TEXTURE_CUBE_MAP),ht.__version=Q.version,E.onUpdate&&E.onUpdate(E)}L.__version=E.version}function _t(L,E,V,it,Q,ht){let mt=r.convert(V.format,V.colorSpace),K=r.convert(V.type),j=b(V.internalFormat,mt,K,V.normalized,V.colorSpace),ft=n.get(E),Dt=n.get(V);if(Dt.__renderTarget=E,!ft.__hasExternalTextures){let U=Math.max(1,E.width>>ht),$=Math.max(1,E.height>>ht);Q===s.TEXTURE_3D||Q===s.TEXTURE_2D_ARRAY?e.texImage3D(Q,ht,j,U,$,E.depth,0,mt,K,null):e.texImage2D(Q,ht,j,U,$,0,mt,K,null)}e.bindFramebuffer(s.FRAMEBUFFER,L),ct(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,it,Q,Dt.__webglTexture,0,Pe(E)):(Q===s.TEXTURE_2D||Q>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,it,Q,Dt.__webglTexture,ht),e.bindFramebuffer(s.FRAMEBUFFER,null)}function ne(L,E,V){if(s.bindRenderbuffer(s.RENDERBUFFER,L),E.depthBuffer){let it=E.depthTexture,Q=it&&it.isDepthTexture?it.type:null,ht=g(E.stencilBuffer,Q),mt=E.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;ct(E)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Pe(E),ht,E.width,E.height):V?s.renderbufferStorageMultisample(s.RENDERBUFFER,Pe(E),ht,E.width,E.height):s.renderbufferStorage(s.RENDERBUFFER,ht,E.width,E.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,mt,s.RENDERBUFFER,L)}else{let it=E.textures;for(let Q=0;Q<it.length;Q++){let ht=it[Q],mt=r.convert(ht.format,ht.colorSpace),K=r.convert(ht.type),j=b(ht.internalFormat,mt,K,ht.normalized,ht.colorSpace);ct(E)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Pe(E),j,E.width,E.height):V?s.renderbufferStorageMultisample(s.RENDERBUFFER,Pe(E),j,E.width,E.height):s.renderbufferStorage(s.RENDERBUFFER,j,E.width,E.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function kt(L,E,V){let it=E.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(s.FRAMEBUFFER,L),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Q=n.get(E.depthTexture);Q.__renderTarget=E;let ht=it?E.depthTexture.image[0]:E.depthTexture.image;(!Q.__webglTexture||ht.width!==E.width||ht.height!==E.height)&&(ht.width=E.width,ht.height=E.height,E.depthTexture.needsUpdate=!0),it?yt(E.depthTexture,0):ut(E.depthTexture,0);let mt=Q.__webglTexture,K=Pe(E),j=it?s.TEXTURE_CUBE_MAP_POSITIVE_X+V:s.TEXTURE_2D,ft=E.depthTexture.format===vi?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(E.depthTexture.format===mi)ct(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ft,j,mt,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ft,j,mt,0);else if(E.depthTexture.format===vi)ct(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ft,j,mt,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ft,j,mt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ue(L){let E=n.get(L),V=L.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==L.depthTexture){let it=L.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),it){let Q=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,it.removeEventListener("dispose",Q)};it.addEventListener("dispose",Q),E.__depthDisposeCallback=Q}E.__boundDepthTexture=it}if(L.depthTexture&&!E.__autoAllocateDepthBuffer)if(V)for(let it=0;it<6;it++)kt(E.__webglFramebuffer[it],L,it);else L.texture.mipmaps.length>0?kt(E.__webglFramebuffer[0],L,0):kt(E.__webglFramebuffer,L,0);else if(V){E.__webglDepthbuffer=[];for(let it=0;it<6;it++)if(e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer[it]),E.__webglDepthbuffer[it]===void 0)E.__webglDepthbuffer[it]=s.createRenderbuffer(),ne(E.__webglDepthbuffer[it],L,!1);else{let Q=L.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ht=E.__webglDepthbuffer[it];s.bindRenderbuffer(s.RENDERBUFFER,ht),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ht)}}else if(L.texture.mipmaps.length>0?e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=s.createRenderbuffer(),ne(E.__webglDepthbuffer,L,!1);else{let Q=L.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ht=E.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,ht),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ht)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function ge(L,E,V){let it=n.get(L);E!==void 0&&_t(it.__webglFramebuffer,L,L.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),V!==void 0&&ue(L)}function be(L){let E=L.texture,V=n.get(L),it=n.get(E);L.addEventListener("dispose",P),R(L);let Q=L.textures,ht=L.isWebGLCubeRenderTarget===!0,mt=Q.length>1;if(mt||(it.__webglTexture===void 0&&(it.__webglTexture=s.createTexture()),it.__version=E.version,o.memory.textures++),ht){V.__webglFramebuffer=[];for(let K=0;K<6;K++)if(E.mipmaps.length>0){V.__webglFramebuffer[K]=[];for(let j=0;j<E.mipmaps.length;j++)V.__webglFramebuffer[K][j]=s.createFramebuffer()}else V.__webglFramebuffer[K]=s.createFramebuffer()}else{if(E.mipmaps.length>0){V.__webglFramebuffer=[];for(let K=0;K<E.mipmaps.length;K++)V.__webglFramebuffer[K]=s.createFramebuffer()}else V.__webglFramebuffer=s.createFramebuffer();if(mt)for(let K=0,j=Q.length;K<j;K++){let ft=n.get(Q[K]);ft.__webglTexture===void 0&&(ft.__webglTexture=s.createTexture(),o.memory.textures++)}if(L.samples>0&&ct(L)===!1){V.__webglMultisampledFramebuffer=s.createFramebuffer(),V.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,V.__webglMultisampledFramebuffer);for(let K=0;K<Q.length;K++){let j=Q[K];V.__webglColorRenderbuffer[K]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,V.__webglColorRenderbuffer[K]);let ft=r.convert(j.format,j.colorSpace),Dt=r.convert(j.type),U=b(j.internalFormat,ft,Dt,j.normalized,j.colorSpace,L.isXRRenderTarget===!0),$=Pe(L);s.renderbufferStorageMultisample(s.RENDERBUFFER,$,U,L.width,L.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+K,s.RENDERBUFFER,V.__webglColorRenderbuffer[K])}s.bindRenderbuffer(s.RENDERBUFFER,null),L.depthBuffer&&(V.__webglDepthRenderbuffer=s.createRenderbuffer(),ne(V.__webglDepthRenderbuffer,L,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(ht){e.bindTexture(s.TEXTURE_CUBE_MAP,it.__webglTexture),ae(s.TEXTURE_CUBE_MAP,E);for(let K=0;K<6;K++)if(E.mipmaps.length>0)for(let j=0;j<E.mipmaps.length;j++)_t(V.__webglFramebuffer[K][j],L,E,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,j);else _t(V.__webglFramebuffer[K],L,E,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0);M(E)?y(s.TEXTURE_CUBE_MAP):E.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),e.unbindTexture()}else if(mt){for(let K=0,j=Q.length;K<j;K++){let ft=Q[K],Dt=n.get(ft),U=s.TEXTURE_2D;(L.isWebGL3DRenderTarget||L.isWebGLArrayRenderTarget)&&(U=L.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(U,Dt.__webglTexture),ae(U,ft),_t(V.__webglFramebuffer,L,ft,s.COLOR_ATTACHMENT0+K,U,0),M(ft)&&y(U)}e.unbindTexture()}else{let K=s.TEXTURE_2D;if((L.isWebGL3DRenderTarget||L.isWebGLArrayRenderTarget)&&(K=L.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(K,it.__webglTexture),ae(K,E),E.mipmaps.length>0)for(let j=0;j<E.mipmaps.length;j++)_t(V.__webglFramebuffer[j],L,E,s.COLOR_ATTACHMENT0,K,j);else _t(V.__webglFramebuffer,L,E,s.COLOR_ATTACHMENT0,K,0);M(E)?y(K):E.mipmaps.length>0&&s.texParameteri(K,s.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),e.unbindTexture()}L.depthBuffer&&ue(L)}function B(L){let E=L.textures;for(let V=0,it=E.length;V<it;V++){let Q=E[V];if(M(Q)&&Q.mipmapsAutoUpdate===!0){let ht=v(L),mt=n.get(Q).__webglTexture;e.bindTexture(ht,mt),y(ht),e.unbindTexture()}}}let $e=[];function de(L){if(L.samples>0){if(ct(L)===!1){let E=L.textures,V=L.width,it=L.height,Q=s.COLOR_BUFFER_BIT,ht=L.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,mt=n.get(L),K=E.length>1;if(K)for(let ft=0;ft<E.length;ft++)e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ft,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ft,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,mt.__webglMultisampledFramebuffer),L.texture.mipmaps.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglFramebuffer);for(let ft=0;ft<E.length;ft++){if(L.resolveDepthBuffer&&(L.depthBuffer&&(Q|=s.DEPTH_BUFFER_BIT),L.stencilBuffer&&L.resolveStencilBuffer&&(Q|=s.STENCIL_BUFFER_BIT)),K){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,mt.__webglColorRenderbuffer[ft]);let Dt=n.get(E[ft]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,Dt,0)}s.blitFramebuffer(0,0,V,it,0,0,V,it,Q,s.NEAREST),l===!0&&($e.length=0,$e.push(s.COLOR_ATTACHMENT0+ft),L.depthBuffer&&L.storeMultisampledDepthBuffer===!1&&$e.push(ht),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,$e))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),K)for(let ft=0;ft<E.length;ft++){e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ft,s.RENDERBUFFER,mt.__webglColorRenderbuffer[ft]);let Dt=n.get(E[ft]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ft,s.TEXTURE_2D,Dt,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglMultisampledFramebuffer)}else if(L.depthBuffer&&L.storeMultisampledDepthBuffer===!1&&l){let E=L.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[E])}}}function Pe(L){return Math.min(i.maxSamples,L.samples)}function ct(L){let E=n.get(L);return L.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Xe(L){let E=o.render.frame;h.get(L)!==E&&(h.set(L,E),L.update())}function qt(L,E){let V=L.colorSpace,it=L.format,Q=L.type;return L.isCompressedTexture===!0||L.isVideoTexture===!0||V!==Zr&&V!==ki&&(pe.getTransfer(V)===Ae?(it!==Dn||Q!==Un)&&Mt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ot("WebGLTextures: Unsupported texture color space:",V)),E}function Kt(L){return typeof HTMLImageElement<"u"&&L instanceof HTMLImageElement?(c.width=L.naturalWidth||L.width,c.height=L.naturalHeight||L.height):typeof VideoFrame<"u"&&L instanceof VideoFrame?(c.width=L.displayWidth,c.height=L.displayHeight):(c.width=L.width,c.height=L.height),c}this.allocateTextureUnit=Vt,this.resetTextureUnits=q,this.getTextureUnits=ot,this.setTextureUnits=pt,this.setTexture2D=ut,this.setTexture2DArray=It,this.setTexture3D=Gt,this.setTextureCube=yt,this.rebindTextures=ge,this.setupRenderTarget=be,this.updateRenderTargetMipmap=B,this.updateMultisampleRenderTarget=de,this.setupDepthRenderbuffer=ue,this.setupFrameBufferTexture=_t,this.useMultisampledRTT=ct,this.dispose=F}function kg(s,t){function e(n,i=ki){let r,o=pe.getTransfer(i);if(n===Un)return s.UNSIGNED_BYTE;if(n===Rl)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Cl)return s.UNSIGNED_SHORT_5_5_5_1;if(n===ku)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===Gu)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===Bu)return s.BYTE;if(n===zu)return s.SHORT;if(n===_r)return s.UNSIGNED_SHORT;if(n===El)return s.INT;if(n===qn)return s.UNSIGNED_INT;if(n===an)return s.FLOAT;if(n===ei)return s.HALF_FLOAT;if(n===Vu)return s.ALPHA;if(n===Hu)return s.RGB;if(n===Dn)return s.RGBA;if(n===mi)return s.DEPTH_COMPONENT;if(n===vi)return s.DEPTH_STENCIL;if(n===Il)return s.RED;if(n===Po)return s.RED_INTEGER;if(n===ns)return s.RG;if(n===Pl)return s.RG_INTEGER;if(n===Ll)return s.RGBA_INTEGER;if(n===Lo||n===Do||n===No||n===Uo)if(o===Ae)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Lo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Do)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===No)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Uo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Lo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Do)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===No)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Uo)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Dl||n===Nl||n===Ul||n===Fl)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Dl)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Nl)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ul)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Fl)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Ol||n===Bl||n===zl||n===kl||n===Gl||n===Fo||n===Vl)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Ol||n===Bl)return o===Ae?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===zl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===kl)return r.COMPRESSED_R11_EAC;if(n===Gl)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Fo)return r.COMPRESSED_RG11_EAC;if(n===Vl)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Hl||n===Wl||n===Xl||n===ql||n===Yl||n===Zl||n===Jl||n===$l||n===Kl||n===jl||n===Ql||n===tc||n===ec||n===nc)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Hl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Wl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Xl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===ql)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Yl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Zl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Jl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===$l)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Kl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===jl)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Ql)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===tc)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===ec)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===nc)return o===Ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ic||n===sc||n===rc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===ic)return o===Ae?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===sc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===rc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===oc||n===ac||n===Oo||n===lc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===oc)return r.COMPRESSED_RED_RGTC1_EXT;if(n===ac)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Oo)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===lc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Cs?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}var ab=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,lb=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,xp=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new ro(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new jn({vertexShader:ab,fragmentShader:lb,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new We(new ar(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},_p=class extends zn{constructor(t,e){super();let n=this,i=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,f=null,u=null,d=null,p=null,_=typeof XRWebGLBinding<"u",x=new xp,m={},S=e.getContextAttributes(),M=null,y=null,v=[],b=[],g=new et,w=null,R=null,A=new rn;A.viewport=new ye;let T=new rn;T.viewport=new ye;let P=[A,T],I=new yl,N=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let ut=v[Y];return ut===void 0&&(ut=new Qs,v[Y]=ut),ut.getTargetRaySpace()},this.getControllerGrip=function(Y){let ut=v[Y];return ut===void 0&&(ut=new Qs,v[Y]=ut),ut.getGripSpace()},this.getHand=function(Y){let ut=v[Y];return ut===void 0&&(ut=new Qs,v[Y]=ut),ut.getHandSpace()};function G(Y){let ut=b.indexOf(Y.inputSource);if(ut===-1)return;let It=v[ut];It!==void 0&&(It.update(Y.inputSource,Y.frame,c||o),It.dispatchEvent({type:Y.type,data:Y.inputSource}))}function z(){i.removeEventListener("select",G),i.removeEventListener("selectstart",G),i.removeEventListener("selectend",G),i.removeEventListener("squeeze",G),i.removeEventListener("squeezestart",G),i.removeEventListener("squeezeend",G),i.removeEventListener("end",z),i.removeEventListener("inputsourceschange",J);for(let Y=0;Y<v.length;Y++){let ut=b[Y];ut!==null&&(b[Y]=null,v[Y].disconnect(ut))}N=null,F=null,x.reset();for(let Y in m)delete m[Y];if(t.setRenderTarget(M),d=null,u=null,f=null,i=null,y=null,Vt.stop(),n.isPresenting=!1,t.setPixelRatio(w),t.setSize(g.width,g.height,!1),R!==null){let Y=R.camera;Y.fov=R.fov,Y.zoom=R.zoom,Y.updateProjectionMatrix(),R=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,n.isPresenting===!0&&Mt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){a=Y,n.isPresenting===!0&&Mt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(Y){c=Y},this.getBaseLayer=function(){return u!==null?u:d},this.getBinding=function(){return f===null&&_&&(f=new XRWebGLBinding(i,e)),f},this.getFrame=function(){return p},this.getSession=function(){return i},this.setSession=async function(Y){if(i=Y,i!==null){if(M=t.getRenderTarget(),i.addEventListener("select",G),i.addEventListener("selectstart",G),i.addEventListener("selectend",G),i.addEventListener("squeeze",G),i.addEventListener("squeezestart",G),i.addEventListener("squeezeend",G),i.addEventListener("end",z),i.addEventListener("inputsourceschange",J),S.xrCompatible!==!0&&await e.makeXRCompatible(),w=t.getPixelRatio(),t.getSize(g),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let It=null,Gt=null,yt=null;S.depth&&(yt=S.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,It=S.stencil?vi:mi,Gt=S.stencil?Cs:qn);let Wt={colorFormat:e.RGBA8,depthFormat:yt,scaleFactor:r};f=this.getBinding(),u=f.createProjectionLayer(Wt),i.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),y=new wn(u.textureWidth,u.textureHeight,{format:Dn,type:Un,depthTexture:new Di(u.textureWidth,u.textureHeight,Gt,void 0,void 0,void 0,void 0,void 0,void 0,It),stencilBuffer:S.stencil,colorSpace:t.outputColorSpace,samples:S.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{let It={antialias:S.antialias,alpha:!0,depth:S.depth,stencil:S.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(i,e,It),i.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),y=new wn(d.framebufferWidth,d.framebufferHeight,{format:Dn,type:Un,colorSpace:t.outputColorSpace,stencilBuffer:S.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await i.requestReferenceSpace(a),Vt.setContext(i),Vt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function J(Y){for(let ut=0;ut<Y.removed.length;ut++){let It=Y.removed[ut],Gt=b.indexOf(It);Gt>=0&&(b[Gt]=null,v[Gt].disconnect(It))}for(let ut=0;ut<Y.added.length;ut++){let It=Y.added[ut],Gt=b.indexOf(It);if(Gt===-1){for(let Wt=0;Wt<v.length;Wt++)if(Wt>=b.length){b.push(It),Gt=Wt;break}else if(b[Wt]===null){b[Wt]=It,Gt=Wt;break}if(Gt===-1)break}let yt=v[Gt];yt&&yt.connect(It)}}function k(Y,ut){ut===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(ut.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(i===null)return;let ut=Y.near,It=Y.far;x.texture!==null&&(x.depthNear>0&&(ut=x.depthNear),x.depthFar>0&&(It=x.depthFar)),I.near=T.near=A.near=ut,I.far=T.far=A.far=It,(N!==I.near||F!==I.far)&&(i.updateRenderState({depthNear:I.near,depthFar:I.far}),N=I.near,F=I.far),I.layers.mask=Y.layers.mask|6,A.layers.mask=I.layers.mask&-5,T.layers.mask=I.layers.mask&-3;let Gt=Y.parent,yt=I.cameras;k(I,Gt);for(let Wt=0;Wt<yt.length;Wt++)k(yt[Wt],Gt);I.projectionMatrix.copy(A.projectionMatrix),I.projectionMatrixInverse.copy(A.projectionMatrixInverse),R===null&&Y.isPerspectiveCamera&&(R={camera:Y,fov:Y.fov,zoom:Y.zoom}),q(Y,I,Gt)};function q(Y,ut,It){It===null?Y.matrix.copy(ut.matrixWorld):(Y.matrix.copy(It.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(ut.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(ut.projectionMatrix),Y.projectionMatrixInverse.copy(ut.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=Js*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return I},this.getFoveation=function(){if(!(u===null&&d===null))return l},this.setFoveation=function(Y){l=Y,u!==null&&(u.fixedFoveation=Y),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Y)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(I)},this.getCameraTexture=function(Y){return m[Y]};let ot=null;function pt(Y,ut){if(h=ut.getViewerPose(c||o),p=ut,h!==null){let It=h.views;d!==null&&(t.setRenderTargetFramebuffer(y,d.framebuffer),t.setRenderTarget(y));let Gt=!1;It.length!==I.cameras.length&&(I.cameras.length=0,Gt=!0);for(let Xt=0;Xt<It.length;Xt++){let ae=It[Xt],_e=null;if(d!==null)_e=d.getViewport(ae);else{let dt=f.getViewSubImage(u,ae);_e=dt.viewport,Xt===0&&(t.setRenderTargetTextures(y,dt.colorTexture,dt.depthStencilTexture),t.setRenderTarget(y))}let tt=P[Xt];tt===void 0&&(tt=new rn,tt.layers.enable(Xt),tt.viewport=new ye,P[Xt]=tt),tt.matrix.fromArray(ae.transform.matrix),tt.matrix.decompose(tt.position,tt.quaternion,tt.scale),tt.projectionMatrix.fromArray(ae.projectionMatrix),tt.projectionMatrixInverse.copy(tt.projectionMatrix).invert(),tt.viewport.set(_e.x,_e.y,_e.width,_e.height),Xt===0&&(I.matrix.copy(tt.matrix),I.matrix.decompose(I.position,I.quaternion,I.scale)),Gt===!0&&I.cameras.push(tt)}let yt=i.enabledFeatures;if(yt&&yt.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&_){f=n.getBinding();let Xt=f.getDepthInformation(It[0]);Xt&&Xt.isValid&&Xt.texture&&x.init(Xt,i.renderState)}if(yt&&yt.includes("camera-access")&&_){t.state.unbindTexture(),f=n.getBinding();for(let Xt=0;Xt<It.length;Xt++){let ae=It[Xt].camera;if(ae){let _e=m[ae];_e||(_e=new ro,m[ae]=_e);let tt=f.getCameraImage(ae);_e.sourceTexture=tt}}}}for(let It=0;It<v.length;It++){let Gt=b[It],yt=v[It];Gt!==null&&yt!==void 0&&yt.update(Gt,ut,c||o)}ot&&ot(Y,ut),ut.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:ut}),p=null}let Vt=new Ig;Vt.setAnimationLoop(pt),this.setAnimationLoop=function(Y){ot=Y},this.dispose=function(){}}},cb=new jt,Gg=new Qt;Gg.set(-1,0,0,0,1,0,0,0,1);function hb(s,t){function e(x,m){x.matrixAutoUpdate===!0&&x.updateMatrix(),m.value.copy(x.matrix)}function n(x,m){m.color.getRGB(x.fogColor.value,jf(s)),m.isFog?(x.fogNear.value=m.near,x.fogFar.value=m.far):m.isFogExp2&&(x.fogDensity.value=m.density)}function i(x,m,S,M,y){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(x,m):m.isMeshLambertMaterial?(r(x,m),m.envMap&&(x.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(x,m),f(x,m)):m.isMeshPhongMaterial?(r(x,m),h(x,m),m.envMap&&(x.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(x,m),u(x,m),m.isMeshPhysicalMaterial&&d(x,m,y)):m.isMeshMatcapMaterial?(r(x,m),p(x,m)):m.isMeshDepthMaterial?r(x,m):m.isMeshDistanceMaterial?(r(x,m),_(x,m)):m.isMeshNormalMaterial?r(x,m):m.isLineBasicMaterial?(o(x,m),m.isLineDashedMaterial&&a(x,m)):m.isPointsMaterial?l(x,m,S,M):m.isSpriteMaterial?c(x,m):m.isShadowMaterial?(x.color.value.copy(m.color),x.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(x,m){x.opacity.value=m.opacity,m.color&&x.diffuse.value.copy(m.color),m.emissive&&x.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(x.map.value=m.map,e(m.map,x.mapTransform)),m.alphaMap&&(x.alphaMap.value=m.alphaMap,e(m.alphaMap,x.alphaMapTransform)),m.bumpMap&&(x.bumpMap.value=m.bumpMap,e(m.bumpMap,x.bumpMapTransform),x.bumpScale.value=m.bumpScale,m.side===Tn&&(x.bumpScale.value*=-1)),m.normalMap&&(x.normalMap.value=m.normalMap,e(m.normalMap,x.normalMapTransform),x.normalScale.value.copy(m.normalScale),m.side===Tn&&x.normalScale.value.negate()),m.displacementMap&&(x.displacementMap.value=m.displacementMap,e(m.displacementMap,x.displacementMapTransform),x.displacementScale.value=m.displacementScale,x.displacementBias.value=m.displacementBias),m.emissiveMap&&(x.emissiveMap.value=m.emissiveMap,e(m.emissiveMap,x.emissiveMapTransform)),m.specularMap&&(x.specularMap.value=m.specularMap,e(m.specularMap,x.specularMapTransform)),m.alphaTest>0&&(x.alphaTest.value=m.alphaTest);let S=t.get(m),M=S.envMap,y=S.envMapRotation;M&&(x.envMap.value=M,x.envMapRotation.value.setFromMatrix4(cb.makeRotationFromEuler(y)).transpose(),M.isCubeTexture&&M.isRenderTargetTexture===!1&&x.envMapRotation.value.premultiply(Gg),x.reflectivity.value=m.reflectivity,x.ior.value=m.ior,x.refractionRatio.value=m.refractionRatio),m.lightMap&&(x.lightMap.value=m.lightMap,x.lightMapIntensity.value=m.lightMapIntensity,e(m.lightMap,x.lightMapTransform)),m.aoMap&&(x.aoMap.value=m.aoMap,x.aoMapIntensity.value=m.aoMapIntensity,e(m.aoMap,x.aoMapTransform))}function o(x,m){x.diffuse.value.copy(m.color),x.opacity.value=m.opacity,m.map&&(x.map.value=m.map,e(m.map,x.mapTransform))}function a(x,m){x.dashSize.value=m.dashSize,x.totalSize.value=m.dashSize+m.gapSize,x.scale.value=m.scale}function l(x,m,S,M){x.diffuse.value.copy(m.color),x.opacity.value=m.opacity,x.size.value=m.size*S,x.scale.value=M*.5,m.map&&(x.map.value=m.map,e(m.map,x.uvTransform)),m.alphaMap&&(x.alphaMap.value=m.alphaMap,e(m.alphaMap,x.alphaMapTransform)),m.alphaTest>0&&(x.alphaTest.value=m.alphaTest)}function c(x,m){x.diffuse.value.copy(m.color),x.opacity.value=m.opacity,x.rotation.value=m.rotation,m.map&&(x.map.value=m.map,e(m.map,x.mapTransform)),m.alphaMap&&(x.alphaMap.value=m.alphaMap,e(m.alphaMap,x.alphaMapTransform)),m.alphaTest>0&&(x.alphaTest.value=m.alphaTest)}function h(x,m){x.specular.value.copy(m.specular),x.shininess.value=Math.max(m.shininess,1e-4)}function f(x,m){m.gradientMap&&(x.gradientMap.value=m.gradientMap)}function u(x,m){x.metalness.value=m.metalness,m.metalnessMap&&(x.metalnessMap.value=m.metalnessMap,e(m.metalnessMap,x.metalnessMapTransform)),x.roughness.value=m.roughness,m.roughnessMap&&(x.roughnessMap.value=m.roughnessMap,e(m.roughnessMap,x.roughnessMapTransform)),m.envMap&&(x.envMapIntensity.value=m.envMapIntensity)}function d(x,m,S){x.ior.value=m.ior,m.diffuseRoughness>0&&(x.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(x.diffuseRoughnessMap.value=m.diffuseRoughnessMap,e(m.diffuseRoughnessMap,x.diffuseRoughnessMapTransform))),m.sheen>0&&(x.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),x.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(x.sheenColorMap.value=m.sheenColorMap,e(m.sheenColorMap,x.sheenColorMapTransform)),m.sheenRoughnessMap&&(x.sheenRoughnessMap.value=m.sheenRoughnessMap,e(m.sheenRoughnessMap,x.sheenRoughnessMapTransform))),m.clearcoat>0&&(x.clearcoat.value=m.clearcoat,x.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(x.clearcoatMap.value=m.clearcoatMap,e(m.clearcoatMap,x.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(x.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,e(m.clearcoatRoughnessMap,x.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(x.clearcoatNormalMap.value=m.clearcoatNormalMap,e(m.clearcoatNormalMap,x.clearcoatNormalMapTransform),x.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===Tn&&x.clearcoatNormalScale.value.negate())),m.dispersion>0&&(x.dispersion.value=m.dispersion),m.retroreflectivity>0&&(x.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(x.iridescence.value=m.iridescence,x.iridescenceIOR.value=m.iridescenceIOR,x.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,x.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(x.iridescenceMap.value=m.iridescenceMap,e(m.iridescenceMap,x.iridescenceMapTransform)),m.iridescenceThicknessMap&&(x.iridescenceThicknessMap.value=m.iridescenceThicknessMap,e(m.iridescenceThicknessMap,x.iridescenceThicknessMapTransform))),m.transmission>0&&(x.transmission.value=m.transmission,x.transmissionSamplerMap.value=S.texture,x.transmissionSamplerSize.value.set(S.width,S.height),m.transmissionMap&&(x.transmissionMap.value=m.transmissionMap,e(m.transmissionMap,x.transmissionMapTransform)),x.thickness.value=m.thickness,m.thicknessMap&&(x.thicknessMap.value=m.thicknessMap,e(m.thicknessMap,x.thicknessMapTransform)),x.attenuationDistance.value=m.attenuationDistance,x.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(x.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(x.anisotropyMap.value=m.anisotropyMap,e(m.anisotropyMap,x.anisotropyMapTransform))),x.specularIntensity.value=m.specularIntensity,x.specularColor.value.copy(m.specularColor),m.specularColorMap&&(x.specularColorMap.value=m.specularColorMap,e(m.specularColorMap,x.specularColorMapTransform)),m.specularIntensityMap&&(x.specularIntensityMap.value=m.specularIntensityMap,e(m.specularIntensityMap,x.specularIntensityMapTransform))}function p(x,m){m.matcap&&(x.matcap.value=m.matcap)}function _(x,m){let S=t.get(m).light;x.referencePosition.value.setFromMatrixPosition(S.matrixWorld),x.nearDistance.value=S.shadow.camera.near,x.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function ub(s,t,e,n){let i={},r={};function o(S,M){let y=M.program;n.uniformBlockBinding(S,y,i[S.id])}function a(S,M){let y=i[S.id];y===void 0&&(p(S),y=l(S),i[S.id]=y,S.addEventListener("dispose",x));let v=M.program;n.updateUBOMapping(S,v);let b=t.render.frame;r[S.id]!==b&&(c(S),r[S.id]=b)}function l(S){let M=s.createBuffer(),y=S.__size,v=S.usage;return s.bindBuffer(s.UNIFORM_BUFFER,M),s.bufferData(s.UNIFORM_BUFFER,y,v),s.bindBuffer(s.UNIFORM_BUFFER,null),M}function c(S){let M=i[S.id],y=S.uniforms,v=S.__cache;s.bindBuffer(s.UNIFORM_BUFFER,M);for(let b=0,g=y.length;b<g;b++){let w=y[b];if(Array.isArray(w))for(let R=0,A=w.length;R<A;R++)h(w[R],b,R,v);else h(w,b,0,v)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(S,M,y,v){if(u(S,M,y,v)===!0){let b=S.__offset,g=S.value;if(Array.isArray(g)){let w=0;for(let R=0;R<g.length;R++){let A=g[R],T=_(A,!0);f(A,S.__data,w),w+=T.storage/Float32Array.BYTES_PER_ELEMENT}}else f(g,S.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,b,S.__data)}}function f(S,M,y){typeof S=="number"||typeof S=="boolean"?M[y]=S:S.isMatrix3?(M[y]=S.elements[0],M[y+1]=S.elements[1],M[y+2]=S.elements[2],M[y+3]=0,M[y+4]=S.elements[3],M[y+5]=S.elements[4],M[y+6]=S.elements[5],M[y+7]=0,M[y+8]=S.elements[6],M[y+9]=S.elements[7],M[y+10]=S.elements[8],M[y+11]=0):ArrayBuffer.isView(S)?M.set(S.subarray(0,M.length-y),y):S.toArray(M,y)}function u(S,M,y,v){let b=S.value,g=M+"_"+y;if(Array.isArray(b)){v[g]===void 0&&(v[g]=[]);let w=v[g],R=!1;for(let A=0;A<b.length;A++)d(b[A],w,A)===!0&&(R=!0);return R}return d(b,v,g)}function d(S,M,y){if(M[y]===void 0)return typeof S=="number"||typeof S=="boolean"?M[y]=S:ArrayBuffer.isView(S)?M[y]=S.slice():M[y]=S.clone(),!0;{let v=M[y];if(typeof S=="number"||typeof S=="boolean"){if(v!==S)return M[y]=S,!0}else{if(ArrayBuffer.isView(S))return!0;if(v.equals(S)===!1)return v.copy(S),!0}}return!1}function p(S){let M=S.uniforms,y=0,v=16;for(let g=0,w=M.length;g<w;g++){let R=Array.isArray(M[g])?M[g]:[M[g]];for(let A=0,T=R.length;A<T;A++){let P=R[A],I=Array.isArray(P.value)?P.value:[P.value],N=Array.isArray(M[g])||Array.isArray(P.value),F=y;for(let z=0,J=I.length;z<J;z++){let k=I[z],q=_(k,N),ot=y%v,pt=ot%q.boundary,Vt=ot+pt;y+=pt,Vt!==0&&v-Vt<q.storage&&(y+=v-Vt),z===0&&(F=y),y+=q.storage}let G=P.type==="int"?Int32Array:P.type==="uint"?Uint32Array:Float32Array;P.__data=new G((y-F)/Float32Array.BYTES_PER_ELEMENT),P.__offset=F}}let b=y%v;return b>0&&(y+=v-b),S.__size=y,S.__cache={},this}function _(S,M){let y={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(y.boundary=4,y.storage=4):S.isVector2?(y.boundary=8,y.storage=8):S.isVector3||S.isColor?(y.boundary=16,y.storage=12):S.isVector4?(y.boundary=16,y.storage=16):S.isMatrix3?(y.boundary=16,y.storage=48):S.isMatrix4?(y.boundary=16,y.storage=64):S.isTexture?Mt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(S)?(y.boundary=16,y.storage=S.byteLength):Mt("WebGLRenderer: Unsupported uniform value type.",S),M===!0&&(y.boundary=16,y.storage=Math.ceil(y.storage/16)*16),y}function x(S){let M=S.target;M.removeEventListener("dispose",x),s.deleteBuffer(i[M.id]),delete i[M.id],delete r[M.id]}function m(){for(let S in i)s.deleteBuffer(i[S]);i={},r={}}return{bind:o,update:a,dispose:m}}var db=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Gi=null;function fb(){return Gi===null&&(Gi=new Ln(db,16,16,ns,ei),Gi.name="DFG_LUT",Gi.minFilter=ke,Gi.magFilter=ke,Gi.wrapS=Pn,Gi.wrapT=Pn,Gi.generateMipmaps=!1,Gi.needsUpdate=!0),Gi}var yp=class{constructor(t={}){let{canvas:e=qf(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:u=!1,outputBufferType:d=Un}=t;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=o;let _=d,x=new Set([Ll,Pl,Po]),m=new Set([Un,qn,_r,Cs,Rl,Cl]),S=new Uint32Array(4),M=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[],intensity:[]},v=null,b=null,g=[],w=[],R=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=yi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let A=this,T=!1,P=null,I=null,N=null,F=null;this._outputColorSpace=fn;let G=0,z=0,J=null,k=-1,q=null,ot=new ye,pt=new ye,Vt=null,Y=new Ct(0),ut=0,It=e.width,Gt=e.height,yt=1,Wt=null,Be=null,Xt=new ye(0,0,It,Gt),ae=new ye(0,0,It,Gt),_e=!1,tt=new Li,dt=new eo,lt=!1,Lt=!1,_t=new jt,ne=new D,kt=new ye,ue={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ge=!1;function be(){return J===null?yt:1}let B=n;function $e(C,O){return e.getContext(C,O)}let de,Pe,ct,Xe,qt,Kt,L,E,V,it,Q,ht,mt,K,j,ft,Dt,U,$,st,at,vt,St;try{let C={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"188"}`),e.addEventListener("webglcontextlost",se,!1),e.addEventListener("webglcontextrestored",zt,!1),e.addEventListener("webglcontextcreationerror",bt,!1),B===null){let O="webgl2";if(B=$e(O,C),B===null)throw $e(O)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Zt()}catch(C){throw e.removeEventListener("webglcontextlost",se,!1),e.removeEventListener("webglcontextrestored",zt,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),Ot("WebGLRenderer: "+C.message),C}function Zt(){de=new TM(B),de.init(),at=new kg(B,de),Pe=new pM(B,de,t,at),ct=new rb(B,de),Pe.reversedDepthBuffer&&u&&ct.buffers.depth.setReversed(!0),I=B.createFramebuffer(),N=B.createFramebuffer(),F=B.createFramebuffer(),Xe=new RM(B),qt=new XS,Kt=new ob(B,de,ct,qt,Pe,at,Xe),L=new wM(A),E=new E1(B),vt=new dM(B,E),V=new AM(B,E,Xe,vt),it=new IM(B,V,E,vt,Xe),U=new CM(B,Pe,Kt),j=new mM(qt),Q=new WS(A,L,de,Pe,vt,j),ht=new hb(A,qt),mt=new YS,K=new QS(de),Dt=new uM(A,L,ct,it,p,l),ft=new sb(A,it,Pe),St=new ub(B,Xe,Pe,ct),$=new fM(B,de,Xe),st=new EM(B,de,Xe),Xe.programs=Q.programs,A.capabilities=Pe,A.extensions=de,A.properties=qt,A.renderLists=mt,A.shadowMap=ft,A.state=ct,A.info=Xe}_!==Un&&(R=new LM(_,e.width,e.height,a,i,r));let rt=new _p(A,B);this.xr=rt,this.getContext=function(){return B},this.getContextAttributes=function(){return B.getContextAttributes()},this.forceContextLoss=function(){let C=de.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){let C=de.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return yt},this.setPixelRatio=function(C){C===void 0||C===yt||(yt=C,this.setSize(It,Gt,!1))},this.getSize=function(C){return C.set(It,Gt)},this.setSize=function(C,O,X=!0){if(rt.isPresenting){Mt("WebGLRenderer: Can't change size while VR device is presenting.");return}It=C,Gt=O,e.width=Math.floor(C*yt),e.height=Math.floor(O*yt),X===!0&&(e.style.width=C+"px",e.style.height=O+"px"),R!==null&&R.setSize(e.width,e.height),this.setViewport(0,0,C,O)},this.getDrawingBufferSize=function(C){return C.set(It*yt,Gt*yt).floor()},this.setDrawingBufferSize=function(C,O,X){It=C,Gt=O,yt=X,e.width=Math.floor(C*X),e.height=Math.floor(O*X),R!==null&&R.setSize(e.width,e.height),this.setViewport(0,0,C,O)},this.setEffects=function(C){if(_===Un){Ot("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(C){for(let O=0;O<C.length;O++)if(C[O].isOutputPass===!0){Mt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}R.setEffects(C||[])},this.getCurrentViewport=function(C){return C.copy(ot)},this.getViewport=function(C){return C.copy(Xt)},this.setViewport=function(C,O,X,H){C.isVector4?Xt.set(C.x,C.y,C.z,C.w):Xt.set(C,O,X,H),ct.viewport(ot.copy(Xt).multiplyScalar(be()).round())},this.getScissor=function(C){return C.copy(ae)},this.setScissor=function(C,O,X,H){C.isVector4?ae.set(C.x,C.y,C.z,C.w):ae.set(C,O,X,H),ct.scissor(pt.copy(ae).multiplyScalar(be()).round())},this.getScissorTest=function(){return _e},this.setScissorTest=function(C){ct.setScissorTest(_e=C)},this.setOpaqueSort=function(C){Wt=C},this.setTransparentSort=function(C){Be=C},this.getClearColor=function(C){return C.copy(Dt.getClearColor())},this.setClearColor=function(){Dt.setClearColor(...arguments)},this.getClearAlpha=function(){return Dt.getClearAlpha()},this.setClearAlpha=function(){Dt.setClearAlpha(...arguments)},this.clear=function(C=!0,O=!0,X=!0){let H=0;if(C){let W=!1;if(J!==null){let gt=J.texture.format;W=x.has(gt)}if(W){let gt=J.texture.type,Nt=m.has(gt),xt=Dt.getClearColor(),Et=Dt.getClearAlpha(),Ht=xt.r,Jt=xt.g,xe=xt.b;Nt?(S[0]=Ht,S[1]=Jt,S[2]=xe,S[3]=Et,B.clearBufferuiv(B.COLOR,0,S)):(M[0]=Ht,M[1]=Jt,M[2]=xe,M[3]=Et,B.clearBufferiv(B.COLOR,0,M))}else H|=B.COLOR_BUFFER_BIT}O&&(H|=B.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),X&&(H|=B.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),H!==0&&B.clear(H)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(C){C.setRenderer(this),P=C},this.dispose=function(){e.removeEventListener("webglcontextlost",se,!1),e.removeEventListener("webglcontextrestored",zt,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),R!==null&&R.dispose(),Dt.dispose(),mt.dispose(),K.dispose(),Kt.dispose(),qt.dispose(),L.dispose(),it.dispose(),V.dispose(),vt.dispose(),St.dispose(),Q.dispose(),rt.dispose(),rt.removeEventListener("sessionstart",Ap),rt.removeEventListener("sessionend",Ep),Ds.stop()};function se(C){C.preventDefault(),Kr("WebGLRenderer: Context Lost."),T=!0}function zt(){Kr("WebGLRenderer: Context Restored."),T=!1;let C=Xe.autoReset,O=ft.enabled,X=ft.autoUpdate,H=ft.needsUpdate,W=ft.type;Zt(),Xe.autoReset=C,ft.enabled=O,ft.autoUpdate=X,ft.needsUpdate=H,ft.type=W}function bt(C){Ot("WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function oe(C){let O=C.target;O.removeEventListener("dispose",oe),Ke(O)}function Ke(C){oi(C),qt.remove(C)}function oi(C){let O=qt.get(C).programs;O!==void 0&&(O.forEach(function(X){Q.releaseProgram(X)}),(C.isShaderMaterial||C.isNodeMaterial)&&Q.releaseShaderCache(C))}this.renderBufferDirect=function(C,O,X,H,W,gt){O===null&&(O=ue);let Nt=W.isMesh&&W.matrixWorld.determinantAffine()<0,xt=Sx(C,O,X,H,W);ct.setMaterial(H,Nt);let Et=X.index,Ht=1;if(H.wireframe===!0){if(Et=V.getWireframeAttribute(X),Et===void 0)return;Ht=2}let Jt=X.drawRange,xe=X.attributes.position,Bt=Jt.start*Ht,fe=(Jt.start+Jt.count)*Ht;gt!==null&&(Bt=Math.max(Bt,gt.start*Ht),fe=Math.min(fe,(gt.start+gt.count)*Ht)),Et!==null?(Bt=Math.max(Bt,0),fe=Math.min(fe,Et.count)):xe!=null&&(Bt=Math.max(Bt,0),fe=Math.min(fe,xe.count));let qe=fe-Bt;if(qe<0||qe===1/0)return;vt.setup(W,H,xt,X,Et);let Oe,Le=$;if(Et!==null&&(Oe=E.get(Et),Le=st,Le.setIndex(Oe)),W.isMesh)H.wireframe===!0?(ct.setLineWidth(H.wireframeLinewidth*be()),Le.setMode(B.LINES)):Le.setMode(B.TRIANGLES);else if(W.isLine){let yn=H.linewidth;yn===void 0&&(yn=1),ct.setLineWidth(yn*be()),W.isLineSegments?Le.setMode(B.LINES):W.isLineLoop?Le.setMode(B.LINE_LOOP):Le.setMode(B.LINE_STRIP)}else W.isPoints?Le.setMode(B.POINTS):W.isSprite&&Le.setMode(B.TRIANGLES);if(W.isBatchedMesh)if(de.get("WEBGL_multi_draw"))Le.renderMultiDraw(W._multiDrawStarts,W._multiDrawCounts,W._multiDrawCount);else{let yn=W._multiDrawStarts,Ut=W._multiDrawCounts,Cn=W._multiDrawCount,Te=Et?E.get(Et).bytesPerElement:1,Ns=qt.get(H).currentProgram.getUniforms();for(let vn=0;vn<Cn;vn++)Ns.setValue(B,"_gl_DrawID",vn),Le.render(yn[vn]/Te,Ut[vn])}else if(W.isInstancedMesh)Le.renderInstances(Bt,qe,W.count);else if(X.isInstancedBufferGeometry){let yn=X._maxInstanceCount!==void 0?X._maxInstanceCount:1/0,Ut=Math.min(X.instanceCount,yn);Le.renderInstances(Bt,qe,Ut)}else Le.render(Bt,qe)};function Tp(C,O,X,H){P!==null&&C.isNodeMaterial&&P.setObject(H,C),lt===!0&&j.setState(C,X,!1),C.transparent===!0&&C.side===_i&&C.forceSinglePass===!1?(C.side=Tn,C.needsUpdate=!0,qo(C,O,H),C.side=es,C.needsUpdate=!0,qo(C,O,H),C.side=_i):qo(C,O,H)}this.compile=function(C,O,X=null){X===null&&(X=C),P!==null&&P.renderStart(C,O,X),b=K.get(X),b.init(O),w.push(b),X.traverseVisible(function(W){W.isLight&&W.layers.test(O.layers)&&(b.pushLight(W),W.castShadow&&b.pushShadow(W))}),C!==X&&C.traverseVisible(function(W){W.isLight&&W.layers.test(O.layers)&&(b.pushLight(W),W.castShadow&&b.pushShadow(W))}),b.setupLights(),P!==null&&P.updateLights(b.state.lightsArray),Lt=this.localClippingEnabled,lt=j.init(this.clippingPlanes,Lt),lt===!0&&j.setGlobalState(this.clippingPlanes,O),P!==null&&ft.render(b.state.shadowsArray,X,O);let H=new Set;return C.traverse(function(W){if(!(W.isMesh||W.isPoints||W.isLine||W.isSprite))return;let gt=W.material;if(gt)if(Array.isArray(gt))for(let Nt=0;Nt<gt.length;Nt++){let xt=gt[Nt];Tp(xt,X,O,W),H.add(xt)}else Tp(gt,X,O,W),H.add(gt)}),b=w.pop(),P!==null&&P.renderEnd(),H},this.compileAsync=function(C,O,X=null){let H=this.compile(C,O,X);return new Promise(W=>{function gt(){if(H.forEach(function(Nt){let Et=qt.get(Nt).currentProgram;(Et===void 0||Et.isReady())&&H.delete(Nt)}),H.size===0){W(C);return}setTimeout(gt,10)}de.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let ad=null;function vx(C){ad&&ad(C)}function Ap(){Ds.stop()}function Ep(){Ds.start()}let Ds=new Ig;Ds.setAnimationLoop(vx),typeof self<"u"&&Ds.setContext(self),this.setAnimationLoop=function(C){ad=C,rt.setAnimationLoop(C),C===null?Ds.stop():Ds.start()},rt.addEventListener("sessionstart",Ap),rt.addEventListener("sessionend",Ep),this.render=function(C,O){if(O!==void 0&&O.isCamera!==!0){Ot("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(T===!0)return;P!==null&&P.renderStart(C,O);let X=rt.enabled===!0&&rt.isPresenting===!0,H=R!==null&&(J===null||X)&&R.begin(A,J);if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(R===null||R.isCompositing()===!1)&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(O),O=rt.getCamera()),C.isScene===!0&&C.onBeforeRender(A,C,O,J),b=K.get(C,w.length),b.init(O),b.state.textureUnits=Kt.getTextureUnits(),w.push(b),_t.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),O.isArrayCamera?dt.setFromArrayCamera(O):tt.setFromProjectionMatrix(_t,Bn,O.reversedDepth),Lt=this.localClippingEnabled,lt=j.init(this.clippingPlanes,Lt),v=mt.get(C,g.length),v.init(),g.push(v),this.info.render.frame++,rt.enabled===!0&&rt.isPresenting===!0){let Nt=A.xr.getDepthSensingMesh();Nt!==null&&ld(Nt,O,-1/0,A.sortObjects)}ld(C,O,0,A.sortObjects),v.finish(),P!==null&&P.updateLights(b.state.lightsArray),A.sortObjects===!0&&v.sort(Wt,Be),ge=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,ge&&Dt.addToRenderList(v,C),this.info.autoReset===!0&&this.info.reset(),lt===!0&&j.beginShadows();let W=b.state.shadowsArray;if(ft.render(W,C,O),lt===!0&&j.endShadows(),(H&&R.hasRenderPass())===!1){let Nt=v.opaque,xt=v.transmissive;if(b.setupLights(),O.isArrayCamera){let Et=O.cameras;if(xt.length>0)for(let Ht=0,Jt=Et.length;Ht<Jt;Ht++){let xe=Et[Ht];Cp(Nt,xt,C,xe)}ge&&Dt.render(C);for(let Ht=0,Jt=Et.length;Ht<Jt;Ht++){let xe=Et[Ht];Rp(v,C,xe,xe.viewport)}}else xt.length>0&&Cp(Nt,xt,C,O),ge&&Dt.render(C),Rp(v,C,O)}J!==null&&z===0&&(Kt.updateMultisampleRenderTarget(J),Kt.updateRenderTargetMipmap(J)),H&&R.end(A),C.isScene===!0&&C.onAfterRender(A,C,O),vt.resetDefaultState(),k=-1,q=null,w.pop(),w.length>0?(b=w[w.length-1],Kt.setTextureUnits(b.state.textureUnits),lt===!0&&j.setGlobalState(A.clippingPlanes,b.state.camera)):b=null,g.pop(),g.length>0?v=g[g.length-1]:v=null,P!==null&&P.renderEnd()};function ld(C,O,X,H){if(C.visible===!1)return;if(C.layers.test(O.layers)){if(C.isGroup)X=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update(O);else if(C.isLight)b.pushLight(C),C.castShadow&&b.pushShadow(C);else if(C.isSprite){let Nt=O.isArrayCamera?dt:tt;if(!C.frustumCulled||C.intersectsFrustum(Nt)){H&&kt.setFromMatrixPosition(C.matrixWorld).applyMatrix4(_t);let xt=it.update(C),Et=C.material;Et.visible&&v.push(C,xt,Et,X,kt.z,null,O)}}else if(C.isMesh||C.isLine||C.isPoints){let Nt=O.isArrayCamera?dt:tt;if(!C.frustumCulled||C.intersectsFrustum(Nt)){let xt=it.update(C),Et=C.material;if(H&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),kt.copy(C.boundingSphere.center)):(xt.boundingSphere===null&&xt.computeBoundingSphere(),kt.copy(xt.boundingSphere.center)),kt.applyMatrix4(C.matrixWorld).applyMatrix4(_t)),Array.isArray(Et)){let Ht=xt.groups;for(let Jt=0,xe=Ht.length;Jt<xe;Jt++){let Bt=Ht[Jt],fe=Et[Bt.materialIndex];fe&&fe.visible&&v.push(C,xt,fe,X,kt.z,Bt,O)}}else Et.visible&&v.push(C,xt,Et,X,kt.z,null,O)}}}let gt=C.children;for(let Nt=0,xt=gt.length;Nt<xt;Nt++)ld(gt[Nt],O,X,H)}function Rp(C,O,X,H){let{opaque:W,transmissive:gt,transparent:Nt}=C;b.setupLightsView(X),lt===!0&&j.setGlobalState(A.clippingPlanes,X),H&&ct.viewport(ot.copy(H)),W.length>0&&vc(W,O,X),gt.length>0&&vc(gt,O,X),Nt.length>0&&vc(Nt,O,X),ct.buffers.depth.setTest(!0),ct.buffers.depth.setMask(!0),ct.buffers.color.setMask(!0),ct.setPolygonOffset(!1)}function Cp(C,O,X,H){if((X.isScene===!0?X.overrideMaterial:null)!==null)return;if(b.state.transmissionRenderTarget[H.id]===void 0){let Bt=de.has("EXT_color_buffer_half_float")||de.has("EXT_color_buffer_float");b.state.transmissionRenderTarget[H.id]=new wn(1,1,{generateMipmaps:!0,type:Bt?ei:Un,minFilter:Bi,samples:Math.max(4,Pe.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:pe.workingColorSpace})}let gt=b.state.transmissionRenderTarget[H.id],Nt=H.viewport||ot;gt.setSize(Nt.z*A.transmissionResolutionScale,Nt.w*A.transmissionResolutionScale);let xt=A.getRenderTarget(),Et=A.getActiveCubeFace(),Ht=A.getActiveMipmapLevel();A.setRenderTarget(gt),A.getClearColor(Y),ut=A.getClearAlpha(),ut<1&&A.setClearColor(16777215,.5),A.clear(),ge&&Dt.render(X);let Jt=A.toneMapping;A.toneMapping=yi;let xe=H.viewport;if(H.viewport!==void 0&&(H.viewport=void 0),b.setupLightsView(H),lt===!0&&j.setGlobalState(A.clippingPlanes,H),vc(C,X,H),Kt.updateMultisampleRenderTarget(gt),Kt.updateRenderTargetMipmap(gt),de.has("WEBGL_multisampled_render_to_texture")===!1){let Bt=!1;for(let fe=0,qe=O.length;fe<qe;fe++){let Oe=O[fe],{object:Le,geometry:yn,material:Ut,group:Cn}=Oe;if(Ut.side===_i&&Le.layers.test(H.layers)){let Te=Ut.side;Ut.side=Tn,Ut.needsUpdate=!0,Ip(Le,X,H,yn,Ut,Cn),Ut.side=Te,Ut.needsUpdate=!0,Bt=!0}}Bt===!0&&(Kt.updateMultisampleRenderTarget(gt),Kt.updateRenderTargetMipmap(gt))}A.setRenderTarget(xt,Et,Ht),A.setClearColor(Y,ut),xe!==void 0&&(H.viewport=xe),A.toneMapping=Jt}function vc(C,O,X){let H=O.isScene===!0?O.overrideMaterial:null;for(let W=0,gt=C.length;W<gt;W++){let Nt=C[W],{object:xt,geometry:Et,group:Ht}=Nt,Jt=Nt.material;Jt.allowOverride===!0&&H!==null&&(Jt=H),xt.layers.test(X.layers)&&Ip(xt,O,X,Et,Jt,Ht)}}function Ip(C,O,X,H,W,gt){P!==null&&W.isNodeMaterial&&P.setObject(C,W),C.onBeforeRender(A,O,X,H,W,gt),C.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),W.onBeforeRender(A,O,X,H,C,gt),W.transparent===!0&&W.side===_i&&W.forceSinglePass===!1?(W.side=Tn,W.needsUpdate=!0,A.renderBufferDirect(X,O,H,W,C,gt),W.side=es,W.needsUpdate=!0,A.renderBufferDirect(X,O,H,W,C,gt),W.side=_i):A.renderBufferDirect(X,O,H,W,C,gt),C.onAfterRender(A,O,X,H,W,gt)}function Pp(C){let O=0;for(let X of C)X.texture!==null&&O++;return O}function qo(C,O,X){O.isScene!==!0&&(O=ue);let H=qt.get(C),W=b.state.lights,gt=b.state.shadowsArray,Nt=W.state.version,xt=Q.getParameters(C,W.state,gt,O,X,b.state.lightProbeGridArray),Et=Q.getProgramCacheKey(xt),Ht=H.programs;H.environment=C.isMeshStandardMaterial||C.isMeshLambertMaterial||C.isMeshPhongMaterial?O.environment:null,H.fog=O.fog;let Jt=C.isMeshStandardMaterial||C.isMeshLambertMaterial&&!C.envMap||C.isMeshPhongMaterial&&!C.envMap;H.envMap=L.get(C.envMap||H.environment,Jt),H.envMapRotation=H.environment!==null&&C.envMap===null?O.environmentRotation:C.envMapRotation,Ht===void 0&&(C.addEventListener("dispose",oe),Ht=new Map,H.programs=Ht,H.programVariants=new Map);let xe=Ht.get(Et);if(xe!==void 0){if(H.currentProgram===xe&&H.lightsStateVersion===Nt)return Dp(C,xt),xe}else xt.uniforms=Q.getUniforms(C),P!==null&&C.isNodeMaterial&&P.build(C,X,xt),C.onBeforeCompile(xt,A),xe=Q.acquireProgram(xt,Et),Ht.set(Et,xe),H.uniforms=xt.uniforms;let Bt=H.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(Bt.clippingPlanes=j.uniform),Dp(C,xt),H.needsLights=wx(C),H.lightsStateVersion=Nt,H.needsLights&&(Bt.ambientLightColor.value=W.state.ambient,Bt.sunLights.value=W.state.sun,Bt.sunLightShadows.value=W.state.sunShadow,Bt.directionalLights.value=W.state.directional,Bt.directionalLightShadows.value=W.state.directionalShadow,Bt.spotLights.value=W.state.spot,Bt.spotLightShadows.value=W.state.spotShadow,Bt.rectAreaLights.value=W.state.rectArea,Bt.ltc_1.value=W.state.rectAreaLTC1,Bt.ltc_2.value=W.state.rectAreaLTC2,Bt.pointLights.value=W.state.point,Bt.pointLightShadows.value=W.state.pointShadow,Bt.hemisphereLights.value=W.state.hemi,Bt.sunShadowMatrix.value=W.state.sunShadowMatrix,Bt.sunShadowCascade.value=W.state.sunShadowCascade,Bt.directionalShadowMatrix.value=W.state.directionalShadowMatrix,Bt.spotLightMatrix.value=W.state.spotLightMatrix,Bt.spotLightMap.value=W.state.spotLightMap,Bt.pointShadowMatrix.value=W.state.pointShadowMatrix),H.numLightProbeGrids=Pp(b.state.lightProbeGridArray),H.currentProgram=xe,H.uniformsList=null,xe}function Mx(C,O,X,H,W){let gt=qt.get(C),Nt=gt.currentProgram.id+","+H+","+W,xt=gt.programVariants.get(Nt);return xt===void 0?(xt=qo(C,O,X),gt.programVariants.set(Nt,xt)):(gt.currentProgram=xt,gt.uniformsList=null,gt.outputColorSpace=H,gt.toneMapping=W),xt}function Lp(C){if(C.uniformsList===null){let O=C.currentProgram.getUniforms();C.uniformsList=Bo.seqWithValue(O.seq,C.uniforms)}return C.uniformsList}function Dp(C,O){let X=qt.get(C);X.outputColorSpace=O.outputColorSpace,X.batching=O.batching,X.batchingColor=O.batchingColor,X.instancing=O.instancing,X.instancingColor=O.instancingColor,X.instancingMorph=O.instancingMorph,X.skinning=O.skinning,X.morphTargets=O.morphTargets,X.morphNormals=O.morphNormals,X.morphColors=O.morphColors,X.morphTargetsCount=O.morphTargetsCount,X.numClippingPlanes=O.numClippingPlanes,X.numIntersection=O.numClipIntersection,X.vertexAlphas=O.vertexAlphas,X.vertexTangents=O.vertexTangents,X.toneMapping=O.toneMapping}function Sx(C,O,X,H,W){O.isScene!==!0&&(O=ue),Kt.resetTextureUnits();let gt=O.fog,Nt=H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial?O.environment:null,xt=J===null?A.outputColorSpace:J.isXRRenderTarget===!0?J.texture.colorSpace:pe.workingColorSpace,Et=H.isMeshStandardMaterial||H.isMeshLambertMaterial&&!H.envMap||H.isMeshPhongMaterial&&!H.envMap,Ht=L.get(H.envMap||Nt,Et),Jt=H.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,xe=!!X.attributes.tangent&&(!!H.normalMap||H.anisotropy>0),Bt=!!X.morphAttributes.position,fe=!!X.morphAttributes.normal,qe=!!X.morphAttributes.color,Oe=yi;H.toneMapped&&(J===null||J.isXRRenderTarget===!0)&&(Oe=A.toneMapping);let Le=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,yn=Le!==void 0?Le.length:0,Ut=qt.get(H),Cn=b.state.lights;if(lt===!0&&(Lt===!0||C!==q)){let ze=C===q&&H.id===k;j.setState(H,C,ze)}let Te=!1,Ns=!1;H.version===Ut.__version?Ut.needsLights&&Ut.lightsStateVersion!==Cn.state.version||W.isBatchedMesh&&Ut.batching===!1||!W.isBatchedMesh&&Ut.batching===!0||W.isBatchedMesh&&Ut.batchingColor===!0&&W._colorsTexture===null||W.isBatchedMesh&&Ut.batchingColor===!1&&W._colorsTexture!==null||W.isInstancedMesh&&Ut.instancing===!1||!W.isInstancedMesh&&Ut.instancing===!0||W.isSkinnedMesh&&Ut.skinning===!1||!W.isSkinnedMesh&&Ut.skinning===!0||W.isInstancedMesh&&Ut.instancingColor===!0&&W.instanceColor===null||W.isInstancedMesh&&Ut.instancingColor===!1&&W.instanceColor!==null||W.isInstancedMesh&&Ut.instancingMorph===!0&&W.morphTexture===null||W.isInstancedMesh&&Ut.instancingMorph===!1&&W.morphTexture!==null||Ut.envMap!==Ht||H.fog===!0&&Ut.fog!==gt||Ut.numClippingPlanes!==void 0&&(Ut.numClippingPlanes!==j.numPlanes||Ut.numIntersection!==j.numIntersection)||Ut.vertexAlphas!==Jt||Ut.vertexTangents!==xe||Ut.morphTargets!==Bt||Ut.morphNormals!==fe||Ut.morphColors!==qe||Ut.morphTargetsCount!==yn||Ut.numLightProbeGrids!==Pp(b.state.lightProbeGridArray)?Te=!0:(Ut.outputColorSpace!==xt||Ut.toneMapping!==Oe)&&(Ns=!0):(Te=!0,Ut.__version=H.version);let vn=Ut.currentProgram;(Te===!0||Ns===!0)&&(vn=Ns===!0?Mx(H,O,W,xt,Oe):qo(H,O,W),P&&H.isNodeMaterial&&P.onUpdateProgram(H,vn,Ut));let Mc=!1,as=!1,Us=!1,Me=vn.getUniforms(),hn=Ut.uniforms;if(ct.useProgram(vn.program)&&(Mc=!0,as=!0,Us=!0),H.id!==k&&(k=H.id,as=!0),Mc||q!==C){ct.buffers.depth.getReversed()&&C.reversedDepth!==!0&&(C._reversedDepth=!0,C.updateProjectionMatrix()),Me.setValue(B,"projectionMatrix",C.projectionMatrix),Me.setValue(B,"viewMatrix",C.matrixWorldInverse);let sn=Me.map.cameraPosition;sn!==void 0&&sn.setValue(B,ne.setFromMatrixPosition(C.matrixWorld)),Pe.logarithmicDepthBuffer&&Me.setValue(B,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(H.isMeshPhongMaterial||H.isMeshToonMaterial||H.isMeshLambertMaterial||H.isMeshBasicMaterial||H.isMeshStandardMaterial||H.isShaderMaterial)&&Me.setValue(B,"isOrthographic",C.isOrthographicCamera===!0),q!==C&&(q=C,as=!0,Us=!0)}if(Ut.needsLights&&(Cn.state.sunShadowMap.length>0&&Me.setValue(B,"sunShadowMap",Cn.state.sunShadowMap,Kt),Cn.state.directionalShadowMap.length>0&&Me.setValue(B,"directionalShadowMap",Cn.state.directionalShadowMap,Kt),Cn.state.spotShadowMap.length>0&&Me.setValue(B,"spotShadowMap",Cn.state.spotShadowMap,Kt),Cn.state.pointShadowMap.length>0&&Me.setValue(B,"pointShadowMap",Cn.state.pointShadowMap,Kt)),W.isSkinnedMesh){Me.setOptional(B,W,"bindMatrix"),Me.setOptional(B,W,"bindMatrixInverse");let ze=W.skeleton;ze&&(ze.boneTexture===null&&ze.computeBoneTexture(),Me.setValue(B,"boneTexture",ze.boneTexture,Kt))}W.isBatchedMesh&&(Me.setOptional(B,W,"batchingTexture"),Me.setValue(B,"batchingTexture",W._matricesTexture,Kt),Me.setOptional(B,W,"batchingIdTexture"),Me.setValue(B,"batchingIdTexture",W._indirectTexture,Kt),Me.setOptional(B,W,"batchingColorTexture"),W._colorsTexture!==null&&Me.setValue(B,"batchingColorTexture",W._colorsTexture,Kt));let ai=X.morphAttributes;if((ai.position!==void 0||ai.normal!==void 0||ai.color!==void 0)&&U.update(W,X,vn),(as||Ut.receiveShadow!==W.receiveShadow)&&(Ut.receiveShadow=W.receiveShadow,Me.setValue(B,"receiveShadow",W.receiveShadow)),(H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial)&&H.envMap===null&&O.environment!==null&&(hn.envMapIntensity.value=O.environmentIntensity),hn.dfgLUT!==void 0&&(hn.dfgLUT.value=fb()),as){if(Me.setValue(B,"toneMappingExposure",A.toneMappingExposure),Ut.needsLights&&bx(hn,Us),gt&&H.fog===!0&&ht.refreshFogUniforms(hn,gt),ht.refreshMaterialUniforms(hn,H,yt,Gt,b.state.transmissionRenderTarget[C.id]),Ut.needsLights&&Ut.numLightProbeGrids>0){let ze=y,sn=0;for(let Ti of b.state.lightProbeGridArray)Ti.texture!==null&&(ze.textures[sn]=Ti.texture,ze.min[sn]=Ti.boundingBox.min,ze.max[sn]=Ti.boundingBox.max,ze.resolution[sn]=Ti.resolution,ze.intensity[sn]=Ti.intensity,sn++);for(let Ti in ze)ze[Ti].length=sn;hn.probesSH.value=ze.textures,hn.probesMin.value=ze.min,hn.probesMax.value=ze.max,hn.probesResolution.value=ze.resolution,hn.probesIntensity.value=ze.intensity}Bo.upload(B,Lp(Ut),hn,Kt)}if(H.isShaderMaterial&&H.uniformsNeedUpdate===!0&&(Bo.upload(B,Lp(Ut),hn,Kt),H.uniformsNeedUpdate=!1),H.isSpriteMaterial&&Me.setValue(B,"center",W.center),Me.setValue(B,"modelViewMatrix",W.modelViewMatrix),Me.setValue(B,"normalMatrix",W.normalMatrix),Me.setValue(B,"modelMatrix",W.matrixWorld),H.uniformsGroups!==void 0){let ze=H.uniformsGroups;for(let sn=0,Ti=ze.length;sn<Ti;sn++){let Up=ze[sn];St.update(Up,vn),St.bind(Up,vn)}}return vn}function bx(C,O){C.ambientLightColor.needsUpdate=O,C.sunLights.needsUpdate=O,C.sunLightShadows.needsUpdate=O,C.directionalLights.needsUpdate=O,C.directionalLightShadows.needsUpdate=O,C.pointLights.needsUpdate=O,C.pointLightShadows.needsUpdate=O,C.spotLights.needsUpdate=O,C.spotLightShadows.needsUpdate=O,C.rectAreaLights.needsUpdate=O,C.hemisphereLights.needsUpdate=O}function wx(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return G},this.getActiveMipmapLevel=function(){return z},this.getRenderTarget=function(){return J},this.setRenderTargetTextures=function(C,O,X){let H=qt.get(C);H.__autoAllocateDepthBuffer=C.resolveDepthBuffer===!1,H.__autoAllocateDepthBuffer===!1&&(H.__useRenderToTexture=!1),qt.get(C.texture).__webglTexture=O,qt.get(C.depthTexture).__webglTexture=H.__autoAllocateDepthBuffer?void 0:X,H.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(C,O){let X=qt.get(C);X.__webglFramebuffer=O,X.__useDefaultFramebuffer=O===void 0},this.setRenderTarget=function(C,O=0,X=0){J=C,G=O,z=X;let H=null,W=!1,gt=!1;if(C){let xt=qt.get(C);if(xt.__useDefaultFramebuffer!==void 0){ct.bindFramebuffer(B.FRAMEBUFFER,xt.__webglFramebuffer),ot.copy(C.viewport),pt.copy(C.scissor),Vt=C.scissorTest,ct.viewport(ot),ct.scissor(pt),ct.setScissorTest(Vt),k=-1;return}else if(xt.__webglFramebuffer===void 0)Kt.setupRenderTarget(C);else if(xt.__hasExternalTextures)Kt.rebindTextures(C,qt.get(C.texture).__webglTexture,qt.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){let Jt=C.depthTexture;if(xt.__boundDepthTexture!==Jt){if(Jt!==null&&qt.has(Jt)&&(C.width!==Jt.image.width||C.height!==Jt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Kt.setupDepthRenderbuffer(C)}}let Et=C.texture;(Et.isData3DTexture||Et.isDataArrayTexture||Et.isCompressedArrayTexture)&&(gt=!0);let Ht=qt.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(Ht[O])?H=Ht[O][X]:H=Ht[O],W=!0):C.samples>0&&Kt.useMultisampledRTT(C)===!1?H=qt.get(C).__webglMultisampledFramebuffer:Array.isArray(Ht)?H=Ht[X]:H=Ht,ot.copy(C.viewport),pt.copy(C.scissor),Vt=C.scissorTest}else ot.copy(Xt).multiplyScalar(yt).round(),pt.copy(ae).multiplyScalar(yt).round(),Vt=_e;if(X!==0&&(H=I),ct.bindFramebuffer(B.FRAMEBUFFER,H)&&ct.drawBuffers(C,H),ct.viewport(ot),ct.scissor(pt),ct.setScissorTest(Vt),W){let xt=qt.get(C.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_CUBE_MAP_POSITIVE_X+O,xt.__webglTexture,X)}else if(gt){let xt=O;for(let Et=0;Et<C.textures.length;Et++){let Ht=qt.get(C.textures[Et]);B.framebufferTextureLayer(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0+Et,Ht.__webglTexture,X,xt)}}else if(C!==null&&X!==0){let xt=qt.get(C.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,xt.__webglTexture,X)}k=-1};function Np(C){let O=qt.get(C);return(O.__readFormat!==C.format||O.__readType!==C.type)&&(O.__readFormat=C.format,O.__readType=C.type,O.__formatReadable=Pe.textureFormatReadable(C.format),O.__typeReadable=Pe.textureTypeReadable(C.type)),O}this.readRenderTargetPixels=function(C,O,X,H,W,gt,Nt,xt=0){if(!(C&&C.isWebGLRenderTarget)){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Et=qt.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&Nt!==void 0&&(Et=Et[Nt]),Array.isArray(Et)&&(Et=Et[0]),Et){let Ht=ct.getBoundFramebuffer(B.READ_FRAMEBUFFER);ct.bindFramebuffer(B.READ_FRAMEBUFFER,Et);try{let Jt=C.textures[xt],xe=Jt.format,Bt=Jt.type;C.textures.length>1&&B.readBuffer(B.COLOR_ATTACHMENT0+xt);let fe=Np(Jt);if(fe.__formatReadable===!1){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(fe.__typeReadable===!1){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=C.width-H&&X>=0&&X<=C.height-W&&B.readPixels(O,X,H,W,at.convert(xe),at.convert(Bt),gt)}finally{ct.bindFramebuffer(B.READ_FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(C,O,X,H,W,gt,Nt,xt=0){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Et=qt.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&Nt!==void 0&&(Et=Et[Nt]),Array.isArray(Et)&&(Et=Et[0]),Et)if(O>=0&&O<=C.width-H&&X>=0&&X<=C.height-W){let Ht=ct.getBoundFramebuffer(B.READ_FRAMEBUFFER);ct.bindFramebuffer(B.READ_FRAMEBUFFER,Et);let Jt=C.textures[xt],xe=Jt.format,Bt=Jt.type;C.textures.length>1&&B.readBuffer(B.COLOR_ATTACHMENT0+xt);let fe=Np(Jt);if(fe.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(fe.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let qe=B.createBuffer();B.bindBuffer(B.PIXEL_PACK_BUFFER,qe),B.bufferData(B.PIXEL_PACK_BUFFER,gt.byteLength,B.STREAM_READ),B.readPixels(O,X,H,W,at.convert(xe),at.convert(Bt),0),B.bindBuffer(B.PIXEL_PACK_BUFFER,null),ct.bindFramebuffer(B.READ_FRAMEBUFFER,Ht);let Oe=B.fenceSync(B.SYNC_GPU_COMMANDS_COMPLETE,0);return B.flush(),await K0(B,Oe,4),B.bindBuffer(B.PIXEL_PACK_BUFFER,qe),B.getBufferSubData(B.PIXEL_PACK_BUFFER,0,gt),B.bindBuffer(B.PIXEL_PACK_BUFFER,null),B.deleteBuffer(qe),B.deleteSync(Oe),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(C,O=null,X=0){let H=Math.pow(2,-X),W=Math.floor(C.image.width*H),gt=Math.floor(C.image.height*H),Nt=O!==null?O.x:0,xt=O!==null?O.y:0;Kt.setTexture2D(C,0),ct.activeTexture(B.TEXTURE0),B.copyTexSubImage2D(B.TEXTURE_2D,X,0,0,Nt,xt,W,gt),ct.unbindTexture()},this.copyTextureToTexture=function(C,O,X=null,H=null,W=0,gt=0){let Nt,xt,Et,Ht,Jt,xe,Bt,fe,qe,Oe=C.isCompressedTexture?C.mipmaps[gt]:C.image;if(X!==null)Nt=X.max.x-X.min.x,xt=X.max.y-X.min.y,Et=X.isBox3?X.max.z-X.min.z:1,Ht=X.min.x,Jt=X.min.y,xe=X.isBox3?X.min.z:0;else{let Me=Math.pow(2,-W);Nt=Math.floor(C.width*Me),xt=Math.floor(C.height*Me),C.isDataArrayTexture?Et=Oe.depth:C.isData3DTexture?Et=Math.floor(Oe.depth*Me):Et=1,Ht=0,Jt=0,xe=0}H!==null?(Bt=H.x,fe=H.y,qe=H.z):(Bt=0,fe=0,qe=0);let Le=at.convert(O.format),yn=at.convert(O.type),Ut;O.isData3DTexture?(Kt.setTexture3D(O,0),Ut=B.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(Kt.setTexture2DArray(O,0),Ut=B.TEXTURE_2D_ARRAY):(Kt.setTexture2D(O,0),Ut=B.TEXTURE_2D),ct.activeTexture(B.TEXTURE0),ct.pixelStorei(B.UNPACK_FLIP_Y_WEBGL,O.flipY),ct.pixelStorei(B.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),ct.pixelStorei(B.UNPACK_ALIGNMENT,O.unpackAlignment);let Cn=ct.getParameter(B.UNPACK_ROW_LENGTH),Te=ct.getParameter(B.UNPACK_IMAGE_HEIGHT),Ns=ct.getParameter(B.UNPACK_SKIP_PIXELS),vn=ct.getParameter(B.UNPACK_SKIP_ROWS),Mc=ct.getParameter(B.UNPACK_SKIP_IMAGES);ct.pixelStorei(B.UNPACK_ROW_LENGTH,Oe.width),ct.pixelStorei(B.UNPACK_IMAGE_HEIGHT,Oe.height),ct.pixelStorei(B.UNPACK_SKIP_PIXELS,Ht),ct.pixelStorei(B.UNPACK_SKIP_ROWS,Jt),ct.pixelStorei(B.UNPACK_SKIP_IMAGES,xe);let as=C.isDataArrayTexture||C.isData3DTexture,Us=O.isDataArrayTexture||O.isData3DTexture;if(C.isDepthTexture){let Me=qt.get(C),hn=qt.get(O),ai=qt.get(Me.__renderTarget),ze=qt.get(hn.__renderTarget);ct.bindFramebuffer(B.READ_FRAMEBUFFER,ai.__webglFramebuffer),ct.bindFramebuffer(B.DRAW_FRAMEBUFFER,ze.__webglFramebuffer);for(let sn=0;sn<Et;sn++)as&&(B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,qt.get(C).__webglTexture,W,xe+sn),B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,qt.get(O).__webglTexture,gt,qe+sn)),B.blitFramebuffer(Ht,Jt,Ht+Nt,Jt+xt,Bt,fe,Bt+Nt,fe+xt,B.DEPTH_BUFFER_BIT,B.NEAREST);ct.bindFramebuffer(B.READ_FRAMEBUFFER,null),ct.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else if(W!==0||C.isRenderTargetTexture||qt.has(C)){let Me=qt.get(C),hn=qt.get(O);ct.bindFramebuffer(B.READ_FRAMEBUFFER,N),ct.bindFramebuffer(B.DRAW_FRAMEBUFFER,F);for(let ai=0;ai<Et;ai++)as?B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,Me.__webglTexture,W,xe+ai):B.framebufferTexture2D(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,Me.__webglTexture,W),Us?B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,hn.__webglTexture,gt,qe+ai):B.framebufferTexture2D(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,hn.__webglTexture,gt),W!==0?B.blitFramebuffer(Ht,Jt,Ht+Nt,Jt+xt,Bt,fe,Bt+Nt,fe+xt,B.COLOR_BUFFER_BIT,B.NEAREST):Us?B.copyTexSubImage3D(Ut,gt,Bt,fe,qe+ai,Ht,Jt,Nt,xt):B.copyTexSubImage2D(Ut,gt,Bt,fe,Ht,Jt,Nt,xt);ct.bindFramebuffer(B.READ_FRAMEBUFFER,null),ct.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else Us?C.isDataTexture||C.isData3DTexture?B.texSubImage3D(Ut,gt,Bt,fe,qe,Nt,xt,Et,Le,yn,Oe.data):O.isCompressedArrayTexture?B.compressedTexSubImage3D(Ut,gt,Bt,fe,qe,Oe.width,Oe.height,Et,Le,Oe.data):B.texSubImage3D(Ut,gt,Bt,fe,qe,Nt,xt,Et,Le,yn,Oe):C.isDataTexture?B.texSubImage2D(B.TEXTURE_2D,gt,Bt,fe,Nt,xt,Le,yn,Oe.data):C.isCompressedTexture?B.compressedTexSubImage2D(B.TEXTURE_2D,gt,Bt,fe,Oe.width,Oe.height,Le,Oe.data):B.texSubImage2D(B.TEXTURE_2D,gt,Bt,fe,Nt,xt,Le,yn,Oe);ct.pixelStorei(B.UNPACK_ROW_LENGTH,Cn),ct.pixelStorei(B.UNPACK_IMAGE_HEIGHT,Te),ct.pixelStorei(B.UNPACK_SKIP_PIXELS,Ns),ct.pixelStorei(B.UNPACK_SKIP_ROWS,vn),ct.pixelStorei(B.UNPACK_SKIP_IMAGES,Mc),gt===0&&O.generateMipmaps===!0&&O.mipmapsAutoUpdate===!0&&B.generateMipmap(Ut),ct.unbindTexture()},this.initRenderTarget=function(C){qt.get(C).__webglFramebuffer===void 0&&Kt.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?Kt.setTextureCube(C,0):C.isData3DTexture?Kt.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?Kt.setTexture2DArray(C,0):Kt.setTexture2D(C,0),ct.unbindTexture()},this.resetState=function(){G=0,z=0,J=null,ct.reset(),vt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=pe._getDrawingBufferColorSpace(t),e.unpackColorSpace=pe._getUnpackColorSpace()}};function Hg(s,t=!1){let e=s[0].index!==null,n=new Set(Object.keys(s[0].attributes)),i=new Set(Object.keys(s[0].morphAttributes)),r={},o={},a=s[0].morphTargetsRelative,l=new $t;l.morphTargetsRelative=a;let c=0;for(let h=0;h<s.length;++h){let f=s[h],u=0,d=0;if(e!==(f.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let p in f.attributes){if(!n.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+p+'" attribute exists among all geometries, or in none of them.'),null;r[p]===void 0&&(r[p]=[]),r[p].push(f.attributes[p]),u++}if(u!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==f.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let p in f.morphAttributes){if(!i.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(f.morphAttributes[p].length!==s[0].morphAttributes[p].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+p+'" morph attribute.'),null;o[p]===void 0&&(o[p]=[]),o[p].push(f.morphAttributes[p]),d++}if(d!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(t){let p;if(e)p=f.index.count;else if(f.attributes.position!==void 0)p=f.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,p,h),c+=p}}if(e){let h=0,f=[];for(let u=0;u<s.length;++u){let d=s[u].index;for(let p=0;p<d.count;++p)f.push(d.getX(p)+h);h+=s[u].attributes.position.count}l.setIndex(f)}for(let h in r){let f=Vg(r[h]);if(!f)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,f)}for(let h in o){let f=o[h][0].length;if(f!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let u=0;u<f;++u){let d=[];for(let _=0;_<o[h].length;++_)d.push(o[h][_][u]);let p=Vg(d);if(!p)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(p)}}}return l}function Vg(s){let t,e,n,i=-1,r=0;for(let c=0;c<s.length;++c){let h=s[c];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;let f=h.isInterleavedBufferAttribute?an:h.gpuType;if(i===-1&&(i=f),i!==f)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}let o=new t(r),a=new Se(o,e,n),l=0;for(let c=0;c<s.length;++c){let h=s[c];if(h.isInterleavedBufferAttribute){let f=l/e;for(let u=0,d=h.count;u<d;u++)for(let p=0;p<e;p++){let _=h.getComponent(u,p);a.setComponent(u+f,p,_)}}else o.set(h.array,l);l+=h.count*e}return i!==void 0&&(a.gpuType=i),a}var pb=new Float64Array(1),Ub=new Int32Array(pb.buffer);var mc=new D;function ii(s,t,e,n,i,r){let o=2*Math.PI*i/4,a=Math.max(r-2*i,0),l=Math.PI/4;mc.copy(t),mc[n]=0,mc.normalize();let c=.5*o/(o+a),h=1-mc.angleTo(s)/l;return Math.sign(mc[e])===1?h*c:a/(o+a)+c+c*(1-h)}var id=class s extends Ni{constructor(t=1,e=1,n=1,i=2,r=.1){let o=i*2+1;if(r=Math.min(t/2,e/2,n/2,r),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:t,height:e,depth:n,segments:i,radius:r},o===1)return;let a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;let l=new D,c=new D,h=new D(t,e,n).divideScalar(2).subScalar(r),f=this.attributes.position.array,u=this.attributes.normal.array,d=this.attributes.uv.array,p=f.length/6,_=new D,x=.5/o;for(let m=0,S=0;m<f.length;m+=3,S+=2)switch(l.fromArray(f,m),c.copy(l),c.x-=Math.sign(c.x)*x,c.y-=Math.sign(c.y)*x,c.z-=Math.sign(c.z)*x,c.normalize(),f[m+0]=h.x*Math.sign(l.x)+c.x*r,f[m+1]=h.y*Math.sign(l.y)+c.y*r,f[m+2]=h.z*Math.sign(l.z)+c.z*r,u[m+0]=c.x,u[m+1]=c.y,u[m+2]=c.z,Math.floor(m/p)){case 0:_.set(1,0,0),d[S+0]=ii(_,c,"z","y",r,n),d[S+1]=1-ii(_,c,"y","z",r,e);break;case 1:_.set(-1,0,0),d[S+0]=1-ii(_,c,"z","y",r,n),d[S+1]=1-ii(_,c,"y","z",r,e);break;case 2:_.set(0,1,0),d[S+0]=1-ii(_,c,"x","z",r,t),d[S+1]=ii(_,c,"z","x",r,n);break;case 3:_.set(0,-1,0),d[S+0]=1-ii(_,c,"x","z",r,t),d[S+1]=1-ii(_,c,"z","x",r,n);break;case 4:_.set(0,0,1),d[S+0]=1-ii(_,c,"x","y",r,t),d[S+1]=1-ii(_,c,"y","x",r,e);break;case 5:_.set(0,0,-1),d[S+0]=ii(_,c,"x","y",r,t),d[S+1]=1-ii(_,c,"y","x",r,e);break}}static fromJSON(t){return new s(t.width,t.height,t.depth,t.segments,t.radius)}};var Pt=Math.PI,Rt=Pt*2,gn=(s,t,e)=>new D(s,t,e),Ie=(s,t=0,e=1)=>Math.min(e,Math.max(t,s)),Ft=(s,t,e)=>s+(t-s)*e,Ge=(s,t,e)=>(e=Ie((e-s)/(t-s)),e*e*(3-2*e));function Si(s){let t=s>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var En=256,vp={};function le(s,t=4,e=5){let n=s+"_"+t+"_"+e;if(vp[n])return vp[n];let i=new Float32Array(En*En),r=1,o=0;for(let a=0;a<e;a++){let l=Math.min(En,t<<a),c=Si(s*97+a*13+1),h=new Float32Array(l*l).map(()=>c());for(let f=0;f<En;f++)for(let u=0;u<En;u++){let d=u/En*l,p=f/En*l,_=d|0,x=p|0,m=d-_,S=p-x;m=m*m*(3-2*m),S=S*S*(3-2*S);let M=h[x%l*l+_%l],y=h[x%l*l+(_+1)%l],v=h[(x+1)%l*l+_%l],b=h[(x+1)%l*l+(_+1)%l];i[f*En+u]+=r*(M+(y-M)*m+(v-M)*S+(M-y-v+b)*m*S)}o+=r,r*=.5}for(let a=0;a<i.length;a++)i[a]/=o;return vp[n]=i}var ie=(s,t,e)=>{let n=(t%1+1)%1*En,i=(e%1+1)%1*En,r=n|0,o=i|0,a=n-r,l=i-o,c=(r+1)%En,h=(o+1)%En;return Ft(Ft(s[o*En+r],s[o*En+c],a),Ft(s[h*En+r],s[h*En+c],a),l)},Is=(s,t,e)=>{let n=Math.imul(s,374761393)+Math.imul(t,668265263)+Math.imul(e,1274126177)|0;return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};function Ps(s,t,e){let n=Math.floor(s),i=Math.floor(t),r=Math.floor(e),o=s-n,a=t-i,l=e-r;return o=o*o*(3-2*o),a=a*a*(3-2*a),l=l*l*(3-2*l),Ft(Ft(Ft(Is(n,i,r),Is(n+1,i,r),o),Ft(Is(n,i+1,r),Is(n+1,i+1,r),o),a),Ft(Ft(Is(n,i,r+1),Is(n+1,i,r+1),o),Ft(Is(n,i+1,r+1),Is(n+1,i+1,r+1),o),a),l)*2-1}var Ho=(s,t,e)=>Ps(s,t,e)*.6+Ps(s*2.1,t*2.1,e*2.1)*.28+Ps(s*4.3,t*4.3,e*4.3)*.12,is=(s,t)=>{let e=document.createElement("canvas");return e.width=s,e.height=t,e};function ss(s,t,e){let n=new io(s);return t&&(n.colorSpace=fn),n.anisotropy=8,e&&(n.wrapS=n.wrapT=ms),n}var Vo=s=>[s>>16&255,s>>8&255,s&255],Ce=(s,t,e)=>[s[0]+(t[0]-s[0])*e,s[1]+(t[1]-s[1])*e,s[2]+(t[2]-s[2])*e];function Gn(s,t){let e=is(s,s),n=is(s,s),i=is(s,s),r=e.getContext("2d"),o=n.getContext("2d"),a=i.getContext("2d"),l=r.createImageData(s,s),c=o.createImageData(s,s),h=a.createImageData(s,s);for(let f=0,u=0;f<s;f++)for(let d=0;d<s;d++,u+=4){let[p,_,x,m]=t(d/s,f/s);l.data[u]=p[0],l.data[u+1]=p[1],l.data[u+2]=p[2],c.data[u]=c.data[u+1]=c.data[u+2]=_*255,h.data[u]=255,h.data[u+1]=x*255,h.data[u+2]=m*255,l.data[u+3]=c.data[u+3]=h.data[u+3]=255}return r.putImageData(l,0,0),o.putImageData(c,0,0),a.putImageData(h,0,0),{map:ss(e,1,1),bump:ss(n,0,1),orm:ss(i,0,1)}}var Yn=(s,t={})=>new ws({map:s.map,bumpMap:s.bump,bumpScale:2,...s.orm?{roughnessMap:s.orm,metalnessMap:s.orm,roughness:1,metalness:1}:{},...t}),bi=(s=11052186,t={})=>{let e=le(3,4,6),n=le(8,128,1),i=le(11,128,1),r=le(12,64,1),o=Vo(s);return Yn(Gn(512,(a,l)=>{let c=ie(e,a,l),h=ie(n,a,l),f=ie(i,a,l),u=Ce(o.map(p=>p*.72),o.map(p=>Math.min(255,p*1.14)),Ge(.3,.7,c));u=Ce(u,[70,68,66],Ge(.72,1,h)*.38),u=Ce(u,[222,214,200],Ge(.7,1,f)*.28),u=Ce(u,[120,112,100],Ge(.7,.95,ie(r,a,l))*.3);let d=ie(e,a*2+.3,l+.6);return u=Ce(u,[92,88,70],Ge(.56,.74,d)*.45),[u,Ie(c*.6+h*.16+f*.14),.88,0]}),{...t,bumpScale:(t.bumpScale||3)*.55})},Vi=(s=.5,t={},e=7162406)=>{let n=le(21,4,6),i=le(5,16,4),r=Vo(e);return Yn(Gn(512,(o,a)=>{let l=ie(n,o,a),c=ie(i,o,a),h=Ge(.62-s*.3,.74-s*.2,l*.7+c*.3),f=Ce(r.map(u=>u*.7),r.map(u=>Math.min(255,u*1.35)),c);return f=Ce(f,Ce([52,82,70],[116,146,126],Ge(.35,.7,c)),h),[f,Ie(c*.5+h*.35),Ft(.34,.8,h)+c*.08,Ft(1,.25,h)]}),{bumpScale:2,...t})},vr=(s={},t=15775294,e=.25)=>{let n=le(31,4,5),i=le(9,32,3),r=Vo(t);return Yn(Gn(256,(o,a)=>{let l=ie(n,o,a),c=ie(i,o,a),h=Ge(.62,.8,l)*e;return[Ce(Ce(r.map(f=>f*.82),r,c),[96,62,28],h),Ie(l*.4+c*.6),.22+c*.16+h*.3,1]}),{bumpScale:.8,...s})},Ls=(s=7029542,t=3809811,e={},n)=>{let i=le(14,4,6),r=le(17,8,5),o=Vo(s),a=Vo(t);return Yn(Gn(512,(l,c)=>{n&&([l,c]=[c,l]);let h=ie(i,l,c)*.5,f=ie(r,l*1,c*8+h),u=ie(r,l*2,c*24),d=Ie(f*.65+u*.45);return[Ce(a,o,Ge(.3,.72,d)),d,.62+u*.2,0]}),{bumpScale:2.5,...e})},gc=(s={},t=3354927,e=.55)=>{let n=le(41,4,6),i=le(42,32,3),r=Vo(t);return Yn(Gn(512,(o,a)=>{let l=ie(n,o,a),c=ie(i,o,a),h=Ge(.55,.75,l);return[Ce(r.map(f=>f*(.8+c*.5)),[104,60,34],h*e),Ie(l*.5+c*.5),.42+h*.3+c*.1,.85-h*.5]}),{bumpScale:1.6,...s})},Rn=class{constructor(t,e,n="#888",i=128){this.w=t,this.h=e,this.C=is(t,e),this.H=is(t,e),this.c=this.C.getContext("2d",{willReadFrequently:!0}),this.b=this.H.getContext("2d",{willReadFrequently:!0}),this.c.fillStyle=n,this.c.fillRect(0,0,t,e),this.b.fillStyle=`rgb(${i},${i},${i})`,this.b.fillRect(0,0,t,e)}both(t,e,n){this.c.fillStyle=this.c.strokeStyle=e;let i=`rgb(${n},${n},${n})`;this.b.fillStyle=this.b.strokeStyle=i,t(this.c),t(this.b)}noise(t){let{w:e,h:n}=this,i=this.c.getImageData(0,0,e,n),r=this.b.getImageData(0,0,e,n),o=i.data,a=r.data;for(let l=0,c=0;l<n;l++)for(let h=0;h<e;h++,c+=4){let f=t(h/e,l/n,o[c],o[c+1],o[c+2],a[c]);o[c]=f[0],o[c+1]=f[1],o[c+2]=f[2],a[c]=a[c+1]=a[c+2]=f[3]}return this.c.putImageData(i,0,0),this.b.putImageData(r,0,0),this}mat(t={}){return new ws({map:ss(this.C,1,1),bumpMap:ss(this.H,0,1),bumpScale:4,roughness:.8,metalness:0,...t})}};var si='GungSeo,"Noto Serif KR","Noto Serif CJK KR",Batang,serif',Ve=s=>{let t=s.map(e=>{let n=e.index?e.toNonIndexed():e;for(let i in n.attributes)["position","normal","uv"].includes(i)||n.deleteAttribute(i);return n});return Hg(t)},Z=(s,t,e=0,n=0,i=0)=>{let r=new We(s,t);return r.position.set(e,n,i),r.castShadow=r.receiveShadow=!0,r},ce=(...s)=>{let t=new fi;return s.flat().forEach(e=>e&&t.add(e)),t};function ve(s,t=.5){let e=s.index?s.toNonIndexed():s,n=e.attributes.position,i=new Float32Array(n.count*2),r=gn(0,0,0),o=gn(0,0,0),a=gn(0,0,0);for(let l=0;l<n.count;l+=3){r.fromBufferAttribute(n,l),o.fromBufferAttribute(n,l+1).sub(r),a.fromBufferAttribute(n,l+2).sub(r),o.cross(a);let c=Math.abs(o.x),h=Math.abs(o.y),f=Math.abs(o.z);for(let u=0;u<3;u++){let d=n.getX(l+u),p=n.getY(l+u),_=n.getZ(l+u),[x,m]=c>h&&c>f?[_,p]:h>f?[d,_]:[d,p];i[(l+u)*2]=x*t,i[(l+u)*2+1]=m*t}}return e.setAttribute("uv",new Se(i,2)),e}var Mr=(s,t=120)=>new Ms(s.map(e=>gn(e[0],e[1],0)),!1,"centripetal").getSpacedPoints(t).map(e=>new et(Math.max(0,e.x),e.y)),en=(s,t=128,e=120,n)=>{let i=new or(n?s.map(r=>new et(...r)):Mr(s,e),t);return i.rotateY(Pt),i},Tt=(s,t,e,n=.02,i=2)=>new id(s,t,e,i,Math.min(n,s/2.01,t/2.01,e/2.01)),te=(s,t=0,e=0,n=0,i=0,r=0,o=0)=>(r&&s.rotateX(r),o&&s.rotateZ(o),i&&s.rotateY(i),s.translate(t,e,n));function he(s,t,e,n){let i=[],r=[],o=[];for(let l=0;l<=t;l++)for(let c=0;c<=s;c++)i.push(...e(c/s,l/t)),r.push(...n?n(c/s,l/t):[c/s,l/t]);for(let l=0;l<t;l++)for(let c=0;c<s;c++){let h=l*(s+1)+c,f=h+1,u=h+s+1,d=u+1;o.push(h,f,d,h,d,u)}let a=new $t;return a.setAttribute("position",new At(i,3)),a.setAttribute("uv",new At(r,2)),a.setIndex(o),a.computeVertexNormals(),a}function Ne(s,t,e=60,n=10,i=!1,r=1){let o=new Ms(s.map(h=>h.isVector3?h:gn(...h)),i),a=o.computeFrenetFrames(e,i),l=typeof t=="function"?t:()=>t,c=o.getSpacedPoints(e);return he(n,e,(h,f)=>{let u=Math.round(f*e),d=h*Rt,p=l(f),_=c[u],x=a.normals[u],m=a.binormals[u],S=Math.cos(d)*p,M=Math.sin(d)*p;return[_.x+x.x*S+m.x*M,_.y+x.y*S+m.y*M,_.z+x.z*S+m.z*M]},(h,f)=>[h,f*r])}var Wo=(s,t,e,n,i,r,o=h=>Math.sin(Pt*Math.pow(h,.62))**.8,a=.05,l=8,c=10)=>he(l,c,(h,f)=>{let u=(h-.5)*2,d=Ft(t,e,f),p=s(d)+r*f*f+a*(1-u*u)*(1-f*.5)+.006,_=n+u*i*o(f);return[Math.sin(_)*p,d,Math.cos(_)*p]},(h,f)=>[h*i*1.4,f*.4]),ee=(s,t,e)=>{let n=Math.max(e-Math.abs(s-t),0)/e;return Math.min(s,t)-n*n*e*.25},xn=(s,t,e,n,i,r,o)=>Math.hypot(s-n,t-i,e-r)-o,Ue=(s,t,e,n,i,r,o,a,l)=>{let c=(s-n)/o,h=(t-i)/a,f=(e-r)/l,u=Math.hypot(c,h,f),d=Math.hypot(c/o,h/a,f/l);return d<1e-6?-Math.min(o,a,l):u*(u-1)/d},Re=(s,t,e,n,i,r,o=r)=>{let a=i[0]-n[0],l=i[1]-n[1],c=i[2]-n[2],h=Ie(((s-n[0])*a+(t-n[1])*l+(e-n[2])*c)/(a*a+l*l+c*c));return Math.hypot(s-n[0]-a*h,t-n[1]-l*h,e-n[2]-c*h)-Ft(r,o,h)};function _n(s,t,e,n=60,i=.5){let r=e.map((v,b)=>v-t[b]),o=Math.max(...r)/n,a=r.map(v=>Math.ceil(v/o)+1),[l,c,h]=a,f=new Float32Array(l*c*h),u=(v,b,g)=>v+l*(b+c*g);for(let v=0;v<h;v++)for(let b=0;b<c;b++)for(let g=0;g<l;g++)f[u(g,b,v)]=s(t[0]+g*o,t[1]+b*o,t[2]+v*o);let d=new Int32Array(l*c*h).fill(-1),p=[],_=[],x=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];for(let v=0;v<h-1;v++)for(let b=0;b<c-1;b++)for(let g=0;g<l-1;g++){let w=[],R=0;for(let N=0;N<8;N++)w[N]=f[u(g+(N&1),b+(N>>1&1),v+(N>>2))],w[N]<0&&(R|=1<<N);if(!R||R===255)continue;let A=0,T=0,P=0,I=0;for(let[N,F]of x)if(w[N]<0!=w[F]<0){let G=w[N]/(w[N]-w[F]);A+=Ft(N&1,F&1,G),T+=Ft(N>>1&1,F>>1&1,G),P+=Ft(N>>2,F>>2,G),I++}d[u(g,b,v)]=p.length/3,p.push(t[0]+(g+A/I)*o,t[1]+(b+T/I)*o,t[2]+(v+P/I)*o)}let m=(v,b,g,w,R)=>{v<0||b<0||g<0||w<0||(R?_.push(v,b,g,v,g,w):_.push(v,g,b,v,w,g))};for(let v=1;v<h-1;v++)for(let b=1;b<c-1;b++)for(let g=1;g<l-1;g++){let w=f[u(g,b,v)]<0;w!==f[u(g+1,b,v)]<0&&m(d[u(g,b-1,v-1)],d[u(g,b,v-1)],d[u(g,b,v)],d[u(g,b-1,v)],w),w!==f[u(g,b+1,v)]<0&&m(d[u(g-1,b,v-1)],d[u(g-1,b,v)],d[u(g,b,v)],d[u(g,b,v-1)],w),w!==f[u(g,b,v+1)]<0&&m(d[u(g-1,b-1,v)],d[u(g,b-1,v)],d[u(g,b,v)],d[u(g-1,b,v)],w)}let S=new $t;S.setAttribute("position",new At(p,3)),S.setIndex(_);let M=new Float32Array(p.length),y=o*.6;for(let v=0;v<p.length;v+=3){let[b,g,w]=[p[v],p[v+1],p[v+2]],R=s(b+y,g,w)-s(b-y,g,w),A=s(b,g+y,w)-s(b,g-y,w),T=s(b,g,w+y)-s(b,g,w-y),P=Math.hypot(R,A,T)||1;M[v]=R/P,M[v+1]=A/P,M[v+2]=T/P}return S.setAttribute("normal",new Se(M,3)),ve(S,i)}function rs(s,t,e){let n=new nr(s,t,e.length),i=new we;return e.forEach((r,o)=>{i.position.set(r[0],r[1],r[2]),i.rotation.set(r[3]||0,r[4]||0,r[5]||0,"YXZ"),i.scale.setScalar(r[6]||1),i.updateMatrix(),n.setMatrixAt(o,i.matrix)}),n.castShadow=n.receiveShadow=!0,n}var os=s=>new nt.MeshPhysicalMaterial(s),mb=(s,t,e,n)=>Z(new nt.TorusGeometry(s,e,12,96).rotateX(Pt/2),n,0,t,0),gb=()=>os({color:10254908,metalness:1,roughness:.35}),xb=()=>os({color:1053983,roughness:.55,metalness:.2}),Xg=(s,t=1)=>{let e=le(s,4,6),n=le(s+1,32,3);return(i,r,o,a,l,c)=>{let h=ie(e,i*2,r),f=ie(n,i*4,r*2),u=.72+h*.4+f*.16,d=Ge(.55,.72,h)*.45*t;return[...Ce([o*u,a*u,l*u],[46,36,30],d),Ie((c+(f-.5)*34+(h-.5)*24)/255)*255]}},qg=(s,t,e,n,i=160)=>ce(Z(en(s,i,160),e),Z(en(t,96,60),n));function Yg(){let s=new Rn(2048,1024,"#a9744a",150),t=Si(4),e=2048,n=(f,u,d,p,_=5)=>s.both(x=>{x.lineWidth=_,x.lineCap="round",x.beginPath(),x.moveTo(f,u),x.lineTo(f+Math.cos(p)*d,u+Math.sin(p)*d),x.stroke()},"rgba(66,40,24,.8)",38);for(let f=0;f<5;f++)for(let u=0;u<e;u+=16)n(u+t()*3,26+f*27+t()*3,15,1.15,6);for(let f=0;f<13;f++){let u=184+f*44;for(let d=0;d<e;d+=19)n(d+t()*3,u+(f%2?36:0)+t()*3,38,f%2?-.95:.95,4.5)}for(let f=0;f<4;f++)for(let u=0;u<e;u+=46)n(u+t()*8,775+f*34,24,.6,4);s.noise(Xg(51));let i=s.mat({bumpScale:7,roughness:.93}),r=os({color:7030060,roughness:.95}),l=qg([[.015,0],[.2,.13],[.46,.5],[.72,1.08],[.88,1.7],[.95,2.2],[.985,2.5]],[[.985,2.5],[.95,2.53],[.905,2.49],[.86,2.1],[.78,1.6],[.6,1],[.3,.5],[.01,.3]],i,r);l.position.y=.06;let c=gb(),h=ce(l,mb(.5,.5,.022,c));for(let f=0;f<3;f++){let u=f*Rt/3+.5;h.add(Z(Ne([[Math.sin(u)*.5,.5,Math.cos(u)*.5],[Math.sin(u)*.56,.25,Math.cos(u)*.56],[Math.sin(u)*.66,0,Math.cos(u)*.66]],.02,20,8),c))}return{g:h,pins:[[.16,1.55,.87],[0,.28,.32],[-.55,2.35,.82]],pitch:.3}}function Zg(){let s=new Rn(2048,1024,"#8a5136",150),t=o=>{for(let a=0;a<5;a++)s.both(l=>{l.lineWidth=4,l.beginPath();for(let c=0;c<=2048;c+=16)l.lineTo(c,o+a*11+Math.sin(c*.02+a)*1.2);l.stroke()},"rgba(48,26,18,.85)",40)};[170,330,470,610].forEach(t),s.noise(Xg(61,.8));let e=s.mat({bumpScale:6,roughness:.8,clearcoat:.12,clearcoatRoughness:.6}),r=qg([[.4,0],[.44,.03],[.72,.42],[.86,.82],[.78,1.2],[.55,1.52],[.46,1.72],[.5,2.05],[.62,2.42]],[[.62,2.42],[.6,2.445],[.56,2.41],[.45,2.05],[.41,1.7],[.3,1.55],[.01,1.5]],e,os({color:4860444,roughness:.95}));r.add(Z(new nt.CircleGeometry(.41,48).rotateX(Pt/2),e));for(let o of[-1,1]){let a=he(24,10,(f,u)=>{let d=f*Pt,p=(u-.5)*.3*(1+.25*Math.cos(2*d));return[o*(.81+Math.sin(d)*.185),.84+Math.cos(d)*.2,-o*p]}),l=he(24,10,(f,u)=>{let d=f*Pt,p=(u-.5)*.3*(1+.25*Math.cos(2*d));return[o*(.81+Math.sin(d)*.135),.84+Math.cos(d)*.15,o*p]}),c=[-1,1].map(f=>he(24,1,(u,d)=>{let p=u*Pt,_=f*.15*(1+.25*Math.cos(2*p)),x=Ft(.185,.135,d),m=Ft(.2,.15,d);return[o*(.81+Math.sin(p)*x),.84+Math.cos(p)*m,_]})),h=e.clone();h.side=nt.DoubleSide,r.add(Z(Ve([a,l,...c]),h))}return{g:r,pins:[[0,2.36,.58],[.98,.84,.05],[-.25,1.36,.62]],pitch:.28}}function Jg(s,t,e,n,i,r=160){let o=l=>he(24,r,(c,h)=>{let f=(c-.5)*2,u=Math.max(.002,t(h)),d=f*u,p=e(h),_=Math.max(n*(1-Math.abs(f)**1.3)*Math.min(1,u*6),Math.abs(d)<p?Math.sqrt(p*p-d*d):0);return[d*l,h*s,_*l]},(c,h)=>[c*a*1.6+.1,h*3]),a=.4;return Z(Ve([o(1),o(-1)]),i)}var $g=s=>{let t=new nt.CatmullRomCurve3(s.map(e=>gn(e[0],e[1],0)),!1,"centripetal").getPoints(400);return e=>{let n=1;for(;n<t.length-1&&t[n].x<e;)n++;let i=t[n-1],r=t[n];return Ft(i.y,r.y,Ie((e-i.x)/(r.x-i.x||1)))}};function Kg(s,t,e=1){let n=ce(),i=en([[0,-.02],[.11,0],[.1,.1],[.075,.3],[.095,.52],[.12,.62]],40,40);i.scale(1.25,1,.62),n.add(Z(i,s));let r=Tt(.62,.1,.2,.045,4),o=Tt(.52,.09,.19,.04,4);n.add(Z(ve(r,.8),s,0,-.04,0),Z(ve(o,.8),s,0,.64,0));for(let a=0;a<5;a++){let l=new nt.TorusGeometry(.088-Math.sin(a/4*Pt)*.012,.009,8,40).rotateX(Pt/2);l.scale(1.27,1,.66),n.add(Z(l,s,0,.14+a*.085,0))}return n.add(Z(ve(_n((a,l,c)=>Ue(a,l,c,0,0,0,.2,.1,.12),[-.25,-.15,-.16],[.25,.15,.16],30),.8),s,0,-.16,0)),n.position.y=t,n.scale.setScalar(e),n}var jg=(s=.9)=>ce(Z(Tt(s,.12,.5,.03),xb(),0,.06,0));function Qg(){let s=Vi(.4),t=Vi(.3,{},8016424),e=$g([[0,.1],[.03,.12],[.1,.25],[.2,.35],[.3,.33],[.42,.22],[.5,.215],[.545,.29],[.6,.215],[.75,.175],[.9,.11],[.97,.05],[1,0]]),i=Jg(2,e,o=>.072*(1-o*.6),.05,s);return i.position.y=1.03,{g:ce(jg(),Kg(t,.34),i),pins:[[.33,1.47,0],[0,2.05,.05],[0,.62,.1]],n:[[.5,0,.8],[0,0,1],[0,0,1]],pitch:.02,yaw:.35}}function tx(){let s=Vi(.32,{},7622956),t=Vi(.25,{},8016424),e=$g([[0,.07],[.02,.1],[.05,.165],[.2,.17],[.3,.165],[.335,.115],[.37,.115],[.4,.16],[.55,.15],[.8,.115],[.93,.07],[1,0]]),n=_=>.062*(1-_*.55),i=Jg(2,e,n,.042,s);i.position.y=1.03;let r=ce(Kg(t,.34),i);r.position.x=-.42;let o=bi(9276032,{bumpScale:1.5}),a=.3,l=2.3,c=.16,h=new Rn(256,1024,"#8a867a",160);{let _=h.c;_.fillStyle="#4d463b",_.beginPath();for(let S of[1,-1])for(let M=0;M<=200;M++){let y=(S>0?M:200-M)/200;_.lineTo(128+S*e(y)/a*128,1024*(1-(y*1.9+.22)/l))}_.fill(),_.strokeStyle="#2f2a23",_.lineWidth=9,_.beginPath(),_.moveTo(128,1024*(1-.02)),_.lineTo(128,1024*(1-2/l)),_.stroke();let x=le(3,4,6),m=le(8,128,1);h.noise((S,M,y,v,b)=>{let g=.78+ie(x,S*.6,M*1.6)*.34+ie(m,S,M*3)*.12;return[y*g,v*g,b*g,120+ie(x,S,M*3)*60]})}let f=h.mat({roughness:.8,bumpScale:1.5}),u=he(60,160,(_,x)=>{let m=(_-.5)*2*a,S=x*l,M=(S-.22)/1.9,y=c;if(M>0&&M<1){let v=e(M);Math.abs(m)<v&&(y-=.055*(1-(Math.abs(m)/v)**2)+.02),Math.abs(m)<n(M)&&(y-=.03)}return M<=0&&Math.abs(m)<.06&&(y-=.05),[m,S,y]},(_,x)=>[_,x]),d=ve(Tt(a*2,l,c*1,.02).translate(0,l/2,c/2-.003),.5),p=ce(Z(u,f),Z(d,o));return p.position.set(.55,.12,-.05),p.rotation.set(-.06,-.12,0),{g:ce(jg(1.9),r,p),pins:[[-.28,2.35,.03],[-.34,1.72,.04],[.58,1.35,.14]],n:[[0,0,1],[0,0,1],[0,0,1]],pitch:.04}}function ex(){let s=bi(10130564,{bumpScale:1.6}),t=(a,l,c,h,f=.07,u=70)=>Z(_n((p,_,x)=>{let m=Math.min(a,l,c)*.5,S=Math.abs(p)*(1+.1*Ps(x*1.3,h,1))-a+m,M=Math.abs(_)-l+m,y=Math.abs(x)*(1+.12*Ps(p*1.2,h,4))-c+m;return Math.hypot(Math.max(S,0),Math.max(M,0),Math.max(y,0))+Math.min(0,Math.max(S,M,y))-m+Ho(p*1.5+h,_*1.6,x*1.5)*f*1.3+Ps(p*5+h,_*5,x*5)*.012},[-a*1.15-.1,-l*1.15-.1,-c*1.15-.1],[a*1.15+.1,l*1.15+.1,c*1.15+.1],u,.45),s),e=t(2.05,.24,1.45,3,.15,96);e.position.set(0,1.72,0),e.rotation.set(.02,.1,.035);let n=t(.17,.82,1,11),i=t(.18,.8,1.02,27);n.position.set(-.78,.76,0),i.position.set(.76,.76,.03),n.rotation.z=-.05,i.rotation.z=-.07;let r=ce(e,n,i);[[-1.5,.75,.16],[1.35,.95,.13],[.25,1.45,.1],[-.5,-1.3,.13],[1.6,-.6,.1]].forEach(([a,l,c],h)=>{let f=t(c*1.3,c*.8,c,h*7,.03,24);f.position.set(a,c*.6,l),f.rotation.y=h,r.add(f)});let o=Z(new nt.CylinderGeometry(2.25,2.35,.08,72),Yn(Gn(256,(a,l)=>{let c=ie(le(71,8,5),a,l),h=ie(le(72,64,2),a,l);return[Ce([52,46,30],[92,88,52],c*.7+h*.4),h,.95,0]}),{bumpScale:5}),0,0,0);return r.add(o),{g:r,pins:[[.5,1.92,1.2],[.8,.8,.98],[-1.75,1.7,.9]],pitch:.12,yaw:-.35}}function nx(){let s="惟昔始祖鄒牟王之創基也出自北夫餘天帝之子母河伯女郎剖卵降世生而有聖德",n=new Rn(4096,2048,"#7d7a70",190),i=Si(9),r=0;for(let d of[n.c,n.b])d.textAlign="center",d.textBaseline="middle",d.font=`600 62px ${si}`;for(let d=0;d<4;d++)for(let p=0;p<11;p++){let _=d*1024+1024-90-p*82;for(let x=0;x<24;x++){let m=120+x*78;if(i()<.1){r++;continue}let S=s[r++%s.length];n.both(M=>{M.globalAlpha=.55+i()*.4,M.fillText(S,_+(i()-.5)*4,m),M.globalAlpha=1},"rgb(38,36,32)",30)}n.both(x=>{x.globalAlpha=.4,x.fillRect(_-42,80,3,1880),x.globalAlpha=1},"rgb(50,48,42)",110)}let o=le(3,4,6),a=le(8,64,2);n.noise((d,p,_,x,m,S)=>{let M=ie(o,d*4,p*2),y=ie(a,d*8,p*4),v=.62+M*.62+(y-.5)*.3,b=Ge(.55,.75,ie(o,d*3+.4,p));return[...Ce([_*v,x*v,m*v],[112,104,76],b*.35),Ie((S+(M-.5)*60+(y-.5)*40)/255)*255]});let l=n.mat({bumpScale:5,roughness:.9}),c=d=>1-.1*Math.sin(d*Pt*.9)+.04*d,h=he(192,120,(d,p)=>{let _=Math.floor(d*4-1e-6),x=(d*4-_-.5)*2,m=-Pt/2*_,S=[.62,.5,.66,.5][_<0?0:_],M=[.5,.62,.5,.66][_<0?0:_],y=[.62,.5,.62,.5],v=x*(_%2?.5:.62),b=_%2?.62:.5,g=Math.cos(-m),w=Math.sin(-m),R=c(p)*(1-.06*p),A=(g*v+w*b)*R,T=(-w*v+g*b)*R,P=p*3.3,I=Math.abs(x)>.9?1-(Math.abs(x)-.9)*.45:1;A*=I,T*=I;let N=Ho(A*1.7,P*1.3,T*1.7)*.07,F=Ge(.93,1,p);return P+=(Ho(A*2,5,T*2)*.06+.05*A)*F,[A*(1+N)-F*A*.12,P,T*(1+N)-F*T*.12]},(d,p)=>[d,p]),f=Z(_n((d,p,_)=>Ue(d,p,_,0,-.02,0,.6,.2,.5)+Ho(d*2,p*2,_*2)*.1,[-.75,-.3,-.65],[.75,.35,.65],50),bi(7762794),0,3.27,0),u=Z(_n((d,p,_)=>Math.max(Math.abs(d)-1,Math.abs(p)-.1,Math.abs(_)-.85)+Ho(d*1.5,p*3,_*1.5)*.06,[-1.2,-.25,-1.05],[1.2,.25,1.05],70),bi(8617586),0,.06,0);return{g:ce(Z(h,l),f,u),pins:[[.3,2.75,.55],[-.35,1.9,.55],[.25,.95,.55]],pitch:.02,yaw:.45}}var Wg=(()=>{let s;return()=>s||(s=_n((t,e,n)=>{let i=Ue(t,e,n,0,.05,0,.062,.065,.05),r=[[0,.05,0],[.035,-.01,0],[.035,-.065,0],[-.005,-.105,0]],o=[.05,.045,.034,.014];for(let a=0;a<3;a++)i=ee(i,Re(t,e,n,r[a],r[a+1],o[a],o[a+1]),.02);return Math.max(i,-(Math.hypot(t+.005,e-.06)-.012))},[-.09,-.15,-.08],[.1,.14,.08],34,2))})();function ix(){let s=vr({side:nt.DoubleSide,bumpScale:.35},16762958,.08),t=os({color:3116906,roughness:.16,clearcoat:1,clearcoatRoughness:.1,transmission:0,sheen:.4,sheenColor:new nt.Color(10479300)}),e=ce(),n=1,i=m=>{let S=m.attributes.position;for(let M=0;M<S.count;M++){let y=S.getX(M)/n,v=n+S.getZ(M)+0+S.getY(M)*.07;S.setXYZ(M,Math.sin(y)*v,S.getY(M),Math.cos(y)*v)}return m.computeVertexNormals(),m},r=(m,S,M,y,v)=>{let b=Math.hypot(M-m,y-S),g=new nt.BoxGeometry(b+v*.96,v,.014,Math.ceil(b*16)+1,1,1);return g.rotateZ(Math.atan2(y-S,M-m)),g.translate((m+M)/2,(S+y)/2,.012)},o=(m,S)=>{let M=new nt.Shape;return M.moveTo(-.05,-.02),M.quadraticCurveTo(-.085,.06,0,.14),M.quadraticCurveTo(.085,.06,.05,-.02),new nt.ExtrudeGeometry(M,{depth:.014,bevelEnabled:!1,curveSegments:10}).translate(m,S,.005)},a=[],l=[],c=[],h=(m,S,M=.05)=>{let y=m/n,v=n+S*.07+M;return[Math.sin(y)*v,S,Math.cos(y)*v,Math.sin(m*77+S*31)*.25,y+Math.sin(S*50+m*9)*.35,0]},f=he(160,6,(m,S)=>{let M=(m-.5)*Rt,y=S*.24,v=n+y*.07+.006;return[Math.sin(M)*v,y,Math.cos(M)*v]},(m,S)=>[m*12,S*.5]);e.add(Z(f,s));for(let m of[-1.02,0,1.02]){c.push(r(m,.12,m,1.72,.1),o(m,1.76));for(let S=0;S<3;S++){let M=.5+S*.4,y=.27;c.push(r(m-y,M,m+y,M,.075));for(let v of[-1,1])c.push(r(m+v*y,M,m+v*y,M+.27,.075)),S===2?c.push(o(m+v*y,M+.3)):c.push(o(m+v*y,M+.24)),a.push(h(m+v*y,M+.12),h(m+v*y*.5,M)),l.push(h(m+v*y,M-0,.055));l.push(h(m,M+.2,.055)),a.push(h(m,M+.36),h(m,M+.02))}a.push(h(m,1.62)),l.push(h(m,.34,.055))}for(let m of[-1,1]){let S=m*2.32,M=[[0,.12,.04,.55],[.04,.55,.02,1],[.02,1,.12,1.65],[.04,.55,.3,.82],[.3,.82,.36,1.2],[.02,1,-.26,1.24],[-.26,1.24,-.3,1.55]];for(let y of M)c.push(r(S+m*y[0],y[1],S+m*y[2],y[3],.08)),a.push(h(S+m*(y[0]+y[2])/2,(y[1]+y[3])/2));c.push(o(S+m*.12,1.69),o(S+m*.36,1.24),o(S-m*.3,1.59)),l.push(h(S+m*.04,.55,.055),h(S+m*.02,1,.055))}e.add(Z(i(ve(Ve(c),4)),s));for(let m=0;m<34;m++){let S=m/34*Rt;a.push(h(S>Pt?S-Rt:S,.17,.045))}let u=new nt.CylinderGeometry(.036,.036,.006,20).rotateX(Pt/2).translate(0,-.03,0),d=vr({bumpScale:.4},16764762,.05);e.add(rs(u,d,a),rs(Wg(),t,l.map(m=>[...m.slice(0,3),0,m[4],0,.62])));let p=[];for(let m=0;m<120;m++){let S=m/120*Rt;p.push([Math.sin(S)*1.012,.03,Math.cos(S)*1.012],[Math.sin(S)*1.025,.212,Math.cos(S)*1.025])}e.add(rs(new nt.SphereGeometry(.0095,8,6),d,p));for(let m of[-1,1]){let S=Math.sin(m*.82)*1.03,M=Math.cos(m*.82)*1.03,y=[];for(let b=0;b<17;b++)y.push([S+m*b*.004,-.02-b*.062,M,Math.sin(b*2)*.3,m*.82+(b%2?.9:-.3),0,.82]);e.add(rs(u,d,y)),e.add(Z(Ne([[S,.03,M],[S+m*.03,-.55,M],[S+m*.065,-1.05,M]],.006,12,6),d));let v=Z(Wg(),t,S+m*.07,-1.15,M);v.rotation.y=m*.82,v.scale.setScalar(.95),e.add(v)}let _=Z(en([[.62,-1.32],[.66,-1.28],[.6,-1],[.72,-.55],[.9,-.1],[.955,.05],[.95,.2],[.86,.55],[.6,.85],[0,.97]],80,80),os({color:1120816,roughness:.95,sheen:1,sheenColor:new nt.Color(3229294),sheenRoughness:.5}));e.add(_);let x=ce(e);return e.position.y=1.32,{g:x,pins:[[0,2.95,1.14],[-.98,2.75,-.62],[.27,1.9,1.08]],n:[[0,0,1],[-1,0,-.5],[0,0,1]],pitch:.08}}function sx(){let s=vr({bumpScale:1.4},14262332,.5),t=ce(),e=Si(12),n=[],i=[];for(let y=0;y<40;y++){let v=y/40*Rt*1;i.push(gn(Math.sin(v)*(.86+.09*Math.sin(v*5)),.17+.09*Math.sin(v*5+1),Math.cos(v)*(.86+.09*Math.sin(v*5))))}let r=vr({bumpScale:1},13867576,.5);{let y=Gn(256,(v,b)=>{let g=b*16,w=v*8+Math.floor(g)%2*.5,R=w%1-.5,A=g%1,T=Ie(1-Math.hypot(R*1.6,A));return[Ce([110,72,28],[232,176,76],Ge(0,.5,T)),T,.3,1]});r.map=y.map,r.bumpMap=y.bump,r.roughnessMap=r.metalnessMap=y.orm,r.bumpScale=6}n.push(),t.add(Z(Ne(i,.1,260,12,!0,14),r));for(let y=0;y<10;y++){let v=y/10*Rt+.3,b=.64,g=[];for(let w=0;w<=14;w++){let R=w/14,A=R*4.4,T=.2*(1-R*.75);g.push([Math.sin(v)*(b+Math.cos(A)*T),.16+Math.sin(A)*T*.7+.03,Math.cos(v)*(b+Math.cos(A)*T)+Math.sin(A)*.02])}n.push(Ne(g,w=>.042*(1-w*.7),28,8))}for(let y=0;y<4;y++){let v=y*Rt/4+.7;n.push(Ne([[Math.sin(v)*.7,.3,Math.cos(v)*.7],[Math.sin(v+.2)*.98,.34,Math.cos(v+.2)*.98],[Math.sin(v+.1)*1.08,.06,Math.cos(v+.1)*1.08]],b=>.07-b*.03,20,8));for(let b=-1;b<3;b++)n.push(Ne([[Math.sin(v+.1)*1.04,.07,Math.cos(v+.1)*1.04],[Math.sin(v+.1+b*.07)*1.16,.07,Math.cos(v+.1+b*.07)*1.16],[Math.sin(v+.1+b*.08)*1.2,.01,Math.cos(v+.1+b*.08)*1.2]],g=>.026*(1-g*.7),8,6))}t.add(Z(Ne([[.55,.22,-.55],[.3,.34,-.42],[-.12,.42,-.12],[-.1,.62,.08],[.02,.78,.05],[0,.95,0]],y=>.12-y*.035,60,14,!1,4),r)),n.push(_n((y,v,b)=>{let g=Ue(y,v,b,0,.02,0,.15,.17,.19);g=ee(g,Re(y,v,b,[0,.1,.08],[0,.24,.13],.085,.05),.06),g=ee(g,Re(y,v,b,[0,.02,.14],[0,.1,.26],.06,.035),.05),g=Math.max(g,-Re(y,v,b,[0,.3,.28],[0,.12,.1],.07,.02));for(let w of[-1,1])g=ee(g,xn(y,v,b,w*.095,.09,.1,.045),.02),g=ee(g,Re(y,v,b,[w*.08,.04,-.1],[w*.15,.2,-.24],.035,.012),.03);return g},[-.28,-.22,-.34],[.28,.36,.36],56).translate(0,.98,0)),n.push(Ne([[0,1,0],[0,1.4,0]],.06,8,12));let o=[[.06,1.34],[.3,1.4],[.66,1.58],[.9,1.88],[.98,2.2],[.985,2.36]],a=Mr(o,200),l=y=>{let v=1;for(;v<a.length-1&&a[v].y<y;)v++;return Ft(a[v-1].x,a[v].x,Ie((y-a[v-1].y)/(a[v].y-a[v-1].y||1)))},c=y=>Math.min(1,.55+y*1.2)*Math.pow(Math.max(0,1-Math.pow(y,5)),.5);for(let y=0;y<3;y++)for(let v=0;v<8;v++){let b=(v+y%2*.5)/8*Rt,g=1.42+y*.2,w=g+.42+y*.02;n.push(Wo(l,g,Math.min(w,2.3),b,.37,.13,c,.05,12,14)),n.push(Wo(R=>l(R)+.045,g+.04,Math.min(w,2.3)-.08,b,.035,.11,c,.02,4,8))}for(let y=0;y<16;y++){let v=(y+.5)/16*Rt,b=1.75+y%2*.3,g=l(b)+.13;n.push(new nt.SphereGeometry(1,12,8).scale(.055,.035,.03).rotateY(v).translate(Math.sin(v)*g,b,Math.cos(v)*g)),n.push(Ne([[Math.sin(v-.05)*g,b,Math.cos(v-.05)*g],[Math.sin(v-.1)*(g+.01),b+.06,Math.cos(v-.1)*(g+.01)]],.014,6,6))}t.add(Z(en(o,96,60),s));let h=Gn(256,(y,v)=>{let b=y*4%1,g=v,w=Math.sin(b*Rt)*.25+.5,R=Math.abs(g-w),A=Math.hypot((b-.25)*2.2,(g-.35)*1.4),T=Math.hypot((b-.75)*2.2,(g-.65)*1.4),P=Ie(Math.max(1-R*9,1-Math.abs(A-.22)*10,1-Math.abs(T-.22)*10));return[Ce([104,66,26],[236,180,80],.35+P*.65),P,.32,1]}),f=Yn(h,{bumpScale:7});for(let[y,v]of[[2.34,.12],[2.5,.12]])t.add(Z(he(128,2,(b,g)=>{let w=b*Rt;return[Math.sin(w)*1.02,y+g*v,Math.cos(w)*1.02]},(b,g)=>[b*9,g]),f));for(let y of[2.33,2.475,2.635])n.push(new nt.TorusGeometry(1.015,.022,10,120).rotateX(Pt/2).translate(0,y,0));let u=[[1,2.62],[.98,2.8],[.88,3.15],[.7,3.52],[.46,3.86],[.2,4.06],[.08,4.12]],d=Mr(u,200),p=y=>{let v=1;for(;v<d.length-1&&d[v].y<y;)v++;return Ft(d[v-1].x,d[v].x,Ie((y-d[v-1].y)/(d[v].y-d[v-1].y||1)))};t.add(Z(en(u,96,60),s));let _=y=>Math.pow(Math.max(0,1-Math.pow(y,1.9)),.62),x=[[2.62,11,.3,.46],[2.86,10,.34,.5],[3.14,9,.37,.5],[3.42,7,.46,.46],[3.68,5,.6,.36]],m=(y,v,b,g,w)=>he(28,22,(R,A)=>{let T=(R-.5)*2,P=_(Math.abs(T)*.98),I=A*v*(.12+.88*Math.pow(1-Math.abs(T)**1.7,.8)),N=y+I,F=I/v,G=Math.max(Math.abs(T)*.9,F),z=Math.abs((1-G)*4.2%1-.5)*2,J=p(N)+w+.03+.15*F*(1-.4*T*T)+.055*(1-T*T)+.013*Ge(0,1,z)+(A>.999?-.05:0)-(Math.abs(T)>.999?.05:0);return[Math.sin(b+T*g)*J,N,Math.cos(b+T*g)*J]},(R,A)=>[R*.3,A*.3]);x.forEach(([y,v,b,g],w)=>{for(let R=0;R<v;R++){let A=(R+w%2*.5)/v*Rt,T=g*(.88+e()*.24);n.push(m(y,T,A,b*1.02,0)),n.push(m(y,T*.5,A+Pt/v,b*.5,.09))}});for(let y=0;y<36;y++){let v=e(),b=2.72+v*1,g=e()*Rt,w=p(b)+.2,R=.022+e()*.014,A=[Math.sin(g)*w,b,Math.cos(g)*w];n.push(new nt.SphereGeometry(1,10,8).scale(R*1.5,R,R).rotateY(g).translate(...A),new nt.SphereGeometry(R*.75,8,6).translate(A[0]+Math.sin(g)*R,A[1]+R*1.3,A[2]+Math.cos(g)*R))}let S=y=>_n((v,b,g)=>{let w=Ue(v,b,g,0,.07,0,.075,.085,.065);return w=ee(w,xn(v,b,g,0,.19,.01,.042),.025),w=ee(w,xn(v,b,g,.03,.235,-.01,.02),.015),w=ee(w,Re(v,b,g,[-.07,.03,.04],[.07,.03,.04],.04),.03),y===0?w=Math.min(w,Re(v,b,g,[-.1,.06,.09],[.1,.08,.09],.02)):y===1?w=Math.min(w,xn(v,b,g,.05,.1,.08,.045)):y===2?w=Math.min(w,Re(v,b,g,[0,.17,.05],[0,.04,.13],.012)):y===3?w=Math.min(w,Re(v,b,g,[-.08,.16,.07],[.06,.07,.09],.015)):w=Math.min(w,Ue(v,b,g,0,.06,.09,.05,.06,.02)),w},[-.15,-.03,-.1],[.15,.28,.17],34);for(let y=0;y<5;y++){let v=y/5*Rt,b=S(y);b.scale(1.15,1.15,1.15).rotateY(v).translate(Math.sin(v)*.5,3.86,Math.cos(v)*.5),n.push(b);let g=v+Rt/10,w=_n((R,A,T)=>{let P=Ue(R,A,T,0,0,0,.04,.045,.08);return P=ee(P,Re(R,A,T,[0,.03,.06],[0,.1,.08],.022,.018),.02),ee(P,Re(R,A,T,[0,.01,-.06],[0,.07,-.16],.025,.008),.02)},[-.08,-.08,-.2],[.08,.15,.13],28);w.rotateY(g).translate(Math.sin(g)*.5,3.98,Math.cos(g)*.5),n.push(w)}n.push(new nt.SphereGeometry(.12,24,16).translate(0,4.17,0));let M=_n((y,v,b)=>{let g=Ue(y,v,b,0,.32,0,.13,.15,.22);g=ee(g,Re(y,v,b,[0,.38,.12],[0,.6,.2],.085,.055),.08),g=ee(g,xn(y,v,b,0,.68,.21,.072),.05),g=ee(g,Re(y,v,b,[0,.67,.26],[0,.62,.35],.028,.008),.02),g=ee(g,Re(y,v,b,[0,.73,.18],[0,.84,.1],.025,.012),.03),g=Math.min(g,xn(y,v,b,0,.55,.3,.045));for(let w of[-1,1])g=ee(g,Re(y,v,b,[w*.055,.22,.02],[w*.05,0,.05],.032,.018),.03);return g},[-.2,-.05,-.28],[.2,.92,.42],64).translate(0,4.24,0);n.push(M);for(let y of[-1,1])for(let v=0;v<6;v++){let b=.62-v*.06,g=.95-v*.2;n.push(Ne([[y*.1,4.62,.04-v*.045],[y*(.12+b*.45),4.62+Math.sin(g)*b*.5,-.02-v*.05],[y*(.12+b*.75),4.62+Math.sin(g)*b*1.08,-.08-v*.06]],w=>.045*Math.sin(Pt*(.25+w*.72)),18,8))}for(let y=-2;y<3;y++)n.push(Ne([[y*.025,4.58,-.16],[y*.05,4.8,-.38],[y*.075,5.12-Math.abs(y)*.05,-.42],[y*.09,5.3-Math.abs(y)*.09,-.28]],v=>.036*Math.sin(Pt*(.3+v*.65)),26,8));return t.add(Z(Ve(n.map(y=>y)),s)),{g:t,pins:[[0,4.95,.28],[.5,3.2,.95],[-.35,1.95,.98]],pitch:.1,yaw:.5}}function rx(){let s=bi(8356984,{bumpScale:1.8}),e=Z(_n((l,c,h)=>{let f=Math.abs(l),u=Ue(l,c,h,0,.74,-.18,.5,.46,.92);u=ee(u,Ue(l,c,h,0,.8,.62,.42,.43,.48),.28),u=ee(u,Ue(l,c,h,0,.7,1,.33,.27,.27),.16),u=ee(u,Re(f,c,h,[.31,.5,.5],[.33,.1,.56],.19,.17),.1),u=ee(u,Re(f,c,h,[.31,.5,-.72],[.33,.1,-.74],.2,.17),.1),u=Math.max(u,0-c),u=ee(u,Ue(f,c,h,.33,1.1,.5,.07,.13,.1),.06),u=ee(u,xn(f,c,h,.205,.97,.99,.085),.025),u=Math.max(u,-xn(f,c,h,.11,.82,1.27,.035));for(let p of[[.2],[-.1],[-.4],[-.7]])u=ee(u,Ue(l,c,h,0,1.18-Math.abs(p[0]+.1)*.12,p[0],.07,.07,.1),.07);let d=[[[.47,.72,.42],[.5,.98,.16]],[[.5,.66,.36],[.54,.9,0]],[[.43,.66,-.5],[.37,.93,-.68]],[[.44,.56,-.62],[.36,.84,-.82]]];for(let[p,_]of d)u=ee(u,Re(f,c,h,p,_,.055,.018),.05);return u=ee(u,Re(l,c,h,[0,.86,-1.05],[0,.66,-1.16],.07,.05),.06),Math.max(u,-Ue(l,c,h,0,.6,1.25,.13,.032,.13))},[-.75,-.04,-1.32],[.75,1.4,1.4],118,.5),s),n=os({color:8137246,roughness:.9}),i=Z(new nt.SphereGeometry(1,24,12).scale(.14,.035,.1),n,0,.6,1.135),r=Z(Ne([[0,1.12,.5],[.02,1.36,.5],[-.03,1.5,.42],[.03,1.66,.4]],l=>.045*(1-l*.6),30,10),gc({},5914676)),o=Z(Ne([[0,1.34,.5],[.12,1.44,.5],[.13,1.55,.47]],l=>.03*(1-l*.6),16,8),r.material),a=1;return{g:ce(e,i,r,o),pins:[[0,1.55,.44],[.54,.86,.1],[0,.66,1.24]],n:[[0,.4,.6],[1,0,.2],[0,0,1]],pitch:.1,yaw:-.75}}function ox(){let s=bi(11576719,{bumpScale:3}),t=Si(5),e=Mr([[1,0],[.985,.4],[.93,.9],[.83,1.45],[.7,1.95],[.595,2.35],[.57,2.62],[.58,2.8]],200),n=h=>{let f=1;for(;f<200&&e[f].y<h;)f++;return e[f].x},i=2.8/27,r=[];for(let h=0;h<27;h++){let f=h*i,u=f+i-.006,d=n(f),p=n(u),_=Math.max(9,Math.round(16-h*.22)),x=t()*.6,m=Array.from({length:_},()=>.8+t()*.4),S=m.reduce((M,y)=>M+y,0);for(let M=0;M<_;M++){let y=x,v=x+m[M]/S*Rt;x=v;let b=[];if(h>=12&&h<15){let g=.165/d,R=(I=>Math.atan2(Math.sin(I),Math.cos(I)))((y+v)/2),A=(v-y)/2,T=R-A,P=R+A;T<g&&P>-g?(T<-g&&b.push([T,-g]),P>g&&b.push([g,P])):b.push([T,P])}else b.push([y,v]);for(let[g,w]of b){if(w-g<.03)continue;let R=.005/d,A=(t()-.5)*.014,T=.16,P=(k,q,ot)=>{let pt=Ft(g+R,w-R,k);return[Math.sin(pt)*ot,q,Math.cos(pt)*ot]},I=.008,N=he(10,8,(k,q)=>{let ot=Math.min(1,Math.min(k,1-k)*14,Math.min(q,1-q)*9);return P(k,Ft(f,u,q),Ft(d,p,q)+A-(1-ot)*I*.9+Ps(k*3+M*9,q*2,h*7)*.006)}),F=he(4,1,(k,q)=>P(k,u,Ft(p+A-I,p-T,q))),G=he(4,1,(k,q)=>P(k,f,Ft(d-T,d+A-I,q))),z=he(1,1,(k,q)=>P(0,Ft(f,u,q),Ft(d-T,d+A-I,k))),J=he(1,1,(k,q)=>P(1,Ft(f,u,q),Ft(d+A-I,d-T,k)));r.push(N,F,G,z,J)}}}let o=ce(Z(ve(Ve(r),.55),s)),a=[[.38,.05,.16,-.185,0],[.38,.05,.16,.185,0]],l=[];l.push(te(Tt(.05,.34,.16,.008),-.19,i*13.5,.84),te(Tt(.05,.34,.16,.008),.19,i*13.5,.84),te(Tt(.44,.05,.17,.008),0,i*15+.02,.8),te(Tt(.44,.05,.19,.008),0,i*12-.02,.86));for(let[h,f]of[[2.86,1],[2.99,.98]])for(let u of[-1,1])l.push(te(Tt(1.28*f,.12,.15,.015),0,h,u*.5),te(Tt(.15,.12,1.28*f,.015),u*.5,h+(h<2.9,0),0));l.push(te(Tt(.55,.1,.95,.015),-.2,2.76,0));for(let[h,f,u]of[[-.06,2.45,.12],[-.19,2.75,.14]])for(let d=0;d<4;d++)for(let p=0;p<4;p++)l.push(te(Tt(f/4-.012,u,f/4-.012,.012),(d-1.5)*f/4,h,(p-1.5)*f/4));return o.add(Z(ve(Ve(l),.55),s)),o.add(Z(new nt.CylinderGeometry(.5,.7,i*12,40),os({color:4866868,roughness:1}),0,i*6,0),Z(new nt.CylinderGeometry(.44,.6,i*15,40,1,!0),os({color:1907221,roughness:1,side:nt.BackSide}),0,i*19.5,0)),o.position.y=.26,{g:ce(o),pins:[[.72,.95+.26,.62],[0,i*13.5+.26,.8],[.4,3.22,.56]],pitch:.04,yaw:.3}}var ri=s=>new nt.MeshPhysicalMaterial(s),Fn=()=>ri({color:1053983,roughness:.55,metalness:.2});function ax(){let s=bi(12168599,{bumpScale:2.5}),t=[],e=[],n=(u,d,p,_,x,m=5)=>{for(let v=0;v<m;v++){let b=d+(v+1)*x/m;u.push(te(Tt(b,.035,b,.004),0,p+.0175+v*.035,0))}let S=d+x+.22,M=p+m*.035,y=v=>he(24,24,(b,g)=>{let w=(b-.5)*2,R=(g-.5)*2,A=Math.max(Math.abs(w),Math.abs(R)),T=Math.abs(w*R),P=S/2,I=.05+.035*T*A;return v?[w*P,M+I+_*(1-A)**1.25*1,-R*P]:[w*P,M+.035*T*T*A,R*P]});u.push(y(1),y(0));for(let v=0;v<4;v++)u.push(he(24,1,(b,g)=>{let w=(b-.5)*2,R=Math.abs(w);return[w*S/2,M+(g?.05+.035*R:.035*R*R),S/2]}).rotateY(v*Pt/2));return M+.05+_},i=(u,d,p,_)=>{u.push(te(Tt(d,_,d,.006),0,p+_/2,0));for(let x of[-1,1])for(let m of[-1,1])u.push(te(Tt(.085*d,_,.085*d,.004),x*(d/2-.037*d),p+_/2,m*(d/2-.037*d)))};t.push(te(Tt(1.75,.09,1.75,.01),0,.045,0)),i(t,1.52,.09,.24),t.push(te(Tt(1.68,.06,1.68,.01),0,.36,0)),i(t,1.24,.39,.4);for(let u of[-.2,.2])for(let d=0;d<4;d++)t.push(te(Tt(.06,.4,.03,.004),u,.59,.62).rotateY(d*Pt/2));t.push(te(Tt(1.42,.07,1.42,.01),0,.825,0)),i(t,.84,.86,.56);let r=n(t,.8,1.42,.16,.32);t.push(te(Tt(.7,.04,.7,.005),0,r-.05,0)),i(t,.68,r-.04,.26),r=n(t,.64,r+.22,.14,.28),t.push(te(Tt(.58,.04,.58,.005),0,r-.04,0)),i(t,.56,r-.03,.24),r=n(t,.52,r+.21,.13,.24),t.push(te(Tt(.22,.11,.22,.01),0,r+.02,0),en([[0,0],[.09,.01],[.12,.06],[.07,.13],[.1,.17],[.14,.2],[.05,.23],[.03,.3]],32,40).translate(0,r+.07,0));for(let u=0;u<5;u++)t.push(new nt.TorusGeometry(.085-u*.008,.022,8,28).rotateX(Pt/2).translate(0,r+.4+u*.07,0));t.push(en([[.02,0],[.12,.06],[.03,.13],[.05,.18],[0,.26]],24,24).translate(0,r+.74,0),new nt.CylinderGeometry(.02,.02,.8,10).translate(0,r+.5,0)),e.push(te(Tt(1.75,.1,1.75,.01),0,.05,0)),i(e,1.5,.1,.5),e.push(te(Tt(1.66,.08,1.66,.01),0,.64,0));for(let u=0;u<4;u++){let d=[];for(let p=0;p<7;p++)d.push(te(Tt(.56,.098,.1,.004),0,.049+p*.092,1.38-p*.09));for(let p of[-1,1]){d.push(te(Tt(.07,.75,.09,.008),p*.33,.375,1.44));let _=new nt.Shape;_.moveTo(0,0),_.lineTo(.68,0),_.lineTo(.68,.62),_.lineTo(.6,.62),_.lineTo(0,.06),d.push(new nt.ExtrudeGeometry(_,{depth:.07,bevelEnabled:!1}).rotateY(Pt/2).translate(p*.33-.035,0,1.43))}d.forEach(p=>e.push(p.rotateY(u*Pt/2)))}for(let u of[-1,1])for(let d of[-1,1])e.push(te(Tt(.17,.56,.17,.01),u*.46,.96,d*.46),te(Tt(.44,.07,.2,.02),u*.46,1.27,d*.46),te(Tt(.2,.07,.44,.02),u*.46,1.27,d*.46));e.push(te(Tt(.26,.6,.26,.01),0,.98,0)),((u,d,p)=>{for(let _ of[1,0])e.push(he(20,20,(x,m)=>{let S=(x-.5)*2,M=(m-.5)*2,y=Math.max(Math.abs(S),Math.abs(M)),v=Math.abs(S*M),b=u/2;return _?[S*b,d+.06+.04*v*y+.06*(1-y),-M*b]:[S*b,d+.04*v*v,M*b]}));for(let _=0;_<4;_++)e.push(he(20,1,(x,m)=>{let S=(x-.5)*2,M=Math.abs(S);return[S*u/2,d+(m?.06+.04*M:.04*M*M),u/2]}).rotateY(_*Pt/2))})(1.62,1.3),e.push(te(Tt(1.08,.06,1.08,.008),0,1.44,0));for(let u=0;u<4;u++){let d=[te(Tt(1.04,.035,.04,.008),0,1.68,.5)];for(let p=-2;p<=2;p++)d.push(te(Tt(.045,.22,.045,.006),p*.245,1.57,.5));d.forEach(p=>e.push(p.rotateY(u*Pt/2)))}let a=(u,d,p,_)=>new nt.CylinderGeometry(d,u,p,8).rotateY(Pt/8).translate(0,_,0);e.push(a(.32,.32,.32,1.62),a(.48,.48,.045,1.8));for(let u=0;u<8;u++){let d=u*Rt/8,p=.43;e.push(te(Tt(.035,.2,.035,.005),Math.sin(d)*p,1.92,Math.cos(d)*p));let _=d+Rt/16;e.push(new nt.CylinderGeometry(.026,.034,.24,8).translate(Math.sin(d)*.27,1.93,Math.cos(d)*.27)),e.push(new nt.BoxGeometry(.33,.03,.035).rotateY(_).translate(Math.sin(_)*.4,2.02,Math.cos(_)*.4))}e.push(a(.2,.2,.26,1.94));for(let u=0;u<16;u++){let d=u/16*Rt;e.push(Wo(p=>.27+(p-2.05)*1.5,2.05,2.17,d,.21,.03,p=>Math.pow(Math.max(0,1-p**4),.5),.02,6,6))}e.push(new nt.CylinderGeometry(.44,.24,.1,40).translate(0,2.1,0));for(let u=0;u<8;u++){let d=u*Rt/8;e.push(Ne([[Math.sin(d)*.24,2.15,Math.cos(d)*.24],[Math.sin(d)*.22,2.27,Math.cos(d)*.22],[Math.sin(d)*.34,2.4,Math.cos(d)*.34]],.028,12,8))}e.push(new nt.CylinderGeometry(.13,.13,.26,12).translate(0,2.28,0),a(.4,.44,.05,2.42)),e.push(he(64,12,(u,d)=>{let p=u*Rt,_=u*8%1-.5,x=Math.cos(Pt/8)/Math.cos(_*Rt/8),m=Ft(.68,.08,d)*x,S=(Math.abs(_)*2)**3;return[Math.sin(p)*m,2.5+.3*d**1.5+.05*S*(1-d),Math.cos(p)*m]}),new nt.CylinderGeometry(.64,.4,.06,8).rotateY(Pt/8+Pt/8).translate(0,2.475,0)),e.push(en([[0,0],[.1,0],[.13,.06],[.07,.12],[.1,.17],[.14,.2],[.05,.24],[.03,.3]],32,40).translate(0,2.77,0));for(let u=0;u<4;u++)e.push(new nt.TorusGeometry(.09-u*.012,.022,8,28).rotateX(Pt/2).translate(0,3.12+u*.07,0));e.push(en([[.02,0],[.09,.05],[.02,.11],[.04,.15],[0,.22]],24,24).translate(0,3.36,0));let l=_n((u,d,p)=>{let _=Ue(u,d,p,0,.12,-.03,.07,.1,.09);_=ee(_,xn(u,d,p,0,.24,.04,.065),.04),_=ee(_,Ue(u,d,p,0,.22,.1,.035,.03,.03),.02);for(let x of[-1,1])_=ee(_,Re(u,d,p,[x*.045,.14,.05],[x*.045,0,.07],.028),.03),_=ee(_,Re(u,d,p,[x*.06,.05,-.08],[x*.07,0,0],.035),.03);return _},[-.14,-.03,-.16],[.14,.33,.17],34).translate(0,.69,.72);e.push(l);let c=Z(ve(Ve(t),.5),s),h=Z(ve(Ve(e),.5),s);c.position.x=-1.15,h.position.x=1.35;let f=Z(Tt(5.1,.08,3.1,.03),bi(7301726),0,-.04,0);return{g:ce(c,h,f),pins:[[-1.15,1.15,.43],[1.35,1.92,.5],[-1.15,2.05,.5]],n:[[0,0,1],[0,0,1],[0,0,1]],pitch:.1,yaw:.12}}function lx(){let e=new Rn(4096,2048,"#5b5340",110),n=Si(3),i=(m,S,M="#6b6048")=>e.both(m,M,S),r=Mr([[1.13,0],[1.145,.3],[1.135,.8],[1.06,1.45],[.93,2.05],[.78,2.42]],160),o=(m,S,M)=>{i(y=>y.fillRect(0,m,4096,S),150),i(y=>{y.fillRect(0,m,4096,9),y.fillRect(0,m+S-9,4096,9)},230,"#8a7a58");for(let y=0;y<M;y++){let v=(y+.5)/M*4096;i(b=>{b.lineWidth=9,b.beginPath();for(let g=0;g<40;g++){let w=g/40*9,R=S*.34*(1-g/46);b.lineTo(v+Math.cos(w)*R,m+S/2+Math.sin(w)*R*(y%2?1:-1))}b.stroke();for(let g=0;g<6;g++)b.beginPath(),b.ellipse(v+4096/M/2+Math.cos(g*Rt/6)*S*.16,m+S/2+Math.sin(g*Rt/6)*S*.16,S*.1,S*.06,g*Rt/6,0,Rt),b.fill()},225,"#8a7a58")}};o(30,150,26),o(1843,150,16);for(let m=0;m<8;m++){let S=(m+.5)/8*4096;i(M=>{M.beginPath(),M.arc(S,1918,88,0,Rt),M.fill()},185,"#7a6c50");for(let M=0;M<8;M++)i(y=>{y.beginPath(),y.ellipse(S+Math.cos(M*Rt/8)*48,1918+Math.sin(M*Rt/8)*48,30,18,M*Rt/8,0,Rt),y.fill()},235,"#94845f")}let a=[];for(let m=0;m<4;m++){let S=(m+0)/4*4096+0+512,M=520,y=180,v=400;for(let b of[-4096,0,4096]){i(g=>{g.fillRect(S-M/2+b,y,M,v)},175),i(g=>{g.lineWidth=8,g.strokeRect(S-M/2+b,y,M,v),g.strokeRect(S-M/2+46+b,y+6,M-92,v-52)},235,"#8a7a58"),i(g=>g.fillRect(S-M/2+50+b,y+10,M-100,v-60),95,"#4c4534");for(let g=0;g<15;g++)i(w=>{w.lineWidth=5,w.beginPath(),w.arc(S+b-M/2+23,y+20+g*26,9,0,5),w.stroke(),w.beginPath(),w.arc(S+b+M/2-23,y+20+g*26,9,0,5),w.stroke()},225,"#8a7a58")}for(let b=0;b<3;b++)for(let g=0;g<3;g++)a.push([(S+(b-1)*135)/4096,1-(y+85+g*115)/2048]);for(let b=0;b<9;b++){let[g,w]=a[a.length-9+b];i(R=>{for(let A=0;A<8;A++)R.beginPath(),R.ellipse(g*4096+Math.cos(A*Rt/8)*30,(1-w)*2048+Math.sin(A*Rt/8)*30,17,11,A*Rt/8,0,Rt),R.fill()},215,"#94845f")}}let l=(m,S,M)=>{let y=(v,b,g)=>i(w=>{w.save(),w.translate(m,S),w.scale(M*1.3,1.45),g(w),w.restore()},v,b);y(215,"#8a7a58",v=>{v.lineCap="round",[[-150,70,-210,-40,-250,10],[-130,30,-190,-90,-245,-70],[-110,-10,-170,-150,-215,-150],[-90,-50,-120,-190,-170,-215],[-50,-110,-50,-220,-105,-262],[10,-150,30,-240,-30,-292],[70,-120,110,-210,45,-262]].forEach((g,w)=>{v.lineWidth=11-w*.5,v.beginPath(),v.moveTo(-26+w*3,30-w*14),v.bezierCurveTo(g[0]*.7,g[1],g[2],g[3],g[4],g[5]),v.stroke(),v.lineWidth=7,v.beginPath(),v.arc(g[4]+10,g[5]-4,13,1.5,6),v.stroke()})}),y(228,"#8d7d5a",v=>{v.beginPath(),v.moveTo(-14,-48),v.bezierCurveTo(40,-44,44,10,30,50),v.bezierCurveTo(90,52,92,98,40,104),v.lineTo(-70,104),v.bezierCurveTo(-100,70,-40,40,-34,10),v.closePath(),v.fill(),v.beginPath(),v.ellipse(120,150,150,26,0,0,Rt),v.fill()}),y(250,"#9c8b65",v=>{v.beginPath(),v.arc(6,-78,25,0,Rt),v.fill(),v.beginPath(),v.arc(2,-106,13,0,Rt),v.fill(),v.lineWidth=13,v.beginPath(),v.moveTo(18,-28),v.quadraticCurveTo(66,0,78,-34),v.stroke(),v.beginPath(),v.arc(86,-46,15,0,Rt),v.fill();for(let b=0;b<9;b++)v.beginPath(),v.ellipse(110+Math.cos(b/8*Pt)*90,150-Math.sin(b/8*Pt)*12,22,12,0,0,Rt),v.fill()}),y(140,"#554c39",v=>{v.lineWidth=4;for(let b=0;b<5;b++)v.beginPath(),v.moveTo(-20+b*8,0+b*6),v.quadraticCurveTo(-46+b*12,60,-60+b*24,98),v.stroke()})};for(let m of[0,.5]){let S=m===0?512:2560;l(S-330+0,1090,1),l(S+330,1090,-1)}for(let m of[.375,.875])i(S=>{S.textAlign="center",S.font=`600 40px ${si}`;let M="聖德大王神鐘之銘夫至道包含於形象之外視之不能見其原大音震動於天地之間聽之不能聞其響",y=0;for(let v=0;v<9;v++)for(let b=0;b<14;b++)S.fillText(M[y++%M.length],m*4096+230-v*56,830+b*48)},205,"#7d6f51");for(let m of[.25,.75,0,1])if(m===.25||m===.75){let S=m*4096,M=1400;for(let y=0;y<8;y++)i(v=>{v.beginPath(),v.ellipse(S+Math.cos(y*Rt/8)*100,M+Math.sin(y*Rt/8)*100,62,40,y*Rt/8,0,Rt),v.fill()},215,"#8d7d5a");i(y=>{y.lineWidth=7,y.beginPath(),y.arc(S,M,58,0,Rt),y.stroke()},120,"#4c4534"),i(y=>{y.beginPath(),y.arc(S,M,48,0,Rt),y.fill()},240,"#9c8b65")}let c=le(21,4,6),h=le(5,16,4);e.noise((m,S,M,y,v,b)=>{let g=ie(c,m*3,S*1.5),w=ie(h,m*4,S*2),R=Ge(.52,.68,g*.75+w*.25),A=.75+w*.5;return[...Ce([M*A,y*A,v*A],[82,116,98],R*.5),Ie((b+(w-.5)*14)/255)*255]});let f=e.mat({metalness:.82,roughness:.42,bumpScale:9}),u=ce(),d=he(320,160,(m,S)=>{let M=(m-.5)*Rt,y=r[Math.round(S*160)],v=Math.abs(Math.sin(M*4))*.05*(1-S)**14;return[Math.sin(M)*y.x,y.y+v*1.3,Math.cos(M)*y.x]});u.add(Z(d,f));let p=Vi(.35,{bumpScale:1.5},6970172);u.add(Z(he(160,1,(m,S)=>{let M=-(m-.5)*Rt,y=Ft(1.03,1.13,S),v=Math.abs(Math.sin(M*4))*.065;return[Math.sin(M)*y,v,Math.cos(M)*y]}),Object.assign(p.clone(),{side:nt.DoubleSide})),Z(en([[.72,2.4],[.95,1.9],[1.03,.06]].reverse().map(m=>m),64,30).scale(1,1,1),Object.assign(ri({color:2761752,metalness:.6,roughness:.7}),{side:nt.BackSide})),Z(en([[.78,2.42],[.72,2.47],[.4,2.52],[0,2.53]],96,40),p));{let m=[];for(let[M,y]of a){let v=r[Math.round(y*160)],b=(M-.5)*Rt;m.push([Math.sin(b)*(v.x+.012),v.y,Math.cos(b)*(v.x+.012),0,b,0,1])}u.add(rs(new nt.SphereGeometry(.032,16,12).scale(1,1,.8),p,m));let S=[];for(let M=0;M<24;M++){let y=M/24*Rt;S.push(Wo(v=>.74-(v-2.45)*.6,2.44,2.5,y,.14,.04,v=>Math.pow(Math.max(0,1-v**4),.5),.02,6,6))}u.add(Z(Ve(S),Object.assign(p.clone(),{side:nt.DoubleSide})))}let _=[en([[0,0],[.17,0],[.15,.1],[.155,.3],[.15,.5],[.17,.6],[.13,.64],[.09,.62],[.08,.5]],40,50).translate(0,2.5,-.18)];for(let m of[2.62,2.76,2.9,3.02])_.push(new nt.TorusGeometry(.158,.02,8,40).rotateX(Pt/2).translate(0,m,-.18));_.push(Ne([[0,2.55,-.42],[0,2.8,-.46],[0,3.06,-.28],[0,3.12,0],[0,2.98,.28],[0,2.75,.42]],m=>.085+.02*Math.sin(m*Pt),50,14)),_.push(_n((m,S,M)=>{let y=Ue(m,S,M,0,0,0,.14,.13,.18);y=ee(y,Ue(m,S,M,0,-.07,.12,.1,.07,.12),.06);for(let v of[-1,1])y=ee(y,xn(m,S,M,v*.085,.07,.06,.04),.02),y=ee(y,Re(m,S,M,[v*.08,.08,-.06],[v*.15,.2,-.2],.035,.012),.03),y=ee(y,Re(m,S,M,[v*.04,-.03,.2],[v*.06,.03,.26],.028,.015),.02);return Math.max(y,-Ue(m,S,M,0,-.1,.22,.07,.025,.12))},[-.24,-.2,-.28],[.24,.28,.32],50).rotateX(.5).translate(0,2.68,.45));for(let m of[-1,1])_.push(Ne([[m*.06,2.95,.2],[m*.3,2.85,.24],[m*.34,2.48,.3]],S=>.05-S*.015,20,8),Ne([[m*.06,3,-.2],[m*.28,2.86,-.3],[m*.32,2.48,-.36]],S=>.05-S*.015,20,8));u.add(Z(Ve(_),p));let x=Ls(5913122,2890255);for(let m of[-1,1])u.add(Z(ve(Tt(.24,.22,2,.02),.5),x,m*.6,-.12,0));return u.position.y=.23,{g:ce(u),pins:[[0,3.25,-.02],[.32,1.3,1.07],[-.56,2.28,.72]],pitch:.05,yaw:.05}}function cx(){let e=new Rn(4096,2048,"#7fa58f",128),n=e.c,i=e.b,r="#e4e6da",o="#2b3330",a=(M,y,v,b,g)=>{n.save(),n.translate(M,y),n.scale(v*g,v*b*.82),n.fillStyle=r,n.strokeStyle=r,n.lineCap="round",n.beginPath(),n.ellipse(0,0,11,24,.1,0,Rt),n.fill();for(let w of[-1,1]){n.beginPath(),n.moveTo(0,-12),n.bezierCurveTo(w*26,-34,w*58,-22,w*72,6),n.bezierCurveTo(w*48,-2,w*30,6,w*6,14),n.fill(),n.strokeStyle=o,n.lineWidth=3;for(let R=0;R<4;R++)n.beginPath(),n.moveTo(w*(34+R*11),-4+R*1),n.lineTo(w*(40+R*10),14-R*2),n.stroke()}n.strokeStyle=r,n.lineWidth=6,n.beginPath(),n.moveTo(0,-20),n.quadraticCurveTo(9,-44,0,-62),n.stroke(),n.fillStyle=o,n.beginPath(),n.arc(0,-64,6,0,Rt),n.fill(),n.strokeStyle=o,n.lineWidth=3.5,n.beginPath(),n.moveTo(0,-66),n.lineTo(5,-84),n.moveTo(-4,22),n.lineTo(-8,56),n.moveTo(4,22),n.lineTo(3,58),n.stroke(),n.restore()},l=(M,y,v,b)=>{n.save(),n.translate(M,y),n.scale(v*b,v*.82),n.strokeStyle=n.fillStyle=r;for(let[g,w,R]of[[-20,0,13],[0,-10,16],[20,0,13],[0,8,12]])n.beginPath(),n.arc(g,w,R,0,Rt),n.fill();n.lineWidth=7,n.lineCap="round",n.beginPath(),n.moveTo(18,6),n.bezierCurveTo(44,26,60,-6,92,14),n.stroke(),n.strokeStyle=o,n.lineWidth=2.5;for(let[g,w,R]of[[-20,0,7],[0,-10,9],[20,0,7]])n.beginPath(),n.arc(g,w,R,0,5),n.stroke();n.restore()},c=6,h=12,f=470,u=200;for(let M=0;M<c;M++)for(let y=0;y<h;y++){let v=(y+M%2*.5+.25)/h*4096,b=f+M*u,g=84-Math.abs(M-1.5)*3;for(let R of[0,4096]){let A=v-R*(v>3896?1:0)+(R&&v<200?4096:0);n.lineWidth=9,n.strokeStyle=r,n.beginPath(),n.ellipse(A,b,g,g*.82,0,0,Rt),n.stroke(),n.lineWidth=5,n.strokeStyle=o,n.beginPath(),n.ellipse(A,b,g-9,g*.82-9,0,0,Rt),n.stroke(),a(A,b+4,.8,1,y%2?1:-1)}let w=v+4096/h/2;for(let R of[w,w-4096])M%2&&a(R,b,.72,-1,1),l(R-20,b+(M%2?92:-20),.82,y%2?1:-1),M%2||l(R+16,b+48,.7,y%2?-1:1)}for(let M=0;M<16;M++){let y=(M+.5)/16*4096;for(let[v,b,g]of[[r,1,13],[o,.82,6]])n.strokeStyle=v,n.lineWidth=g,n.beginPath(),n.moveTo(y-118*b,210),n.bezierCurveTo(y-128*b,300*1,y-60*b,330,y,210+170*b),n.bezierCurveTo(y+60*b,330,y+128*b,300,y+118*b,210),n.stroke();n.fillStyle=r,n.beginPath(),n.arc(y,262,20,0,Rt),n.fill()}for(let M of[196,212])n.fillStyle=r,n.fillRect(0,M,4096,7);for(let M=0;M<24;M++){let y=(M+.5)/24*4096;for(let[v,b,g]of[[r,1,12],[o,.74,6]])n.strokeStyle=v,n.lineWidth=g,n.beginPath(),n.moveTo(y-72*b,1960),n.bezierCurveTo(y-78*b,1780,y-40*b,1740,y,1700+(1-b)*120),n.bezierCurveTo(y+40*b,1740,y+78*b,1780,y+72*b,1960),n.stroke()}n.fillStyle=r,n.fillRect(0,1968,4096,9),n.fillRect(0,1676,4096,8);let d=le(81,4,5);e.noise((M,y,v,b,g)=>{let w=ie(d,M*2,y)-.5;return[v+w*34,b+w*26,g+w*26,128+w*30]});let p=Si(8);n.strokeStyle="rgba(70,92,78,.2)",n.lineWidth=1.6;for(let M=0;M<900;M++){let y=p()*4096,v=p()*2048,b=p()*Rt;n.beginPath(),n.moveTo(y,v);for(let g=0;g<4;g++)b+=(p()-.5)*1.4,y+=Math.cos(b)*46,v+=Math.sin(b)*46,n.lineTo(y,v);n.stroke()}let _={roughness:.2,clearcoat:1,clearcoatRoughness:.05,sheen:.5,sheenColor:new nt.Color(10474685),sheenRoughness:.4,specularIntensity:.8},x=e.mat({bumpScale:.5,..._}),m=ri({color:7314051,..._});return{g:ce(Z(en([[.5,0],[.53,.04],[.47,.45],[.5,.95],[.68,1.5],[.88,2],[.93,2.35],[.8,2.68],[.48,2.88],[.24,2.95]],192,200),x),Z(en([[.24,2.95],[.19,2.98],[.18,3.07],[.24,3.14],[.3,3.18],[.29,3.215],[.2,3.2],[.145,3.1],[.14,2.9]],96,60),m),Z(new nt.CircleGeometry(.5,48).rotateX(Pt/2),m)),pins:[[.12,2.15,.9],[-.62,1.62,.4],[.3,2.72,.72]],pitch:.06}}function hx(){let e=new Rn(4096,1280,"#3a2819",70),n="觀自在菩薩行深般若波羅蜜多時照見五蘊皆空度一切苦厄舍利子色不異空空不異色色即是空空即是色受想行識亦復如是舍利子是諸法空相不生不滅不垢不淨不增不減是故空中無色無受想行識無眼耳鼻舌身意無色聲香味觸法無眼界乃至無意識界無無明亦無無明盡乃至無老死亦無老死盡無苦集滅道無智亦無得以無所得故菩提薩埵依般若波羅蜜多故心無罣礙無罣礙故無有恐怖遠離顛倒夢想究竟涅槃三世諸佛依般若波羅蜜多故得阿耨多羅三藐三菩提故知般若波羅蜜多是大神呪是大明呪是無上呪是無等等呪能除一切苦眞實不虛";e.both(_=>{_.save(),_.translate(4096,0),_.scale(-1,1),_.textAlign="center",_.textBaseline="middle",_.font=`700 74px ${si}`;let x=0;for(let m=0;m<23;m++)for(let S=0;S<14;S++)_.fillText(n[x++%n.length],3906-m*168,108+S*82);_.restore(),_.lineWidth=9,_.strokeRect(80,50,3936,1180)},"#6d4d30",225);let i=le(14,4,6),r=le(17,8,5);e.noise((_,x,m,S,M,y)=>{let v=ie(r,_*2,x*7),b=ie(i,_*3,x),g=.7+v*.45+b*.2;return[m*g,S*g,M*g,Ie((y+(v-.5)*26)/255)*255]});let o=e.mat({bumpScale:10,roughness:.55,clearcoat:.25,clearcoatRoughness:.5}),a=Ls(5913893,2824719),l=3.4,c=1.06,h=.15,f=ce();f.add(Z(ve(Tt(l,c,h-.004,.015),.5),a));for(let _ of[0,1]){let x=Z(new nt.PlaneGeometry(l-.02,c-.02),o,0,0,(_?-1:1)*(h/2+.001));_&&(x.rotation.y=Pt),f.add(x)}let u=Vi(.35,{},9067060),d=[];for(let _ of[-1,1]){f.add(Z(ve(Tt(.17,1.26,.27,.025),.5),a,_*(l/2+.05),0,0));for(let x of[-.5,.5]){f.add(Z(ve(Tt(.36,.13,.285,.008),1),u,_*(l/2-.02),x,0));for(let m of[-.12,0,.12])for(let S of[-1,1])d.push([_*(l/2-.02)+m,x,S*.144])}}f.add(rs(new nt.SphereGeometry(.013,10,8),u,d)),f.position.y=.8,f.rotation.x=-.16;let p=ce();for(let _ of[-1,1])p.add(Z(Tt(.14,.1,.9,.02),Fn(),_*1.1,.05,0),Z(te(Tt(.12,.62,.07,.02),0,.31,0,0,-.16),Fn(),_*1.1,.07,-.2)),p.add(Z(Tt(.12,.1,.07,.02),Fn(),_*1.1,.15,.2));return{g:ce(f,p),pins:[[-.2,1.05,.05],[1.76,.82,.14],[.8,.45,.14]],n:[[0,0,1],[.3,0,1],[0,0,1]],pitch:.08,yaw:-.3}}function xc(s,t,e,n="#e2d3b0"){let i=new Rn(s,t,n,128),r=le(91,4,6),o=le(92,64,2),a=le(93,8,5);return e(i.c,s,t),i.noise((l,c,h,f,u)=>{let d=ie(r,l,c),p=ie(o,l*2,c*2),_=Math.min(l,c,1-l,1-c),x=.86+d*.22+(p-.5)*.08-Ge(.07,0,_)*.14,m=Ge(.6,.78,ie(a,l,c))*.22;return[...Ce([h*x,f*x,u*x*.98],[150,112,66],m),110+p*40]}),i.mat({roughness:.92,bumpScale:1,sheen:.2})}function ux(s,t,e){let o=ce(),a=c=>.13*(1-.15*c)+.085*Math.sin(Pt*Math.min(1,c*1.12))*(1-c)*1.5-.085*Math.exp(-c*16),l=ri({color:13482383,roughness:.95});for(let c of[1,-1]){o.add(Z(he(40,20,(f,u)=>{let d=c>0?f:1-f;return[c*d*1.25,a(d),(.5-u)*1.78]}),c>0?t:s));let h=[];for(let f=0;f<9;f++){let u=f/9;h.push(he(24,1,(d,p)=>[c*(c>0?d:1-d)*(1.25-.004*(f%2)),a(c>0?d:1-d)*Ft(u,u+.1,p)+.01,1.78/2-.003*(f%2)]),he(24,1,(d,p)=>[c*(c>0?1-d:d)*(1.25-.004*(f%2)),a(c>0?1-d:d)*Ft(u,u+.1,p)+.01,-1.78/2+.003*(f%2)]),he(1,1,(d,p)=>[c*(1.25-.004*(f%2)),a(1)*Ft(u,u+.1,p)+.01,c*(.5-d)*1.78]))}o.add(Z(Ve(h),l))}return o.add(Z(ve(Tt(1.25*2+.08,.03,1.78+.07,.012),.8),e)),o.children[o.children.length-1].position.y=-.005,o}var sd=(s,t,e,n,i={})=>{let r=n.length,o=70,a=(t-o*2)/r;s.strokeStyle="#2a211a",s.lineWidth=7,s.strokeRect(o,o+20,t-o*2,e-o*2-40),s.lineWidth=2.5;for(let c=1;c<r;c++)s.beginPath(),s.moveTo(o+c*a,o+20),s.lineTo(o+c*a,e-o-20),s.stroke();s.fillStyle="#1d1713",s.textAlign="center",s.textBaseline="middle";let l=Si(i.seed||1);n.forEach((c,h)=>{let f=t-o-(h+.5)*a,u=i.fs||a*.74,d=i.step||u*1.14,p=o+34+d*.5;for(let _ of c){if(_==="|"){p+=d*.5;continue}s.font=`${i.wt||700} ${u}px ${si}`,s.save(),s.translate(f+(l()-.5)*4*(i.jit||0),p),s.rotate((l()-.5)*.05*(i.jit||0)),s.globalAlpha=.84+l()*.16,s.fillText(_,0,0),s.restore(),p+=d}})},Mp=s=>{let t=le(94,32,3);return Yn(Gn(256,(e,n)=>{let i=ie(t,e,n),r=Math.abs((e*10+n*10)%1-.5)<.06||Math.abs((e*10-n*10+10)%1-.5)<.06;return[Ce(s.map(o=>o*.8),s,i),i*.6+(r?.4:0),.8,0]}),{bumpScale:2})};function dx(){let s=xc(1024,1456,(o,a,l)=>sd(o,a,l,["宣光七年丁巳七月日","淸州牧外興德寺鑄字印施","","緣化門人釋璨達湛","施主比丘尼妙德","","",""],{jit:1.6,fs:84,step:104,seed:3})),t=xc(1024,1456,(o,a,l)=>sd(o,a,l,["白雲和尙抄錄佛祖直","指心體要節卷下","","直指人心見性成佛","心卽是佛佛卽是心","離心無佛離佛無心","",""],{jit:1.6,fs:84,step:116,seed:5})),e=ux(s,t,Mp([168,122,58])),n=ce(e);e.position.set(0,.42,-.1),e.rotation.x=.42;let i=Z(te(Tt(2.3,.09,1.7,.03),0,0,0,0,.42),Fn(),0,.33,-.1);n.add(i,Z(Tt(1.9,.5,.5,.03),Fn(),0,.22,-.55),Z(Tt(2.4,.06,1.9,.02),Fn(),0,0,.1));let r=Vi(.18,{},9071162);return"直指心體要節".split("").forEach((o,a)=>{let l=new Rn(256,256,"#6e552f",40);l.both(h=>{h.save(),h.translate(256,0),h.scale(-1,1),h.textAlign="center",h.textBaseline="middle",h.font=`700 200px ${si}`,h.fillText(o,128,134),h.restore()},"#d9b36a",240);let c=ce(Z(ve(Tt(.24,.2,.24,.012),1.4),r),Z(new nt.PlaneGeometry(.215,.215).rotateX(-Pt/2).translate(0,.1015,0),l.mat({metalness:.9,roughness:.35,bumpScale:7})));c.position.set(-.85+a*.34,.17,1.12+a%2*.03),c.rotation.set(.55,(a-2.5)*.08,0),n.add(c)}),n.add(Z(te(Tt(2.2,.1,.42,.02),0,0,0,0,.55),Fn(),0,.03,1.12)),{g:n,pins:[[-.95,.78,-.05],[.7,.8,-.1],[-.17,.32,1.15]],n:[[0,1,.4],[0,1,.4],[0,1,.4]],pitch:.42,yaw:0,sway:.55}}function fx(){let s=xc(1024,1456,(l,c,h)=>sd(l,c,h,["訓民正音","國之語音|異乎中國|與文字","不相流通|故愚民|有所欲言","而終不得伸其情者|多矣","予爲此憫然|新制二十八字","欲使人人易習|便於日用耳",""],{fs:92,step:108,seed:7,wt:600})),t=xc(1024,1456,(l,c,h)=>{sd(l,c,h,["","|牙音|如君字初發聲","並書|如虯字初發聲","","|牙音|如快字初發聲","","|牙音|如業字初發聲"],{fs:92,step:112,seed:8,wt:600});let f=(c-140)/7;l.strokeStyle=l.fillStyle="#17110d",l.lineWidth=17,l.lineCap="butt";let u=p=>c-70-(p+.5)*f,d=(p,_)=>{l.beginPath(),l.moveTo(p-38,_-32),l.lineTo(p+34,_-32),l.lineTo(p+34,_+40),l.stroke()};d(u(1),148),d(u(4),148),l.beginPath(),l.moveTo(u(4)-34,150),l.lineTo(u(4)+34,150),l.stroke(),l.beginPath(),l.arc(u(6),160,30,0,Rt),l.stroke(),l.beginPath(),l.moveTo(u(6),132),l.lineTo(u(6),104),l.stroke()}),e=ux(t,s,Mp([150,104,44])),n=ce(e);e.position.set(0,.44,0),e.rotation.x=.5,n.add(Z(te(Tt(2.3,.09,1.7,.03),0,0,0,0,.5),Fn(),0,.35,0),Z(Tt(1.9,.62,.5,.03),Fn(),0,.28,-.5),Z(Tt(2.4,.06,1.9,.02),Fn(),0,0,.1));let i=vr({bumpScale:.5}),r=[],o=(l,c,h,f)=>te(Tt(h,f,.05,.008),l,c,0);return[[o(0,.1,.22,.045),o(.09,0,.045,.24)],[o(-.09,0,.045,.24),o(0,-.1,.22,.045)],[o(-.09,0,.045,.24),o(.09,0,.045,.24),o(0,.1,.22,.045),o(0,-.1,.22,.045)],[te(Tt(.045,.27,.05,.008),0,0,0,0,0,-.45).translate(-.055,0,0),te(Tt(.045,.27,.05,.008),0,0,0,0,0,.45).translate(.055,0,0)],[new nt.TorusGeometry(.095,.025,12,48)],[new nt.SphereGeometry(.05,24,16)],[o(0,0,.24,.045)],[o(0,0,.045,.24)]].forEach((l,c)=>{let h=Z(Ve(l),i,(c-3.5)*.33+(c>4?.06:-.06),.24,1.12);h.rotation.x=-.25,n.add(h)}),n.add(Z(Tt(2.8,.09,.3,.02),Fn(),0,.06,1.12)),{g:n,pins:[[.95,.8,.1],[-.72,.84,0],[-1.2,.32,1.16]],n:[[0,1,.5],[0,1,.5],[0,.3,1]],pitch:.4,yaw:0,sway:.55}}function px(){let s=Vi(.18,{bumpScale:1},6508591),t=bi(10722704,{bumpScale:3}),e=ce(),n=.4,i=.66;for(let d=0;d<3;d++){let p=1.42+d*i;if(e.add(Z(ve(en([[n,0],[n,i*.5],[n,i-.03]],96,8),.8).translate(0,p,0),s)),d<2)for(let _ of[-.05,0,.05])e.add(Z(new nt.TorusGeometry(n+.014,.021,12,96).rotateX(Pt/2),s,0,p+i-.03+_,0))}e.add(Z(new nt.TorusGeometry(n+.012,.028,14,96).rotateX(Pt/2),s,0,1.42+3*i-.03,0),Z(new nt.TorusGeometry(n+.012,.028,14,96).rotateX(Pt/2),s,0,1.44,0));let r=s.clone();r.side=nt.BackSide,e.add(Z(new nt.CylinderGeometry(n-.035,n-.035,1.9,64,1,!0),r,0,2.44,0));let o=Z(new nt.CircleGeometry(n-.036,64).rotateX(-Pt/2),ri({color:1454410,roughness:.04,metalness:.1,clearcoat:1}),0,3.12,0);e.add(o);let a=new Rn(256,1024,"#6b4a2a",128);a.both(d=>{for(let p=0;p<40;p++)d.fillRect(0,20+p*25,p%5?90:170,5)},"#e9d9a8",60);let l=Z(Tt(.075,1.5,.03,.006),a.mat({roughness:.6}),.12,3,.05);l.rotation.z=-.03,e.add(l);let c=new Rn(1024,768,"#a39d90",170);c.both(d=>{d.textAlign="center",d.textBaseline="middle",d.font=`700 250px ${si}`,["測","雨","臺"].forEach((p,_)=>d.fillText(p,790-_*280,390))},"#4a463e",30);let h=le(3,4,6),f=le(8,64,2);c.noise((d,p,_,x,m,S)=>{let M=.72+ie(h,d,p)*.45+(ie(f,d,p)-.5)*.3;return[_*M,x*M,m*M,Ie((S+(ie(f,d,p)-.5)*50)/255)*255]});let u=Z(ve(Tt(1.5,1.05,1.3,.035,3),.55),t,0,.73,0);return e.add(u,Z(ve(Tt(1.75,.22,1.55,.03,3),.55),t,0,.11,0)),e.add(Z(new nt.PlaneGeometry(1.4,.95),c.mat({bumpScale:5,roughness:.9}),0,.73,.6515)),e.add(Z(en([[.56,1.22],[.56,1.3],[.5,1.32],[.43,1.31]],64,20),t)),e.add(Z(new nt.CylinderGeometry(.5,.5,.1,48),t,0,1.25,0)),e.add(Z(new nt.CylinderGeometry(.38,.38,.08,48),s,0,1.4,0)),{g:e,pins:[[.12,3.6,.07],[.02,2.08,.43],[0,.73,.67]],pitch:.16,yaw:-.25}}function mx(){let s=gc({bumpScale:.7},3420207,.12),t=ri({color:15131348,metalness:1,roughness:.28}),e=ce(),n=1,i=ce(),r=37.5*Pt/180,o=(v,b,g=n)=>{let w=Math.asin(Math.sin(r)*Math.sin(b)+Math.cos(r)*Math.cos(b)*Math.cos(v)),R=-Math.cos(b)*Math.sin(v),A=Math.cos(r)*Math.sin(b)-Math.sin(r)*Math.cos(b)*Math.cos(v),T=Math.sin(w);return[-R*g,-T*g,A*g]},a=[],l=(v,b,g)=>{let w=[];for(let R=0;R<=b;R++){let A=v(R/b);A[1]<-.012?w.push(A):(w.length>2&&a.push(Ne(w,g,w.length*2,6)),w=[])}w.length>2&&a.push(Ne(w,g,w.length*2,6))},c=23.44*Pt/180;for(let v=0;v<=12;v++){let b=Math.asin(Math.sin(c)*Math.cos(v*Pt/12));l(g=>o(Ft(-Pt*.62,Pt*.62,g),b,n-.004),60,v%6?.0042:.0068)}for(let v=-24;v<=24;v++){let b=v*Pt/48,g=v%4===0;l(w=>o(b,Ft(-c,c,w),n-.004),24,g?.0072:.0028)}i.add(Z(Ve(a),t));let h=Z(new nt.SphereGeometry(n,96,48,0,Rt,Pt/2,Pt/2),Object.assign(s.clone(),{side:nt.BackSide}));i.add(h),i.add(Z(en([[0,-1.1],[.35,-1.05],[.74,-.82],[1,-.46],[1.1,-.05],[1.2,-.03],[1.24,0],[1.24,.055]],128,80),s));let f=is(2048,2048),u=f.getContext("2d");u.fillStyle="#262424",u.fillRect(0,0,2048,2048),u.translate(1024,1024),u.strokeStyle=u.fillStyle="#e8e2cf";let d=1024/1.25;u.lineWidth=5;for(let v of[1.035,1.2])u.beginPath(),u.arc(0,0,v*d,0,Rt),u.stroke();let p="子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬";u.textAlign="center",u.textBaseline="middle";for(let v=0;v<24;v++)u.save(),u.rotate(v/24*Rt),u.font=`700 88px ${si}`,u.translate(0,-1.118*d),u.fillText(p[v],0,0),u.restore(),u.save(),u.rotate((v+.5)/24*Rt),u.fillRect(-2,-1.2*d,4,.165*d),u.restore();let _=ss(f,1),x=new nt.RingGeometry(.998,1.24,160,1),m=x.attributes.position,S=x.attributes.uv;for(let v=0;v<m.count;v++)S.setXY(v,.5+m.getX(v)/2.5,.5+m.getY(v)/2.5);x.rotateX(-Pt/2),i.add(Z(x,ri({map:_,metalness:.55,roughness:.38}),0,.056,0),Z(new nt.CylinderGeometry(1,1,.06,128,1,!0),Object.assign(s.clone(),{side:nt.BackSide}),0,.027,0));let M=[0,-Math.sin(r)*.985,Math.cos(r)*.985];i.add(Z(Ne([M,M.map(v=>v*.5),[0,0,0]],v=>.034*(1-v*.96),40,14),t),Z(_n((v,b,g)=>{let w=xn(v,b,g,0,0,0,.07);for(let R=0;R<6;R++)w=ee(w,xn(v,b,g,Math.cos(R*Rt/6)*.07,0,Math.sin(R*Rt/6)*.07,.035),.02);return w},[-.14,-.1,-.14],[.14,.1,.14],26).rotateX(-r).translate(M[0],M[1],M[2]),t)),i.position.y=1.55,e.add(i);let y=[];for(let v=0;v<4;v++){let b=v*Rt/4+Pt/4,g=Math.sin(b),w=Math.cos(b);y.push(Ne([[g*1.13,1.52,w*1.13],[g*1.2,1.2,w*1.2],[g*1.02,.8,w*1.02],[g*1.1,.45,w*1.1],[g*1.18,.22,w*1.18]],R=>.085+.025*Math.cos(R*9),50,14)),y.push(Ne([[g*1.16,1.28,w*1.16],[g*1.36,1.22,w*1.36],[g*1.34,1.02,w*1.34]],R=>.05*(1-R*.7),16,8),Ne([[g*1.04,.82,w*1.04],[g*1.26,.8,w*1.26],[g*1.24,.62,w*1.24]],R=>.045*(1-R*.7),16,8)),y.push(_n((R,A,T)=>{let P=Ue(R,A,T,0,0,0,.1,.1,.12);P=ee(P,Ue(R,A,T,0,-.04,.11,.065,.05,.08),.04);for(let I of[-1,1])P=ee(P,xn(R,A,T,I*.06,.055,.05,.03),.015),P=ee(P,Re(R,A,T,[I*.05,.06,-.04],[I*.1,.15,-.12],.022,.008),.02);return P},[-.17,-.14,-.18],[.17,.2,.22],34).rotateY(b).translate(g*1.24,1.42,w*1.24)),y.push(ve(Tt(.2,.16,1.5,.03).translate(0,.1,.62).rotateY(b),.5)),y.push(new nt.CylinderGeometry(.19,.21,.2,24).translate(g*1.24,.11,w*1.24))}return y.push(new nt.CylinderGeometry(.28,.3,.2,32).translate(0,.11,0)),e.add(Z(ve(Ve(y),.6),s)),{g:e,pins:[[0,1.53,.02],[0,.79,-.58],[1.08,1.62,.35]],n:[[0,1,0],[0,1,.6],[0,1,0]],pitch:.66,yaw:.42,sway:.7}}function gx(){let s=Ls(9067572,4861208,{bumpScale:3}),t=Ls(7029543,3416079,{bumpScale:3}),e=Ls(9067572,5912607,{bumpScale:1},1),n=ce(),i=2,r=T=>.74*(1-Math.max(0,T/i)**3*.42-Math.max(0,-T/i)**3*.24),o=T=>.78+.12*(T/i)**2,a=(T,P,I,N)=>Yn(Gn(512,(F,G)=>{let z=le(14,4,6),J=le(17,8,5),k=G*P,q=Math.floor(k),ot=F*T+q%3*.37,pt=k-q,Vt=Math.floor(ot),Y=ot-Vt,ut=ie(J,F*2+q*.13,G*14),It=ie(z,F+q*.31,G+Vt*.2),Gt=Math.min(pt*P,1)&&(pt<.06||pt>.96||Y<.012)?0:1,yt=Ie(ut*.6+It*.5);return[Ce([30,18,10],Ce(N,I,yt),Gt),Gt*(.5+ut*.4),.72,0]}),{bumpScale:5}),l=a(3,6,[150,104,62],[84,54,30]),c=T=>he(80,24,(P,I)=>{let N=Ft(-i,i,T>0?1-P:P),F=o(N)*I,G=r(N)*.62,z=Ft(G,r(N),Math.sin(I*Pt/2))+.012*Math.sin(I*12);return[T*z,.05+F+.1*(1-I)*Math.max(0,Math.abs(N/i)-.6)*2,N]},(P,I)=>[P*2,I]);n.add(Z(c(1),l),Z(c(-1),l));for(let T of[1,-1])n.add(Z(he(16,16,(P,I)=>{let N=T*i,F=(P-.5)*2*T,G=Ft(r(N)*.62,r(N),Math.sin(I*Pt/2));return[F*G,.05+o(N)*I+.08*(1-I),N+T*0]},(P,I)=>[P*.5,I]),l));n.add(Z(he(16,20,(T,P)=>{let I=Ft(i,-i,P);return[(T-.5)*2*r(I),.05+o(I),I]}),t)),n.add(Z(he(16,20,(T,P)=>{let I=Ft(-i,i,P);return[(T-.5)*2*r(I)*.62,.09+.2*Math.max(0,Math.abs(I/i)-.6),I]}),t));let h=T=>.98*(1-Math.max(0,T/i)**4*.16-Math.max(0,-T/i)**4*.1),f=.86,u=1.28,d=1.86;n.add(Z(ve(Tt(2.08,.09,d*2+.1,.02),.5),t,0,f,0));let p=a(6,1.5,[142,96,56],[82,52,28]);for(let T of[1,-1])n.add(Z(he(60,4,(P,I)=>{let N=Ft(-d,d,T>0?1-P:P);return[T*h(N),Ft(f,u,I),N]},(P,I)=>[P*2,I*.7]),p));for(let T of[1,-1])n.add(Z(he(12,4,(P,I)=>[(P-.5)*2*T*h(T*d),Ft(f,u,I),T*d],(P,I)=>[P,I*.7]),p));let _=[],x=[],m=[],S=gc({},2828842);for(let T of[1,-1]){for(let P=0;P<=12;P++){let I=Ft(-d,d,P/12);_.push(te(Tt(.05,.48,.06,.008),T*(h(I)+.015),1.06,I))}for(let P=0;P<6;P++){let I=Ft(-d,d,(P*2+1.5)/12);x.push(te(Tt(.03,.2,.2,.006),T*(h(I)+.008),1.08,I)),m.push(new nt.CylinderGeometry(.045,.055,.28,18).rotateZ(Pt/2).translate(T*(h(I)+.08),1.08,I),new nt.TorusGeometry(.05,.013,8,20).rotateY(Pt/2).translate(T*(h(I)+.2),1.08,I))}}for(let T of[-.45,.45])x.push(te(Tt(.2,.2,.03,.006),T,1.08,d+.008),te(Tt(.2,.2,.03,.006),T,1.08,-d-.008)),m.push(new nt.CylinderGeometry(.05,.045,.26,18).rotateX(Pt/2).translate(T,1.08,d+.1));n.add(Z(ve(Ve(_),.6),t),Z(Ve(x),ri({color:788486,roughness:1})),Z(ve(Ve(m),1),S));let M=Yn(Gn(512,(T,P)=>{let I=T*6,N=P*6/.866,F=9,G=9;for(let q=-1;q<2;q++)for(let ot=-1;ot<2;ot++){let pt=Math.floor(N)+q,Vt=Math.floor(I)+ot+(pt%2+2)%2*.5,Y=Math.hypot(I-Vt,(N-pt)*.866);Y<F?(G=F,F=Y):Y<G&&(G=Y)}let z=Ge(.02,.13,G-F),J=ie(le(41,4,6),T,P),k=ie(le(42,32,3),T,P);return[Ce([24,20,18],Ce([74,72,66],[122,84,54],Ge(.45,.7,J)),z*(.7+k*.4)),z*.8+k*.2,.48+J*.3,.6]}),{bumpScale:7}),y=(T,P)=>{let I=Ie(1-Math.abs(T)**2.4),N=Ie(1-(Math.abs(P)/(d+.06))**7);return u+.62*Math.pow(I,.62)*Math.pow(N,.4)+0};n.add(Z(he(48,90,(T,P)=>{let I=(T-.5)*2,N=Ft(d+.05,-d-.05,P);return[I*(h(N)+.06),y(I,N),N]},(T,P)=>[T*1,P*1.9]),M)),n.add(Z(ve(Tt(.12,.08,d*1.72,.02),.5),t,0,u+.62,0));let v=[];for(let T=0;T<17;T++)for(let P of[-.86,-.66,-.45,-.24,.24,.45,.66,.86]){let I=Ft(-1.62,1.62,(T+Math.round(Math.abs(P)*10)%2*.5)/16.5),N=y(P,I),F=(y(P+.02,I)-y(P-.02,I))/.04;v.push([P*(h(I)+.06),N+.045,I,0,0,Math.atan(F)*.8])}n.add(rs(new nt.ConeGeometry(.017,.15,8),ri({color:12172480,metalness:1,roughness:.3}),v));let b=Ls(10119732,5911830,{bumpScale:2});n.add(Z(ve(Ne([[0,1.05,1.7],[0,1.18,2.05],[0,1.42,2.3],[0,1.6,2.42]],T=>.19-T*.04,30,16),.6),b));let g=_n((T,P,I)=>{let N=Math.abs(T),F=Ue(T,P,I,0,.02,0,.2,.19,.24);return F=ee(F,Ue(T,P,I,0,.03,.26,.145,.085,.22),.1),F=ee(F,Ue(T,P,I,0,-.13,.2,.12,.045,.2),.06),F=Math.max(F,-Ue(T,P,I,0,-.055,.34,.105,.042,.24)),F=ee(F,xn(N,P,I,.125,.14,.12,.062),.03),F=ee(F,xn(N,P,I,.06,.1,.44,.042),.03),F=ee(F,Re(N,P,I,[.1,.16,-.06],[.17,.4,-.3],.045,.014),.04),F=ee(F,Re(N,P,I,[.18,.02,-.02],[.33,.08,-.16],.045,.015),.04),F=ee(F,Re(N,P,I,[.11,.05,.4],[.28,-.02,.36],.022,.008),.03),F},[-.38,-.24,-.36],[.38,.46,.54],76,.7);n.add(Z(g,b,0,1.7,2.46));for(let T of[-1,1])n.add(Z(new nt.SphereGeometry(.034,16,12),ri({color:723725,roughness:.1,clearcoat:1}),T*.155,1.85,2.62));n.add(Z(new nt.CylinderGeometry(.034,.04,.22,16).rotateX(Pt/2),S,0,1.648,2.72)),n.add(Z(ve(Ne([[0,1.5,-1.8],[0,1.72,-2.15],[.05,1.62,-2.45],[-.03,1.86,-2.7]],T=>.1*(1-T*.75),30,10),.6),b));let w=[];for(let T of[-1,1])for(let P=0;P<8;P++){let I=Ft(-1.45,1.45,P/7),N=Ve([new nt.CylinderGeometry(.018,.022,1.25,8),te(Tt(.1,.5,.022,.008),0,-.8,0)]);N.rotateZ(T*.72).rotateX(0).translate(T*1.3,.5,I),w.push(N)}n.add(Z(ve(Ve(w),.8),e));let R=Yn(Gn(256,(T,P)=>{let I=P*9,N=Math.abs(I%1-.5)>.46?0:1,F=ie(le(94,32,3),T*2,P*2),G=ie(le(14,4,6),T,P);return[Ce([92,62,34],Ce([176,146,96],[212,188,138],G*.7+F*.3),.25+N*.75),.3+N*.3+F*.3,.95,0]}),{bumpScale:3,side:nt.DoubleSide});for(let[T,P,I]of[[.62,2.2,1.25],[-.78,1.95,1.05]]){n.add(Z(ve(new nt.CylinderGeometry(.03,.05,P+.5,14).translate(0,1.6+(P+.5)/2,T),.8),e)),n.add(Z(he(16,20,(F,G)=>{let z=(F-.5)*I,J=2.12+G*(P-.45);return[z,J,T+.07+.11*Math.sin(F*Pt)*Math.sin(G*Pt*.9+.2)]}),R));let N=[];for(let F=0;F<=9;F++)N.push(new nt.CylinderGeometry(.011,.011,I+.06,6).rotateZ(Pt/2).translate(0,2.12+F/9*(P-.45),T+.06));n.add(Z(Ve(N),t))}for(let T of[-1,1])n.add(Z(ve(Tt(.14,.16,3,.02),.5),Fn(),T*.3,-.03,0));let A=ce(n);return n.position.y=.1,{g:A,pins:[[.06,1.78,2.86],[.55,1.86,.3],[1.06,1.18,.62]],n:[[0,.2,1],[.3,1,0],[1,.1,0]],pitch:.16,yaw:.75}}function xx(){let e=M=>(43.15-M)/10.25*2520+60,n=M=>(M-123.75)/7.599999999999994*1416+60,i=([M,y])=>[n(M),e(y)],r=[[124.4,40],[124.95,39.6],[125.4,39.5],[125.15,39.1],[125.2,38.65],[124.9,38.45],[124.75,38.1],[125.3,37.75],[125.8,37.9],[126.2,37.75],[126.6,37.7],[126.65,37.35],[126.85,37.1],[126.5,37],[126.15,36.8],[126.4,36.45],[126.55,36.1],[126.75,35.95],[126.5,35.55],[126.35,35.2],[126.3,34.8],[126.5,34.35],[126.8,34.4],[127.3,34.5],[127.6,34.7],[127.9,34.9],[128.4,34.85],[128.7,35],[129.1,35.1],[129.35,35.45],[129.5,35.8],[129.55,36.05],[129.4,36.1],[129.43,36.7],[129.35,37.1],[129,37.6],[128.6,38.1],[128.3,38.6],[127.8,39],[127.4,39.3],[127.6,39.75],[128.2,40],[128.9,40.4],[129.25,40.7],[129.7,41],[129.75,41.6],[130.2,42.2],[130.65,42.3],[130.4,42.7],[130,42.97],[129.7,42.45],[129.2,42.2],[128.6,42],[128.1,42],[127.5,41.5],[126.9,41.75],[126.4,41.35],[125.9,40.9],[125.3,40.55],[124.8,40.2]].map(i),o=Si(17),a=(M,y,v,b=3)=>{let g=M;for(let w=0;w<b;w++){let R=[];for(let A=0;A<g.length-(y?0:1);A++){let T=g[A],P=g[(A+1)%g.length],I=Math.hypot(T[0]-P[0],T[1]-P[1]);R.push(T,[(T[0]+P[0])/2+(o()-.5)*I*v,(T[1]+P[1])/2+(o()-.5)*I*v])}y||R.push(g[g.length-1]),g=R,v*=.85}return g},l=xc(1536,2640,M=>{M.lineJoin=M.lineCap="round";let y=a(r,1,.34),v=T=>{M.beginPath(),T.forEach((P,I)=>I?M.lineTo(...P):M.moveTo(...P))};v(y),M.closePath(),M.fillStyle="rgba(250,242,218,.95)",M.fill(),M.strokeStyle="#1f1813",M.lineWidth=8,M.stroke();let b=(T,P,I,N,F=0)=>{M.beginPath();let[G,z]=i([T,P]);M.ellipse(G,z,I,N,F,0,Rt),M.fill(),M.stroke()};M.lineWidth=4,b(126.55,33.38,78,40,-.15),b(130.87,37.5,16,14),b(126.3,34.45,20,14),b(127.95,34.78,22,14),b(128.62,34.85,22,26),b(126.4,37.7,14,20),b(126.4,36.5,9,22),b(125,37.95,12,7);for(let T=0;T<40;T++)b(125.85+o()*2.3,34.2+o()*.45,3+o()*5,3+o()*4);let g=T=>{let P=a(T.map(i),0,.5,4);v(P),M.strokeStyle="#2d3d4a",M.lineWidth=7,M.stroke(),M.strokeStyle="#e8dab6",M.lineWidth=2.4,M.stroke()};[[[126.6,37.72],[126.95,37.52],[127.3,37.52],[127.7,37.3],[127.95,37],[128.4,37.15],[128.7,37.4]],[[127.3,37.52],[127.7,37.88],[127.95,38.25]],[[126.6,37.75],[126.9,38],[127.1,38.4]],[[128.95,35.1],[128.75,35.4],[128.4,35.55],[128.4,36],[128.3,36.4],[128.75,36.6],[129,36.95]],[[126.75,36],[127,36.25],[127.4,36.45],[127.65,36.1],[127.5,35.75]],[[125.25,38.7],[125.7,39],[126.2,39.4],[126.8,40]],[[125.4,39.6],[125.8,39.9],[126.5,40.4]],[[126.4,34.8],[126.75,35.05],[126.9,35.3]],[[127.75,34.95],[127.5,35.25],[127.3,35.6]]].forEach(g);let w=(T,P)=>{let I=a(T.map(i),0,.42,4);v(I),M.strokeStyle="#17110d",M.lineWidth=5*P,M.stroke(),M.fillStyle="#17110d";for(let N=0;N<I.length-1;N++){let[F,G]=I[N],[z,J]=I[N+1],k=Math.atan2(J-G,z-F),q=Math.max(1,Math.round(Math.hypot(z-F,J-G)/(9*P)));for(let ot=0;ot<q;ot++){let pt=ot/q,Vt=Ft(F,z,pt),Y=Ft(G,J,pt),ut=(9+o()*9)*P;for(let It of[-1,1])M.beginPath(),M.moveTo(Vt-Math.cos(k)*5*P,Y-Math.sin(k)*5*P),M.lineTo(Vt-Math.sin(k)*ut*It,Y+Math.cos(k)*ut*It),M.lineTo(Vt+Math.cos(k)*5*P,Y+Math.sin(k)*5*P),M.fill()}}};w([[128.1,41.98],[128.25,41.5],[127.7,41],[127.4,40.6],[126.95,40.1],[126.85,39.6],[127.1,39.15],[127.6,38.75],[128.25,38.35],[128.55,37.9],[128.75,37.4],[128.95,37.1],[128.5,36.9],[127.95,36.6],[127.9,36.2],[127.7,35.8],[127.7,35.35]],1.15),[[[128.25,41.5],[129,41.6],[129.4,42.1]],[[127.4,40.6],[126.6,40.8],[125.8,40.4]],[[126.85,39.6],[126.2,39],[125.6,38.4]],[[127.6,38.75],[127.3,38.1],[126.95,37.72]],[[127.95,36.6],[127.3,36.95],[126.7,36.65]],[[128.95,37.1],[129.15,36.4],[129.1,35.7],[129.05,35.3]],[[127.7,35.8],[127.1,35.5],[126.8,35],[127.1,34.7]],[[127.7,35.35],[128.2,35.2],[128.7,35.2]],[[128.2,41.2],[128.7,40.8],[129.2,41.1]],[[127,41.2],[126.8,41.5]]].forEach(T=>w(T,.68));let R=T=>{for(let P=0;P<T.length-1;P++){let I=i(T[P]),N=i(T[P+1]),F=Math.hypot(I[0]-N[0],I[1]-N[1]),G=Math.round(F/11);M.strokeStyle=M.fillStyle="#5a2a1c",M.lineWidth=1.8,M.beginPath(),M.moveTo(...I),M.lineTo(...N),M.stroke();let z=-(N[1]-I[1])/F,J=(N[0]-I[0])/F;for(let k=1;k<G;k++){let q=Ft(I[0],N[0],k/G),ot=Ft(I[1],N[1],k/G);M.beginPath(),M.moveTo(q-z*5,ot-J*5),M.lineTo(q+z*5,ot+J*5),M.stroke()}}},A=[126.98,37.57];[[A,[126.55,37.97],[126,38.5],[125.75,39.02],[125.2,39.7],[124.5,40.1]],[A,[127.2,38.3],[127.45,39.15],[127.55,39.9],[128.9,40.55],[129.6,41.5],[130.3,42.6]],[A,[127.4,37.3],[127.9,36.97],[128.2,36.4],[128.6,35.87],[129.05,35.2]],[A,[127.1,36.8],[127.1,36.45],[127.15,35.82],[126.9,35.15],[126.6,34.57]],[A,[127.7,37.45],[128.2,37.4],[128.9,37.75]],[[128.6,35.87],[129.2,35.85]],[[127.15,35.82],[127.4,35.4],[128.1,35.18]]].forEach(R),M.textAlign="center",M.textBaseline="middle",[["京",126.98,37.57],["平壤",125.75,39.02],["開城",126.55,37.97],["咸興",127.55,39.92],["義州",124.55,40.15],["江陵",128.88,37.75],["公州",127.1,36.45],["全州",127.15,35.82],["慶州",129.2,35.85],["大邱",128.6,35.87],["東萊",129.05,35.22],["羅州",126.72,35.02],["濟州",126.52,33.42],["海州",125.7,38.05],["安東",128.7,36.57],["忠州",127.93,36.97],["鏡城",129.6,41.55],["晋州",128.1,35.18]].forEach(([T,P,I],N)=>{let[F,G]=i([P,I]);M.fillStyle="#efe2bf",M.strokeStyle="#1d1511",M.lineWidth=3;let z=N?26*T.length+8:40;M.beginPath(),N?M.roundRect(F-z/2,G-17,z,34,15):M.rect(F-20,G-20,40,40),M.fill(),M.stroke(),M.fillStyle="#1d1511",M.font=`700 ${N?24:30}px ${si}`,M.fillText(T,F,G+1)}),M.font=`700 92px ${si}`,M.fillStyle="#1d1511","大東輿地圖".split("").forEach((T,P)=>M.fillText(T,1416,1130+P*108-1010+800)),M.strokeStyle="rgba(60,40,20,.28)",M.lineWidth=3;for(let T=1;T<22;T++)M.beginPath(),M.moveTo(0,T*2640/22),M.lineTo(1536,T*2640/22),M.stroke();for(let T=1;T<16;T++)M.strokeStyle="rgba(60,40,20,.13)",M.beginPath(),M.moveTo(T*1536/16,0),M.lineTo(T*1536/16,2640),M.stroke()},"#cdb88c"),c=2,h=c*2640/1536,f=[],u=ce(),d=[];for(let M=0;M<22;M++){let y=M/22,v=(M+1)/22-.0012,b=Math.sin(M*12.9)*.006,g=w=>{let R=w*8%1;return .045*(1-Math.abs(R*2-1))+b};f.push(he(64,1,(w,R)=>[(w-.5)*c,(1-Ft(v,y,R))*h,g(Math.min(w,.9999))],(w,R)=>[w,1-Ft(v,y,R)])),d.push(he(64,1,(w,R)=>[(.5-w)*c,(1-Ft(v,y,R))*h,g(Math.min(1-w,.9999))-.006],(w,R)=>[w,R/22+y]))}l.side=nt.FrontSide;let p=ce(Z(Ve(f),l),Z(Ve(d),ri({color:12560500,roughness:.95})),Z(Tt(c+.16,h+.16,.05,.02),Fn(),0,h/2,-.04),Z(Tt(c+.3,.1,.26,.02),Ls(4993568,2167819),0,-.1,.02));p.position.set(-.35,.22,-.2),p.rotation.x=-.1,u.add(p);for(let M of[-1,1])u.add(Z(Tt(.12,.14,1,.03),Fn(),-.35+M*.8,.07,-.2));u.add(Z(te(Tt(.1,2.4,.08,.02),0,1.1,-.85,0,.3),Fn(),-.35,.1,-.2));let _=Mp([44,62,84]),x=ri({color:13482378,roughness:.95}),m=new Rn(256,700,"#e6d8b4",128);m.c.fillStyle="#1d1511",m.c.textAlign="center",m.c.textBaseline="middle",m.c.font=`700 104px ${si}`,"大東輿地圖".split("").forEach((M,y)=>m.c.fillText(M,128,95+y*126));let S=m.mat({roughness:.9,bumpScale:0});for(let M=0;M<4;M++){let y=ce(Z(Tt(.52,.07,.78,.01),x,0,.035,0),Z(ve(Tt(.54,.014,.8,.006),1),_,0,.076,0),Z(ve(Tt(.54,.014,.8,.006),1),_,0,-.004,0),Z(new nt.PlaneGeometry(.15,.5).rotateX(-Pt/2),S,-.14,.0845,-.08));y.position.set(1.12+M%2*.03,.02+M*.09,.62-M%3*.02),y.rotation.y=-.25+M*.07,u.add(y)}return{g:u,pins:[[-.38,2.76,-.42],[-.41,1.6,-.28],[1.13,.42,.62]],n:[[0,0,1],[0,0,1],[0,1,.3]],pitch:.08,yaw:.22,sway:.8}}var nn=(s,t,e,n,i,r,o,a,l,c,h,f=[])=>({id:s,name:t,hanja:e,era:n,group:i,place:r,sum:o,pins:a.map(([u,d])=>({t:u,d})),kw:l,quiz:c,make:h,alias:f}),Sp=["선사·고조선","삼국·남북국","고려","조선"],wi=[nn("comb_pottery","빗살무늬토기","櫛文土器","신석기 시대",0,"서울 암사동 유적 출토품이 대표","신석기 시대를 대표하는 토기. 곡식을 저장하고 음식을 조리하는 데 썼다.",[["빗살무늬","빗처럼 생긴 도구로 찍거나 그은 무늬. 신석기 시대 토기임을 알려 주는 핵심 단서."],["뾰족한 밑","강가나 바닷가의 모래땅에 꽂아 세우기 좋은 형태. 움집 생활 유적과 함께 나온다."],["저장과 조리","농경과 목축이 시작되면서 식량을 저장하고 익혀 먹는 생활이 자리 잡았다."]],["신석기 시대","서울 암사동","움집","가락바퀴","갈돌과 갈판","농경과 목축의 시작"],"이 토기를 만들어 쓴 시대의 생활 모습은?",Yg,["bitsal"]),nn("misongri_pottery","미송리식 토기","美松里式土器","청동기 시대",0,"평안북도 의주 미송리 동굴","항아리 몸통에 목이 길게 올라가는 민무늬 계열 토기. 고조선의 문화 범위를 짐작하게 한다.",[["긴 목","납작한 밑, 둥근 몸통 위로 넓게 벌어지는 긴 목이 올라간다."],["띠 모양 손잡이","몸통 양쪽에 손잡이가 한 쌍 달린 점이 특징이다."],["가로 줄무늬 띠","몸통과 목에 여러 줄을 묶은 선무늬를 둘렀다."]],["청동기 시대","고조선의 문화 범위","비파형 동검","탁자식 고인돌","거친무늬 거울"],"함께 고조선의 문화 범위를 보여 주는 유물은?",Zg,["misongri"]),nn("bipa_dagger","비파형동검","琵琶形銅劍","청동기 시대",0,"만주와 한반도 일대","검몸의 옆선이 악기 비파처럼 부푼 청동검. 고조선의 세력 범위를 짐작하게 하는 대표 유물이다.",[["비파 모양 검몸","아래쪽이 둥글게 부풀고 가운데에 돌기가 있다. 만주와 한반도에 분포하여 고조선의 세력 범위를 짐작하게 한다."],["등대","검몸 한가운데를 지나는 굵은 기둥. 칼날을 받쳐 준다."],["따로 만든 자루","검몸과 자루를 따로 주조해 끼워 맞춘다. 한 번에 주조한 중국식 동검과 다른 점이다."]],["고조선","만주와 한반도","미송리식 토기","탁자식 고인돌","군장의 권위","청동기 시대"],"이 검의 분포로 짐작할 수 있는 나라는?",Qg,["bipa"]),nn("slender_dagger","세형동검","細形銅劍","청동기 후기 · 초기 철기 시대",0,"청천강 이남 한반도 중심","검몸이 좁고 곧은 청동검. 한반도 안에서 독자적으로 발전해 한국식 동검이라고도 부른다.",[["좁고 곧은 검몸","비파형동검보다 날이 가늘고 곧다. 한국식 동검이라고도 부른다."],["검몸의 홈","날 중간 아래를 오목하게 파낸 마디가 있어 비파형동검과 구별된다."],["거푸집","한반도에서 청동기를 직접 만들었음을 보여 주는 증거이다."]],["한국식 동검","거푸집","잔무늬 거울","독자적 청동기 문화","철기의 보급","널무덤과 독무덤"],"거푸집의 출토가 뜻하는 사실은?",tx,["sehyeong"]),nn("dolmen","고인돌(탁자식)","支石墓","청동기 시대",0,"강화 부근리 지석묘가 대표","굄돌을 세우고 거대한 덮개돌을 얹은 청동기 시대의 무덤. 계급 사회의 출현을 보여 준다.",[["거대한 덮개돌","많은 노동력을 동원할 수 있는 지배자가 있었음을 보여 준다."],["높은 굄돌","판돌을 세워 탁자처럼 만든 형식. 주로 한강 이북에 분포해 북방식이라고도 부른다."],["세계유산","고창·화순·강화 고인돌 유적이 2000년 유네스코 세계유산에 등재되었다."]],["계급의 발생","군장","사유 재산","고창·화순·강화","반달돌칼","민무늬토기"],"이 무덤이 보여 주는 사회의 변화는?",ex,["goindol"]),nn("gwanggaeto_stele","광개토대왕릉비","廣開土大王陵碑","고구려 · 414년",1,"중국 지린성 지안","장수왕이 아버지 광개토대왕의 업적을 기리려고 세운 비석. 네 면에 비문을 새겼다.",[["건국 이야기","비문은 시조 추모왕(주몽)이 고구려를 세운 이야기로 시작한다."],["영락과 정복 활동","연호 영락을 쓰고 백제·거란·동부여 등을 공격한 업적을 적었다. 400년 신라에 침입한 왜를 물리친 일도 나온다."],["장수왕이 건립","414년에 세웠다. 비문 끝에는 무덤을 지키는 수묘인에 관한 규정이 있다."]],["장수왕","영락","신라 구원","왜 격퇴","추모왕","호우명 그릇"],"이 비석을 세운 왕은?",nx,["gwanggaeto"]),nn("geumgwan_crown","금관총 금관","金冠塚 金冠","신라",1,"경북 경주 금관총","1921년 경주에서 우연히 발견된 금관. 신라 금관의 존재를 처음 세상에 알렸다.",[["출(出)자 모양 장식","머리띠 앞쪽에 나뭇가지를 닮은 세움 장식을 세 개 세웠다."],["사슴뿔 모양 장식","머리띠 뒤쪽 양옆에 두 개를 세웠다."],["굽은 옥과 달개","비취색 굽은 옥과 둥근 금판을 달아 화려하게 꾸몄다."]],["돌무지덧널무덤","마립간","이사지왕","굽은 옥","천마총","황남대총"],"이 유물이 나온 신라 특유의 무덤 양식은?",ix,["geumgwan","silla_crown"]),nn("baekje_incense_burner","백제 금동대향로","百濟 金銅大香爐","백제 사비 시기",1,"충남 부여 능산리 절터","용이 연꽃을 받치고 그 위로 신선 세계의 산이 솟은 향로. 1993년에 발견되었다.",[["봉황","뚜껑 꼭대기에서 날개를 펴고 있다. 그 아래에는 다섯 악사가 앉아 있다."],["신선의 산","겹겹의 산봉우리에 사람과 동물을 새겼다. 도교의 이상 세계를 보여 준다."],["연꽃 몸체","연꽃잎으로 몸체를 감쌌다. 불교 요소이며 도교와 불교가 어우러진 작품임을 알려 준다."]],["부여 능산리","도교와 불교","사비","성왕","산수무늬 벽돌","사택지적비"],"이 향로에 함께 담긴 두 사상은?",sx,["incense"]),nn("jinmyosu","무령왕릉 진묘수","武寧王陵 石獸","백제 웅진 시기",1,"충남 공주 무령왕릉","무덤을 지키려고 널길에 세워 둔 돌짐승. 1971년 무령왕릉에서 발견되었다.",[["쇠로 만든 뿔","머리 위에 나뭇가지처럼 갈라진 쇠뿔을 꽂았다."],["날개 무늬","몸통 옆에 불꽃 모양 날개를 돋을새김했다."],["무덤의 수호자","나쁜 기운을 막고 무덤을 지키는 상상의 동물. 입에는 붉은 칠의 흔적이 있다."]],["벽돌무덤","중국 남조의 영향","묘지석","22담로","웅진","송산리 고분군"],"이 유물이 나온 무덤의 축조 방식은?",rx,["stone_beast"]),nn("cheomseongdae","첨성대","瞻星臺","신라 선덕여왕",1,"경북 경주 인왕동","천체의 움직임을 관측하던 시설로 전한다. 돌을 원통형으로 쌓아 올렸다.",[["곡선의 몸통","다듬은 돌을 27단으로 쌓았다. 위로 갈수록 부드럽게 좁아진다."],["남쪽 창","몸통 가운데에 네모난 창이 나 있다. 사다리를 걸쳐 드나든 것으로 추정한다."],["우물 정(井)자 돌","꼭대기에 긴 돌을 우물 정자 모양으로 두 단 얹었다."]],["선덕여왕","천문 관측","황룡사 구층 목탑","분황사 모전 석탑","경주 역사 유적 지구"],"이 건축물을 세운 왕 때 만들어진 다른 문화유산은?",ox,["chumsungdae"]),nn("bulguksa_pagodas","석가탑 · 다보탑","釋迦塔 · 多寶塔","통일 신라",1,"경북 경주 불국사","불국사 대웅전 앞에 나란히 선 두 탑. 간결한 석가탑과 화려한 다보탑이 짝을 이룬다.",[["무구정광대다라니경","1966년 석가탑을 수리하다 발견했다. 현존하는 가장 오래된 목판 인쇄물로 꼽힌다."],["독특한 다보탑","사각·팔각·원형을 조합했다. 일반적인 층탑 형식을 벗어난 탑이다."],["삼층 석탑의 전형","이중 기단 위에 삼층을 올린 통일 신라 석탑의 대표 형식이다."]],["김대성","불국사","무구정광대다라니경","이중 기단 삼층","석굴암","경덕왕"],"두 탑 가운데 목판 인쇄물이 나온 탑은?",ax,["seokgatap","dabotap"]),nn("seongdeok_bell","성덕대왕신종","聖德大王神鍾","통일 신라 · 771년",1,"국립경주박물관","경덕왕이 아버지 성덕왕을 기리려고 만들기 시작해 혜공왕 때 완성한 큰 종.",[["음통과 용뉴","용 모양 고리 옆에 대나무 모양의 음통이 있다. 한국 종의 특징이다."],["비천상","연꽃 위에서 무릎을 꿇고 향로를 받든 천인을 돋을새김했다."],["연꽃 돌기","어깨 아래 네 곳에 네모난 구획을 두고 저마다 아홉 개의 연꽃을 넣었다."]],["경덕왕","혜공왕","에밀레종","비천상","음통","상원사 동종"],"이 종을 완성한 왕은?",lx,["emille_bell"]),nn("celadon_maebyeong","청자 상감운학문 매병","靑磁 象嵌雲鶴文 梅甁","고려",2,"간송미술관","비취빛 바탕에 구름과 학을 상감으로 새겨 넣은 매병. 고려청자를 대표한다.",[["상감 기법","무늬를 파내고 흰 흙과 붉은 흙을 메워 구우면 흑백 무늬가 된다. 12세기에 꽃핀 고려의 독창적인 도자 기술이다."],["구름과 학","원 안의 학은 위로, 원 밖의 학은 아래로 난다."],["비색과 매병","맑은 비취색 유약을 입혔다. 어깨가 넓고 아래로 좁아지는 병을 매병이라 한다."]],["상감 청자","비색","강진과 부안","고려도경","12세기 전성기","분청사기로 변화"],"무늬를 파고 다른 흙을 메우는 이 기법의 이름은?",cx,["celadon"]),nn("tripitaka_block","팔만대장경 판","高麗大藏經板","고려 · 1236년~1251년",2,"경남 합천 해인사 장경판전","부처의 힘으로 몽골의 침입을 물리치려는 바람을 담아 새긴 대장경 목판.",[["좌우가 뒤집힌 글자","종이에 찍으면 바르게 나오도록 거꾸로 새겼다. 글씨가 고르고 틀린 글자가 적기로 이름나 있다."],["마구리","판의 양 끝에 각목을 끼우고 금속판으로 고정해 뒤틀림을 막았다."],["세계기록유산","경판은 2007년 세계기록유산, 보관 건물인 장경판전은 1995년 세계유산이 되었다."]],["몽골의 침입","최우","대장도감","강화도","합천 해인사","장경판전"],"이 판을 새긴 까닭은?",hx,["palman"]),nn("jikji","직지심체요절","直指心體要節","고려 · 1377년",2,"프랑스 국립도서관","청주 흥덕사에서 금속 활자로 찍은 책. 현존하는 가장 오래된 금속 활자본이다.",[["간행 기록","책 끝에 1377년 청주 흥덕사에서 금속 활자로 찍었다는 기록이 있다."],["선불교의 가르침","승려 백운화상이 부처와 고승의 가르침을 간추려 엮었다. 현재 하권만 전한다."],["금속 활자","모형은 활자의 형태를 재현한 것이다. 글자는 좌우가 뒤집혀 있다."]],["청주 흥덕사","금속 활자","박병선","프랑스 국립도서관","세계기록유산","백운화상"],"이 책을 찍은 절의 이름은?",dx,["jikji_book"]),nn("hunminjeongeum","훈민정음 해례본","訓民正音 解例本","조선 세종 · 1446년",3,"간송미술관","새 글자를 만든 까닭과 글자의 원리, 쓰는 법을 풀어 쓴 책.",[["세종의 서문","우리말이 중국과 달라 백성이 뜻을 펴지 못하므로 스물여덟 글자를 만든다고 밝혔다."],["글자의 풀이","첫소리와 가운뎃소리, 끝소리의 예를 들어 쓰는 법을 설명했다."],["제자 원리","자음 기본자는 발음 기관을, 모음 기본자는 하늘·땅·사람을 본떴다."]],["세종","집현전","정인지","용비어천가","전형필","세계기록유산"],"모음의 기본 글자 셋이 본뜬 것은?",fx,["hangul"]),nn("cheugugi","측우기","測雨器","조선 세종 · 1441년~1442년",3,"공주 충청감영 측우기가 현존","빗물을 받아 강우량을 재던 기구. 전국에서 같은 규격으로 비의 양을 재고 보고했다.",[["주척","그릇에 고인 빗물의 깊이를 자로 쟀다."],["원통형 그릇","1441년에 세자(뒷날의 문종)가 고안하고 이듬해 규격과 이름을 정했다. 현존품은 세 부분을 맞추어 세운다."],["측우대","측우기를 올려놓는 돌 받침. 땅에서 튄 빗물이 들어가지 않게 한다."]],["세종","문종","농업 발전","서운관","농사직설","칠정산"],"이 기구로 잰 것은 무엇인가?",px,["rain_gauge"]),nn("angbuilgu","앙부일구","仰釜日晷","조선 세종 · 1434년",3,"국립고궁박물관 등","솥을 받쳐 놓은 듯한 모양의 해시계. 그림자로 시각과 절기를 함께 읽는다.",[["영침","북극을 향해 비스듬히 세운 바늘. 바늘 끝의 그림자가 시각을 가리킨다."],["시각선과 절기선","세로줄로 시각을, 가로줄 열세 개로 스물네 절기를 읽는다."],["백성을 위한 시계","종로 혜정교와 종묘 남쪽 거리에 두어 오가는 사람이 보게 했다."]],["세종","장영실","해시계","혜정교","절기선","자격루"],"시각과 함께 이 기구로 알 수 있는 것은?",mx,["sundial"]),nn("geobukseon","거북선","龜船","조선 선조 · 1592년",3,"문헌과 그림을 바탕으로 재현","판옥선 위에 덮개를 씌우고 쇠못을 꽂은 돌격용 전투선.",[["용머리","뱃머리에 용머리를 달고 그 입으로 화포를 쏘았다고 이순신이 기록했다."],["등판의 쇠못","적이 배에 뛰어들지 못하게 했다. 철판을 덮었는지에 대해서는 의견이 갈린다."],["사방의 화포","배의 앞뒤와 양옆에서 포를 쏠 수 있다. 임진왜란 때 사천 해전에서 처음 쓰였다."]],["이순신","임진왜란","사천 해전","한산도 대첩","판옥선","난중일기"],"이 배가 처음 쓰인 해전은?",gx,["turtle_ship"]),nn("daedongyeojido","대동여지도","大東輿地圖","조선 철종 · 1861년",3,"성신여대박물관 · 규장각 등","김정호가 목판으로 찍어 낸 전국 지도. 산줄기와 물줄기, 도로를 자세히 담았다.",[["산줄기와 물줄기","백두산에서 이어지는 산줄기를 굵기로 구분해 그렸다."],["10리마다 찍은 점","도로 위에 10리마다 점을 찍어 거리를 헤아릴 수 있다."],["22첩의 접이식","남북을 22층으로 나누어 첩으로 만들었다. 접어서 들고 다니고 이어 붙이면 전국 지도가 된다."]],["김정호","목판 인쇄","10리마다 표시","청구도","지도표","정상기의 동국지도"],"도로에 점을 찍은 간격은?",xx,["daedong_map"])],_c=s=>wi.find(t=>t.id===s||t.alias.includes(s)||t.name===s),bp={comb_pottery:"움집에서 살며 농경과 목축을 시작했다.",misongri_pottery:"비파형 동검, 탁자식 고인돌",bipa_dagger:"고조선",slender_dagger:"한반도에서 청동기를 독자적으로 만들었다.",dolmen:"계급이 생기고 군장이 등장했다.",gwanggaeto_stele:"장수왕",geumgwan_crown:"돌무지덧널무덤",baekje_incense_burner:"도교와 불교",jinmyosu:"벽돌을 쌓은 벽돌무덤",cheomseongdae:"분황사 모전 석탑, 황룡사 구층 목탑",bulguksa_pagodas:"석가탑",seongdeok_bell:"혜공왕",celadon_maebyeong:"상감 기법",tripitaka_block:"부처의 힘으로 몽골의 침입을 물리치려고",jikji:"청주 흥덕사",hunminjeongeum:"하늘, 땅, 사람",cheugugi:"강우량",angbuilgu:"절기",geobukseon:"사천 해전",daedongyeojido:"10리"};var vb=`:host{all:initial;display:block;--nv:#0a1226;--nv2:#121d38;--gd:#d9b45c;--gl:#f2dda6;--tx:#e9e6dc;--mt:#a9b0c2;font-family:Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif;color:var(--tx);-webkit-font-smoothing:antialiased;word-break:keep-all}
*{box-sizing:border-box;margin:0;padding:0}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}button:focus-visible{outline:2px solid var(--gl);outline-offset:2px}
.w{position:relative;width:100%;height:100%;background:var(--nv);overflow:hidden;display:flex}
.st{position:relative;flex:1;min-width:0;min-height:0;overflow:hidden;touch-action:pan-y}.st canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.st canvas:active{cursor:grabbing}
.sv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.sv line{stroke:var(--gd);stroke-width:1}.sv circle.o{fill:none;stroke:var(--gl);stroke-width:1.2}.sv circle.i{fill:var(--gl)}
.co{position:absolute;max-width:34%;padding:7px 11px;font-size:13px;line-height:1.35;font-weight:600;color:var(--gl);background:rgba(10,18,38,.82);border:1px solid rgba(217,180,92,.5);border-radius:3px;text-align:left;min-height:34px;transition:background .25s,border-color .25s}.co[aria-pressed=true]{background:var(--gd);color:#17120a;border-color:var(--gd)}.co:hover{border-color:var(--gl)}
.c0{left:14px;top:13%}.c1{right:14px;top:38%}.c2{left:14px;top:66%}
.pn{display:flex;flex-direction:column;background:var(--nv2);border-left:1px solid rgba(217,180,92,.28);width:372px;flex:none;min-height:0}.sc{flex:1;min-height:0;overflow:auto;padding:26px 26px 18px;scrollbar-width:thin;scrollbar-color:#46537a transparent}
.era{font-size:13px;color:var(--gd)}h2{font-family:"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",AppleMyungjo,Batang,serif;font-size:27px;line-height:1.3;font-weight:700;color:#fbf6e8;margin-top:4px}.hj{font-size:13px;color:var(--mt);margin-top:5px;line-height:1.5}.sm{font-size:15px;line-height:1.65;margin-top:14px}
.pt{list-style:none;margin-top:18px;border-top:1px solid rgba(217,180,92,.28)}.pt li{border-bottom:1px solid rgba(217,180,92,.16)}.pt button{display:grid;grid-template-columns:24px 1fr;gap:3px 10px;width:100%;text-align:left;padding:13px 4px}.pt i{font-style:normal;font-size:12px;font-weight:700;width:22px;height:22px;border:1px solid var(--gd);border-radius:50%;display:grid;place-items:center;color:var(--gl)}.pt b{font-size:15px;color:var(--gl);line-height:22px}.pt span{grid-column:2;font-size:14px;line-height:1.6;color:var(--tx)}.pt [aria-pressed=true] i{background:var(--gd);color:#17120a}
.kh{font-size:13px;font-weight:700;color:var(--gd);margin:20px 0 9px}.kw{display:flex;flex-wrap:wrap;gap:6px}.kw span{font-size:13px;padding:5px 9px;border:1px solid rgba(169,176,194,.35);border-radius:3px;color:#d5d9e4}
.qz{margin-top:18px;padding:13px 14px;background:rgba(217,180,92,.1);border-radius:3px;font-size:14px;line-height:1.55;color:var(--gl)}
.qz strong{display:block;margin-top:5px;color:#fbf6e8;font-weight:700;white-space:pre-wrap}.bar{display:flex;gap:8px;padding:12px 26px;border-top:1px solid rgba(217,180,92,.28)}.bt{flex:1;min-height:42px;font-size:14px;font-weight:600;border:1px solid rgba(217,180,92,.55);border-radius:3px;color:var(--gl);padding:0 10px;white-space:nowrap}.bt[aria-pressed=true],.bt.p{background:var(--gd);color:#17120a}.bt:hover{border-color:var(--gl)}
.gl{display:flex;flex-direction:column;width:196px;flex:none;border-right:1px solid rgba(217,180,92,.28);background:#0c152c;overflow:auto;padding:18px 0;scrollbar-width:thin;scrollbar-color:#46537a transparent}.gl h1{font-family:"Noto Serif KR","Noto Serif CJK KR",Batang,serif;font-size:18px;color:#fbf6e8;padding:0 18px 12px}.gl p{font-size:12px;color:var(--gd);padding:12px 18px 5px}.gl button{display:block;width:100%;text-align:left;padding:8px 18px;font-size:14px;color:#cfd4e2;border-left:3px solid transparent}.gl button:hover{color:var(--gl)}.gl button[aria-current=true]{color:var(--gl);border-color:var(--gd);background:rgba(217,180,92,.1);font-weight:700}
.x{position:absolute;right:8px;top:8px;width:40px;height:40px;z-index:3;display:grid;place-items:center;color:var(--gl)}.x svg{width:18px;height:18px}
.cap{position:absolute;left:0;right:0;bottom:0;padding:34px 18px 16px;background:linear-gradient(transparent,rgba(10,18,38,.92) 45%);pointer-events:none}.cap h2{font-size:21px}.cap .hj{color:var(--tx);font-size:13px;min-height:39px}
.ld{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;color:var(--gd);pointer-events:none}.er{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font-size:14px;line-height:1.6;color:var(--mt)}
.blind .pt span,.blind .hid{visibility:hidden}
/* 세로 화면 */
.w.v{flex-direction:column}.v .st{flex:none;height:46%}.v .pn{width:100%;flex:1;border-left:0;border-top:1px solid rgba(217,180,92,.28)}.v .sc{padding:16px 18px}.v .bar{padding:10px 18px}.v .gl{order:-1;width:100%;flex-direction:row;align-items:center;padding:0 8px;height:48px;border-right:0;border-bottom:1px solid rgba(217,180,92,.28);overflow-x:auto;scrollbar-width:none}.v .gl h1,.v .gl p{display:none}.v .gl button{width:auto;flex:none;white-space:nowrap;padding:0 11px;height:48px;border-left:0;border-bottom:3px solid transparent}.v .co{font-size:12px;padding:6px 9px;max-width:32%}.v .co{left:auto}.v .c0,.v .c2{left:10px}.v .c1{right:10px}.v h2{font-size:23px}
/* 낮은 가로 화면 */
.w.l .gl{width:132px;padding:10px 0}.l .gl h1{display:none}.l .gl button{padding:7px 12px;font-size:13px}.l .gl p{padding:8px 12px 3px}.l .pn{width:292px}.l .sc{padding:14px 16px}.l .bar{padding:8px 16px}.l h2{font-size:20px}.l .co{font-size:12px;padding:5px 9px}
.f .co{font-size:12px;padding:6px 9px;min-height:32px}.f .c0{top:11%}.f .c1{top:33%}.f .c2{top:56%}`,me=(s,t,e)=>{let n=document.createElement(s);return t&&(n.className=t),e!=null&&(n.textContent=e),n};function Mb(s){let t=new nt.Scene;t.background=new nt.Color(659488);let e=(r,o,a,l,c,h,f)=>{let u=new nt.Mesh(new nt.PlaneGeometry(r,o),new nt.MeshBasicMaterial({color:new nt.Color(h).multiplyScalar(f),side:nt.DoubleSide}));u.position.set(a,l,c),u.lookAt(0,0,0),t.add(u)};e(5,5,-5,5,5,16773336,7),e(2,8,7,2,2,16769712,5),e(2,8,-7,1,-3,9417983,5),e(8,3,0,7.5,-2,16777215,3.2),e(3,6,5,1,-6,16763e3,5),e(14,14,0,-6,0,6967862,1.6),e(7,4,1.5,2,9,16773596,1.25);let n=new nt.PMREMGenerator(s),i=n.fromScene(t,.03).texture;return n.dispose(),i}var yc=class{constructor(t,e={}){this.o={mode:"full",gallery:!1,pins:!0,title:!0,spin:1,bg:"navy",blind:!1,...e},this.host=t,this.rootEl=me("div"),this.rootEl.style.cssText="width:100%;height:100%",t.appendChild(this.rootEl);let n=this.rootEl.attachShadow({mode:"open"}),i=me("style","",vb);this.w=me("div","w "+(this.o.mode==="float"?"f":"")),n.append(i,this.w),this.o.bg==="none"&&(this.w.style.background="transparent"),this.st=me("div","st"),this.cv=me("canvas"),this.sv=document.createElementNS("http://www.w3.org/2000/svg","svg"),this.sv.setAttribute("class","sv"),this.st.append(this.cv,this.sv),this.ld=me("div","ld","전시 준비 중"),this.st.append(this.ld),this.co=[0,1,2].map(r=>{let o=me("button","co c"+r);o.type="button",o.onclick=()=>this.pick(r),this.o.pins||(o.style.display="none"),this.st.append(o);let a=["line","circle","circle"].map((l,c)=>{let h=document.createElementNS("http://www.w3.org/2000/svg",l);return c&&(h.setAttribute("class",c===1?"o":"i"),h.setAttribute("r",c===1?7:3)),this.sv.append(h),h});return{b:o,g:a}}),this.o.pins||(this.sv.style.display="none"),this.o.gallery&&this.w.append(this.nav()),this.w.append(this.st),this.o.mode==="full"?this.w.append(this.panel()):(this.cap=me("div","cap"),this.o.title&&this.st.append(this.cap)),this.blindOn=!!this.o.blind,this.open=new Set,this.sel=-1,this.yaw=0,this.pit=0,this.zoom=1,this.on=!0,this.cache=new Map;try{this.gl()}catch{this.fail=!0,this.ld.remove(),this.st.append(me("div","er","이 기기에서는 입체 화면을 열 수 없습니다. 설명은 그대로 볼 수 있습니다.")),this.co.forEach(o=>o.b.style.display="none")}this.ro=new ResizeObserver(()=>this.size()),this.ro.observe(this.rootEl),this.size(),this.io=()=>{document.hidden||this.kick()},document.addEventListener("visibilitychange",this.io)}gl(){let t=this.r=new nt.WebGLRenderer({canvas:this.cv,antialias:!0,alpha:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"});t.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),t.toneMapping=nt.ACESFilmicToneMapping,t.toneMappingExposure=1.08,t.shadowMap.enabled=!0,t.shadowMap.type=nt.PCFShadowMap;let e=this.s=new nt.Scene;if(this.cam=new nt.PerspectiveCamera(28,1,.1,60),e.environment=Mb(t),e.environmentIntensity=.62,this.o.bg!=="none"){let h=is(512,512),f=h.getContext("2d"),u=f.createRadialGradient(256,225,20,256,256,370);u.addColorStop(0,"#26355c"),u.addColorStop(.45,"#142143"),u.addColorStop(1,"#070d1c"),f.fillStyle=u,f.fillRect(0,0,512,512),e.background=ss(h,1)}let n=this.key=new nt.DirectionalLight(16773334,2.5);n.position.set(-3.2,5.6,4.6),n.castShadow=!0,n.shadow.mapSize.set(2048,2048);let i=n.shadow.camera;i.left=i.bottom=-3,i.right=i.top=3,i.near=1,i.far=16,n.shadow.bias=-6e-4,n.shadow.normalBias=.022,n.shadow.radius=4;let r=new nt.DirectionalLight(12570879,.55);r.position.set(4,1.6,4);let o=new nt.DirectionalLight(8825855,2.6);o.position.set(-4.2,2.8,-4.4);let a=new nt.DirectionalLight(16762222,2.9);a.position.set(4.4,3.2,-3.8),e.add(n,r,o,a,new nt.HemisphereLight(11451615,2760984,.4)),this.tt=new nt.Group,e.add(this.tt);let l=new nt.MeshPhysicalMaterial({color:923440,roughness:.32,metalness:.35,clearcoat:.6,clearcoatRoughness:.25}),c=new nt.MeshPhysicalMaterial({color:14264908,metalness:1,roughness:.28});this.ped=ce(Z(new nt.CylinderGeometry(1,1.03,.16,128),l,0,-.08,0),Z(new nt.TorusGeometry(1.003,.011,12,160).rotateX(Pt/2),c,0,-.012,0),Z(new nt.TorusGeometry(1.03,.008,12,160).rotateX(Pt/2),c,0,-.155,0)),e.add(this.ped),this.cv.addEventListener("webglcontextlost",h=>h.preventDefault()),this.cv.addEventListener("webglcontextrestored",()=>this.kick()),this.drag()}drag(){let t=new Map,e=0,n=this.cv;n.addEventListener("pointerdown",r=>{t.set(r.pointerId,[r.clientX,r.clientY]),n.setPointerCapture(r.pointerId),this.held=!0,this.goal=null,this.touch&&this.touch()}),n.addEventListener("pointermove",r=>{let o=t.get(r.pointerId);if(o&&(t.size===1&&(this.yaw+=(r.clientX-o[0])*.009,this.vel=(r.clientX-o[0])*.009,r.pointerType==="mouse"&&(this.pit=Ie(this.pit+(r.clientY-o[1])*.006,-.35,.9))),t.set(r.pointerId,[r.clientX,r.clientY]),t.size===2)){let[a,l]=[...t.values()],c=Math.hypot(a[0]-l[0],a[1]-l[1]);e&&(this.zoom=Ie(this.zoom*c/e,.75,2.4)),e=c}});let i=r=>{t.delete(r.pointerId),e=0,t.size||(this.held=!1,this.wait=1.6)};n.addEventListener("pointerup",i),n.addEventListener("pointercancel",i),n.addEventListener("wheel",r=>{(this.o.mode==="full"||this.o.mode==="clean")&&(r.preventDefault(),this.zoom=Ie(this.zoom*Math.exp(-r.deltaY*.0012),.75,2.4))},{passive:!1}),n.addEventListener("dblclick",()=>{this.zoom=1,this.pit=0})}nav(){let t=this.nv=me("nav","gl");return t.setAttribute("aria-label","유물 목록"),t.append(me("h1","","한국사 핵심 유물")),this.nb=[],Sp.forEach((e,n)=>{t.append(me("p","",e)),wi.forEach((i,r)=>{if(i.group!==n)return;let o=me("button","",i.name);o.type="button",o.onclick=()=>this.load(i.id),t.append(o),this.nb.push([o,i,r])})}),t}panel(){let t=me("section","pn");this.sc=me("div","sc");let e=me("div","bar");return this.bb=me("button","bt","퀴즈 가리기"),this.bb.type="button",this.bb.onclick=()=>this.blind(!this.blindOn),this.nx=me("button","bt","다음 유물"),this.nx.type="button",this.nx.onclick=()=>this.step(1),e.append(this.bb,this.nx),t.append(this.sc,e),t}step(t){let e=wi.indexOf(this.d);return this.load(wi[(e+t+wi.length)%wi.length].id)}size(){let t=this.rootEl.clientWidth,e=this.rootEl.clientHeight;if(!t||!e)return;if(this.o.mode==="full"){let o=t<700||t/e<1.05;this.w.classList.toggle("v",o),this.w.classList.toggle("l",!o&&e<520)}let n=this.st.clientWidth,i=this.st.clientHeight;if(!n||!i||!this.r)return;this.sw=n,this.sh=i;let r=Math.round(n/2-i*.72);this.co.forEach(({b:o},a)=>{o.style[a===1?"right":"left"]=r>14?r+"px":""}),this.r.setSize(n,i,!1),this.cam.aspect=n/i,this.fit(),this.kick()}fit(){if(!this.dim)return;let{R:t,H:e}=this.dim,n=Math.tan(14*Pt/180),i=this.o.mode!=="full"&&this.o.title?.1:0,r=this.o.pins?this.sw<520?.84:.74:.92,o=this.m?Ie(this.m.pitch+.06,0,1.2):.1,a=e*Math.cos(o)+(t*2.1+.1)*Math.sin(o);this.dist=Math.max((a*.5+.17)/(n*(.86-i))+t*.35,t*1.03/(n*this.cam.aspect*r)+t*.2),this.off=i*1.1}model(t){let e=this.cache.get(t.id);if(e)return e;let n=t.make(),i=n.g;i.updateMatrixWorld(!0);let r=new nt.Box3().setFromObject(i),o=r.getSize(gn(0,0,0)),a=r.getCenter(gn(0,0,0)),l=Math.hypot(o.x,o.z)/2,c=Math.min(2.5/o.y,1.75/Math.min(l,Math.max(o.x,o.z)*.62)),h=new nt.Group;h.scale.setScalar(c),h.add(i),i.position.x-=a.x,i.position.z-=a.z,i.position.y-=r.min.y;let f=[-a.x,-r.min.y,-a.z],u=n.pins.map((d,p)=>{let _=gn(d[0]+f[0],d[1]+f[1],d[2]+f[2]).multiplyScalar(c),x=n.n?gn(...n.n[p]):gn(d[0],.15,d[2]);return{P:_,n:x.normalize()}});if(e={w:h,pins:u,R:Math.max(o.x,o.z)*.56*c,H:o.y*c,pitch:n.pitch||.05,yaw:n.yaw||0},e.R=Math.min(e.R,l*c),this.cache.set(t.id,e),this.cache.size>(this.o.keep||4)){let[d,p]=this.cache.entries().next().value;d!==t.id&&(this.free(p.w),this.cache.delete(d))}return e}free(t){t.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&[].concat(e.material).forEach(n=>{for(let i of["map","bumpMap","roughnessMap","metalnessMap"])n[i]&&n[i].dispose();n.dispose()}),e.dispose&&e.dispose()})}async load(t){let e=_c(t);if(!e)throw new Error("등록되지 않은 유물입니다: "+t);let n=this.tk=(this.tk||0)+1;if(this.d=e,this.open.clear(),this.sel=-1,this.text(),this.fail||(this.ld.style.display=this.cache.has(e.id)?"none":"",await new Promise(o=>{let a=0,l=()=>{a||(a=1,o())};requestAnimationFrame(()=>setTimeout(l,0)),setTimeout(l,80)}),n!==this.tk))return e;let i=this.model(e);this.tt.clear(),this.tt.add(i.w),this.m=i,this.dim={R:i.R,H:i.H};let r=i.R*1.12;return this.ped.scale.set(r,1,r),this.yaw=i.yaw-.9,this.intro=0,this.goal=null,this.pit=0,this.zoom=1,this.wait=0,this.fit(),this.ld.style.display="none",this.kick(),this.rootEl.dispatchEvent(new CustomEvent("relicready",{bubbles:!0,composed:!0,detail:{id:e.id}})),e}text(){let t=this.d,e=this.blindOn,n=String(wi.indexOf(t)+1).padStart(2,"0");if(this.w.classList.toggle("blind",e),this.co.forEach(({b:i},r)=>{i.textContent=!e||this.open.has(r)?t.pins[r].t:`단서 ${r+1}`,i.setAttribute("aria-pressed",this.sel===r)}),this.nb&&this.nb.forEach(([i,r,o])=>{i.textContent=e?"유물 "+String(o+1).padStart(2,"0"):r.name;let a=r===t;i.setAttribute("aria-current",a),a&&this.w.classList.contains("v")&&this.nv.scrollTo({left:i.offsetLeft-120})}),this.bb&&(this.bb.setAttribute("aria-pressed",e),this.bb.textContent=e?"정답 보기":"퀴즈 가리기"),this.cap&&(this.cap.textContent="",this.cap.append(me("div","era",e?"어느 시대의 유물일까요?":t.era),me("h2","",e?"이 유물의 이름은?":t.name),me("div","hj",this.sel>=0&&(!e||this.open.has(this.sel))?t.pins[this.sel].d:e?t.quiz:t.sum))),this.sc){let i=this.sc;i.textContent="",i.append(me("div","era",e?`유물 ${n}`:t.era),me("h2","",e?"이 유물의 이름은?":t.name),me("div","hj",e?"단서를 눌러 하나씩 확인하세요.":`${t.hanja} · ${t.place}`)),e||i.append(me("p","sm",t.sum));let r=me("ol","pt");t.pins.forEach((a,l)=>{let c=!e||this.open.has(l),h=me("li"),f=me("button");f.type="button",f.setAttribute("aria-pressed",this.sel===l);let u=me("span","",c?a.d:"눌러서 확인");e&&(u.style.visibility="visible"),f.append(me("i","",l+1),me("b","",c?a.t:`단서 ${l+1}`),u),f.onclick=()=>this.pick(l),h.append(f),r.append(h)});let o=me("div","qz",t.quiz);if(e||o.append(me("strong","","답  "+bp[t.id])),i.append(r,o),!e){i.append(me("div","kh","연계 한능검 기출 키워드"));let a=me("div","kw");t.kw.forEach(l=>a.append(me("span","",l))),i.append(a)}}}blind(t){this.blindOn=t,this.open.clear(),this.sel=-1,this.d&&this.text()}pick(t){this.touch&&this.touch();let e=this.sc?this.sc.scrollTop:0;if(this.sel===t&&(!this.blindOn||this.open.has(t)))this.sel=-1;else if(this.sel=t,this.open.add(t),this.m){let n=this.m.pins[t].n,i=Math.atan2(n.x,n.z),r=Math.hypot(n.x,n.z)<.15?this.m.yaw:-i+(t===1?.25:-.25);r+=Math.round((this.yaw-r)/Rt)*Rt,this.goal=r,this.wait=7}this.text(),this.sc&&(this.sc.scrollTop=e),this.kick()}kick(){if(this.raf||!this.on||this.fail||!this.r)return;this.last=performance.now();let t=e=>{this.raf=0,!(!this.on||document.hidden||!this.rootEl.isConnected)&&(this.frame(Math.min(.05,(e-this.last)/1e3)),this.last=e,this.raf=requestAnimationFrame(t))};this.raf=requestAnimationFrame(t)}frame(t){if(!this.m)return;let e=this.m;this.intro=Math.min(1,(this.intro||0)+t/1.1);let n=1-(1-this.intro)**3,i=matchMedia("(prefers-reduced-motion: reduce)").matches;this.held||(this.goal!=null?(this.yaw+=(this.goal-this.yaw)*(1-Math.exp(-t*4.5)),this.wait-=t,this.wait<=0&&(this.goal=null)):this.wait>0?(this.wait-=t,this.yaw+=(this.vel||0)*Math.exp(-(1.6-this.wait)*5)):i||(this.yaw+=t*.34*this.o.spin*(1-.45*Math.cos(this.yaw-e.yaw)))),this.draw(n)}draw(t=1){let e=this.m;if(!e)return;let n=this.yaw+(1-t)*-.5;this.tt.rotation.y=n,this.tt.position.y=0;let i=Ie(e.pitch+.06+this.pit,-.12,1.35),r=this.dist/this.zoom*(1+(1-t)*.12),o=e.H*.5-.08-this.off*e.H*.5-Math.max(0,Math.sin(i))*e.R*.12;this.cam.position.set(0,o+Math.sin(i)*r,Math.cos(i)*r),this.cam.lookAt(0,o,0),this.cam.updateProjectionMatrix(),this.r.render(this.s,this.cam),this.o.pins&&this.lay()}lay(){let t=gn(0,0,0),e=gn(0,0,0),n=gn(0,1,0);this.co.forEach(({b:i,g:r},o)=>{let a=this.m.pins[o];t.copy(a.P).applyAxisAngle(n,this.tt.rotation.y),e.copy(a.n).applyAxisAngle(n,this.tt.rotation.y);let l=e.dot(this.cam.position.clone().sub(t).normalize()),c=Ft(.14,1,Ge(-.05,.25,l));t.project(this.cam);let h=(t.x+1)/2*this.sw,f=(1-t.y)/2*this.sh,u=o!==1,d=u?i.offsetLeft+i.offsetWidth:i.offsetLeft,p=i.offsetTop+i.offsetHeight/2,[_,x,m]=r;_.setAttribute("x1",d),_.setAttribute("y1",p),_.setAttribute("x2",h),_.setAttribute("y2",f);for(let S of[x,m])S.setAttribute("cx",h),S.setAttribute("cy",f);_.style.opacity=c*.8,x.style.opacity=m.style.opacity=c})}pause(t){this.on=!t,t||this.kick()}snapshot(){return this.draw(1),this.cv.toDataURL("image/png")}pose(t=0,e=0,n=1){this.intro=1,this.goal=null,this.yaw=this.m.yaw+t,this.pit=e,this.zoom=n,this.draw(1)}destroy(){this.on=!1,this.ro.disconnect(),document.removeEventListener("visibilitychange",this.io),this.cache.forEach(t=>this.free(t.w)),this.r&&this.r.dispose(),this.rootEl.remove()}},Fe=null,wp=0,rd=0,Xo="cubic-bezier(.2,.7,.2,1)";function Sb(){if(Fe)return Fe;let s=document.createElement("div");s.setAttribute("role","dialog"),s.setAttribute("aria-label","유물 입체 보기"),s.style.cssText=`position:fixed;z-index:2147483000;opacity:0;visibility:hidden;border:1px solid rgba(217,180,92,.6);border-radius:6px;overflow:hidden;background:#0a1226;box-shadow:0 18px 50px rgba(3,7,18,.55);transition:opacity .55s ${Xo},transform .7s ${Xo},visibility 0s .7s`,document.body.appendChild(s),Fe={b:s,v:null,up:!1};let t=()=>{let n=innerWidth,i=innerHeight,r=i>n;Fe.tall=r,Object.assign(s.style,r?{left:"10px",right:"10px",top:"auto",bottom:"max(10px,env(safe-area-inset-bottom))",width:"auto",height:Math.min(460,Math.round(i*.5))+"px"}:{left:"auto",right:"18px",bottom:"auto",width:Math.min(440,Math.round(n*.44))+"px",height:Math.min(640,i-24)+"px",top:Math.max(12,(i-Math.min(640,i-24))/2)+"px"}),Fe.up||(s.style.transform=r?"translateY(48px)":"translateX(56px)")};Fe.lay=t,t(),addEventListener("resize",t),Fe.v=new yc(s,{mode:"float",keep:3});let e=me("button","x");return e.type="button",e.setAttribute("aria-label","닫기"),e.innerHTML='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l12 12M15 3L3 15"/></svg>',e.onclick=()=>od(),Fe.v.st.append(e),addEventListener("keydown",n=>{n.key==="Escape"&&Fe.up&&od()}),Fe}var bb=()=>window.speechSynthesis&&speechSynthesis.speaking||[...document.querySelectorAll("audio,video")].some(s=>!s.paused&&!s.ended&&!s.muted&&s.volume>0&&!s.loop);function _x(s,t={}){if(!document.body)return new Promise(o=>addEventListener("DOMContentLoaded",()=>o(_x(s,t)),{once:!0}));let e=_c(s);if(!e)return Promise.reject(new Error("등록되지 않은 유물입니다: "+s));let n=Sb(),i=++rd;clearInterval(wp),n.v.pause(!1),n.v.blindOn=!!t.blind,n.lay(),n.up=!0,n.b.style.visibility="visible",n.b.style.transition=`opacity .55s ${Xo},transform .7s ${Xo}`,n.b.style.opacity=1,n.b.style.transform="none";let r=n.v.load(e.id);return dispatchEvent(new CustomEvent("relicviewer:show",{detail:{id:e.id}})),r.then(()=>new Promise(o=>{if(n.res&&n.res(),n.res=o,i!==rd)return o();let a=()=>{i===rd&&od()},l=t.duration>0?t.duration:14,c=!1,h=0,f=performance.now();if(n.v.touch=()=>{l=Math.max(l,7)},!t.hold){if(t.until&&t.until.then)return void t.until.then(a,a);if(t.until&&t.until.addEventListener)return void t.until.addEventListener("ended",a,{once:!0});wp=setInterval(()=>{let u=performance.now(),d=(u-f)/1e3;if(f=u,!(t.duration>0)){if(bb()){c=!0,h=0;return}if(c){h+=d,h>=1.2&&a();return}}l-=d,l<=0&&a()},250)}}))}function od(){if(!Fe||!Fe.up)return;rd++,clearInterval(wp),Fe.up=!1;let s=Fe.v.d&&Fe.v.d.id;Fe.b.style.transition=`opacity .5s ${Xo},transform .6s ${Xo},visibility 0s .6s`,Fe.b.style.opacity=0,Fe.b.style.visibility="hidden",Fe.b.style.transform=Fe.tall?"translateY(48px)":"translateX(56px)",setTimeout(()=>{Fe.up||Fe.v.pause(!0)},650),Fe.res&&Fe.res(),Fe.res=null,dispatchEvent(new CustomEvent("relicviewer:hide",{detail:{id:s}}))}var wb=()=>wi.map(({id:s,name:t,era:e,group:n,kw:i})=>({id:s,name:t,era:e,group:Sp[n],keywords:[...i]})),Tb=s=>{let t=_c(s);return t&&{id:t.id,name:t.name,hanja:t.hanja,era:t.era,place:t.place,summary:t.sum,pins:t.pins.map(e=>({...e})),keywords:[...t.kw],quiz:t.quiz,answer:bp[t.id]}},yx=(s,t,e={})=>{let n=typeof s=="string"?document.querySelector(s):s,i=new yc(n,e);return i.ready=i.load(t||wi[0].id),i},Ab=(s=!0)=>{Fe&&Fe.v.blind(s)};function Eb(s){let t=new URLSearchParams(location.search),e=t.get("clean")==="1",n=_c(t.get("id")||"")?t.get("id"):wi[0].id;return yx(s,n,e?{mode:"clean",pins:t.get("pins")!=="0",title:t.get("title")!=="0",bg:t.get("bg")||"navy",spin:t.has("spin")?+t.get("spin"):1,blind:t.get("blind")==="1"}:{gallery:!0,blind:t.get("blind")==="1"})}var Rb="1.0.0";return Cx(Cb);})();
