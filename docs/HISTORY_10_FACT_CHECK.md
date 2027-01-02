# 다음 지도 10편 팩트 검증 리포트 · Fact-check report (5 languages)

`assets/data/maps-next-10/*.json`에서 만든 문서입니다. 손으로 고치지 말고 JSON을 고친 뒤 `python3 scripts/check_maps_next_10.py --report`를 돌립니다.

- **수정**: 널리 퍼진 통설과 다르게 적은 것. 다섯 언어의 통설과 채택한 문장을 나란히 둡니다.
- **[추정]**: 연대·병력·위치·경로가 확정되지 않아 JSON에 `certainty: "estimated"`와 출처를 함께 적은 것.
- 출처 끝의 `웹 확인`은 이번 작업에서 검색 결과로 내용을 본 것, `문헌`은 원문을 이번에 다시 펴 보지 않고 서지만 적은 것입니다. **`문헌`은 공개 전에 사람의 대조가 필요합니다.**
- 길은 지도에 보이기 위해 단순하게 그린 것입니다. 해안선 검사는 현재 해안선(Natural Earth 1:10m)이 기준이며, 고대의 해안선은 다를 수 있습니다.
- 강(`river`), 배를 육지로 옮긴 길(`portage`), 호수(`lake`, 지금은 사라진 텍스코코호 포함), 배다리(`bridge`), 운하(`canal`), 자료에서 막혀 보이는 좁은 해협(`strait`)은 해안선 검사에서 빼고 편마다 건수를 셉니다.

| 편 | 장면 | 경로 | 동시 경로(최대) | [추정] | 수정 |
|---|---:|---:|---:|---:|---:|
| 1. 한니발 전쟁 — 알프스에서 자마까지 | 8 | 18 | 2 | 25 | 4 |
| 2. 나폴레옹 전쟁 — 이탈리아에서 세인트헬레나까지 | 10 | 36 | 2 | 14 | 4 |
| 3. 흑사병의 길 1338~1377 | 8 | 20 | 2 | 33 | 5 |
| 4. 바이킹의 바닷길 — 린디스판에서 빈란드까지 | 8 | 28 | 2 | 40 | 4 |
| 5. 오스만 제국의 길 — 쇠귀트에서 빈까지 | 9 | 29 | 2 | 25 | 4 |
| 6. 페르시아 전쟁 — 사르디스에서 세스토스까지 | 8 | 29 | 4 | 29 | 4 |
| 7. 임진왜란 7년 — 부산에서 노량까지 | 8 | 26 | 2 | 20 | 4 |
| 8. 미국 남북전쟁 — 섬터 요새에서 애퍼매틱스까지 | 8 | 25 | 2 | 9 | 4 |
| 9. 마르코 폴로와 정화 — 같은 바다, 다른 배 | 9 | 28 | 2 | 70 | 4 |
| 10. 아스테카와 잉카 — 두 제국이 겪은 침략 | 8 | 25 | 2 | 28 | 4 |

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

## 3. 흑사병의 길 1338~1377 · The Path of the Black Death, 1338–1377 · 黒死病の道 1338〜1377 · 黑死病之路 1338~1377 · 黑死病之路 1338~1377

### 수정 · Corrections

**3-1** [추정] [3] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 카파에서 시신을 던져 넣은 일이 목격자의 기록으로 확인된다. | 글을 쓴 데 무시스는 그곳에 없었다. 있었던 일이라는 견해와 믿기 어렵다는 견해가 맞서며, 유럽 전파는 배를 통한 것으로 설명된다. |
| English | An eyewitness recorded plague corpses being catapulted into Caffa. | De’ Mussis was not there. Scholars disagree on whether it happened, and ships alone are enough to explain the spread to Europe. |
| 日本語 | カッファに遺体を投げ込んだことは目撃者の記録で確かめられている。 | 記したデ・ムシスは現地にいなかった。実際にあったとする説と疑う説があり、ヨーロッパへの伝播は船で説明できる。 |
| 繁體中文 | 卡法投屍一事有目擊者記錄為證。 | 記錄者德穆西斯並不在場。學界對此事真偽看法不一，而疫病傳入歐洲以船運即可解釋。 |
| 简体中文 | 卡法投尸一事有目击者记录为证。 | 记录者德穆西斯并不在场。学界对此事真伪看法不一，而疫病传入欧洲以船运即可解释。 |

