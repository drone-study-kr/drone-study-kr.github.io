"""삼국지 인물의 얼굴 수치. 적지 않은 값은 engine/tools/face.py 의 BASE 를 쓴다."""
import face
FACES = dict(
  # 관우: 길고 점잖은 얼굴, 가늘고 긴 봉황의 눈, 곧고 높은 콧대
  guanyu=dict(cran_h=8.7, cran_w=7.25, fore_h=.25, face_w=5.80, jaw_w=4.35, gon_x=4.75, gon=.22, chin_y=-12.0, chin_w=1.55, chin_z=7.5, zyg=.30, zyg_x=4.75, arch=.12, hollow=.16, brow_r=.30, brow_y=1.55, brow_tilt=.55, glab=.08,
    eye_w=1.58, eye_up=.40, eye_lo=.36, eye_tilt=.19, lid_in=.10, hood=.24, fold=.27, squint=.10, nose_z=.28, nose_y=-4.45, nose_r=.80, bridge=.66, nas=.16, ala=.64, mouth_y=-7.45, mouth_w=2.35, lip_up=.40, lip_lo=.56, mouth_curve=-.05, naso=.13, furrow=.05, neck=5.8),
  # 장비: 넓고 짧은 얼굴, 두꺼운 눈두덩과 턱, 뭉툭한 코
  zhangfei=dict(cran_w=7.75, cran_h=8.2, fore_w=6.7, fore_h=-.35, fore_z=.1, face_w=6.75, jaw_w=5.75, gon_x=6.1, gon_y=-7.2, gon=.72, chin_y=-11.3, chin_w=2.5, chin_z=7.35, chin_r=1.6, zyg=.50, zyg_x=5.15, arch=.24, hollow=.0, buccal=.16, temple=.14, brow_r=.58, brow_y=1.45, brow_tilt=.70, brow_in=.30, glab=.30,
    eye_x=3.28, eye_w=1.48, eye_up=.60, eye_lo=.47, eye_tilt=.13, lid_in=.34, hood=.34, fold=.26, bag=.12, nose_z=.0, nose_y=-4.0, nose_r=1.05, nose_w=1.30, bridge=.84, nas=-.06, ala=.92, mouth_y=-7.05, mouth_w=2.75, lip_up=.44, lip_lo=.60, open=.62, snarl=.34, muz=.10, naso=.30, furrow=.24, fore_wr=.09, neck=7.1),
  # 여포: 각진 턱과 높은 광대, 깊은 눈, 내리깐 눈꺼풀
  lvbu=dict(cran_w=7.3, cran_h=8.5, fore_w=6.35, face_w=6.05, jaw_w=4.85, gon_x=5.45, gon_y=-7.25, gon=.48, chin_y=-11.75, chin_w=2.05, chin_z=7.72, chin_r=1.42, cleft=.07, zyg=.46, zyg_x=4.95, zyg_y=-1.9, arch=.22, hollow=.30, temple=.28, brow_r=.50, brow_y=1.38, brow_tilt=.42, brow_in=.10, glab=.20,
    eye_x=3.15, eye_z=6.20, eye_w=1.50, eye_up=.40, eye_lo=.42, eye_tilt=.14, lid_in=.14, hood=.28, fold=.25, squint=.06, nose_z=.26, nose_y=-4.25, nose_r=.80, bridge=.70, nas=.10, hook=.10, ala=.66, mouth_y=-7.2, mouth_w=2.45, lip_up=.40, lip_lo=.58, mouth_curve=-.10, smirk=.10, naso=.08, furrow=.10, neck=6.5),
  # 유비: 둥글고 온화한 얼굴, 큰 귀, 살짝 처진 눈꼬리
  liubei=dict(cran_w=7.35, cran_h=8.4, face_w=6.15, jaw_w=4.75, gon_x=5.15, gon=.30, chin_y=-11.3, chin_w=1.75, chin_z=7.3, zyg=.22, zyg_x=4.75, arch=.10, hollow=.02, buccal=.14, temple=.14, brow_r=.22, brow_y=1.68, brow_tilt=-.06, glab=.05,
    eye_w=1.46, eye_up=.49, eye_lo=.42, eye_tilt=.03, hood=.15, fold=.31, bag=.10, nose_z=.08, nose_y=-4.25, nose_r=.84, nose_w=1.05, bridge=.66, nas=.04, ala=.70, mouth_y=-7.05, mouth_w=2.42, lip_up=.44, lip_lo=.60, mouth_curve=.10, naso=.10, crow=.03, ear=1.20, neck=5.5, skew=.03, taper=.06, soft=.7, muz=.10),
  # 조운: 갸름하고 단정한 청년, 또렷하게 모인 눈
  zhaoyun=dict(cran_w=7.25, cran_h=8.55, face_w=6.1, jaw_w=4.85, gon_x=5.35, gon_y=-7.0, gon=0.48, chin_y=-11.3, chin_w=1.85, chin_z=7.55, zyg=0.34, zyg_x=4.75, zyg_y=-1.95, arch=.12, hollow=.12, temple=.20, brow_r=0.4, brow_y=1.42, brow_tilt=0.34, glab=0.13,
    eye_w=1.50, eye_up=0.44, eye_lo=0.36, eye_tilt=0.13, lid_in=.10, hood=0.24, fold=0.24, bag=.03, nose_z=.22, nose_y=-4.2, nose_r=0.8, nose_w=0.98, bridge=0.66, nas=0.16, ala=.60, mouth_y=-7.0, mouth_w=2.25, lip_up=0.4, lip_lo=0.56, mouth_curve=-0.05, naso=.02, neck=5.6, skew=.02, taper=0.07, soft=1., mentum=.18, muz=.18),
  # 제갈량: 마르고 긴 얼굴, 넓은 이마, 고요히 내리뜬 눈
  zhugeliang=dict(fore_wr=0.03, crow=0.05, zyg_y=-2.2, cran_w=7.2, cran_h=9.25, fore_h=.45, fore_w=6.35, fore_z=.12, face_w=5.55, jaw_w=3.95, gon_x=4.65, gon=.16, chin_y=-12.3, chin_w=1.25, chin_z=7.35, zyg=0.42, zyg_x=4.60, arch=.10, hollow=0.36, temple=0.34, brow_r=0.24, brow_y=1.72, brow_tilt=-0.02, glab=.04,
    eye_w=1.54, eye_up=0.38, eye_lo=0.34, eye_tilt=0.04, hood=0.27, fold=0.37, bag=0.14, nose_z=.18, nose_y=-4.7, nose_r=0.7, nose_w=0.84, bridge=.58, nas=.10, hook=0.1, ala=.58, mouth_y=-7.6, mouth_w=2.05, lip_up=0.34, lip_lo=0.46, mouth_curve=.10, naso=0.14, neck=5.1, skew=.03, taper=.13, soft=.8, muz=.12),
  # 조조: 짧고 단단한 얼굴, 가늘게 좁힌 눈, 매부리코, 한쪽만 올라간 입꼬리
  caocao=dict(cran_w=7.5, cran_h=8.2, fore_h=-.1, face_w=6.25, jaw_w=5.0, gon_x=5.45, gon_y=-6.9, gon=.50, chin_y=-10.9, chin_w=1.95, chin_z=7.45, chin_r=1.45, zyg=.42, zyg_x=4.95, arch=.20, hollow=.16, temple=.20, brow_r=.44, brow_y=1.35, brow_tilt=.20, brow_in=.14, glab=.20,
    eye_x=3.12, eye_w=1.44, eye_up=.36, eye_lo=.34, eye_tilt=.08, lid_in=.10, hood=.32, fold=.27, bag=.17, squint=.1, nose_z=.20, nose_y=-4.15, nose_r=.88, nose_w=1.06, bridge=.74, nas=.06, hook=.24, ala=.74, mouth_y=-6.85, mouth_w=2.45, lip_up=.34, lip_lo=.48, mouth_curve=.03, smirk=.20, naso=.22, furrow=.14, fore_wr=.10, crow=.08, neck=6.0, skew=.06, taper=.06, soft=.5),
  # 손권: 네모진 턱과 큰 입, 푸른 기가 도는 또렷한 눈, 경계하듯 모인 눈썹
  sunquan=dict(cran_w=7.45, cran_h=8.3, face_w=6.30, jaw_w=5.25, gon_x=5.65, gon_y=-7.2, gon=.58, chin_y=-11.3, chin_w=2.15, chin_z=7.45, chin_r=1.45, zyg=.34, zyg_x=4.95, arch=.16, hollow=.04, buccal=.04, temple=.16, brow_r=.40, brow_y=1.50, brow_tilt=.34, brow_in=.06, glab=.12,
    eye_x=3.22, eye_w=1.50, eye_up=.52, eye_lo=.44, eye_tilt=.11, lid_in=.10, hood=.20, fold=.28, bag=.05, nose_z=.12, nose_y=-4.15, nose_r=.90, nose_w=1.08, bridge=.72, ala=.74, mouth_y=-7.0, mouth_w=2.72, lip_up=.44, lip_lo=.64, mouth_curve=-.04, naso=.07, furrow=.06, neck=6.1, skew=.03, soft=.6),
  # 주유: 갸름한 귀공자, 길고 맑은 눈매, 가는 코와 단정한 입술
  zhouyu=dict(lip_v=0.3, cran_w=7.15, cran_h=8.4, face_w=5.68, jaw_w=3.80, gon_x=4.25, gon_y=-6.8, gon=.22, chin_y=-11.0, chin_w=1.25, chin_z=7.45, chin_r=1.2, zyg=0.14, zyg_x=4.60, zyg_y=-1.85, arch=.06, hollow=.05, temple=.16, brow_r=.17, brow_y=1.66, brow_tilt=0.26, glab=.03,
    eye_x=3.14, eye_w=1.62, eye_up=0.55, eye_lo=0.38, eye_tilt=0.19, hood=0.07, fold=.27, bag=.02, nose_z=.24, nose_y=-4.1, nose_r=0.66, nose_w=0.8, bridge=.52, nas=.10, ala=.52, mouth_y=-6.9, mouth_w=1.88, lip_up=0.54, lip_lo=0.72, mouth_curve=.08, naso=.0, neck=4.9, skew=.015, taper=.20, soft=1., mentum=.16, muz=.20),
)
face.FACES.update(FACES)
