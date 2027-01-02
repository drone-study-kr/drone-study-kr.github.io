/* 셰이더 마디(TSL). 한 번 쓰면 WebGPU(WGSL)와 WebGL2(GLSL)가 함께 나온다 */
import { TSL } from './three.js';
export const { Break, Fn, If, Loop, abs, acos, asin, atan, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, convertToTexture, cos, cross, dFdx, dFdy, distance, dot, exp, faceDirection, float, floor, fog, fract, fwidth, hash, instanceIndex, int, ivec2, length, log, luminance, mat3, mat4, max, min, mix, mod, normalGeometry, normalLocal, normalMap, normalView, normalWorld, normalWorldGeometry, normalize, oneMinus, output, pass, perspectiveDepthToViewZ, positionGeometry, positionLocal, positionView, positionWorld, pow, reflect, rtt, saturation, screenCoordinate, screenUV, select, sign, sin, smoothstep, sqrt, step, tan, texture, texture3D, textureLoad, time, transformNormalToView, uniform, uniformArray, uv, varying, vec2, vec3, vec4 } = TSL;
/* 재질이 셈해 둔 값을 이름으로 읽는다 */
export const TSLproperty = TSL.property, TSLdiffuse = TSL.diffuseColor;