**3-2** [2] [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 흑사병은 중국에서 시작된 것이 확인됐다. | 2022년 고대 DNA 연구는 1338~1339년 키르기스스탄 북부의 묘지에서 나온 균이 대유행 계통의 바로 앞에 놓인다고 밝혔다. 중국 기원은 확인되지 않았다. |
| English | The Black Death has been shown to have begun in China. | Ancient DNA published in 2022 places strains from northern Kyrgyz graves of 1338–1339 just before the pandemic lineages. An origin in China is unproven. |
| 日本語 | 黒死病は中国で始まったと確認されている。 | 2022年の古代DNA研究は、キルギス北部の1338〜1339年の墓から出た菌が大流行の系統の直前に位置することを示した。中国起源は確認されていない。 |
| 繁體中文 | 已證實黑死病起源於中國。 | 2022年的古DNA研究顯示，吉爾吉斯北部1338~1339年墓葬中的菌株位於大流行譜系分化之前。中國起源說未獲證實。 |
| 简体中文 | 已证实黑死病起源于中国。 | 2022年的古DNA研究显示，吉尔吉斯斯坦北部1338~1339年墓葬中的菌株位于大流行谱系分化之前。中国起源说未获证实。 |

**3-3** [8]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 당시 사람들이 이 병을 ‘흑사병’이라 불렀다. | 그때는 ‘큰 죽음’, ‘역병’이라 했다. ‘흑사병’에 해당하는 이름은 여러 세기 뒤에 퍼졌다. 그래서 장면 글에서는 ‘역병’이라 적는다. |
| English | People at the time called it the ‘Black Death’. | They spoke of the ‘great mortality’ or ‘pestilence’. ‘Black Death’ spread centuries later, so the scene text says ‘plague’. |
| 日本語 | 当時の人々はこの病を「黒死病」と呼んだ。 | 当時は「大量死」「疫病」と言った。「黒死病」にあたる名は数世紀後に広まった。そのため場面の文では「疫病」と書く。 |
| 繁體中文 | 當時的人稱之為「黑死病」。 | 當時多稱「大死亡」或「瘟疫」，「黑死病」之名在數百年後才流行，因此場景文字使用「疫病」。 |
| 简体中文 | 当时的人称之为“黑死病”。 | 当时多称“大死亡”或“瘟疫”，“黑死病”之名在数百年后才流行，因此场景文字使用“疫病”。 |

**3-4** [9]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 중세의 의사들은 새 부리 가면을 쓰고 흑사병 환자를 돌봤다. | 부리 가면의 기록은 17세기부터 나온다. 14세기 장면에는 그리지 않는다. |
| English | Medieval doctors wore beaked masks during the Black Death. | Beaked masks are documented only from the seventeenth century. The map does not draw them in fourteenth-century scenes. |
| 日本語 | 中世の医師は鳥のくちばしの仮面をつけて黒死病患者を診た。 | くちばし型の仮面の記録は十七世紀からである。十四世紀の場面には描かない。 |
| 繁體中文 | 中世紀醫生戴著鳥嘴面具診治黑死病患者。 | 鳥嘴面具的記錄始於17世紀，本圖不在14世紀場景中使用。 |
| 简体中文 | 中世纪医生戴着鸟嘴面具诊治黑死病患者。 | 鸟嘴面具的记录始于17世纪，本图不在14世纪场景中使用。 |

**3-5** [추정] [10]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 병은 쥐벼룩만으로 번졌다. | 사람의 벼룩과 이가 옮겼을 때의 계산이 사망 기록과 더 잘 맞는다는 연구가 있다. 전파 방식은 아직 연구 중이다. |
| English | Rat fleas alone spread the disease. | A 2018 model fits the death records better with human fleas and lice as carriers. How it spread is still being studied. |
| 日本語 | 病はネズミのノミだけで広がった。 | 人のノミやシラミが運んだとする計算のほうが死亡記録に合うという研究がある。伝わり方はなお研究中である。 |
| 繁體中文 | 疫病只靠鼠蚤傳播。 | 有研究指出，以人蚤與體蝨為媒介的模型更符合死亡紀錄。傳播方式仍在研究中。 |
| 简体中文 | 疫病只靠鼠蚤传播。 | 有研究指出，以人蚤与体虱为媒介的模型更符合死亡记录。传播方式仍在研究中。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 사라이 / Sarai / サライ / 薩萊 / 萨莱 | 47.44, 47.17 | [1] |
| 연대 | 사라이 / Sarai / サライ / 薩萊 / 萨莱 | AD 1345 | [1] |
| 경로 | 초원길을 따라 번진 역병 / Plague along the steppe roads / 草原の道を伝った疫病 / 沿草原之路擴散的疫病 / 沿草原之路扩散的疫病 | 사라이 → 카파 | [1] |
| 연대 | 마르세유 / Marseille / マルセイユ / 馬賽 / 马赛 | AD 1347.11 | [1] |
| 연대 | 알렉산드리아 / Alexandria / アレクサンドリア / 亞歷山卓 / 亚历山大 | AD 1347 | [5] |
| 경로 | 동지중해로 간 역병 / Plague in the eastern Mediterranean / 東地中海へ向かった疫病 / 傳向東地中海的疫病 / 传向东地中海的疫病 | 콘스탄티노폴리스 → 알렉산드리아 | [5] |
| 연대 | 카이로 / Cairo / カイロ / 開羅 / 开罗 | AD 1348 | [5] |
| 연대 | 가자 / Gaza / ガザ / 加薩 / 加沙 | AD 1348 | [5] |
| 연대 | 다마스쿠스 / Damascus / ダマスカス / 大馬士革 / 大马士革 | AD 1348 | [5] |
| 연대 | 튀니스 / Tunis / チュニス / 突尼斯 / 突尼斯 | AD 1348 | [5] |
| 연대 | 메카 / Mecca / メッカ / 麥加 / 麦加 | AD 1349 | [5] |
| 수치 | 피렌체의 사망자(보카치오의 말, 부풀린 수) / Florence’s dead (Boccaccio, inflated) / フィレンツェの死者(ボッカッチョの記述、誇張) / 佛羅倫斯的死者（薄伽丘所述，誇大） / 佛罗伦萨的死者（薄伽丘所述，夸大） | 100,000명 | [6] |
| 경로 | 이탈리아 상선을 탄 역병 / Plague aboard Italian ships / イタリア商船に乗った疫病 / 隨義大利商船擴散的疫病 / 随意大利商船扩散的疫病 | 메시나 → 베네치아 | [1] |
| 경로 | 서유럽으로 간 역병 / Plague in western Europe / 西ヨーロッパへ向かった疫病 / 傳向西歐的疫病 / 传向西欧的疫病 | 메시나 → 피사 | [1] |
| 경로 | 동지중해로 간 역병 / Plague in the eastern Mediterranean / 東地中海へ向かった疫病 / 傳向東地中海的疫病 / 传向东地中海的疫病 | 알렉산드리아 → 다마스쿠스 | [5] |
| 연대 | 보르도 / Bordeaux / ボルドー / 波爾多 / 波尔多 | AD 1348 | [1] |
| 연대 | 파리 / Paris / パリ / 巴黎 / 巴黎 | AD 1348.8 | [1] |
| 연대 | 런던 / London / ロンドン / 倫敦 / 伦敦 | AD 1348.10 | [1] |
| 경로 | 서유럽으로 간 역병 / Plague in western Europe / 西ヨーロッパへ向かった疫病 / 傳向西歐的疫病 / 传向西欧的疫病 | 마르세유 → 보르도 | [1] |
| 경로 | 서유럽으로 간 역병 / Plague in western Europe / 西ヨーロッパへ向かった疫病 / 傳向西歐的疫病 / 传向西欧的疫病 | 지롱드강 어귀 → 멜컴 리지스 | [1] |
| 경로 | 이탈리아 상선을 탄 역병 / Plague aboard Italian ships / イタリア商船に乗った疫病 / 隨義大利商船擴散的疫病 / 随意大利商船扩散的疫病 | 마르세유 → 파리 | [1] |
| 경로 | 서유럽으로 간 역병 / Plague in western Europe / 西ヨーロッパへ向かった疫病 / 傳向西歐的疫病 / 传向西欧的疫病 | 멜컴 리지스 → 런던 | [1] |
| 경로 | 서유럽으로 간 역병 / Plague in western Europe / 西ヨーロッパへ向かった疫病 / 傳向西歐的疫病 / 传向西欧的疫病 | 아비뇽 → 쾰른 | [1] |
| 연대 | 베르겐 / Bergen / ベルゲン / 卑爾根 / 卑尔根 | AD 1349 | [1] |
| 연대 | 리가 / Riga / リガ / 里加 / 里加 | AD 1351 | [1] |
| 수치 | 유럽 인구 가운데 죽은 사람 / Share of Europe’s people who died / ヨーロッパの人口のうち死んだ割合 / 歐洲死亡人口比例 / 欧洲死亡人口比例 | 30~60% | [1] [7] |
| 경로 | 북유럽으로 간 역병 / Plague in northern Europe / 北ヨーロッパへ向かった疫病 / 傳向北歐的疫病 / 传向北欧的疫病 | 린(킹스린) → 베르겐 | [1] |
| 경로 | 북유럽으로 간 역병 / Plague in northern Europe / 北ヨーロッパへ向かった疫病 / 傳向北歐的疫病 / 传向北欧的疫病 | 베르겐 → 뤼베크 | [1] |
| 경로 | 북유럽으로 간 역병 / Plague in northern Europe / 北ヨーロッパへ向かった疫病 / 傳向北歐的疫病 / 传向北欧的疫病 | 뤼베크 → 리가 | [1] |
| 경로 | 북유럽으로 간 역병 / Plague in northern Europe / 北ヨーロッパへ向かった疫病 / 傳向北歐的疫病 / 传向北欧的疫病 | 리가 → 모스크바 | [1] |
| 경로 | 격리를 기다리는 상선 / Merchant ship awaiting isolation / 隔離を待つ商船 / 等待隔離的商船 / 等待隔离的商船 | 알렉산드리아 → 므르칸섬 | [11] |

### 출처 · Sources

1. O. J. Benedictow, The Black Death 1346–1353: The Complete History (2004) — 문헌
2. M. A. Spyrou et al., The source of the Black Death in fourteenth-century central Eurasia, Nature 606 (2022) <https://doi.org/10.1038/s41586-022-04800-3> — 문헌
3. 데 무시스의 카파 기록을 다시 살핀 논문(PMC10556421) <https://pmc.ncbi.nlm.nih.gov/articles/PMC10556421> — 웹 확인
4. M. Wheelis, Biological Warfare at the 1346 Siege of Caffa, Emerging Infectious Diseases 8(9) (2002) <https://pmc.ncbi.nlm.nih.gov/articles/PMC2732530/> — 웹 확인
5. M. W. Dols, The Black Death in the Middle East (1977) — 문헌
6. G. Boccaccio, Decameron, 첫째 날 머리말 — 문헌
7. M. H. Green (ed.), Pandemic Disease in the Medieval World (2014) — 문헌
8. J. L. Bolton, in Black Death studies; Oxford English Dictionary, ‘Black Death’ — 문헌
9. C. de Lorme의 복장에 관한 17세기 기록; M. M. Ruisinger, NTM 28 (2020) — 문헌
10. K. R. Dean et al., Human ectoparasites and the spread of plague in Europe, PNAS 115(6) (2018) <https://doi.org/10.1073/pnas.1715640115> — 문헌
11. Z. Blažina Tomić & V. Blažina, Expelling the Plague: The Health Office and the Implementation of Quarantine in Dubrovnik, 1377–1533 (2015) — 문헌

## 4. 바이킹의 바닷길 — 린디스판에서 빈란드까지 · The Viking Sea Roads — From Lindisfarne to Vinland · ヴァイキングの海の道 — リンディスファーンからヴィンランドまで · 維京人的海路 — 從林迪斯法恩到文蘭 · 维京人的海路 — 从林迪斯法恩到文兰

### 수정 · Corrections

**4-1** [12]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 바이킹은 뿔 달린 투구를 썼다. | 바이킹 시대의 뿔 투구는 나온 적이 없다. 이 모습은 19세기 오페라 무대 의상에서 퍼졌다. 모형에도 뿔을 달지 않는다. |
| English | Vikings wore horned helmets. | No horned helmet of the Viking Age has been found. The image spread from nineteenth-century opera costumes, and our models carry no horns. |
| 日本語 | ヴァイキングは角つき兜をかぶった。 | ヴァイキング時代の角つき兜は出土していない。この姿は十九世紀のオペラ衣装から広まった。模型にも角をつけない。 |
| 繁體中文 | 維京人戴著有角的頭盔。 | 維京時代從未出土過有角頭盔，此形象源自19世紀歌劇服裝。本作模型亦不加角。 |
| 简体中文 | 维京人戴着有角的头盔。 | 维京时代从未出土过有角头盔，此形象源自19世纪歌剧服装。本作模型也不加角。 |

**4-2** [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 793년 린디스판 습격이 잉글랜드에서 기록된 첫 접촉이다. | 『앵글로색슨 연대기』는 789년 무렵 포틀랜드에 온 배 세 척과 왕의 관리가 죽은 일을 먼저 적었다. |
| English | The raid on Lindisfarne in 793 was the first recorded contact in England. | The Anglo-Saxon Chronicle records an earlier case: three ships at Portland around 789 and the killing of the king’s reeve. |
| 日本語 | 793年のリンディスファーン襲撃がイングランドで記録された最初の接触である。 | 『アングロ・サクソン年代記』は、789年頃ポートランドに来た三隻の船と王の役人の殺害を先に記している。 |
| 繁體中文 | 793年林迪斯法恩遇襲是英格蘭首次有記載的接觸。 | 《盎格魯－撒克遜編年史》更早記載了789年前後三艘船抵達波特蘭、國王官員遇害一事。 |
| 简体中文 | 793年林迪斯法恩遇袭是英格兰首次有记载的接触。 | 《盎格鲁－撒克逊编年史》更早记载了789年前后三艘船抵达波特兰、国王官员遇害一事。 |

**4-3** [추정] [3] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 845년 파리를 친 우두머리는 전설의 라그나르 로드브로크다. | 당대 기록의 이름은 레긴헤루스이며, 전설의 인물과 같은 사람인지는 확인되지 않는다. 지도에는 이름을 적지 않는다. |
| English | The leader at Paris in 845 was the legendary Ragnar Lothbrok. | Sources of the time call him Reginherus. Whether he is the man of legend is unproven, so the map leaves him unnamed. |
| 日本語 | 845年にパリを襲った首領は伝説のラグナル・ロズブロークである。 | 当時の記録の名はレギンヘルスで、伝説の人物と同じ人かは確かめられていない。地図には名を記さない。 |
| 繁體中文 | 845年進攻巴黎的首領就是傳說中的朗納爾·洛德布羅克。 | 當時文獻稱其為雷金赫魯斯，是否即傳說人物無從證實，故圖上不標其名。 |
| 简体中文 | 845年进攻巴黎的首领就是传说中的朗纳尔·洛德布罗克。 | 当时文献称其为雷金赫鲁斯，是否即传说人物无从证实，故图上不标其名。 |

**4-4** [13]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 바이킹이 아메리카에 간 해는 1000년이다. | 첫 항해의 해는 사가로만 전해 확정할 수 없다. 확인된 해는 랑스오메도스에서 나무를 벤 1021년이다. |
| English | The Vikings reached America in the year 1000. | The year of the first voyage rests on sagas alone. The one confirmed date is 1021, when wood was cut at L’Anse aux Meadows. |
| 日本語 | ヴァイキングがアメリカに着いたのは1000年である。 | 最初の航海の年はサガだけが伝え、確定できない。確かめられた年はランス・オ・メドーで木が切られた1021年である。 |
| 繁體中文 | 維京人在1000年抵達美洲。 | 首航年份僅見於薩迦，無法確定。經證實的年份是蘭塞奧茲牧草地伐木的1021年。 |
| 简体中文 | 维京人在1000年抵达美洲。 | 首航年份仅见于萨迦，无法确定。经证实的年份是兰塞奥兹牧草地伐木的1021年。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 노르웨이 서해안 / Western Norway / ノルウェー西海岸 / 挪威西海岸 / 挪威西海岸 | 5.277, 59.352 | [1] |
| 위치 | 로바티강 상류 / Upper Lovat / ロヴァチ川上流 / 洛瓦季河上游 / 洛瓦季河上游 | 30.52, 56.34 | [5] |
| 위치 | 이스트앵글리아 / East Anglia / イースト・アングリア / 東盎格利亞 / 东盎格利亚 | 1.155, 52.057 | [1] |
| 위치 | 송네피오르 어귀 / Mouth of the Sognefjord / ソグネフィヨルド河口 / 松恩峽灣口 / 松恩峡湾口 | 4.83, 61.08 | [11] |
| 연대 | 포틀랜드 / Portland / ポートランド / 波特蘭 / 波特兰 | AD 789 | [1] |
| 경로 | 노르웨이의 습격선 / Norwegian raiders / ノルウェーの襲撃船 / 挪威襲擊船隊 / 挪威袭击船队 | 노르웨이 서해안 → 포틀랜드 | [1] |
| 경로 | 노르웨이의 습격선 / Norwegian raiders / ノルウェーの襲撃船 / 挪威襲擊船隊 / 挪威袭击船队 | 노르웨이 서해안 → 린디스판 | [1] |
| 경로 | 노르웨이의 습격선 / Norwegian raiders / ノルウェーの襲撃船 / 挪威襲擊船隊 / 挪威袭击船队 | 노르웨이 서해안 → 아이오나섬 | [2] |
| 경로 | 노르웨이의 습격선 / Norwegian raiders / ノルウェーの襲撃船 / 挪威襲擊船隊 / 挪威袭击船队 | 아이오나섬 → 더블린 | [2] |
| 경로 | 덴마크의 선단 / Danish fleet / デンマークの船団 / 丹麥船隊 / 丹麦船队 | 리베 → 센강 어귀 | [3] |
| 연대 | 스타라야 라도가 / Staraya Ladoga / スタラヤ・ラドガ / 舊拉多加 / 旧拉多加 | AD 862 | [5] |
| 연대 | 노브고로드 / Novgorod / ノヴゴロド / 諾夫哥羅德 / 诺夫哥罗德 | AD 862 | [5] |
| 연대 | 키예프 / Kyiv / キーウ / 基輔 / 基辅 | AD 882 | [5] |
| 수치 | 860년에 나타난 배(후대 기록) / Ships in 860 (later accounts) / 860年に現れた船(後の記録) / 860年出現的船隻（後世記載） / 860年出现的船只（后世记载） | 200척 | [7] |
| 경로 | 루스의 배 / Boats of the Rus / ルーシの舟 / 羅斯人的船隻 / 罗斯人的船只 | 네바강 어귀 → 로바티강 상류 | [5] |
| 경로 | 루스의 배 / Boats of the Rus / ルーシの舟 / 羅斯人的船隻 / 罗斯人的船只 | 로바티강 상류 → 그뇨즈도보 | [5] |
| 경로 | 루스의 배 / Boats of the Rus / ルーシの舟 / 羅斯人的船隻 / 罗斯人的船只 | 그뇨즈도보 → 드니프로강 어귀 | [6] |
| 경로 | 루스의 배 / Boats of the Rus / ルーシの舟 / 羅斯人的船隻 / 罗斯人的船只 | 드니프로강 어귀 → 콘스탄티노폴리스 | [6] |
| 연대 | 이스트앵글리아 / East Anglia / イースト・アングリア / 東盎格利亞 / 东盎格利亚 | AD 865 | [1] |
| 연대 | 에딩턴 / Edington / エディントン / 愛丁頓 / 爱丁顿 | AD 878.5 | [1] |
| 경로 | 이교도 대군세 / Great Heathen Army / 大異教徒軍 / 異教徒大軍 / 异教徒大军 | 리베 → 이스트앵글리아 | [1] |
| 경로 | 이교도 대군세 / Great Heathen Army / 大異教徒軍 / 異教徒大軍 / 异教徒大军 | 렙턴 → 에딩턴 | [1] |
| 연대 | 페로 제도 / Faroe Islands / フェロー諸島 / 法羅群島 / 法罗群岛 | AD 874 | [8] |
| 연대 | 레이캬비크 / Reykjavík / レイキャヴィーク / 雷克雅維克 / 雷克雅未克 | AD 874 | [8] |
| 연대 | 싱벨리르 / Þingvellir / シングヴェトリル / 辛格韋德利 / 辛格韦德利 | AD 930 | [8] |
| 경로 | 이주민의 배 / Settlers’ ships / 移住者の船 / 移民船隊 / 移民船队 | 노르웨이 서해안 → 페로 제도 | [8] |
| 경로 | 이주민의 배 / Settlers’ ships / 移住者の船 / 移民船隊 / 移民船队 | 페로 제도 → 레이캬비크 | [8] |
| 연대 | 생클레르쉬르에프트 / Saint-Clair-sur-Epte / サン・クレール・シュル・エプト / 埃普特河畔聖克萊爾 / 埃普特河畔圣克莱尔 | AD 911 | [10] |
| 연대 | 루앙 / Rouen / ルーアン / 盧昂 / 鲁昂 | AD 911 | [10] |
| 경로 | 덴마크의 선단 / Danish fleet / デンマークの船団 / 丹麥船隊 / 丹麦船队 | 파리 → 루앙 | [10] |
| 연대 | 브레이다피외르뒤르 / Breiðafjörður / ブレイザフィヨルズル / 布雷扎灣 / 布雷扎湾 | AD 985 | [8] |
| 연대 | 브라타흘리드 / Brattahlíð / ブラッタフリーズ / 布拉塔利德 / 布拉塔利德 | AD 985 | [8] |
| 수치 | 그린란드로 떠난 배 / Ships that left for Greenland / グリーンランドへ発った船 / 駛向格陵蘭的船隻 / 驶向格陵兰的船只 | 25척 | [9] |
| 수치 | 그린란드에 닿은 배 / Ships that arrived / 着いた船 / 抵達的船隻 / 抵达的船只 | 14척 | [9] |
| 경로 | 이주민의 배 / Settlers’ ships / 移住者の船 / 移民船隊 / 移民船队 | 브레이다피외르뒤르 → 브라타흘리드 | [8] |
| 경로 | 이주민의 배 / Settlers’ ships / 移住者の船 / 移民船隊 / 移民船队 | 브라타흘리드 → 랑스오메도스 | [9] |
| 연대 | 오크니 / Orkney / オークニー / 奧克尼 / 奥克尼 | AD 1066.9 | [11] |
| 수치 | 노르웨이 함대 / Norwegian fleet / ノルウェーの艦隊 / 挪威艦隊 / 挪威舰队 | 300척 | [1] |
| 경로 | 하랄 하르드라다의 군대 / Harald Hardrada’s army / ハーラル苛烈王の軍 / 哈拉爾·哈德拉達軍 / 哈拉尔·哈德拉达军 | 송네피오르 어귀 → 험버강 어귀 | [11] |

### 출처 · Sources

1. The Anglo-Saxon Chronicle, 789(787)·793·865–878·1066년 <https://avalon.law.yale.edu/medieval/angsaxintro.asp> — 문헌
2. The Annals of Ulster, 795·841년 — 문헌
3. Annals of St-Bertin, 845년(medievalists.net에 실린 번역) <https://www.medievalists.net/?p=109756> — 웹 확인
4. Siege of Paris (845) — 레긴헤루스와 라그나르의 동일성 논의 <https://en.wikipedia.org/wiki/Siege_of_Paris_(845)> — 웹 확인
5. Povest’ vremennykh let(원초 연대기), 862·882년 — 문헌
6. Constantine VII, De Administrando Imperio 9장(드니프로 뱃길) — 문헌
7. Photius, Homilies 3–4(860년); 200척은 원초 연대기와 후대 그리스 연대기 — 문헌
8. Íslendingabók; Landnámabók — 문헌
9. Grænlendinga saga; Eiríks saga rauða — 문헌
10. Dudo of Saint-Quentin, Historia Normannorum; 918년 샤를 3세의 문서 — 문헌
11. Snorri Sturluson, Heimskringla; K. DeVries, The Norwegian Invasion of England in 1066 (1999) — 문헌
12. R. Frank, The Invention of the Viking Horned Helmet (2000) — 문헌
13. M. Kuitems et al., Evidence for European presence in the Americas in AD 1021, Nature 601 (2021) <https://doi.org/10.1038/s41586-021-03972-8> — 문헌

## 5. 오스만 제국의 길 — 쇠귀트에서 빈까지 · The Ottoman Road — From Söğüt to Vienna · オスマン帝国の道 — ソユトからウィーンまで · 鄂圖曼帝國之路 — 從瑟於特到維也納 · 奥斯曼帝国之路 — 从瑟于特到维也纳

### 수정 · Corrections

**5-1** [추정] [1] [2]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 오스만 제국은 1299년에 세워졌다. | 1299년은 뒤에 정해진 전통적인 해다. 당대 기록으로 확인되는 첫 사건은 1302년의 바페우스 전투다. 지도에는 ‘무렵’으로 적는다. |
| English | The Ottoman Empire was founded in 1299. | The year 1299 is a later convention. The first event attested by a contemporary is the battle of Bapheus in 1302, so the map marks 1299 as approximate. |
| 日本語 | オスマン帝国は1299年に建国された。 | 1299年は後に定まった伝統的な年である。同時代の記録で確かめられる最初の出来事は1302年のバフェウスの戦いで、地図では「頃」とする。 |
| 繁體中文 | 鄂圖曼帝國建立於1299年。 | 1299年是後世的傳統說法。同時代文獻可證實的首件事是1302年的巴菲烏斯戰役，故圖上標為約略年代。 |
| 简体中文 | 奥斯曼帝国建立于1299年。 | 1299年是后世的传统说法。同时代文献可证实的首件事是1302年的巴菲乌斯战役，故图上标为约略年代。 |

**5-2** [추정] [8] [9]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 1517년 마지막 아바스 칼리파가 셀림 1세에게 칼리파 자리를 공식으로 넘겼다. | 당대의 연대기에는 그런 의식이 없다. 18세기 말 도송의 책에서 처음 보이는 이야기라 지도에 넣지 않는다. |
| English | In 1517 the last Abbasid caliph formally handed the caliphate to Selim I. | No chronicle of the time mentions such a ceremony. The story first appears in d’Ohsson’s book in the late eighteenth century, so the map leaves it out. |
| 日本語 | 1517年、最後のアッバース朝カリフがセリム一世に正式にカリフ位を譲った。 | 当時の年代記にそのような儀式の記述はない。十八世紀末のドーソンの書で初めて見える話なので、地図には載せない。 |
| 繁體中文 | 1517年，末代阿拔斯哈里發正式將哈里發之位讓予塞利姆一世。 | 同時代編年史並無此儀式的記載，此說最早見於18世紀末多桑的著作，故不收入本圖。 |
| 简体中文 | 1517年，末代阿拔斯哈里发正式将哈里发之位让予塞利姆一世。 | 同时代编年史并无此仪式的记载，此说最早见于18世纪末多桑的著作，故不收入本图。 |

**5-3** [추정] [5] [6]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 1453년 오스만군은 200,000명이 넘었다. | 당대의 큰 수는 부풀려졌다. 현대 연구는 대체로 60,000~80,000명, 많게는 100,000명 안팎으로 본다. |
| English | The Ottoman army of 1453 numbered over 200,000. | Large figures from the time are inflated. Modern work mostly gives 60,000–80,000, at most around 100,000. |
| 日本語 | 1453年のオスマン軍は200,000人を超えた。 | 当時の大きな数は誇張である。現代の研究はおおむね60,000〜80,000人、多くても100,000人前後とする。 |
| 繁體中文 | 1453年鄂圖曼軍超過200,000人。 | 當時的龐大數字屬誇大，現代研究多估為60,000~80,000人，至多約100,000人。 |
| 简体中文 | 1453年奥斯曼军超过200,000人。 | 当时的庞大数字属夸大，现代研究多估为60,000~80,000人，至多约100,000人。 |

**5-4** [추정] [13]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 크루아상은 1683년 빈의 승리를 기념해 빈의 제빵사가 만들었다. | 뒷받침하는 당대 기록이 없는 후대의 이야기다. 초승달 모양 빵은 그보다 앞서 있었다. 지도에 넣지 않는다. |
| English | The croissant was invented by Viennese bakers to mark the victory of 1683. | No record of the time supports this later tale, and crescent-shaped breads are older. The map leaves it out. |
| 日本語 | クロワッサンは1683年のウィーンの勝利を記念して作られた。 | 裏づける当時の記録はなく、後世の話である。三日月形のパンはそれ以前からあった。地図には載せない。 |
| 繁體中文 | 可頌是維也納麵包師為紀念1683年勝利而創。 | 此為後世傳說，無當時文獻佐證，新月形麵包更早便已存在，故不收入本圖。 |
| 简体中文 | 可颂是维也纳面包师为纪念1683年胜利而创。 | 此为后世传说，无当时文献佐证，新月形面包更早便已存在，故不收入本图。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 바페우스 / Bapheus / バフェウス / 巴菲烏斯 / 巴菲乌斯 | 29.95, 40.62 | [1] [3] |
| 위치 | 앙카라(추부크 평원) / Ankara (Çubuk plain) / アンカラ(チュブク平原) / 安卡拉（楚布克平原） / 安卡拉（楚布克平原） | 33.03, 40.12 | [4] |
| 위치 | 리다니야 / Ridaniya / リダニヤ / 里達尼亞 / 里达尼亚 | 31.313, 30.131 | [7] |
| 연대 | 쇠귀트 / Söğüt / ソユト / 瑟於特 / 瑟于特 | AD 1299 | [1] [3] |
| 연대 | 바페우스 / Bapheus / バフェウス / 巴菲烏斯 / 巴菲乌斯 | AD 1302.7 | [1] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 쇠귀트 → 바페우스 | [1] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 바페우스 → 부르사 | [1] |
| 연대 | 람프사코스 / Lampsakos / ランプサコス / 蘭普薩庫斯 / 兰普萨库斯 | AD 1352 | [1] |
| 연대 | 에디르네 / Edirne / エディルネ / 埃迪爾內 / 埃迪尔内 | AD 1361 | [1] [3] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 부르사 → 람프사코스 | [1] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 갈리폴리 → 에디르네 | [1] |
| 연대 | 앙카라(추부크 평원) / Ankara (Çubuk plain) / アンカラ(チュブク平原) / 安卡拉（楚布克平原） / 安卡拉（楚布克平原） | AD 1402.7 | [4] |
| 경로 | 티무르의 군대 / Timur’s army / ティムール軍 / 帖木兒軍 / 帖木儿军 | 시바스 → 앙카라(추부크 평원) | [4] |
| 수치 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 80,000명 | [5] [6] |
| 수치 | 성을 지킨 사람 / Defenders / 守った兵 / 守城者 / 守城者 | 7,000명 | [5] |
| 수치 | 언덕을 넘은 배 / Ships hauled overland / 丘を越えた船 / 越過山丘的船 / 越过山丘的船 | 70척 | [3] [6] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 위스퀴다르 → 코니아 | [7] |
| 경로 | 오스만군 / Ottoman army / オスマン軍 / 鄂圖曼軍 / 奥斯曼军 | 코니아 → 마르즈 다비크 | [7] |
| 수치 | 오스만 갤리선 / Ottoman galleys / オスマンのガレー船 / 鄂圖曼槳帆船 / 奥斯曼桨帆船 | 211~230척 | [11] |
| 경로 | 오스만 함대 / Ottoman fleet / オスマン艦隊 / 鄂圖曼艦隊 / 奥斯曼舰队 | 파마구스타 → 레판토(파트라스만) | [10] |
| 수치 | 내리달린 기병 / Cavalry in the charge / 駆け下りた騎兵 / 衝鋒的騎兵 / 冲锋的骑兵 | 18,000명 | [3] [12] |

### 출처 · Sources

1. H. İnalcık, The Ottoman Empire: The Classical Age (1973); Osman Ghazi’s Siege of Nicaea and the Battle of Bapheus (1993) — 문헌
2. C. Kafadar, Between Two Worlds (1995) — 문헌
3. 우산노트 지구 타임머신(쇠귀트·바페우스·아드리아노폴리스·1453년·1683년) <https://usannote.com/museum/earth-time-machine-3d.html> — 기존 편과 같은 값
4. D. J. Kastritsis, The Sons of Bayezid (2007); 앙카라 전투의 날짜는 7월 20일과 28일로 갈린다 — 문헌
5. Koç University Library, Constantinople, Siege and Fall of <https://libguides.ku.edu.tr/byzantineconstantinople/fallofconstantinople-1453> — 웹 확인
6. World History Encyclopedia, 1453: The Fall of Constantinople <https://www.worldhistory.org/article/1180/1453-the-fall-of-constantinople/> — 웹 확인
7. B. Lellouch & N. Michel (eds.), Conquête ottomane de l’Égypte (1517) (2013) — 문헌
8. T. Saito, オスマン帝国のスルタン・カリフ制(Bulletin of the Society for Near Eastern Studies in Japan) <https://www.jstage.jst.go.jp/article/jorient1962/13/1-2/13_1-2_43/_article> — 웹 확인
9. Ottoman Caliphate — 1517년 양위 의식의 근거 논의 <https://en.wikipedia.org/wiki/Ottoman_Caliphate> — 웹 확인
10. J. F. Guilmartin, Gunpowder and Galleys (1974) — 문헌
11. 우산노트 세계 12대 해전(레판토) <https://usannote.com/museum/naval-battles-12-3d.html> — 기존 편과 같은 값
12. J. Stoye, The Siege of Vienna (1964) — 문헌
13. J. Chevallier, August Zang and the French Croissant (2009) — 문헌

## 6. 페르시아 전쟁 — 사르디스에서 세스토스까지 · The Persian Wars — From Sardis to Sestos · ペルシア戦争 — サルディスからセストスまで · 波希戰爭 — 從薩第斯到塞斯托斯 · 希波战争 — 从萨迪斯到塞斯托斯

### 수정 · Corrections

**6-1** [1] [3]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 전령이 마라톤에서 아테네까지 달려 승리를 알리고 숨졌다. | 헤로도토스에는 이 이야기가 없다. 그가 적은 것은 싸움 전에 페이디피데스가 도움을 청하러 아테네에서 스파르타까지 달린 일이다. |
| English | A runner brought news of victory from Marathon to Athens and died. | Herodotus does not tell this story. He records Pheidippides running from Athens to Sparta to ask for help before the battle. |
| 日本語 | 伝令がマラトンからアテナイまで走り、勝利を伝えて息絶えた。 | ヘロドトスにこの話はない。彼が記したのは、戦いの前にフェイディッピデスが援軍を求めてアテナイからスパルタへ走ったことである。 |
| 繁體中文 | 信使從馬拉松跑到雅典報捷後力竭而死。 | 希羅多德並無此記載。他記錄的是戰前斐迪庇第斯自雅典奔赴斯巴達求援。 |
| 简体中文 | 信使从马拉松跑到雅典报捷后力竭而死。 | 希罗多德并无此记载。他记录的是战前斐迪庇第斯自雅典奔赴斯巴达求援。 |

**6-2** [추정] [4] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 테르모필레를 지킨 것은 스파르타인 300명뿐이었다. | 처음에는 여러 도시에서 온 약 7,000명이 있었다. 마지막 날에도 테스피아이 사람 약 700명과 테베 사람이 남아 있었다. |
| English | Only 300 Spartans defended Thermopylae. | About 7,000 men from many cities stood there at first. Some 700 Thespians and a body of Thebans were still present on the last day. |
| 日本語 | テルモピュライを守ったのはスパルタ人300人だけだった。 | 初めは諸都市の約7,000人がいた。最後の日にもテスピアイ人約700人とテーバイ人が残っていた。 |
| 繁體中文 | 守衛溫泉關的只有300名斯巴達人。 | 起初有來自各城邦的約7,000人。最後一日仍有約700名特斯皮亞人與底比斯人留守。 |
| 简体中文 | 守卫温泉关的只有300名斯巴达人。 | 起初有来自各城邦的约7,000人。最后一日仍有约700名特斯皮亚人与底比斯人留守。 |

**6-3** [추정] [5] [4] [6]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 크세르크세스의 군대는 백만 명이 넘었다. | 헤로도토스의 1,700,000명은 먹일 수도 움직일 수도 없는 수다. 현대 추정은 대체로 120,000~300,000명 사이다. |
| English | Xerxes led more than a million men. | Herodotus’ 1,700,000 could not have been fed or moved. Modern estimates mostly fall between 120,000 and 300,000. |
| 日本語 | クセルクセスの軍は百万人を超えた。 | ヘロドトスの1,700,000人は養うことも動かすこともできない数である。現代の推定はおおむね120,000〜300,000人である。 |
| 繁體中文 | 薛西斯的軍隊超過百萬。 | 希羅多德所記1,700,000人在補給與調度上均無可能。現代估計多在120,000~300,000人之間。 |
| 简体中文 | 薛西斯的军队超过百万。 | 希罗多德所记1,700,000人在补给与调度上均无可能。现代估计多在120,000~300,000人之间。 |

**6-4** [1] [8]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 살라미스에서 지자 페르시아군은 그리스에서 모두 물러났다. | 왕은 돌아갔지만 마르도니오스의 군대는 테살리아에 남았고, 이듬해 아테네를 다시 차지했다. 땅에서의 싸움은 플라타이아이에서 끝났다. |
| English | After Salamis the Persians withdrew from Greece entirely. | The king went home, but Mardonius’ army stayed in Thessaly and occupied Athens again the next year. The land war ended at Plataea. |
| 日本語 | サラミスで敗れるとペルシア軍はギリシアから全て退いた。 | 王は帰ったが、マルドニオスの軍はテッサリアに残り、翌年アテナイを再び占領した。陸の戦いはプラタイアイで終わった。 |
| 繁體中文 | 薩拉米斯戰敗後，波斯軍全數撤離希臘。 | 國王雖返回，馬鐸尼斯的軍隊仍留在色薩利，翌年再度占領雅典。陸戰至普拉提亞方告結束。 |
| 简体中文 | 萨拉米斯战败后，波斯军全数撤离希腊。 | 国王虽返回，马铎尼斯的军队仍留在色萨利，翌年再度占领雅典。陆战至普拉提亚方告结束。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 미칼레 / Mycale / ミュカレ / 米卡勒 / 米卡勒 | 27.13, 37.66 | [1] |
| 경로 | 이오니아·아테네 군대 / Ionians and Athenians / イオニア・アテナイ軍 / 愛奧尼亞與雅典軍 / 爱奥尼亚与雅典军 | 에페소스 → 사르디스 | [1] |
| 수치 | 이오니아 함대(헤로도토스) / Ionian fleet (Herodotus) / イオニア艦隊(ヘロドトス) / 愛奧尼亞艦隊（希羅多德） / 爱奥尼亚舰队（希罗多德） | 353척 | [1] |
| 수치 | 페르시아 편 함대(헤로도토스) / Persian fleet (Herodotus) / ペルシア側の艦隊(ヘロドトス) / 波斯艦隊（希羅多德） / 波斯舰队（希罗多德） | 600척 | [1] |
| 경로 | 페르시아 함대 / Persian fleet / ペルシア艦隊 / 波斯艦隊 / 波斯舰队 | 티레 → 라데섬 앞바다 | [1] |
| 연대 | 마라톤 / Marathon / マラトン / 馬拉松 / 马拉松 | BC 490.9 | [2] |
| 수치 | 아테네와 플라타이아이군 / Athenians and Plataeans / アテナイ・プラタイアイ軍 / 雅典與普拉提亞軍 / 雅典与普拉提亚军 | 10,000명 | [2] |
| 수치 | 죽은 페르시아군(헤로도토스) / Persian dead (Herodotus) / ペルシア軍の戦死者(ヘロドトス) / 波斯陣亡者（希羅多德） / 波斯阵亡者（希罗多德） | 6,400명 | [1] |
| 경로 | 전령 페이디피데스 / The runner Pheidippides / 伝令フェイディッピデス / 信使斐迪庇第斯 / 信使斐迪庇第斯 | 아테네 → 스파르타 | [1] |
| 경로 | 아테네군 / Athenian army / アテナイ軍 / 雅典軍 / 雅典军 | 아테네 → 마라톤 | [1] |
| 수치 | 보병(헤로도토스, 부풀린 수) / Infantry (Herodotus, inflated) / 歩兵(ヘロドトス、誇張) / 步兵（希羅多德，誇大） / 步兵（希罗多德，夸大） | 1,700,000명 | [1] |
| 수치 | 보병(현대 추정) / Infantry (modern estimates) / 歩兵(現代の推定) / 步兵（現代估計） / 步兵（现代估计） | 120,000~300,000명 | [4] [6] |
| 경로 | 크세르크세스의 육군 / Xerxes’ army / クセルクセスの陸軍 / 薛西斯的陸軍 / 薛西斯的陆军 | 세스토스 → 테르메 | [1] |
| 연대 | 테르모필레 / Thermopylae / テルモピュライ / 溫泉關 / 温泉关 | BC 480.8 | [4] |
| 연대 | 아르테미시온 / Artemisium / アルテミシオン / 阿爾忒米西翁 / 阿尔忒弥西翁 | BC 480.8 | [1] |
| 수치 | 고개를 지킨 그리스군 / Greeks holding the pass / 峠を守ったギリシア軍 / 守關的希臘軍 / 守关的希腊军 | 7,000명 | [4] |
| 경로 | 크세르크세스의 육군 / Xerxes’ army / クセルクセスの陸軍 / 薛西斯的陸軍 / 薛西斯的陆军 | 테르메 → 테르모필레 | [1] |
| 경로 | 그리스 연합 육군 / Greek allied army / ギリシア連合陸軍 / 希臘聯合陸軍 / 希腊联合陆军 | 코린토스 지협 → 테르모필레 | [1] |
| 경로 | 그리스 연합 함대 / Greek allied fleet / ギリシア連合艦隊 / 希臘聯合艦隊 / 希腊联合舰队 | 아이기나 → 아르테미시온 | [1] |
| 연대 | 살라미스 해협 / Strait of Salamis / サラミス海峡 / 薩拉米斯海峽 / 萨拉米斯海峡 | BC 480.9 | [1] |
| 수치 | 그리스 함대 / Greek fleet / ギリシア艦隊 / 希臘艦隊 / 希腊舰队 | 370척 | [7] |
| 수치 | 페르시아 함대(현대 추정) / Persian fleet (modern estimates) / ペルシア艦隊(現代の推定) / 波斯艦隊（現代估計） / 波斯舰队（现代估计） | 600~800척 | [7] |
| 경로 | 페르시아 함대 / Persian fleet / ペルシア艦隊 / 波斯艦隊 / 波斯舰队 | 아르테미시온 → 팔레론 | [1] |
| 경로 | 그리스 연합 함대 / Greek allied fleet / ギリシア連合艦隊 / 希臘聯合艦隊 / 希腊联合舰队 | 아이기나 → 살라미스 해협 | [1] |
| 연대 | 플라타이아이 / Plataea / プラタイアイ / 普拉提亞 / 普拉提亚 | BC 479.8 | [1] |
| 연대 | 미칼레 / Mycale / ミュカレ / 米卡勒 / 米卡勒 | BC 479.8 | [1] |
| 수치 | 그리스군(헤로도토스) / Greek army (Herodotus) / ギリシア軍(ヘロドトス) / 希臘軍（希羅多德） / 希腊军（希罗多德） | 110,000명 | [1] |

### 출처 · Sources

1. Herodotus, Histories 5.97–105, 6.6–20, 6.94–120, 7.22–60, 7.184–239, 8.1–96, 9.1–121 — 문헌
2. P. Krentz, The Battle of Marathon (2010); 병력 10,000명은 후대 기록 — 문헌
3. Plutarch, Moralia 347C; Lucian, Pro lapsu 3 — 문헌
4. History Today, The Puzzles of Thermopylae <https://historytoday.com/node/54555> — 웹 확인
5. Encyclopaedia Iranica, Herodotus vii. Xerxes according to Herodotus <https://iranicaonline.org/articles/herodotus-vii> — 웹 확인
6. 페르시아군 현대 추정치를 모은 글 <https://www.worldatlas.com/ancient-world/the-real-history-behind-the-battle-of-thermopylae.html> — 웹 확인
7. 우산노트 세계 12대 해전(살라미스) <https://usannote.com/museum/naval-battles-12-3d.html> — 기존 편과 같은 값
8. 우산노트 지구 타임머신(기원전 480~479년) <https://usannote.com/museum/earth-time-machine-3d.html> — 기존 편과 같은 값

## 7. 임진왜란 7년 — 부산에서 노량까지 · The Imjin War — From Busan to Noryang · 文禄・慶長の役 — 釜山から露梁まで · 壬辰倭亂七年 — 從釜山到露梁 · 万历朝鲜战争七年 — 从釜山到露梁

### 수정 · Corrections

**7-1** [추정] [7] [12]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 이순신은 명량에 쇠사슬을 걸어 일본 배를 뒤엎었다. | 『난중일기』와 장계에는 쇠사슬이 나오지 않는다. 후대의 전승이며 연구자 사이에 논란이 있다. 지도에는 그리지 않는다. |
| English | Yi strung an iron chain across Myeongnyang and capsized the Japanese ships. | Neither Yi’s war diary nor his reports mention a chain. It is a later tradition that scholars dispute, and the map does not draw it. |
| 日本語 | 李舜臣は鳴梁に鉄鎖を張って日本の船を転覆させた。 | 『乱中日記』にも報告書にも鉄鎖は出てこない。後世の伝承で、研究者の間で議論がある。地図には描かない。 |
| 繁體中文 | 李舜臣在鳴梁拉起鐵鏈掀翻日本船。 | 《亂中日記》與奏報中均未提及鐵鏈。此為後世傳說，學界尚有爭議，本圖不予繪出。 |
| 简体中文 | 李舜臣在鸣梁拉起铁链掀翻日本船。 | 《乱中日记》与奏报中均未提及铁链。此为后世传说，学界尚有争议，本图不予绘出。 |

**7-2** [6] [2]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 명량 해전에서 이순신의 배는 12척이었다. | “아직 열두 척이 있다”는 장계 때의 수다. 뒤에 한 척이 더해져 싸움에는 13척이 나섰다. 기존 편과 같은 값이다. |
| English | Yi had twelve ships at Myeongnyang. | Twelve is the number in his earlier report to the throne. One more was added, and thirteen fought. Our other works use the same number. |
| 日本語 | 鳴梁海戦での李舜臣の船は12隻だった。 | 「なお十二隻あり」は報告書の時点の数である。後に一隻が加わり、戦いには13隻が出た。既存の作品と同じ値である。 |
| 繁體中文 | 鳴梁海戰時李舜臣有12艘船。 | 「尚有十二」是先前奏報時的數目，其後增加一艘，實際參戰為13艘，與既有作品一致。 |
| 简体中文 | 鸣梁海战时李舜臣有12艘船。 | “尚有十二”是先前奏报时的数目，其后增加一艘，实际参战为13艘，与既有作品一致。 |

**7-3** [추정] [10]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 거북선은 철판을 두른 세계 최초의 철갑선이었다. | 이순신의 장계에는 등에 쇠못을 꽂았다고만 적혀 있다. 철판을 덮었는지는 확인되지 않아 ‘철갑선’이라 적지 않는다. |
| English | The turtle ship was the world’s first ironclad, covered in iron plates. | Yi’s report says only that iron spikes were set in the roof. Iron plating is unproven, so we do not call it an ironclad. |
| 日本語 | 亀甲船は鉄板で覆われた世界初の装甲艦だった。 | 李舜臣の報告書には背に鉄の錐を植えたとだけある。鉄板で覆ったかは確かめられず、「装甲艦」とは書かない。 |
| 繁體中文 | 龜船是覆蓋鐵板的世界首艘鐵甲艦。 | 李舜臣的奏報只說船背插有鐵錐，是否覆以鐵板無法證實，故不稱「鐵甲艦」。 |
| 简体中文 | 龟船是覆盖铁板的世界首艘铁甲舰。 | 李舜臣的奏报只说船背插有铁锥，是否覆以铁板无法证实，故不称“铁甲舰”。 |

**7-4** [11]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 행주치마라는 말은 행주 대첩에서 나왔다. | 이 말은 전쟁보다 앞선 1527년의 『훈몽자회』에 이미 비슷한 꼴로 나온다. 지명에서 온 이야기는 뒤에 붙은 것이다. |
| English | The Korean word for apron, haengju-chima, comes from the battle of Haengju. | A form of the word already appears in Hunmong jahoe of 1527, before the war. The link to the place name was added later. |
| 日本語 | 朝鮮語の前掛け「ヘンジュチマ」は幸州の戦いに由来する。 | この語は戦争より前の1527年の『訓蒙字会』にすでに似た形で見える。地名と結びつけた話は後のものである。 |
| 繁體中文 | 韓語「圍裙」一詞源自幸州之戰。 | 此詞早在戰前1527年的《訓蒙字會》中已有相近形式，與地名相連的說法是後人附會。 |
| 简体中文 | 韩语“围裙”一词源自幸州之战。 | 此词早在战前1527年的《训蒙字会》中已有相近形式，与地名相连的说法是后人附会。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 수치 | 바다를 건넌 9개 부대의 편성 인원 / Nine divisions on the rolls / 渡海した九軍の編成人数 / 渡海九軍的編制人數 / 渡海九军的编制人数 | 158,700명 | [9] |
| 연대 | 함흥 / Hamheung / 咸興 / 咸興 / 咸兴 | AD 1592.6 | [1] |
| 연대 | 회령 / Hoeryeong / 会寧 / 會寧 / 会宁 | AD 1592.7 | [1] |
| 수치 | 조선 함대 / Joseon fleet / 朝鮮艦隊 / 朝鮮艦隊 / 朝鲜舰队 | 56척 | [12] |
| 경로 | 일본 수군 / Japanese fleet / 日本水軍 / 日本水軍 / 日本水军 | 부산진 → 견내량 | [3] |
| 수치 | 평양으로 온 명군 / Ming troops sent to Pyongyang / 平壌へ来た明軍 / 前往平壤的明軍 / 前往平壤的明军 | 43,000명 | [1] |
| 수치 | 진주성을 지킨 군사 / Garrison of Jinju / 晋州城の守備兵 / 晉州城守軍 / 晋州城守军 | 3,800명 | [1] |
| 연대 | 한양 / Hanyang (Seoul) / 漢陽 / 漢陽 / 汉阳 | AD 1593.4 | [1] |
| 연대 | 부산진 / Busanjin / 釜山鎮 / 釜山鎮 / 釜山镇 | AD 1593.5 | [1] |
| 수치 | 진주를 친 일본군(편성 인원) / Japanese at Jinju (on the rolls) / 晋州を攻めた日本軍(編成人数) / 進攻晉州的日軍（編制人數） / 进攻晋州的日军（编制人数） | 93,000명 | [9] |
| 수치 | 다시 건너온 일본군(편성 인원) / Second invasion force (on the rolls) / 再び渡った日本軍(編成人数) / 再次渡海的日軍（編制人數） / 再次渡海的日军（编制人数） | 141,500명 | [9] |
| 경로 | 원균의 함대 / Won Gyun’s fleet / 元均の艦隊 / 元均艦隊 / 元均舰队 | 한산도 → 칠천량 | [1] |
| 경로 | 이순신의 함대 / Yi Sun-sin’s fleet / 李舜臣の艦隊 / 李舜臣艦隊 / 李舜臣舰队 | 벽파진 → 전라우수영 | [2] |
| 경로 | 일본 수군 / Japanese fleet / 日本水軍 / 日本水軍 / 日本水军 | 어란포 → 벽파진 | [2] |
| 경로 | 이순신의 함대 / Yi Sun-sin’s fleet / 李舜臣の艦隊 / 李舜臣艦隊 / 李舜臣舰队 | 전라우수영 → 명량(울돌목) | [2] |
| 경로 | 명군 / Ming army / 明軍 / 明軍 / 明军 | 한양 → 울산왜성 | [1] |
| 경로 | 일본 수군 / Japanese fleet / 日本水軍 / 日本水軍 / 日本水军 | 사천왜성 → 노량 | [2] |
| 경로 | 조선·명 연합 함대 / Joseon–Ming fleet / 朝鮮・明連合艦隊 / 朝鮮與明朝聯合艦隊 / 朝鲜与明朝联合舰队 | 순천왜성 → 노량 | [2] |

### 출처 · Sources

1. 『선조실록』『선조수정실록』 1592~1598년 기사 <http://sillok.history.go.kr> — 문헌
2. 이순신, 『난중일기』 정유년 8~9월·무술년 기사 — 문헌
3. 이순신, 『임진장초』 견내량파왜병장(1592년 7월 15일) — 문헌
4. 한국민족문화대백과사전, 한산도대첩 <https://encykorea.aks.ac.kr/Article/E0061676> — 웹 확인
5. 주간경향, 한산대첩 ‘정확한 위치’ 찾았다 — 59척 격파와 위치 논의 <https://weekly.khan.co.kr/article/201911081541061> — 웹 확인
6. 한국민족문화대백과사전, 명량대첩 <https://encykorea.aks.ac.kr/Article/E0018250> — 웹 확인
7. 명량해전 철쇄설을 비판한 논문 초록 <https://scholar.kyobobook.co.kr/article/detail/4010026201194> — 웹 확인
8. 생글생글, ‘국제대전’ 임진왜란(고니시의 병력 18,700명) <https://sgsg.hankyung.com/article/2022070198551> — 웹 확인
9. 参謀本部 編, 『日本戦史 朝鮮役』(1924); 『毛利家文書』의 군역 편성 — 문헌
10. 이순신, 『임진장초』 당포파왜병장; 김재근, 『거북선』(1992) — 문헌
11. 최세진, 『훈몽자회』(1527) — 문헌
12. 우산노트 세계 12대 해전(한산도·명량) <https://usannote.com/museum/naval-battles-12-3d.html> — 기존 편과 같은 값

## 8. 미국 남북전쟁 — 섬터 요새에서 애퍼매틱스까지 · The American Civil War — From Fort Sumter to Appomattox · アメリカ南北戦争 — サムター要塞からアポマトックスまで · 美國南北戰爭 — 從薩姆特堡到阿波馬托克斯 · 美国南北战争 — 从萨姆特堡到阿波马托克斯

### 수정 · Corrections

**8-1** [추정] [3] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 남북전쟁에서 죽은 사람은 620,000명이다. | 불완전한 명부를 더한 옛 추정이다. 인구 조사로 다시 계산한 값은 2011년 약 750,000명, 2024년 약 698,000명이다. 지도에는 698,000명(추정)을 쓴다. |
| English | 620,000 people died in the Civil War. | That is an old estimate from incomplete rolls. Census-based work gave about 750,000 in 2011 and about 698,000 in 2024. The map uses 698,000 as an estimate. |
| 日本語 | 南北戦争の死者は620,000人である。 | 不完全な名簿による古い推定である。国勢調査に基づく計算は2011年に約750,000人、2024年に約698,000人とした。地図では698,000人(推定)を使う。 |
| 繁體中文 | 南北戰爭死亡人數為620,000人。 | 此為依不完整名冊所得的舊估計。以人口普查重算，2011年約750,000人，2024年約698,000人。本圖採用698,000人（估計）。 |
| 简体中文 | 南北战争死亡人数为620,000人。 | 此为依不完整名册所得的旧估计。以人口普查重算，2011年约750,000人，2024年约698,000人。本图采用698,000人（估计）。 |

**8-2** [5]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 1863년 1월 1일의 해방 선언으로 미국의 모든 노예가 자유로워졌다. | 선언은 반란 중인 지역에만 적용됐고 북부에 남은 노예주는 빠졌다. 전국의 노예제는 1865년 12월 수정 헌법 제13조로 없어졌다. |
| English | The Emancipation Proclamation of 1 January 1863 freed every enslaved person in the United States. | It applied only to areas in rebellion and left out the slave states that stayed in the Union. The Thirteenth Amendment ended slavery nationwide in December 1865. |
| 日本語 | 1863年一月一日の解放宣言でアメリカの全ての奴隷が自由になった。 | 宣言は反乱中の地域だけに適用され、連邦に残った奴隷州は除かれた。全国の奴隷制は1865年十二月の憲法修正第十三条で廃止された。 |
| 繁體中文 | 1863年1月1日的《解放奴隸宣言》使美國所有奴隸獲得自由。 | 宣言僅適用於叛亂地區，留在聯邦的蓄奴州不在其內。全國性廢奴是在1865年12月由憲法第十三修正案實現。 |
| 简体中文 | 1863年1月1日的《解放奴隶宣言》使美国所有奴隶获得自由。 | 宣言仅适用于叛乱地区，留在联邦的蓄奴州不在其内。全国性废奴是在1865年12月由宪法第十三修正案实现。 |

**8-3** [1] [6]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 애퍼매틱스에서 리가 항복하면서 전쟁이 모두 끝났다. | 항복한 것은 리의 군대뿐이다. 존스턴은 4월 26일에 항복했고, 5월 12~13일에도 텍사스 팔미토 목장에서 싸움이 있었다. |
| English | The whole war ended when Lee surrendered at Appomattox. | Only Lee’s army surrendered there. Johnston gave up on 26 April, and fighting took place at Palmito Ranch, Texas, on 12–13 May. |
| 日本語 | アポマトックスでのリーの降伏で戦争は全て終わった。 | 降伏したのはリーの軍だけである。ジョンストンは四月二十六日に降伏し、五月十二〜十三日にもテキサスのパルミト牧場で戦いがあった。 |
| 繁體中文 | 李將軍在阿波馬托克斯投降，戰爭便全部結束。 | 投降的只有李將軍的部隊。約翰斯頓於4月26日投降，5月12~13日德州帕爾米托牧場仍有戰鬥。 |
| 简体中文 | 李将军在阿波马托克斯投降，战争便全部结束。 | 投降的只有李将军的部队。约翰斯顿于4月26日投降，5月12~13日得克萨斯帕尔米托牧场仍有战斗。 |

**8-4** [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 남부 주들은 노예제와 상관없이 관세와 주의 권리 때문에 연방을 떠났다. | 사우스캐롤라이나, 미시시피, 조지아, 텍사스가 낸 탈퇴 이유서는 노예제를 지키는 일을 중심에 적었다. 장면 글은 이 문서를 따른다. |
| English | The Southern states left over tariffs and states’ rights, not slavery. | The declarations of causes issued by South Carolina, Mississippi, Georgia and Texas put the protection of slavery at the centre. The scene text follows them. |
| 日本語 | 南部諸州は奴隷制ではなく関税と州の権利のために連邦を離れた。 | サウスカロライナ、ミシシッピ、ジョージア、テキサスの離脱理由書は奴隷制の維持を中心に掲げた。場面の文はこれらの文書に従う。 |
| 繁體中文 | 南方各州脫離聯邦是因關稅與州權，與奴隸制無關。 | 南卡羅來納、密西西比、喬治亞與德州發表的脫離理由書均以維護奴隸制為核心。場景文字依據這些文件。 |
| 简体中文 | 南方各州脱离联邦是因关税与州权，与奴隶制无关。 | 南卡罗来纳、密西西比、佐治亚与得克萨斯发表的脱离理由书均以维护奴隶制为核心。场景文字依据这些文件。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 수치 | 샤일로의 사상자(양쪽) / Casualties at Shiloh (both sides) / シャイローの死傷者(両軍) / 夏伊洛傷亡（雙方） / 夏伊洛伤亡（双方） | 23,700명 | [1] |
| 수치 | 앤티텀의 하루 사상자(양쪽) / One day’s casualties at Antietam (both sides) / アンティータム一日の死傷者(両軍) / 安提坦單日傷亡（雙方） / 安提坦单日伤亡（双方） | 22,700명 | [1] |
| 수치 | 사상자와 실종·포로(양쪽) / Killed, wounded, captured or missing (both sides) / 死傷・捕虜・行方不明(両軍) / 傷亡、被俘與失蹤（雙方） / 伤亡、被俘与失踪（双方） | 51,000명 | [1] [2] |
| 수치 | 사흘째 돌격한 남군 / Confederates in the third day’s charge / 三日目に突撃した南軍 / 第三天衝鋒的南軍 / 第三天冲锋的南军 | 12,500명 | [1] |
| 수치 | 빅스버그에서 항복한 남군 / Confederates surrendered at Vicksburg / ビックスバーグで降伏した南軍 / 在維克斯堡投降的南軍 / 在维克斯堡投降的南军 | 29,500명 | [1] |
| 수치 | 서배너로 간 병력 / Troops marching to Savannah / サバンナへ向かった兵 / 向薩凡納進軍的兵力 / 向萨凡纳进军的兵力 | 62,000명 | [1] |
| 수치 | 4년 동안 전쟁으로 죽은 사람 / War deaths over four years / 四年間の戦争による死者 / 四年間因戰爭死亡的人數 / 四年间因战争死亡的人数 | 698,000명 | [3] |
| 경로 | 그레인저의 부대 / Granger’s troops / グレンジャーの部隊 / 格蘭傑的部隊 / 格兰杰的部队 | 미시시피강 어귀 → 갤버스턴 | [6] |

### 출처 · Sources

1. American Battlefield Trust, 전투별 병력·사상자 자료 <https://www.battlefields.org> — 문헌
2. National Park Service, Gettysburg NMP·Vicksburg NMP <https://www.nps.gov> — 문헌
3. J. Barceló et al., New Estimates of US Civil War mortality from full-census records, PNAS 121(48) (2024) <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11621511/> — 웹 확인
4. J. D. Hacker, A Census-Based Count of the Civil War Dead(2011)를 소개한 글 <https://www.history.com/news/american-civil-war-deaths> — 웹 확인
5. U.S. National Archives, The Emancipation Proclamation; 13th Amendment <https://www.archives.gov/exhibits/featured-documents/emancipation-proclamation> — 문헌
6. Texas State Historical Association, Handbook of Texas: Palmito Ranch, Juneteenth <https://www.tshaonline.org> — 문헌
7. Declarations of Causes of Secession(1860–1861) <https://avalon.law.yale.edu/subject_menus/csapage.asp> — 문헌

## 9. 마르코 폴로와 정화 — 같은 바다, 다른 배 · Marco Polo and Zheng He — One Ocean, Two Voyages · マルコ・ポーロと鄭和 — 同じ海、違う船 · 馬可·波羅與鄭和 — 同一片海，不同的船 · 马可·波罗与郑和 — 同一片海，不同的船

### 수정 · Corrections

**9-1** [8]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 정화의 함대가 1421년에 아메리카를 발견했다. | 근거가 확인되지 않은 대중서의 주장이며 학계가 받아들이지 않는다. 기록으로 확인되는 가장 먼 곳은 동아프리카다. |
| English | Zheng He’s fleet discovered America in 1421. | The claim comes from a popular book, lacks verified evidence and is rejected by historians. East Africa is the farthest point in the records. |
| 日本語 | 鄭和の艦隊が1421年にアメリカを発見した。 | 一般書の主張で、確かな証拠はなく学界は認めていない。記録で確かめられる最も遠い地は東アフリカである。 |
| 繁體中文 | 鄭和艦隊於1421年發現美洲。 | 此說出自通俗讀物，缺乏可信證據，學界並不接受。文獻可證的最遠處是東非。 |
| 简体中文 | 郑和舰队于1421年发现美洲。 | 此说出自通俗读物，缺乏可信证据，学界并不接受。文献可证的最远处是东非。 |

**9-2** [추정] [3] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 보선은 길이 120m가 넘었던 것이 확실하다. | 『명사』의 44장은 나무배로는 무리라는 견해가 많고, 60~90m로 보는 연구가 있다. 지도에는 길이를 적지 않는다. |
| English | The treasure ships were certainly more than 120 metres long. | The 44 zhang in the History of Ming is widely doubted for a wooden hull, and some studies suggest 60–90 metres. The map gives no length. |
| 日本語 | 宝船の長さが120mを超えていたのは確かである。 | 『明史』の44丈は木造船には無理とする見方が多く、60〜90mとする研究がある。地図に長さは記さない。 |
| 繁體中文 | 寶船長度超過120公尺是確定的事實。 | 《明史》所載44丈對木船而言多受質疑，有研究估為60~90公尺。本圖不標長度。 |
| 简体中文 | 宝船长度超过120米是确定的事实。 | 《明史》所载44丈对木船而言多受质疑，有研究估为60~90米。本图不标长度。 |

**9-3** [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 마르코 폴로가 중국에서 이탈리아로 국수를 들여왔다. | 12세기 시칠리아의 기록에 이미 마른 국수를 만들어 배로 내보냈다고 나온다. 20세기에 퍼진 이야기라 넣지 않는다. |
| English | Marco Polo brought pasta from China to Italy. | A twelfth-century account of Sicily already describes dried pasta made for export. The tale spread in the twentieth century, so we omit it. |
| 日本語 | マルコ・ポーロが中国からイタリアへ麺を伝えた。 | 十二世紀のシチリアの記録に、乾燥麺を作って輸出していたとすでにある。二十世紀に広まった話なので載せない。 |
| 繁體中文 | 馬可·波羅把麵條從中國帶到義大利。 | 12世紀關於西西里的記載已提到製作乾麵並外銷。此說於20世紀流傳開來，故不收入。 |
| 简体中文 | 马可·波罗把面条从中国带到意大利。 | 12世纪关于西西里的记载已提到制作干面并外销。此说于20世纪流传开来，故不收入。 |

**9-4** [추정] [2]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 마르코 폴로는 중국에 가지 않았다. | 만리장성과 차를 적지 않았다는 의문이 있었다. 그러나 화폐와 소금, 코케친 일행의 기록이 원의 문서와 맞아 다녀왔다고 보는 쪽이 우세하다. ‘양저우를 다스렸다’는 말은 확인되지 않는다. |
| English | Marco Polo never went to China. | Critics note he omits the Great Wall and tea. But his details on money, salt and Kököchin’s escort match Yuan documents, so most scholars accept the journey. His claim to have governed Yangzhou is unverified. |
| 日本語 | マルコ・ポーロは中国に行っていない。 | 長城や茶に触れないことが疑われてきた。だが貨幣、塩、コケジン一行の記述は元の文書と合い、実際に行ったとする見方が有力である。「揚州を治めた」という話は確かめられていない。 |
| 繁體中文 | 馬可·波羅根本沒去過中國。 | 質疑者指出他未提長城與茶。然而關於貨幣、鹽與闊闊真一行的記述與元代文書相符，多數學者認為他確曾前往。「治理揚州」之說則無從證實。 |
| 简体中文 | 马可·波罗根本没去过中国。 | 质疑者指出他未提长城与茶。然而关于货币、盐与阔阔真一行的记述与元代文书相符，多数学者认为他确曾前往。“治理扬州”之说则无从证实。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 옛 호르무즈 / Old Hormuz / 旧ホルムズ / 舊忽魯謨斯 / 旧忽鲁谟斯 | 57.08, 27.13 | [1] |
| 연대 | 타브리즈 / Tabriz / タブリーズ / 大不里士 / 大不里士 | AD 1272 | [1] |
| 연대 | 케르만 / Kerman / ケルマーン / 克爾曼 / 克尔曼 | AD 1272 | [1] |
| 연대 | 발흐 / Balkh / バルフ / 巴爾赫 / 巴尔赫 | AD 1273 | [1] |
| 연대 | 카슈가르 / Kashgar / カシュガル / 喀什 / 喀什 | AD 1273 | [1] |
| 연대 | 호탄 / Khotan / ホータン / 和田 / 和田 | AD 1274 | [1] |
| 연대 | 둔황 / Dunhuang / 敦煌 / 敦煌 / 敦煌 | AD 1274 | [1] |
| 연대 | 간저우 / Ganzhou / 甘州 / 甘州 / 甘州 | AD 1274 | [1] |
| 연대 | 상도 / Shangdu / 上都 / 上都 / 上都 | AD 1275 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 베네치아 → 라이아초 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 라이아초 → 옛 호르무즈 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 옛 호르무즈 → 발흐 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 발흐 → 상도 | [1] |
| 연대 | 대도 / Dadu / 大都 / 大都 / 大都 | AD 1275 | [2] |
| 연대 | 운남(쿤밍) / Yunnan (Kunming) / 雲南(昆明) / 雲南（昆明） / 云南（昆明） | AD 1280 | [2] |
| 연대 | 양저우 / Yangzhou / 揚州 / 揚州 / 扬州 | AD 1285 | [2] |
| 연대 | 항저우 / Hangzhou / 杭州 / 杭州 / 杭州 | AD 1285 | [2] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 상도 → 대도 | [2] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 대도 → 운남(쿤밍) | [2] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 운남(쿤밍) → 대도 | [2] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 대도 → 취안저우 | [2] |
| 연대 | 취안저우 / Quanzhou / 泉州 / 泉州 / 泉州 | AD 1292 | [1] |
| 연대 | 사무드라 / Samudra / サムドラ / 蘇門答剌 / 苏门答剌 | AD 1292 | [1] |
| 연대 | 실론 / Ceylon / セイロン / 錫蘭 / 锡兰 | AD 1293 | [1] |
| 연대 | 쿠일론 / Quilon / クイロン / 俱蘭 / 俱兰 | AD 1293 | [1] |
| 연대 | 옛 호르무즈 / Old Hormuz / 旧ホルムズ / 舊忽魯謨斯 / 旧忽鲁谟斯 | AD 1293 | [1] |
| 연대 | 트라페준타 / Trebizond / トレビゾンド / 特拉比松 / 特拉比松 | AD 1295 | [1] |
| 연대 | 콘스탄티노폴리스 / Constantinople / コンスタンティノープル / 君士坦丁堡 / 君士坦丁堡 | AD 1295 | [1] |
| 수치 | 취안저우를 떠난 배 / Ships leaving Quanzhou / 泉州を出た船 / 自泉州出發的船隻 / 自泉州出发的船只 | 14척 | [1] |
| 수치 | 배에 오른 사람(뱃사람 제외) / Passengers, not counting crew / 乗った人(船員を除く) / 乘客（不含船員） / 乘客（不含船员） | 600명 | [1] |
| 경로 | 코케친 공주의 배 / Ships of Princess Kököchin / コケジン姫の船 / 闊闊真公主的船隊 / 阔阔真公主的船队 | 취안저우 → 사무드라 | [1] |
| 경로 | 코케친 공주의 배 / Ships of Princess Kököchin / コケジン姫の船 / 闊闊真公主的船隊 / 阔阔真公主的船队 | 사무드라 → 옛 호르무즈 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 옛 호르무즈 → 트라페준타 | [1] |
| 경로 | 폴로 일가의 길 / Journey of the Polos / ポーロ家の旅路 / 波羅一家的旅程 / 波罗一家的旅程 | 트라페준타 → 베네치아 | [1] |
| 연대 | 창러 / Changle / 長楽 / 長樂 / 长乐 | AD 1405 | [5] |
| 연대 | 수라바야 / Surabaya / スラバヤ / 蘇魯馬益（泗水） / 苏鲁马益（泗水） | AD 1406 | [5] |
| 연대 | 말라카 / Malacca / マラッカ / 馬六甲 / 马六甲 | AD 1406 | [5] |
| 연대 | 캘리컷 / Calicut / カリカット / 古里（卡利卡特） / 古里（卡利卡特） | AD 1407 | [5] |
| 수치 | 큰 배(명사) / Great ships (History of Ming) / 大船(明史) / 大船（明史） / 大船（明史） | 62척 | [3] [4] |
| 수치 | 함께 떠난 사람(명사) / Men aboard (History of Ming) / 乗り組んだ人(明史) / 隨行將士（明史） / 随行将士（明史） | 27,800명 | [3] [4] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 창장강 어귀 → 참파(꾸이년) | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 참파(꾸이년) → 수라바야 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 수라바야 → 캘리컷 | [5] |
| 연대 | 갈레 / Galle / ゴール / 加勒 / 加勒 | AD 1409.2 | [6] |
| 연대 | 실론 / Ceylon / セイロン / 錫蘭 / 锡兰 | AD 1411 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 캘리컷 → 말라카 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 말라카 → 갈레 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 갈레 → 캘리컷 | [5] |
| 연대 | 캘리컷 / Calicut / カリカット / 古里（卡利卡特） / 古里（卡利卡特） | AD 1414 | [5] |
| 연대 | 호르무즈 / Hormuz / ホルムズ / 忽魯謨斯 / 忽鲁谟斯 | AD 1414 | [5] |
| 연대 | 아덴 / Aden / アデン / 阿丹 / 阿丹 | AD 1418 | [5] |
| 연대 | 모가디슈 / Mogadishu / モガディシュ / 木骨都束 / 木骨都束 | AD 1418 | [5] |
| 연대 | 말린디 / Malindi / マリンディ / 麻林 / 麻林 | AD 1418 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 캘리컷 → 호르무즈 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 호르무즈 → 아덴 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 아덴 → 말린디 | [5] |
| 연대 | 캘리컷 / Calicut / カリカット / 古里（卡利卡特） / 古里（卡利卡特） | AD 1432.12 | [5] |
| 연대 | 호르무즈 / Hormuz / ホルムズ / 忽魯謨斯 / 忽鲁谟斯 | AD 1433.1 | [5] |
| 연대 | 제다 / Jeddah / ジッダ / 秩達（吉達） / 秩达（吉达） | AD 1433 | [7] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 창러 → 캘리컷 | [5] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 캘리컷 → 호르무즈 | [5] |
| 경로 | 갈라진 분견대 / Detached squadron / 分遣隊 / 分遣船隊 / 分遣船队 | 캘리컷 → 제다 | [7] |
| 연대 | 취안저우 / Quanzhou / 泉州 / 泉州 / 泉州 | AD 1292 | [1] |
| 연대 | 사무드라 / Samudra / サムドラ / 蘇門答剌 / 苏门答剌 | AD 1292 | [1] |
| 연대 | 캘리컷 / Calicut / カリカット / 古里（卡利卡特） / 古里（卡利卡特） | AD 1432.12 | [5] |
| 연대 | 호르무즈 / Hormuz / ホルムズ / 忽魯謨斯 / 忽鲁谟斯 | AD 1433.1 | [5] |
| 경로 | 코케친 공주의 배 / Ships of Princess Kököchin / コケジン姫の船 / 闊闊真公主的船隊 / 阔阔真公主的船队 | 취안저우 → 옛 호르무즈 | [1] |
| 경로 | 정화의 본대 / Zheng He’s main fleet / 鄭和の本隊 / 鄭和的主力船隊 / 郑和的主力船队 | 창러 → 호르무즈 | [5] |

### 출처 · Sources

1. H. Yule & H. Cordier, The Book of Ser Marco Polo (1903); A. C. Moule & P. Pelliot, Marco Polo: The Description of the World (1938) — 문헌
2. H. U. Vogel, Marco Polo Was in China (2013) — 문헌
3. 『明史』 卷304 鄭和傳; 『明太宗實錄』 — 문헌
4. Chinese treasure ship — 배의 수와 크기 기록 비교 <https://en.wikipedia.org/wiki/Chinese_treasure_ship> — 웹 확인
5. E. L. Dreyer, Zheng He: China and the Oceans in the Early Ming Dynasty (2007) — 문헌
6. 갈레 삼언어 비문(1409년, 콜롬보 국립박물관) — 문헌
7. 馬歡, 『瀛涯勝覽』; J. V. G. Mills 옮김 (1970) — 문헌
8. R. Finlay, How Not to (Re)Write World History: Gavin Menzies and the Chinese Discovery of America, Journal of World History 15(2) (2004) — 문헌

## 10. 아스테카와 잉카 — 두 제국이 겪은 침략 · Aztecs and Incas — The Invasion of Two Empires · アステカとインカ — 二つの帝国への侵略 · 阿茲特克與印加 — 兩個帝國遭受的入侵 · 阿兹特克与印加 — 两个帝国遭受的入侵

### 수정 · Corrections

**10-1** [4] [5]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 아스테카 사람들은 코르테스를 돌아온 신 케찰코아틀로 믿었다. | 코르테스 자신의 편지에는 그런 말이 없다. 정복 뒤 수십 년이 지나 글로 나온 이야기여서 지도에 넣지 않는다. |
| English | The Aztecs believed Cortés was the returning god Quetzalcoatl. | Cortés’ own letters say nothing of the kind. The story was written down decades after the conquest, so the map omits it. |
| 日本語 | アステカの人々はコルテスを帰還した神ケツァルコアトルと信じた。 | コルテス自身の書簡にそのような話はない。征服から数十年後に書かれた話なので、地図には載せない。 |
| 繁體中文 | 阿茲特克人相信科爾特斯是歸來的神明羽蛇神。 | 科爾特斯本人的信件並無此說。這是征服數十年後才見諸文字的故事，故不收入本圖。 |
| 简体中文 | 阿兹特克人相信科尔特斯是归来的神明羽蛇神。 | 科尔特斯本人的信件并无此说。这是征服数十年后才见诸文字的故事，故不收入本图。 |

**10-2** [6] [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 코르테스는 돌아갈 수 없도록 배를 불태웠다. | 불태운 것이 아니라 뭍에 올리거나 가라앉혀 못 쓰게 했다. 돛과 쇠붙이는 떼어 두었고, 불탄 배는 그리지 않는다. |
| English | Cortés burned his ships so no one could turn back. | They were run aground or scuttled, not burned, and their fittings were kept. The map shows no burning ships. |
| 日本語 | コルテスは引き返せないよう船を焼き払った。 | 焼いたのではなく、浅瀬に乗り上げさせるか沈めて使えなくした。帆や金具は取り外して残した。燃える船は描かない。 |
| 繁體中文 | 科爾特斯燒毀船隻以斷退路。 | 船隻並非焚毀，而是擱淺或鑿沉，帆具與鐵件則拆下保留。本圖不繪燃燒的船。 |
| 简体中文 | 科尔特斯烧毁船只以断退路。 | 船只并非焚毁，而是搁浅或凿沉，帆具与铁件则拆下保留。本图不绘燃烧的船。 |

**10-3** [9] [8]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 아타우알파는 1533년 8월 29일에 처형됐다. | 오래 쓰인 8월 29일은 잘못이고, 당시 문서를 따른 날짜는 7월 26일이다. |
| English | Atahualpa was executed on 29 August 1533. | The long-repeated August date is wrong. Documents of the time point to 26 July. |
| 日本語 | アタワルパは1533年八月二十九日に処刑された。 | 長く使われてきた八月二十九日は誤りで、当時の文書による日付は七月二十六日である。 |
| 繁體中文 | 阿塔瓦爾帕於1533年8月29日被處決。 | 流傳已久的8月29日有誤，依當時文件應為7月26日。 |
| 简体中文 | 阿塔瓦尔帕于1533年8月29日被处决。 | 流传已久的8月29日有误，依当时文件应为7月26日。 |

**10-4** [추정] [3] [6]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 몇백 명의 에스파냐 병사만으로 두 제국이 무너졌다. | 테노치티틀란을 친 사람의 99% 이상이 틀락스칼라 등 원주민 동맹군이었다. 잉카에서는 내전과 역병이 앞서 있었다. 장면마다 동맹군을 함께 적는다. |
| English | A few hundred Spaniards alone brought down both empires. | More than 99% of the attackers of Tenochtitlan were Indigenous allies such as the Tlaxcalans. In Peru, civil war and epidemic came first. Each scene names the allies. |
| 日本語 | 数百人のスペイン兵だけで二つの帝国が倒れた。 | テノチティトランを攻めた者の99%以上はトラスカラなど先住民の同盟軍だった。インカでは内戦と疫病が先にあった。場面ごとに同盟軍を記す。 |
| 繁體中文 | 僅憑數百名西班牙士兵便推翻了兩個帝國。 | 進攻特諾奇提特蘭的人中逾99%是特拉斯卡拉等原住民盟軍，印加則先有內戰與疫病。各場景均註明盟軍。 |
| 简体中文 | 仅凭数百名西班牙士兵便推翻了两个帝国。 | 进攻特诺奇提特兰的人中逾99%是特拉斯卡拉等原住民盟军，印加则先有内战与疫病。各场景均注明盟军。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 가요섬 / Isla del Gallo / ガジョ島 / 加約島 / 加约岛 | -78.65, 1.97 | [10] |
| 위치 | 코아케 / Coaque / コアケ / 科阿克 / 科阿克 | -80.08, 0.01 | [10] |
| 위치 | 산미겔 / San Miguel / サン・ミゲル / 聖米格爾 / 圣米格尔 | -80.69, -4.9 | [10] |
| 수치 | 병사(베르날 디아스) / Soldiers (Bernal Díaz) / 兵士(ベルナル・ディアス) / 士兵（貝爾納爾·迪亞斯） / 士兵（贝尔纳尔·迪亚斯） | 508명 | [1] |
| 경로 | 코르테스의 원정대 / Cortés’ expedition / コルテスの遠征隊 / 科爾特斯遠征隊 / 科尔特斯远征队 | 아바나 → 코수멜섬 | [1] |
| 연대 | 오툼바 / Otumba / オトゥンバ / 奧通巴 / 奥通巴 | AD 1520.7 | [1] |
| 경로 | 나르바에스의 부대 / Narváez’s force / ナルバエスの部隊 / 納瓦埃斯的部隊 / 纳瓦埃斯的部队 | 산티아고데쿠바 → 산후안데울루아 | [1] |
| 수치 | 공격군 가운데 에스파냐 사람(이보다 적음) / Spaniards among the attackers (less than this) / 攻撃側に占めるスペイン人(これ未満) / 攻城方中的西班牙人（低於此數） / 攻城方中的西班牙人（低于此数） | 1% | [3] |
| 연대 | 가요섬 / Isla del Gallo / ガジョ島 / 加約島 / 加约岛 | AD 1527 | [10] |
| 연대 | 툼베스 / Tumbes / トゥンベス / 通貝斯 / 通贝斯 | AD 1528 | [10] |
| 연대 | 코아케 / Coaque / コアケ / 科阿克 / 科阿克 | AD 1531 | [10] |
| 연대 | 푸나섬 / Puná Island / プナ島 / 普納島 / 普纳岛 | AD 1531 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 파나마 → 툼베스 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 파나마 → 코아케 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 코아케 → 툼베스 | [10] |
| 연대 | 툼베스 / Tumbes / トゥンベス / 通貝斯 / 通贝斯 | AD 1532.5 | [10] |
| 연대 | 산미겔 / San Miguel / サン・ミゲル / 聖米格爾 / 圣米格尔 | AD 1532.7 | [10] |
| 연대 | 우아마추코 / Huamachuco / ワマチューコ / 瓦馬丘科 / 瓦马丘科 | AD 1532 | [10] |
| 경로 | 아타우알파의 군대 / Atahualpa’s army / アタワルパの軍 / 阿塔瓦爾帕的軍隊 / 阿塔瓦尔帕的军队 | 키토 → 우아마추코 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 툼베스 → 산미겔 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 산미겔 → 카하마르카 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 카하마르카 → 하우하 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 하우하 → 쿠스코 | [10] |
| 연대 | 오얀타이탐보 / Ollantaytambo / オリャンタイタンボ / 奧揚泰坦博 / 奥扬泰坦博 | AD 1537.1 | [10] |
| 경로 | 피사로의 원정대 / Pizarro’s expedition / ピサロの遠征隊 / 皮薩羅遠征隊 / 皮萨罗远征队 | 쿠스코 → 리마 | [10] |
| 경로 | 망코 잉카의 군대 / Manco Inca’s army / マンコ・インカの軍 / 曼科·印加的軍隊 / 曼科·印加的军队 | 오얀타이탐보 → 빌카밤바 | [10] |
| 경로 | 톨레도 부왕의 군대 / Viceroy Toledo’s army / トレド副王の軍 / 托萊多總督的軍隊 / 托莱多总督的军队 | 쿠스코 → 빌카밤바 | [10] |

### 출처 · Sources

1. Bernal Díaz del Castillo, Historia verdadera de la conquista de la Nueva España; H. Cortés, Cartas de relación — 문헌
2. 1519년 코르테스의 배 11척을 적은 논문 <https://core.ac.uk/download/10128247.pdf> — 웹 확인
3. OUPblog, The three greatest myths of the Fall of Tenochtitlán <https://blog.oup.com/2021/08/the-three-greatest-myths-of-the-fall-of-tenochtitlan/> — 웹 확인
4. JSTOR Daily, The Mexica Didn’t Believe the Conquistadors Were Gods(C. Townsend의 연구 소개) <https://daily.jstor.org/the-mexica-didnt-believe-the-conquistadors-were-gods> — 웹 확인
5. History.com, 모테쿠소마와 코르테스의 만남에 관한 네 가지 오해(M. Restall 인터뷰) <https://www.history.com/articles/montezuma-cortez-encounter-myths> — 웹 확인
6. M. Restall, Seven Myths of the Spanish Conquest (2003) <https://academic.oup.com/book/47849> — 웹 확인
7. PBS Conquistadors, Cortés — 배를 가라앉힌 일 <https://www.pbs.org/conquistadors/cortes/cortes_d00.html> — 웹 확인
8. World History Encyclopedia, Atahualpa <https://www.worldhistory.org/Atahualpa/> — 웹 확인
9. History Today, The Murder of an Emperor <https://www.historytoday.com/node/56066> — 웹 확인
10. J. Hemming, The Conquest of the Incas (1970) — 문헌
