# 다음 지도 10편 팩트 검증 리포트 · Fact-check report (5 languages)

`assets/data/maps-next-10/*.json`에서 만든 문서입니다. 손으로 고치지 말고 JSON을 고친 뒤 `python3 scripts/check_maps_next_10.py --report`를 돌립니다.

- **수정**: 널리 퍼진 통설과 다르게 적은 것. 다섯 언어의 통설과 채택한 문장을 나란히 둡니다.
- **[추정]**: 연대·병력·위치·경로가 확정되지 않아 JSON에 `certainty: "estimated"`와 출처를 함께 적은 것.
- 출처 끝의 `웹 확인`은 이번 작업에서 검색 결과로 내용을 본 것, `문헌`은 원문을 이번에 다시 펴 보지 않고 서지만 적은 것입니다. **`문헌`은 공개 전에 사람의 대조가 필요합니다.**
- 길은 지도에 보이기 위해 단순하게 그린 것입니다. 해안선 검사는 현재 해안선(Natural Earth 1:10m)이 기준이며, 고대의 해안선은 다를 수 있습니다.

| 편 | 장면 | 경로 | 동시 경로(최대) | [추정] | 수정 |
|---|---:|---:|---:|---:|---:|
| 1. 한니발 전쟁 — 알프스에서 자마까지 | 8 | 18 | 2 | 25 | 4 |
| 2. 나폴레옹 전쟁 — 이탈리아에서 세인트헬레나까지 | 10 | 36 | 2 | 14 | 4 |

## 1. 한니발 전쟁 — 알프스에서 자마까지 · Hannibal’s War — From the Alps to Zama · ハンニバル戦争 — アルプスからザマまで · 漢尼拔戰爭 — 從阿爾卑斯山到扎馬 · 汉尼拔战争 — 从阿尔卑斯山到扎马

### 수정 · Corrections

**1-1** [1] [3]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 코끼리는 거의 모두 알프스에서 죽었다. | 폴리비오스는 알프스에서 잃은 코끼리 수를 적지 않았다. 코끼리는 트레비아 전투에 나왔고, 한 마리만 남고 죽은 것은 그 뒤의 추위 때문이라고 적었다. |
| English | Almost all the elephants died in the Alps. | Polybius gives no count of elephants lost in the Alps. They fought at the Trebia, and he blames the cold that followed for the loss of all but one. |
| 日本語 | 象のほとんどはアルプスで死んだ。 | ポリュビオスはアルプスで失った象の数を記していない。象はトレビアの戦いに出ており、一頭を残して死んだのはその後の寒さのためとする。 |
| 繁體中文 | 戰象幾乎都死在阿爾卑斯山。 | 波利比烏斯並未記載在阿爾卑斯山損失的戰象數。戰象參加了特雷比亞河之戰，他把僅存一頭歸因於戰後的嚴寒。 |
| 简体中文 | 战象几乎都死在阿尔卑斯山。 | 波利比乌斯并未记载在阿尔卑斯山损失的战象数。战象参加了特雷比亚河之战，他把仅存一头归因于战后的严寒。 |

**1-2** [추정] [3] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 한니발이 넘은 고개는 밝혀졌다. | 클라피에, 몽스니, 트라베르세트 등 후보가 여럿이고 확정되지 않았다. 지도의 길은 후보 가운데 하나(트라베르세트)다. |
| English | The pass Hannibal used has been identified. | Clapier, Mont Cenis, Traversette and others remain candidates. The map draws one of them, the Traversette. |
| 日本語 | ハンニバルが越えた峠は特定されている。 | クラピエ、モン・スニ、トラヴェルセットなど候補が複数あり、確定していない。地図の道はその一つ(トラヴェルセット)である。 |
| 繁體中文 | 漢尼拔翻越的山口已經確定。 | 克拉皮耶、塞尼山、特拉韋塞特等候選地尚無定論。地圖所繪為其中之一（特拉韋塞特）。 |
| 简体中文 | 汉尼拔翻越的山口已经确定。 | 克拉皮耶、塞尼山、特拉韦塞特等候选地尚无定论。地图所绘为其中之一（特拉韦塞特）。 |

