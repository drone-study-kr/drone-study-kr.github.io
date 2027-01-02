#!/usr/bin/env python3
"""장르 프리셋 9종을 다시 쓴다. 값을 바꿀 때는 presets/*.json 을 직접 고쳐도 된다(엔진은 JSON 만 읽는다).
  python3 assets/usan-engine-gpt/tools/make_presets.py"""
import copy, json, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'presets')
BASE = {
 "version": "1.0", "engine": ">=1.0",
 "light": {"power": 1.0, "sky": 1.0, "tint": [1, 1, 1], "rim": 0.3, "ground": [0.2, 0.17, 0.13], "bounce": 0.9, "fill": 0.12, "fillSky": [0.8, 0.9, 1], "env": 1.0, "shafts": 0.2, "shadow": 32},
 "air": {"turbidity": 2.0, "fog": 0.00012, "height": 900, "smoke": 0.0, "mist": 0.0, "mistHeight": 1.2},
 "clouds": {"cover": 0.45, "base": 900, "top": 2300, "density": 1.0, "shadow": 0.6, "speed": 5, "seed": 0.0},
 "wind": {"dir": 0.6, "speed": 6, "gust": 0.45},
 "surface": {"age": 0.7, "dust": 0.15, "dustColor": [0.42, 0.34, 0.24], "wet": 0, "snow": 0, "soot": 0.3},
 "exposure": {"auto": True, "key": 0.17, "min": 0.5, "max": 2.4, "speed": 0.9, "center": 1.1},
 "grade": {"tone": "neutral", "warm": [1, 1, 1], "sat": 1.0, "contrast": 1.04, "shadow": [1, 1, 1], "light": [1, 1, 1], "vignette": 0.45, "bloom": 0.22},
 "camera": {"preset": "civilization", "near": 0.2, "far": 26000, "inertia": 0.4, "shake": 0.3, "shakeHz": 6, "ground": 0.35, "portrait": 0.5, "aperture": 0.012, "maxBlur": 0.010, "motionBlur": 0.45},
 "fireLight": 120, "weather": [], "waves": [[46, 0.34, 96, 0.66], [29, 0.24, 124, 0.7], [18.5, 0.16, 78, 0.74], [12, 0.11, 112, 0.76], [7.8, 0.07, 88, 0.76], [5, 0.045, 136, 0.74], [3.2, 0.028, 66, 0.7], [2.1, 0.016, 108, 0.66]], "u": {}, "truth": {"focus": [], "avoid": []}}