**1-3** [1] [2]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 기원전 211년 한니발이 로마를 포위했다. | 카푸아의 포위를 풀려고 로마 가까이 진을 쳤을 뿐, 성을 포위하지 않고 물러났다. |
| English | Hannibal besieged Rome in 211 BC. | He camped near the city to relieve Capua and withdrew without laying siege. |
| 日本語 | 紀元前211年、ハンニバルはローマを包囲した。 | カプアの包囲を解かせるため近くに陣を張っただけで、城を囲まずに退いた。 |
| 繁體中文 | 西元前211年漢尼拔圍攻羅馬城。 | 他只是為解卡普阿之圍而紮營近郊，未圍城便撤離。 |
| 简体中文 | 公元前211年汉尼拔围攻罗马城。 | 他只是为解卡普阿之围而扎营近郊，未围城便撤离。 |

**1-4** [추정] [8] [7] [6]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 자마 전투의 날짜(10월 19일)와 장소는 확실하다. | 둘 다 추정이다. 리비우스는 나라가라 근처라고 적었고, 고대 기록에 날짜가 없다. 지도는 로마 제국 지도와 같은 좌표를 쓴다. |
| English | The date (19 October) and site of Zama are certain. | Both are estimates. Livy places the battle near Naraggara and no ancient text gives a date. The map uses the same point as the Roman Empire map. |
| 日本語 | ザマの戦いの日付(十月十九日)と場所は確実である。 | どちらも推定である。リウィウスはナラッガラ付近とし、古代の記録に日付はない。地図はローマ帝国の地図と同じ座標を使う。 |
| 繁體中文 | 扎馬之戰的日期（10月19日）與地點確切無疑。 | 兩者皆為推定。李維記為納拉加拉附近，古代文獻未載日期。本圖採用與羅馬帝國地圖相同的座標。 |
| 简体中文 | 扎马之战的日期（10月19日）与地点确切无疑。 | 两者皆为推定。李维记为纳拉加拉附近，古代文献未载日期。本图采用与罗马帝国地图相同的坐标。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 론강 도하 지점 / Rhône crossing / ローヌ川の渡河地点 / 隆河渡河點 / 罗讷河渡河点 | 4.778, 44.052 | [1] [3] |
| 위치 | 알프스 고개(후보지) / Alpine pass (candidate) / アルプスの峠(候補地) / 阿爾卑斯山口（候選地） / 阿尔卑斯山口（候选地） | 7.066, 44.71 | [3] [4] |
| 위치 | 트레비아강 / Trebia River / トレビア川 / 特雷比亞河 / 特雷比亚河 | 9.586, 45.02 | [1] |
| 위치 | 바이쿨라 / Baecula / バエクラ / 拜庫拉 / 拜库拉 | -3.1, 38.03 | [5] |
| 위치 | 메타우루스강 / Metaurus River / メタウルス川 / 梅陶羅河 / 梅陶罗河 | 12.905, 43.742 | [2] |
| 위치 | 자마 / Zama / ザマ / 扎馬 / 扎马 | 8.7, 35.7 | [6] [7] |
| 연대 | 론강 도하 지점 / Rhône crossing / ローヌ川の渡河地点 / 隆河渡河點 / 罗讷河渡河点 | BC 218.9 | [1] |
| 수치 | 출발한 보병(폴리비오스) / Infantry at departure (Polybius) / 出発時の歩兵(ポリュビオス) / 出發時的步兵（波利比烏斯） / 出发时的步兵（波利比乌斯） | 90,000명 | [1] |
| 연대 | 론강 도하 지점 / Rhône crossing / ローヌ川の渡河地点 / 隆河渡河點 / 罗讷河渡河点 | BC 218.9 | [1] |
| 연대 | 알프스 고개(후보지) / Alpine pass (candidate) / アルプスの峠(候補地) / 阿爾卑斯山口（候選地） / 阿尔卑斯山口（候选地） | BC 218.10 | [1] [3] |
| 연대 | 타우리니족의 도시 / Town of the Taurini / タウリニ族の町 / 陶里尼人城鎮 / 陶里尼人城镇 | BC 218.11 | [1] |
| 경로 | 한니발의 군대 / Hannibal’s army / ハンニバル軍 / 漢尼拔軍 / 汉尼拔军 | 론강 도하 지점 → 타우리니족의 도시 | [3] [4] |
| 수치 | 트라시메누스에서 죽은 로마군 / Roman dead at Trasimene / トラシメヌスのローマ軍戦死者 / 特拉西梅諾湖戰役的羅馬陣亡者 / 特拉西梅诺湖战役的罗马阵亡者 | 15,000명 | [1] [2] |
| 경로 | 한니발의 군대 / Hannibal’s army / ハンニバル軍 / 漢尼拔軍 / 汉尼拔军 | 트레비아강 → 트라시메누스호 | [1] |
| 수치 | 로마군 병력 / Roman strength / ローマ軍の兵力 / 羅馬軍兵力 / 罗马军兵力 | 86,000명 | [1] [6] |
| 수치 | 죽은 로마군(현대 추정) / Roman dead (modern estimates) / ローマ軍の戦死者(現代の推定) / 羅馬軍陣亡者（現代估計） / 罗马军阵亡者（现代估计） | 45,000~55,000명 | [6] |
| 수치 | 네로가 이끈 병력 / Troops led north by Nero / ネロが率いた兵 / 尼祿率領的兵力 / 尼禄率领的兵力 | 7,000명 | [2] |
| 경로 | 하스드루발의 군대 / Hasdrubal’s army / ハスドルバル軍 / 哈斯德魯巴軍 / 哈斯德鲁巴军 | 바이쿨라 → 메타우루스강 | [2] [5] |
| 연대 | 자마 / Zama / ザマ / 扎馬 / 扎马 | BC 202.10 | [8] |
| 수치 | 자마에 나온 코끼리 / Elephants at Zama / ザマの象 / 扎馬的戰象 / 扎马的战象 | 80마리 | [1] |
| 경로 | 한니발의 군대 / Hannibal’s army / ハンニバル軍 / 漢尼拔軍 / 汉尼拔军 | 크로톤 → 소렙티스 | [2] |
| 경로 | 한니발의 군대 / Hannibal’s army / ハンニバル軍 / 漢尼拔軍 / 汉尼拔军 | 소렙티스 → 자마 | [7] |
| 경로 | 스키피오의 군대 / Scipio’s army / スキピオ軍 / 西庇阿軍 / 西庇阿军 | 우티카 → 자마 | [7] |