def D(id, name, about, **o):
    p = copy.deepcopy(BASE)
    def put(a, b):
        for k, v in b.items():
            if isinstance(v, dict) and isinstance(a.get(k), dict): put(a[k], v)
            else: a[k] = v
    put(p, o); q = {"$about": about, "id": id, "name": dict(zip(["ko", "en", "ja", "zh-TW", "zh-CN"], name))}; q.update(p)
    json.dump(q, open(os.path.join(OUT, id + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(os.path.join(OUT, id + '.json'), 'a').write('\n')
DUST = lambda n, c, v, box=(46, 16, 46), a=.5, s=.010: {"kind": "dust", "n": n, "box": list(box), "v": v, "size": s, "len": 0.004, "tur": 0.9, "a": a, "c": c}
D('war', ['전쟁사', 'War', '戦争史', '戰爭史', '战争史'], '흐린 하늘, 낮은 채도, 낮게 깔린 포연, 손으로 든 카메라. 석양과 폭발은 기본값이 아니다',
  light={"power": .78, "tint": [.90, .97, 1.10], "rim": .5, "ground": [.16, .14, .11], "fill": .34, "shafts": .16, "shadow": 38}, air={"turbidity": 2.2, "fog": .0011, "height": 420, "smoke": .010, "mist": .012, "mistHeight": 1.4}, clouds={"cover": .74, "base": 620, "top": 2000, "density": 1.25, "shadow": .35, "seed": .21}, wind={"dir": 2.0, "speed": 8, "gust": .6},
  surface={"age": .95, "dust": .10, "soot": .9}, exposure={"key": .15, "max": 2.5}, grade={"sat": .84, "contrast": 1.10, "shadow": [.94, .98, 1.05], "light": [1.03, 1.0, .96], "vignette": .62, "bloom": .26}, camera={"preset": "warfare", "inertia": .22, "shake": 1.0, "shakeHz": 8}, waves=[[46, .5, 96, .66], [29, .36, 124, .7], [18.5, .25, 78, .74], [12, .16, 112, .76], [7.8, .1, 88, .76], [5, .06, 136, .74], [3.2, .035, 66, .7], [2.1, .02, 108, .66]],
  weather=[{"kind": "ash", "n": 420, "box": [34, 12, 34], "v": [.7, -.25, .3], "size": .009, "len": .002, "tur": 1.2, "a": .42, "c": [.10, .10, .10]}], truth={"focus": ["군복과 장비", "지형", "병력 배치"], "avoid": ["병사를 겨누는 구도", "피와 시신"]})
D('ancient', ['고대 문명', 'Ancient', '古代文明', '古代文明', '古代文明'], '높은 해, 마른 공기, 석회암의 되비침, 땅에 깔린 먼지. 안정된 카메라',
  light={"power": 1.05, "sky": 1.35, "rim": .16, "ground": [.42, .33, .21], "bounce": 1.15, "fill": .10, "shafts": .10, "shadow": 46}, air={"turbidity": 3.0, "fog": .00034, "height": 700, "smoke": .0015}, clouds={"cover": .16, "base": 2600, "top": 3800, "density": .7, "shadow": .35, "seed": .55}, wind={"dir": -.6, "speed": 5, "gust": .5},
  surface={"age": .55, "dust": .55, "dustColor": [.58, .46, .31], "soot": .1}, exposure={"key": .20, "min": .4, "max": 1.7}, grade={"warm": [1.03, 1.0, .95], "sat": .98, "contrast": 1.06, "shadow": [.97, .99, 1.05], "light": [1.04, 1.0, .94], "vignette": .34, "bloom": .16}, camera={"preset": "civilization", "inertia": .7, "shake": .15},
  waves=[[9, .018, 20, .3], [6.1, .015, -12, .35], [4.3, .012, 34, .4], [2.9, .010, 5, .45], [2.0, .007, -28, .5], [1.4, .005, 48, .5], [1.0, .004, -50, .5], [.7, .003, 12, .5]], weather=[DUST(520, [.42, .34, .23], [1.6, .05, -.9], a=.22, s=.006)], truth={"focus": ["공사 순서", "도구와 복식", "강의 높이"], "avoid": ["그때 없던 건물"]})
D('medieval', ['중세 역사', 'Medieval', '中世史', '中世史', '中世史'], '비 갠 뒤의 젖은 돌과 진흙, 낮은 구름 사이의 빛, 횃불',
  light={"power": .8, "rim": .34, "ground": [.14, .15, .10], "fill": .18, "shafts": .30}, air={"turbidity": 2.8, "fog": .0007, "height": 300, "mist": .020, "mistHeight": 2.2}, clouds={"cover": .66, "base": 700, "top": 2300, "density": 1.2, "shadow": .6, "seed": .37}, wind={"dir": 1.2, "speed": 5, "gust": .6}, surface={"age": 1.0, "dust": .02, "wet": .38, "soot": .55},
  exposure={"key": .15}, grade={"sat": .88, "contrast": 1.08, "shadow": [.95, 1.0, 1.03], "light": [1.03, 1.0, .95], "vignette": .55}, camera={"preset": "civilization", "inertia": .5, "shake": .25}, truth={"focus": ["성곽 구조", "갑옷의 시기"], "avoid": ["시대가 다른 판금 갑옷"]})
D('maritime', ['해양 및 대항해시대', 'Maritime', '海洋・大航海時代', '海洋與大航海時代', '海洋与大航海时代'], '트인 바다의 맑은 산란, 뭉게구름과 구름 그림자, 배의 느린 흔들림을 따르는 카메라',
  light={"power": 1.0, "rim": .24, "ground": [.03, .07, .10], "bounce": .8, "fill": .10, "shafts": .22, "shadow": 46}, air={"turbidity": 1.5, "fog": .00009, "height": 1100, "mist": .0}, clouds={"cover": .47, "base": 850, "top": 2500, "density": 1.15, "shadow": .75, "seed": .12}, wind={"dir": .35, "speed": 10, "gust": .4}, surface={"age": .85, "dust": 0, "wet": .12, "soot": .2},
  exposure={"key": .18, "min": .45, "max": 1.9}, grade={"sat": 1.04, "contrast": 1.05, "shadow": [.96, 1.0, 1.04], "light": [1.02, 1.0, .97], "vignette": .36, "bloom": .24}, camera={"preset": "expedition", "inertia": .9, "shake": .5, "shakeHz": 2.2, "portrait": .55}, waves=[[88, .85, 14, .55], [54, .55, 41, .62], [33, .34, -18, .68], [20, .21, 28, .74], [12.5, .13, 2, .78], [7.9, .08, 52, .78], [4.9, .048, -34, .74], [3.0, .028, 20, .7]], truth={"focus": ["배의 종류와 돛", "항로의 바람"], "avoid": ["육지 위의 배"]})
D('urban', ['도시 및 경제사', 'Urban', '都市・経済史', '都市與經濟史', '城市与经济史'], '아침 거리의 비스듬한 빛, 얇은 연무, 사람의 눈높이',
  light={"power": .95, "rim": .22, "ground": [.30, .24, .17], "bounce": 1.05, "fill": .42, "shafts": .26, "shadow": 50}, air={"turbidity": 3.4, "fog": .00052, "height": 260, "smoke": .0022, "mist": .002, "mistHeight": 4}, clouds={"cover": .30, "base": 1700, "top": 3000, "density": .8, "shadow": .4, "seed": .71}, wind={"dir": .9, "speed": 3, "gust": .5}, surface={"age": .8, "dust": .30, "soot": .35},
  exposure={"key": .18, "max": 2.6}, grade={"sat": 1.0, "contrast": 1.04, "shadow": [.98, .99, 1.03], "light": [1.03, 1.0, .96], "vignette": .4, "bloom": .2}, camera={"preset": "economy", "inertia": .45, "shake": .12, "portrait": .55}, weather=[DUST(260, [.5, .42, .32], [.35, .03, .2], (30, 9, 30), .35, .007)], truth={"focus": ["건물의 세운 해", "가게와 물건"], "avoid": ["나중에 세운 건물"]})
D('sacred', ['종교 및 인문학', 'Sacred', '宗教・人文', '宗教與人文', '宗教与人文'], '부드러운 빛줄기와 고요한 공기. 흔들림과 입자를 아낀다',
  light={"power": .85, "rim": .20, "ground": [.24, .20, .15], "bounce": 1.1, "fill": .2, "shafts": .55}, air={"turbidity": 3.2, "fog": .0005, "height": 220, "mist": .006, "mistHeight": 5}, clouds={"cover": .38, "base": 1400, "top": 2800, "density": .8, "shadow": .4, "seed": .9}, wind={"dir": .2, "speed": 1.6, "gust": .25}, surface={"age": .75, "dust": .2, "soot": .25},
  exposure={"key": .16, "speed": .6}, grade={"sat": .96, "contrast": 1.0, "light": [1.03, 1.0, .95], "vignette": .5, "bloom": .3}, camera={"preset": "civilization", "inertia": 1.1, "shake": 0}, weather=[DUST(160, [.7, .6, .45], [.05, .02, .03], (14, 6, 14), .4, .005)], truth={"focus": ["의례와 복식", "건축의 방향"], "avoid": ["한 신앙만 높이거나 낮추는 연출"]})
D('space', ['과학 및 우주', 'Space', '科学・宇宙', '科學與宇宙', '科学与宇宙'], '진공: 산란 · 안개 · 바람 · 소리가 없다. 해는 한 방향, 그림자는 검고, 땅과 지구가 되비춘 빛만 그늘에 든다', vacuum=True,
  light={"power": 1.25, "sky": 0, "rim": 0, "ground": [.12, .118, .112], "bounce": 1.3, "fill": .10, "fillSky": [.5, .7, 1], "env": .8, "shafts": 0, "shadow": 34}, air={"turbidity": 0, "fog": 0, "height": 1000}, clouds={"cover": 0, "shadow": 0, "density": 0}, wind={"dir": 0, "speed": 0, "gust": 0}, surface={"age": .25, "dust": .25, "dustColor": [.13, .127, .12], "soot": 0},
  exposure={"auto": True, "key": .13, "min": .6, "max": 3.1, "speed": .5}, grade={"sat": .9, "contrast": 1.10, "vignette": .25, "bloom": .10}, camera={"preset": "cosmos", "inertia": 1.0, "shake": 0, "motionBlur": .2, "aperture": .006}, truth={"focus": ["천체의 크기와 거리", "빛의 방향", "낮은 중력"], "avoid": ["진공 속의 소리 · 연기 · 펄럭임"]})
D('nature', ['자연 및 탐험', 'Nature', '自然・探検', '自然與探險', '自然与探险'], '계절과 날씨가 주인공. 젖은 흙, 깊은 초록, 먼 산의 푸른 공기',
  light={"power": .95, "rim": .24, "ground": [.12, .15, .07], "fill": .12, "shafts": .36}, air={"turbidity": 1.8, "fog": .00022, "height": 800, "mist": .010, "mistHeight": 6}, clouds={"cover": .52, "base": 1100, "top": 2700, "density": 1.1, "shadow": .8, "seed": .43}, wind={"dir": 1.4, "speed": 5, "gust": .55}, surface={"age": .6, "dust": .0, "wet": .2, "soot": 0},
  grade={"sat": 1.06, "contrast": 1.04, "shadow": [.96, 1.0, 1.03], "vignette": .36}, camera={"preset": "expedition", "inertia": .8, "shake": .1}, truth={"focus": ["지형과 기후", "생태"], "avoid": ["그 지역에 없는 동식물"]})
D('literature', ['세계 명작 소설', 'Literature', '世界名作小説', '世界名著小說', '世界名著小说'], '이야기의 빛. 낮은 해와 긴 그림자, 짙은 색, 얕은 초점. 역사 장면과 구분되게 "작품 속 장면"으로 표시한다',
  light={"power": .95, "rim": .62, "ground": [.30, .21, .13], "bounce": 1.0, "fill": .34, "shafts": .42, "shadow": 42}, air={"turbidity": 5.0, "fog": .00125, "height": 130, "smoke": .004, "mist": .003, "mistHeight": 3}, clouds={"cover": .50, "base": 1500, "top": 2900, "density": .9, "shadow": .3, "seed": .63}, wind={"dir": .1, "speed": 9, "gust": .7}, surface={"age": .9, "dust": .35, "dustColor": [.46, .35, .22], "soot": .3},
  exposure={"key": .15, "max": 2.7}, grade={"tone": "neutral", "warm": [1.05, 1.0, .93], "sat": 1.05, "contrast": 1.10, "shadow": [.93, .97, 1.08], "light": [1.06, 1.0, .90], "vignette": .6, "bloom": .32}, camera={"preset": "literature", "inertia": .5, "shake": .5, "aperture": .018, "maxBlur": .014}, weather=[DUST(620, [.55, .42, .27], [3.0, .1, .5])], truth={"focus": ["원작의 분위기", "상징"], "avoid": ["역사 기록처럼 보이게 하기"]})
print('9')