### 출처 · Sources

1. Polybius, Histories 3.17, 3.35, 3.42, 3.50–56, 3.60, 3.74, 3.79, 3.84, 3.113–117, 9.3–7, 15.9–16 <https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/home.html> — 문헌
2. Livy, Ab urbe condita 21–22, 26.7–11, 27.43–51, 30.19–35 — 문헌
3. Livius.org, Hannibal in the Alps <https://www.livius.org/articles/person/hannibal-3-barca/hannibal-in-the-alps> — 웹 확인
4. G. de Beer, Hannibal (1969); W. C. Mahaney et al., Archaeometry (2016) — Traversette 가설 — 문헌
5. J. P. Bellón et al., Baecula 발굴 보고(2015) — 문헌
6. 우산노트 로마 제국 지도 2장면(칸나이·자마) <https://usannote.com/roman-empire-map.html> — 기존 편과 같은 값
7. Zama (Tunisia) — 리비우스의 나라가라 기록과 위치 논쟁 <https://wikiwand.com/en/articles/Zama_Regia> — 웹 확인
8. Deseret News, This week in history: Zama — 날짜와 위치가 확실하지 않다는 설명 <https://www.deseret.com/2015/10/21/20574884/this-week-in-history-scipio-defeats-hannibal-at-zama/> — 웹 확인

## 2. 나폴레옹 전쟁 — 이탈리아에서 세인트헬레나까지 · The Napoleonic Wars — From Italy to St Helena · ナポレオン戦争 — イタリアからセントヘレナまで · 拿破崙戰爭 — 從義大利到聖赫勒拿 · 拿破仑战争 — 从意大利到圣赫勒拿

### 수정 · Corrections

**2-1** [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 나폴레옹은 유난히 키가 작았다. | 죽은 뒤 잰 키 5피트 2인치는 프랑스 단위로 약 169cm이며 당시 프랑스 남성의 평균과 비슷하거나 조금 컸다. |
| English | Napoleon was unusually short. | The recorded 5 feet 2 inches was in French units, about 169 cm, around or slightly above average for a Frenchman of his day. |
| 日本語 | ナポレオンは特に背が低かった。 | 死後に測った五ピエ二プスはフランスの単位で約169cm、当時のフランス人男性の平均並みかやや高い。 |
| 繁體中文 | 拿破崙身材特別矮小。 | 死後量得的5尺2寸是法國舊制，約169公分，與當時法國男性平均相當或略高。 |
| 简体中文 | 拿破仑身材特别矮小。 | 死后量得的5尺2寸是法国旧制，约169厘米，与当时法国男性平均相当或略高。 |

**2-2** [5]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 나폴레옹의 군대가 대포로 스핑크스의 코를 부쉈다. | 1737년 노르덴이 그린 그림에 이미 코가 없다. 15세기 이집트 역사가 마크리지도 그보다 앞선 훼손을 적었다. |
| English | Napoleon’s troops shot off the Sphinx’s nose. | Norden’s drawing of 1737 already shows no nose, and the fifteenth-century historian al-Maqrizi records earlier damage. |
| 日本語 | ナポレオン軍が大砲でスフィンクスの鼻を壊した。 | 一七三七年のノルデンの図にすでに鼻がない。十五世紀の歴史家マクリーズィーもそれ以前の破壊を記している。 |
| 繁體中文 | 拿破崙的軍隊用大砲打掉了獅身人面像的鼻子。 | 1737年諾登的畫中已無鼻子，15世紀史家馬克里齊也記載了更早的毀損。 |
| 简体中文 | 拿破仑的军队用大炮打掉了狮身人面像的鼻子。 | 1737年诺登的画中已无鼻子，15世纪史家马克里齐也记载了更早的毁损。 |

**2-3** [추정] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 아우스터리츠의 언 호수에서 20,000명이 빠져 죽었다. | 나폴레옹의 발표에서 나온 부풀린 수다. 며칠 뒤 물을 뺀 연못에서 나온 시신은 두세 구였다. |
| English | 20,000 men drowned in the frozen lakes at Austerlitz. | The number comes from Napoleon’s own bulletin. When the ponds were drained days later, only two or three bodies were found. |
| 日本語 | アウステルリッツの凍った湖で20,000人が溺れ死んだ。 | ナポレオンの公報による誇張である。数日後に水を抜いた池で見つかった遺体は二、三体だった。 |
| 繁體中文 | 奧斯特里茨的冰湖中有20,000人溺斃。 | 此數出自拿破崙的公報，屬誇大。數日後排乾池水，只發現兩三具遺體。 |
| 简体中文 | 奥斯特里茨的冰湖中有20,000人溺毙。 | 此数出自拿破仑的公报，属夸大。数日后排干池水，只发现两三具遗体。 |

**2-4** [추정] [2] [3]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 러시아 원정군은 한꺼번에 600,000명이 국경을 넘었다. | 첫 도하와 뒤따른 부대를 나눠 적는다. 미나르의 도표는 첫 도하를 422,000명으로 보았고, 뒤의 증원까지 합친 수는 약 615,000명이다. |
| English | All 600,000 men crossed into Russia at once. | The map separates the first crossing (422,000 on Minard’s chart) from the total of about 615,000 that includes later reinforcements. |
| 日本語 | ロシア遠征軍は600,000人が一度に国境を越えた。 | 最初の渡河と後続を分けて記す。ミナールの図は最初の渡河を422,000人とし、後の増援を含む総数は約615,000人である。 |
| 繁體中文 | 遠征俄國的600,000人一次全部越過邊界。 | 本圖區分首批渡河與後續部隊：米納德圖表的首批為422,000人，連同後續增援約615,000人。 |
| 简体中文 | 远征俄国的600,000人一次全部越过边界。 | 本图区分首批渡河与后续部队：米纳德图表的首批为422,000人，连同后续增援约615,000人。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 수치 | 싸움터에서 피라미드까지 / From the battlefield to the pyramids / 戦場からピラミッドまで / 戰場至金字塔的距離 / 战场至金字塔的距离 | 15km | [1] |
| 경로 | 넬슨의 함대 / Nelson’s fleet / ネルソン艦隊 / 納爾遜艦隊 / 纳尔逊舰队 | 몰타 → 아부키르만 | [1] |
| 수치 | 아우스터리츠의 프랑스군 / French at Austerlitz / アウステルリッツのフランス軍 / 奧斯特里茨的法軍 / 奥斯特里茨的法军 | 73,000명 | [1] |
| 수치 | 아우스터리츠의 연합군 / Allies at Austerlitz / アウステルリッツの連合軍 / 奧斯特里茨的聯軍 / 奥斯特里茨的联军 | 86,000명 | [1] |
| 경로 | 러시아군 / Russian army / ロシア軍 / 俄軍 / 俄军 | 빌나 → 아일라우 | [1] |
| 수치 | 네만강을 건넌 병력(미나르) / Crossing the Niemen (Minard) / ネマン川を渡った兵(ミナール) / 渡過涅曼河的兵力（米納德） / 渡过涅曼河的兵力（米纳德） | 422,000명 | [2] |
| 수치 | 뒤따른 부대까지 합친 수 / Including later reinforcements / 後続部隊を含む総数 / 含後續部隊的總數 / 含后续部队的总数 | 615,000명 | [3] |
| 경로 | 러시아군 / Russian army / ロシア軍 / 俄軍 / 俄军 | 빌나 → 스몰렌스크 | [1] |
| 수치 | 네만강으로 돌아온 병력(미나르) / Returning to the Niemen (Minard) / ネマン川に戻った兵(ミナール) / 返回涅曼河的兵力（米納德） / 返回涅曼河的兵力（米纳德） | 10,000명 | [2] |
| 수치 | 워털루의 프랑스군 / French at Waterloo / ワーテルローのフランス軍 / 滑鐵盧的法軍 / 滑铁卢的法军 | 73,000명 | [1] |
| 수치 | 웰링턴의 연합군 / Wellington’s allied army / ウェリントンの連合軍 / 威靈頓的聯軍 / 威灵顿的联军 | 68,000명 | [1] |
| 경로 | 나폴레옹을 태운 배 / Ship carrying Napoleon / ナポレオンを乗せた船 / 載著拿破崙的船 / 载着拿破仑的船 | 플리머스 → 세인트헬레나 | [1] |

### 출처 · Sources

1. A. Roberts, Napoleon the Great (2014); D. G. Chandler, The Campaigns of Napoleon (1966) — 문헌
2. C. J. Minard, Carte figurative des pertes successives en hommes de l’armée française dans la campagne de Russie (1869) — 문헌
3. World History Encyclopedia, Napoleon’s Invasion of Russia <https://www.worldhistory.org/Napoleon's_Invasion_of_Russia/> — 웹 확인
4. The Ice Incident at Austerlitz — 연못을 뺀 뒤의 기록을 모은 논문 <https://zenodo.org/record/2107068/files/article.pdf> — 웹 확인
5. F. L. Norden, Voyage d’Égypte et de Nubie (1755, 1737년 그림); U. Haarmann, Saeculum 29 (1978) — 문헌
