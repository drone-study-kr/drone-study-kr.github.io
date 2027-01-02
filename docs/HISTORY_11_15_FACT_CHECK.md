# 다음 지도 11~15번 팩트 검증 리포트 · Fact-check report (5 languages)

`assets/data/maps-next-11-15/*.json`에서 만든 문서입니다. 손으로 고치지 말고 JSON을 고친 뒤 `python3 scripts/check_maps_next_11_15.py --report`를 돌립니다.

- **수정**: 널리 퍼진 통설과 다르게 적은 것. 다섯 언어의 통설과 채택한 문장을 나란히 둡니다.
- **[추정]**: 연대·병력·위치·경로가 확정되지 않아 JSON에 `certainty: "estimated"`와 출처를 함께 적은 것.
- 출처 끝의 `웹 확인`은 이번 작업에서 검색 결과로 내용을 본 것, `문헌`은 원문을 이번에 다시 펴 보지 않고 서지만 적은 것입니다. **`문헌`은 공개 전에 사람의 대조가 필요합니다.**
- 길은 지도에 보이기 위해 단순하게 그린 것입니다. 해안선 검사는 현재 해안선(Natural Earth 1:10m)이 기준이며, 고대의 해안선은 다를 수 있습니다.
- 강(`river`), 배를 육지로 옮긴 길(`portage`), 호수(`lake`), 배다리(`bridge`), 운하(`canal`), 자료에서 막혀 보이는 좁은 해협(`strait`)은 해안선 검사에서 빼고 편마다 건수를 셉니다.

| 편 | 장면 | 경로 | 동시 경로(최대) | [추정] | 수정 |
|---|---:|---:|---:|---:|---:|
| 11. 백년전쟁 — 슬로이스에서 카스티용까지 | 8 | 43 | 2 | 27 | 4 |
| 12. 레콩키스타 — 지브롤터에서 그라나다까지 | 9 | 49 | 2 | 57 | 5 |
| 13. 훈족과 게르만 대이동 — 볼가강에서 브리튼까지 | 9 | 51 | 3 | 100 | 5 |
| 14. 춘추전국과 진의 통일 — 낙읍에서 사구까지 | 9 | 50 | 2 | 71 | 5 |
| 15. 30년 전쟁 — 프라하에서 뮌스터까지 | 8 | 44 | 2 | 47 | 4 |

## 기존 21편과 함께 나오는 사건 · Events shared with the existing maps

핀의 자리와 해가 모두 겹치는 것은 아래뿐입니다. 나머지 겹침은 0건입니다.

| 편 | 지점 | 해 | 처리 |
|---|---|---:|---|
| 훈족과 게르만 대이동 — 볼가강에서 브리튼까지 | 카탈라우니아 평원 | 451 | 로마 제국 지도 9장면과 같은 날짜·좌표. 여기서는 메스와 오를레앙을 거친 행군의 끝점으로만 나온다 |

## 11. 백년전쟁 — 슬로이스에서 카스티용까지 · The Hundred Years’ War — From Sluys to Castillon · 百年戦争 — スロイスからカスティヨンまで · 百年戰爭 — 從斯勒伊斯到卡斯蒂永 · 百年战争 — 从斯勒伊斯到卡斯蒂永

### 수정 · Corrections

**11-1** [10] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 백년전쟁은 100년 동안 쉬지 않고 이어졌다. | 1337년부터 1453년까지 116년에 걸친 여러 전쟁과 긴 휴전의 묶음이다. ‘백년전쟁’이라는 이름은 19세기 역사가들이 널리 쓰기 시작했다. |
| English | The war was fought without a break for a hundred years. | It was a series of wars and long truces over 116 years, from 1337 to 1453. The name came into general use with nineteenth-century historians. |
| 日本語 | 百年戦争は100年間休みなく続いた。 | 1337年から1453年まで116年にわたる複数の戦争と長い休戦のまとまりである。「百年戦争」の名は十九世紀の歴史家が広めた。 |
| 繁體中文 | 百年戰爭連續打了100年。 | 它是1337年至1453年間跨越116年的多場戰爭與長期休戰的總稱，「百年戰爭」之名自19世紀史家起才通行。 |
| 简体中文 | 百年战争连续打了100年。 | 它是1337年至1453年间跨越116年的多场战争与长期休战的总称，“百年战争”之名自19世纪史家起才通行。 |

**11-2** [추정] [6] [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 아쟁쿠르에서 프랑스군은 잉글랜드군의 다섯 배가 넘었다. | 급여 기록을 조사한 앤 커리는 프랑스군 약 12,000명, 잉글랜드군 7,000~9,000명으로 본다. 프랑스군을 더 많게 보는 연구자도 있어 지도에는 추정으로 적는다. |
| English | The French outnumbered the English by more than five to one at Agincourt. | From pay records Anne Curry puts the French at about 12,000 and the English at 7,000–9,000. Others still favour a larger French army, so the map marks the numbers as estimates. |
| 日本語 | アジャンクールのフランス軍はイングランド軍の五倍を超えた。 | 給与記録を調べたアン・カリーはフランス軍約12,000人、イングランド軍7,000〜9,000人とみる。フランス軍をより多くみる研究者もいるため、地図では推定とする。 |
| 繁體中文 | 阿金庫爾的法蘭西軍是英格蘭軍的5倍以上。 | 安妮·柯里依薪餉紀錄估計法軍約12,000人、英軍7,000~9,000人。亦有學者認為法軍更多，故圖上標為推定。 |
| 简体中文 | 阿金库尔的法兰西军是英格兰军的5倍以上。 | 安妮·柯里依薪饷记录估计法军约12,000人、英军7,000~9,000人。也有学者认为法军更多，故图上标为推定。 |

**11-3** [6] [8]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 손가락 V자는 아쟁쿠르의 궁수들이 만든 손짓이다. | 당대 기록에도 16세기 기록에도 그런 손짓은 없다. 20세기에 만들어진 이야기로 보이며 지도에 넣지 않는다. |
| English | The V-sign was invented by the archers of Agincourt. | No chronicle of the time, nor any sixteenth-century source, mentions it. It appears to be a twentieth-century tale, and the map leaves it out. |
| 日本語 | 指のVサインはアジャンクールの弓兵が始めた。 | 当時の年代記にも十六世紀の史料にもそのしぐさの記述はない。二十世紀に生まれた話とみられ、地図には載せない。 |
| 繁體中文 | V字手勢是阿金庫爾的弓箭手發明的。 | 當時的編年史與16世紀史料均無記載，應為20世紀才出現的說法，故不收入本圖。 |
| 简体中文 | V字手势是阿金库尔的弓箭手发明的。 | 当时的编年史与16世纪史料均无记载，应为20世纪才出现的说法，故不收入本图。 |

**11-4** [9]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 잔 다르크는 마녀로 판결받아 화형당했다. | 마지막 판결의 죄목은 이단에 다시 빠졌다는 것이었다. 처음 고발장에는 주술 혐의도 있었지만 판결의 근거가 되지 않았다. 1456년 재심에서 판결은 무효가 되었다. |
| English | Joan of Arc was burned as a convicted witch. | The final sentence was for relapse into heresy. Sorcery appeared among the early charges but was not the ground of the verdict, which was annulled at a retrial in 1456. |
| 日本語 | ジャンヌ・ダルクは魔女と判決されて火刑になった。 | 最後の判決の罪名は異端への再犯だった。最初の訴状には魔術の疑いもあったが、判決の根拠ではない。1456年の再審で判決は無効とされた。 |
| 繁體中文 | 貞德被判為女巫而遭火刑。 | 最終判決的罪名是重陷異端。最初的指控雖含巫術，卻非判決依據。1456年重審宣告原判無效。 |
| 简体中文 | 贞德被判为女巫而遭火刑。 | 最终判决的罪名是重陷异端。最初的指控虽含巫术，却非判决依据。1456年重审宣告原判无效。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 솜강 도하 지점 / Somme crossing / ソンム川の渡河地点 / 索姆河渡河點 / 索姆河渡河点 | 2.965, 49.795 | [6] |
| 수치 | 잉글랜드 함대 / English fleet / イングランド艦隊 / 英格蘭艦隊 / 英格兰舰队 | 120~160척 | [2] [1] |
| 경로 | 프랑스 함대 / French fleet / フランス艦隊 / 法蘭西艦隊 / 法兰西舰队 | 센강 어귀 → 슬로이스 앞바다 | [1] |
| 수치 | 크레시의 잉글랜드군 / English at Crécy / クレシーのイングランド軍 / 克雷西的英格蘭軍 / 克雷西的英格兰军 | 10,000~15,000명 | [1] |
| 수치 | 크레시의 프랑스군 / French at Crécy / クレシーのフランス軍 / 克雷西的法蘭西軍 / 克雷西的法兰西军 | 20,000~30,000명 | [1] |
| 연대 | 플리머스 / Plymouth / プリマス / 普利茅斯 / 普利茅斯 | AD 1357.5 | [1] |
| 수치 | 1356년의 잉글랜드·가스코뉴군 / Anglo-Gascon army, 1356 / 1356年のイングランド・ガスコーニュ軍 / 1356年的英格蘭與加斯科涅軍 / 1356年的英格兰与加斯科涅军 | 6,000명 | [4] |
| 수치 | 푸아티에의 프랑스군 / French at Poitiers / ポワティエのフランス軍 / 普瓦捷的法蘭西軍 / 普瓦捷的法兰西军 | 11,000명 | [4] |
| 경로 | 프랑스군 / French army / フランス軍 / 法蘭西軍 / 法兰西军 | 샤르트르 → 푸아티에 전장(모페르튀) | [1] |
| 수치 | 칼레를 떠난 병력 / Troops leaving Calais / カレーを発った兵 / 自加萊出發的兵力 / 自加来出发的兵力 | 9,000명 | [5] |
| 연대 | 솜강 도하 지점 / Somme crossing / ソンム川の渡河地点 / 索姆河渡河點 / 索姆河渡河点 | AD 1415.10 | [6] |
| 수치 | 아쟁쿠르의 잉글랜드군 / English at Agincourt / アジャンクールのイングランド軍 / 阿金庫爾的英格蘭軍 / 阿金库尔的英格兰军 | 7,000~9,000명 | [6] [7] |
| 수치 | 아쟁쿠르의 프랑스군(커리) / French at Agincourt (Curry) / アジャンクールのフランス軍(カリー) / 阿金庫爾的法蘭西軍（柯里） / 阿金库尔的法兰西军（柯里） | 12,000명 | [6] [7] |
| 경로 | 잉글랜드군 / English army / イングランド軍 / 英格蘭軍 / 英格兰军 | 아르플뢰르 → 솜강 도하 지점 | [6] |
| 경로 | 프랑스군 / French army / フランス軍 / 法蘭西軍 / 法兰西军 | 루앙 → 아쟁쿠르 | [6] |
| 경로 | 잉글랜드군 / English army / イングランド軍 / 英格蘭軍 / 英格兰军 | 솜강 도하 지점 → 아쟁쿠르 | [6] |
| 연대 | 보쿨뢰르 / Vaucouleurs / ヴォークルール / 沃庫勒爾 / 沃库勒尔 | AD 1429.2 | [9] |
| 연대 | 시농 / Chinon / シノン / 希農 / 希农 | AD 1429.2 | [9] |
| 경로 | 잔 다르크 일행 / Joan of Arc’s party / ジャンヌ・ダルクの一行 / 貞德一行 / 贞德一行 | 보쿨뢰르 → 시농 | [9] |
| 경로 | 잔 다르크 일행 / Joan of Arc’s party / ジャンヌ・ダルクの一行 / 貞德一行 / 贞德一行 | 콩피에뉴 → 아라스 | [9] |
| 경로 | 잔 다르크 일행 / Joan of Arc’s party / ジャンヌ・ダルクの一行 / 貞德一行 / 贞德一行 | 아라스 → 루앙 | [9] |
| 경로 | 프랑스군 / French army / フランス軍 / 法蘭西軍 / 法兰西军 | 오를레앙 → 파리 | [1] |
| 연대 | 보르도 / Bordeaux / ボルドー / 波爾多 / 波尔多 | AD 1452.10 | [1] |
| 경로 | 프랑스군 / French army / フランス軍 / 法蘭西軍 / 法兰西军 | 루앙 → 포르미니 | [1] |
| 경로 | 잉글랜드 함대 / English fleet / イングランド艦隊 / 英格蘭艦隊 / 英格兰舰队 | 플리머스 → 지롱드강 어귀 | [1] |
| 경로 | 프랑스군 / French army / フランス軍 / 法蘭西軍 / 法兰西军 | 투르 → 카스티용 | [1] |

### 출처 · Sources

1. J. Sumption, The Hundred Years War, 5 vols (1990–2023) — 문헌
2. Battle of Sluys — 배 수와 손실의 범위 <https://en.wikipedia.org/wiki/Battle_of_Sluys> — 웹 확인
3. The Past, 슬로이스 해전 기사 — 프랑스 함대 213척의 구성 <https://the-past.com/?p=28572> — 웹 확인
4. Black Prince’s chevauchée of 1355 — 1355년과 1356년의 병력 <https://en.wikipedia.org/wiki/Black_Prince%27s_chevauch%C3%A9e_of_1355> — 웹 확인
5. John of Gaunt’s chevauchée of 1373 — 출발 병력과 거리 <https://en.wikipedia.org/wiki/John_of_Gaunt%27s_chevauch%C3%A9e_of_1373> — 웹 확인
6. University of Southampton, The truth about Agincourt (Anne Curry) <https://southampton.ac.uk/news/2016/05/the-truth-about-agincourt.page> — 웹 확인
7. REF Impact Case Study, The Soldier in Later Medieval England, and the Battle of Agincourt <https://impact.ref.ac.uk/CaseStudies/CaseStudy.aspx?Id=44190> — 웹 확인
8. Medievalists.net, Five Myths about the Battle of Agincourt <https://www.medievalists.net/2015/10/five-myths-about-the-battle-of-agincourt/> — 웹 확인
9. C. Taylor (ed.), Joan of Arc: La Pucelle (2006) — 재판 기록 번역 — 문헌
10. P. Contamine, La guerre de Cent Ans (1968) — 문헌

## 12. 레콩키스타 — 지브롤터에서 그라나다까지 · The Reconquista — From Gibraltar to Granada · レコンキスタ — ジブラルタルからグラナダまで · 收復失地運動 — 從直布羅陀到格拉納達 · 收复失地运动 — 从直布罗陀到格拉纳达

### 수정 · Corrections

**12-1** [3] [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 레콩키스타는 처음부터 하나의 목표로 이어진 781년의 전쟁이다. | 휴전과 동맹, 같은 종교끼리의 싸움이 섞인 긴 시기를 묶어 부르는 말이다. 엘시드도 사라고사의 무슬림 왕을 섬긴 적이 있다. 이 낱말은 18세기 말부터 19세기에 널리 쓰였다. |
| English | The Reconquista was a single war of 781 years with one aim from the start. | The word covers a long period of truces, cross-religious alliances and wars among co-religionists. El Cid himself served the Muslim king of Zaragoza. The term spread from the late eighteenth century into the nineteenth. |
| 日本語 | レコンキスタは初めから一つの目標をもつ781年間の戦争だった。 | 休戦や同盟、同じ宗教どうしの争いが入りまじる長い時期をまとめた呼び名である。エル・シッドもサラゴサのムスリムの王に仕えたことがある。この語は十八世紀末から十九世紀に広まった。 |
| 繁體中文 | 收復失地運動自始便是目標一致、長達781年的戰爭。 | 這個名稱涵蓋了漫長的時期，其間有休戰、跨宗教結盟，也有同宗教者之間的戰爭。熙德也曾效力薩拉戈薩的穆斯林國王。此詞自18世紀末至19世紀才通行。 |
| 简体中文 | 收复失地运动自始便是目标一致、长达781年的战争。 | 这个名称涵盖了漫长的时期，其间有休战、跨宗教结盟，也有同宗教者之间的战争。熙德也曾效力萨拉戈萨的穆斯林国王。此词自18世纪末至19世纪才通行。 |

**12-2** [추정] [4] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 722년 코바동가에서 무슬림군 187,000명이 졌다. | 150년쯤 뒤에 쓰인 연대기의 과장이다. 전투의 해는 718년과 722년으로 갈리고, 규모는 작았던 것으로 본다. |
| English | At Covadonga in 722 a Muslim army of 187,000 was defeated. | The figure comes from a chronicle written some 150 years later. The date is given as 718 or 722, and the fight was probably small. |
| 日本語 | 722年、コバドンガで187,000人のムスリム軍が敗れた。 | 約150年後に書かれた年代記の誇張である。戦いの年は718年と722年に分かれ、規模は小さかったとみられる。 |
| 繁體中文 | 722年，187,000人的穆斯林軍在科瓦東加戰敗。 | 此為約150年後編年史的誇大之辭。戰役年份有718年與722年兩說，規模應該不大。 |
| 简体中文 | 722年，187,000人的穆斯林军在科瓦东加战败。 | 此为约150年后编年史的夸大之辞。战役年份有718年与722年两说，规模应该不大。 |

**12-3** [5]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 롱스보에서 롤랑의 후위를 친 것은 무슬림군이다. | 프랑크 왕국의 기록은 바스크인이 습격했다고 적었다. 무슬림군으로 바뀐 것은 11세기 무렵의 서사시 「롤랑의 노래」에서다. |
| English | Muslims attacked Roland’s rearguard at Roncevaux. | Frankish writers say the attackers were Basques. They became Muslims in the Song of Roland, an epic of about the eleventh century. |
| 日本語 | ロンスヴォーでローランの後衛を襲ったのはムスリム軍である。 | フランク王国の記録は、襲ったのはバスク人だと記す。ムスリム軍に変わったのは十一世紀ごろの叙事詩『ローランの歌』である。 |
| 繁體中文 | 在隆塞沃襲擊羅蘭後衛的是穆斯林軍。 | 法蘭克史料記載襲擊者為巴斯克人。改成穆斯林軍的是約11世紀的史詩《羅蘭之歌》。 |
| 简体中文 | 在隆塞沃袭击罗兰后卫的是穆斯林军。 | 法兰克史料记载袭击者为巴斯克人。改成穆斯林军的是约11世纪的史诗《罗兰之歌》。 |

**12-4** [추정] [9] [10]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 라스 나바스 데 톨로사에서 수십만 명이 싸웠다. | 당대 기록의 수는 부풀려졌다. 알비라 카브레르는 그리스도교군 12,000~14,000명, 무와히드군 22,000~30,000명으로 추정한다. |
| English | Hundreds of thousands fought at Las Navas de Tolosa. | Figures from the time are inflated. Alvira Cabrer estimates 12,000–14,000 Christians and 22,000–30,000 Almohads. |
| 日本語 | ラス・ナバス・デ・トロサでは数十万人が戦った。 | 当時の記録の数は誇張である。アルビラ・カブレールはキリスト教軍12,000〜14,000人、ムワッヒド軍22,000〜30,000人と推定する。 |
| 繁體中文 | 拉斯納瓦斯-德托洛薩有數十萬人交戰。 | 當時記載的數字屬誇大。阿爾維拉·卡布雷爾估計基督教軍12,000~14,000人、穆瓦希德軍22,000~30,000人。 |
| 简体中文 | 拉斯纳瓦斯-德托洛萨有数十万人交战。 | 当时记载的数字属夸大。阿尔维拉·卡布雷尔估计基督教军12,000~14,000人、穆瓦希德军22,000~30,000人。 |

**12-5** [추정] [12]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 무함마드 12세는 고갯마루에서 그라나다를 돌아보며 울었고, 어머니가 그를 꾸짖었다. | 당대의 기록에는 없고 16세기 이후의 글에서 퍼진 이야기다. 지도에는 그가 지나간 길만 그린다. |
| English | Muhammad XII wept as he looked back at Granada from a pass, and his mother rebuked him. | No record of the time has it. The tale spread through writings of the sixteenth century and later, so the map draws only his road. |
| 日本語 | ムハンマド十二世は峠でグラナダを振り返って泣き、母に叱られた。 | 当時の記録にはなく、十六世紀以後の書物で広まった話である。地図には彼が通った道だけを描く。 |
| 繁體中文 | 穆罕默德十二世在山口回望格拉納達落淚，遭母親斥責。 | 當時文獻並無記載，此說經16世紀以後的著作流傳。本圖只繪出他走過的路。 |
| 简体中文 | 穆罕默德十二世在山口回望格拉纳达落泪，遭母亲斥责。 | 当时文献并无记载，此说经16世纪以后的著作流传。本图只绘出他走过的路。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 과달레테 / Guadalete / グアダレーテ / 瓜達萊特 / 瓜达莱特 | -5.93, 36.6 | [1] |
| 위치 | 카사사 / Cazaza / カササ / 卡薩薩 / 卡萨萨 | -2.99, 35.33 | [12] |
| 연대 | 지브롤터 / Gibraltar / ジブラルタル / 直布羅陀 / 直布罗陀 | AD 711.4 | [1] |
| 연대 | 과달레테 / Guadalete / グアダレーテ / 瓜達萊特 / 瓜达莱特 | AD 711.7 | [1] |
| 연대 | 톨레도 / Toledo / トレド / 托雷多 / 托莱多 | AD 711 | [1] |
| 연대 | 세비야 / Seville / セビリア / 塞維亞 / 塞维利亚 | AD 712 | [1] |
| 연대 | 메리다 / Mérida / メリダ / 梅里達 / 梅里达 | AD 712 | [1] |
| 경로 | 타리크의 군대 / Tariq’s army / ターリクの軍 / 塔里克的軍隊 / 塔里克的军队 | 지브롤터 → 과달레테 | [1] |
| 경로 | 타리크의 군대 / Tariq’s army / ターリクの軍 / 塔里克的軍隊 / 塔里克的军队 | 과달레테 → 톨레도 | [1] |
| 경로 | 무사의 군대 / Musa’s army / ムーサーの軍 / 穆薩的軍隊 / 穆萨的军队 | 알헤시라스 → 세비야 | [1] |
| 경로 | 무사의 군대 / Musa’s army / ムーサーの軍 / 穆薩的軍隊 / 穆萨的军队 | 세비야 → 메리다 | [1] |
| 연대 | 코바동가 / Covadonga / コバドンガ / 科瓦東加 / 科瓦东加 | AD 722 | [1] [4] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 레온 → 코바동가 | [1] |
| 경로 | 프랑크군 / Frankish army / フランク軍 / 法蘭克軍 / 法兰克军 | 샤스뇌유 → 사라고사 | [5] |
| 연대 | 포르투 / Porto / ポルト / 波多 / 波尔图 | AD 997.7 | [6] |
| 연대 | 산티아고 데 콤포스텔라 / Santiago de Compostela / サンティアゴ・デ・コンポステーラ / 聖地亞哥德孔波斯特拉 / 圣地亚哥-德孔波斯特拉 | AD 997.8 | [6] |
| 연대 | 코르도바 / Córdoba / コルドバ / 哥多華 / 科尔多瓦 | AD 997 | [6] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 코르도바 → 바르셀로나 | [2] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 코르도바 → 코리아 | [6] |
| 경로 | 코르도바 함대 / Fleet of Córdoba / コルドバ艦隊 / 哥多華艦隊 / 科尔多瓦舰队 | 알카세르두살 → 포르투 | [6] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 코리아 → 포르투 | [6] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 포르투 → 산티아고 데 콤포스텔라 | [6] |
| 경로 | 코르도바군 / Army of Córdoba / コルドバ軍 / 哥多華軍 / 科尔多瓦军 | 산티아고 데 콤포스텔라 → 코르도바 | [6] |
| 연대 | 알헤시라스 / Algeciras / アルヘシラス / 阿爾赫西拉斯 / 阿尔赫西拉斯 | AD 1086 | [2] |
| 경로 | 카스티야군 / Castilian army / カスティーリャ軍 / 卡斯提亞軍 / 卡斯蒂利亚军 | 톨레도 → 사그라하스(잘라카) | [2] |
| 경로 | 엘시드의 부대 / El Cid’s company / エル・シッドの部隊 / 熙德的部隊 / 熙德的部队 | 부르고스 → 사라고사 | [7] |
| 경로 | 엘시드의 부대 / El Cid’s company / エル・シッドの部隊 / 熙德的部隊 / 熙德的部队 | 사라고사 → 발렌시아 | [7] |
| 수치 | 다트머스를 떠난 배 / Ships leaving Dartmouth / ダートマスを発った船 / 自達特茅斯出發的船 / 自达特茅斯出发的船 | 164~200척 | [8] |
| 경로 | 제노바 함대 / Genoese fleet / ジェノヴァ艦隊 / 熱那亞艦隊 / 热那亚舰队 | 제노바 → 알메리아 | [2] |
| 경로 | 카스티야군 / Castilian army / カスティーリャ軍 / 卡斯提亞軍 / 卡斯蒂利亚军 | 톨레도 → 알메리아 | [2] |
| 연대 | 마라케시 / Marrakesh / マラケシュ / 馬拉喀什 / 马拉喀什 | AD 1211 | [2] |
| 연대 | 세비야 / Seville / セビリア / 塞維亞 / 塞维利亚 | AD 1211 | [2] |
| 수치 | 세 왕의 군대 / The three kings’ army / 三王の軍 / 三王聯軍 / 三王联军 | 12,000~14,000명 | [9] |
| 수치 | 무와히드군 / Almohad army / ムワッヒド軍 / 穆瓦希德軍 / 穆瓦希德军 | 22,000~30,000명 | [9] |
| 경로 | 무라비트·무와히드군 / Almoravid and Almohad armies / ムラービト・ムワッヒド軍 / 穆拉比特與穆瓦希德軍 / 穆拉比特与穆瓦希德军 | 마라케시 → 세우타 | [2] |
| 경로 | 무라비트·무와히드군 / Almoravid and Almohad armies / ムラービト・ムワッヒド軍 / 穆拉比特與穆瓦希德軍 / 穆拉比特与穆瓦希德军 | 알헤시라스 → 세비야 | [2] |
| 경로 | 무라비트·무와히드군 / Almoravid and Almohad armies / ムラービト・ムワッヒド軍 / 穆拉比特與穆瓦希德軍 / 穆拉比特与穆瓦希德军 | 세비야 → 라스 나바스 데 톨로사 | [2] |
| 연대 | 과달키비르강 어귀 / Mouth of the Guadalquivir / グアダルキビル川河口 / 瓜達幾維河口 / 瓜达尔基维尔河口 | AD 1247 | [2] |
| 경로 | 아라곤군 / Aragonese army / アラゴン軍 / 亞拉岡軍 / 阿拉贡军 | 테루엘 → 발렌시아 | [11] |
| 경로 | 보니파스의 함대 / Bonifaz’s fleet / ボニファスの艦隊 / 博尼法斯的艦隊 / 博尼法斯的舰队 | 라레도 → 과달키비르강 어귀 | [2] |
| 경로 | 카스티야군 / Castilian army / カスティーリャ軍 / 卡斯提亞軍 / 卡斯蒂利亚军 | 코르도바 → 말라가 | [12] |
| 경로 | 카스티야군 / Castilian army / カスティーリャ軍 / 卡斯提亞軍 / 卡斯蒂利亚军 | 코르도바 → 바사 | [12] |
| 경로 | 카스티야군 / Castilian army / カスティーリャ軍 / 卡斯提亞軍 / 卡斯蒂利亚军 | 코르도바 → 산타페 | [12] |
| 연대 | 나폴리 / Naples / ナポリ / 那不勒斯 / 那不勒斯 | AD 1492 | [13] |
| 연대 | 아드라 / Adra / アドラ / 阿德拉 / 阿德拉 | AD 1493.10 | [12] |
| 연대 | 페스 / Fez / フェズ / 費茲 / 非斯 | AD 1493 | [12] |
| 수치 | 추방된 유대인(현대 추정) / Jews expelled (modern estimates) / 追放されたユダヤ人(現代の推定) / 被驅逐的猶太人（現代估計） / 被驱逐的犹太人（现代估计） | 40,000~200,000명 | [13] [14] |
| 경로 | 추방된 유대인 / Expelled Jews / 追放されたユダヤ人 / 被驅逐的猶太人 / 被驱逐的犹太人 | 톨레도 → 사모라 | [13] |
| 경로 | 추방된 유대인의 배 / Ships of the expelled / 追放された人々の船 / 被驅逐者的船 / 被驱逐者的船 | 카르타헤나 → 나폴리 | [13] |
| 경로 | 추방된 유대인의 배 / Ships of the expelled / 追放された人々の船 / 被驅逐者的船 / 被驱逐者的船 | 나폴리 → 테살로니카 | [13] |
| 경로 | 무함마드 12세 일행 / Muhammad XII’s household / ムハンマド十二世の一行 / 穆罕默德十二世一行 / 穆罕默德十二世一行 | 그라나다 → 라우하르 | [12] |
| 경로 | 무함마드 12세 일행 / Muhammad XII’s household / ムハンマド十二世の一行 / 穆罕默德十二世一行 / 穆罕默德十二世一行 | 라우하르 → 아드라 | [12] |
| 경로 | 무함마드 12세 일행 / Muhammad XII’s household / ムハンマド十二世の一行 / 穆罕默德十二世一行 / 穆罕默德十二世一行 | 아드라 → 카사사 | [12] |
| 경로 | 무함마드 12세 일행 / Muhammad XII’s household / ムハンマド十二世の一行 / 穆罕默德十二世一行 / 穆罕默德十二世一行 | 카사사 → 페스 | [12] |

### 출처 · Sources

1. R. Collins, The Arab Conquest of Spain, 710–797 (1989) — 문헌
2. J. F. O’Callaghan, Reconquest and Crusade in Medieval Spain (2003) — 문헌
3. M. F. Ríos Saloma, La Reconquista: una construcción historiográfica (2011) — 문헌
4. Crónica de Alfonso III (9세기 말) — 코바동가의 수 — 문헌
5. Einhard, Vita Karoli Magni 9; Annales regni Francorum(개정본) 778년 — 바스크인의 습격 — 문헌
6. Santiago de Compostela campaign — 997년 원정의 길과 함대 <https://en.wikipedia.org/wiki/Santiago_de_Compostela_campaign> — 웹 확인
7. R. Fletcher, The Quest for El Cid (1989) — 문헌
8. J. Phillips, The Second Crusade (2007); De expugnatione Lyxbonensi — 문헌
9. Battle of Las Navas de Tolosa — 알비라 카브레르의 병력 추정 <https://en.wikipedia.org/wiki/Battle_of_Las_Navas_de_Tolosa> — 웹 확인
10. Battle of Las Navas de Tolosa Museum — 당대 기록과 현대 추정의 차이 <https://www.visit-andalucia.com/battle-of-navas-tolosa-museum-jaen/> — 웹 확인
11. Llibre dels fets del rei En Jaume (13세기) — 문헌
12. L. P. Harvey, Islamic Spain, 1250 to 1500 (1990) — 문헌
13. Expulsion of Jews from Spain — 추방된 사람 수의 범위 <https://en.wikipedia.org/wiki/Expulsion_of_Jews_from_Spain> — 웹 확인
14. PBS, Expelled from Spain: July 31, 1492 <https://www.pbs.org/wnet/exploring-hate/2022/07/26/expelled-from-spain-july-31-1492> — 웹 확인

## 13. 훈족과 게르만 대이동 — 볼가강에서 브리튼까지 · Huns and the Great Migrations — From the Volga to Britain · フン族とゲルマン人の大移動 — ヴォルガ川からブリテンまで · 匈人與日耳曼民族大遷徙 — 從伏爾加河到不列顛 · 匈人与日耳曼民族大迁徙 — 从伏尔加河到不列颠

### 수정 · Corrections

**13-1** [추정] [6] [7]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 훈족은 흉노의 후손이라는 것이 밝혀졌다. | 2025년 유전체 연구에서 훈족 시대 무덤의 몇 사람이 흉노 상류층과 이어졌다. 그러나 대부분은 여러 계통이 섞여 있어, 훈족 전체가 흉노의 후손이라고 말할 수는 없다. |
| English | It is proven that the Huns descended from the Xiongnu. | A 2025 genome study linked a few people in Hun-period graves to the Xiongnu elite. Most were of mixed origin, so the Huns as a whole cannot be called their descendants. |
| 日本語 | フン族が匈奴の子孫であることは証明された。 | 2025年のゲノム研究で、フン時代の墓の数人が匈奴の上層とつながった。しかし多くは混じり合った系統で、フン族全体を匈奴の子孫とは言えない。 |
| 繁體中文 | 匈人是匈奴後裔已獲證實。 | 2025年的基因體研究顯示，匈人時期墓葬中有少數個體與匈奴上層有關。但多數人血統混雜，不能說匈人整體是匈奴後裔。 |
| 简体中文 | 匈人是匈奴后裔已获证实。 | 2025年的基因组研究显示，匈人时期墓葬中有少数个体与匈奴上层有关。但多数人血统混杂，不能说匈人整体是匈奴后裔。 |

**13-2** [8] [9]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 406년 게르만족은 얼어붙은 라인강을 걸어서 건넜다. | 강이 얼었다고 적은 당대 기록은 없다. 18세기 역사가 기번의 추측이 사실처럼 퍼졌다. 지도와 해설에서 얼음을 그리지 않는다. |
| English | In 406 the peoples walked across a frozen Rhine. | No source of the time says the river was frozen. It was a surmise by the eighteenth-century historian Gibbon, so the map shows no ice. |
| 日本語 | 406年、ゲルマン人は凍ったライン川を歩いて渡った。 | 川が凍っていたと記す当時の記録はない。十八世紀の歴史家ギボンの推測が事実のように広まった。地図と解説では氷を描かない。 |
| 繁體中文 | 406年，日耳曼人徒步越過結冰的萊茵河。 | 當時並無河面結冰的記載，此說出自18世紀史家吉朋的推測。本圖與解說不描繪冰面。 |
| 简体中文 | 406年，日耳曼人徒步越过结冰的莱茵河。 | 当时并无河面结冰的记载，此说出自18世纪史家吉本的推测。本图与解说不描绘冰面。 |

**13-3** [추정] [12] [11]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 452년 교황 레오 1세가 혼자 아틸라를 설득해 물러나게 했다. | 레오는 세 사람으로 된 사절단의 한 명이었다. 같은 시대의 히다티우스는 기근과 질병, 동로마군의 공격을 까닭으로 적었다. |
| English | In 452 Pope Leo I alone persuaded Attila to withdraw. | Leo was one of three envoys. His contemporary Hydatius gives famine, disease and an attack by eastern Roman troops as the causes. |
| 日本語 | 452年、教皇レオ一世が一人でアッティラを説得して退かせた。 | レオは三人の使節の一人だった。同時代のヒュダティウスは飢饉と病、東ローマ軍の攻撃を理由に挙げる。 |
| 繁體中文 | 452年，教宗利奧一世獨自說服阿提拉撤軍。 | 利奧是三人使團的一員。同時代的希達提烏斯則記為饑荒、疾病與東羅馬軍的攻擊所致。 |
| 简体中文 | 452年，教宗利奥一世独自说服阿提拉撤军。 | 利奥是三人使团的一员。同时代的希达提乌斯则记为饥荒、疾病与东罗马军的攻击所致。 |

**13-4** [추정] [13] [2]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 451년 아틸라의 군대는 500,000명이었다. | 100년 뒤 요르다네스가 적은 과장된 수다. 믿을 만한 기록이 없어 지도에는 병력을 적지 않는다. 전투의 날짜와 장소도 확정되지 않았다. |
| English | Attila’s army in 451 numbered 500,000. | The figure is an exaggeration by Jordanes, writing a century later. No reliable count survives, so the map gives none. The date and site of the battle are also uncertain. |
| 日本語 | 451年のアッティラの軍は500,000人だった。 | 100年後にヨルダネスが記した誇張である。信頼できる記録がないため、地図に兵力は載せない。戦いの日付と場所も確定していない。 |
| 繁體中文 | 451年阿提拉的軍隊有500,000人。 | 此為一百年後約達尼斯的誇大記述。因無可靠紀錄，本圖不標兵力。戰役的日期與地點亦未確定。 |
| 简体中文 | 451年阿提拉的军队有500,000人。 | 此为一百年后约达尼斯的夸大记述。因无可靠记录，本图不标兵力。战役的日期与地点亦未确定。 |

**13-5** [14] [15]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 앵글로색슨인이 브리튼 사람을 모두 죽이거나 내쫓았다. | 2022년 유전체 연구는 큰 규모의 이주를 확인했지만(동부에서 최대 76%), 지역 차이가 컸고 토착민과 이주민의 후손이 같은 묘지에 섞여 묻혔다. |
| English | The Anglo-Saxons killed or drove out all the Britons. | A 2022 genome study confirmed large-scale migration, up to 76% of ancestry in the east, but with wide regional variation and with locals and newcomers mixed in the same cemeteries. |
| 日本語 | アングロ・サクソン人がブリトン人を皆殺しにするか追い出した。 | 2022年のゲノム研究は大規模な移住を確かめたが(東部で最大76%)、地域差が大きく、先住の人々と移住者の子孫が同じ墓地に葬られていた。 |
| 繁體中文 | 盎格魯-撒克遜人殺光或趕走了所有不列顛人。 | 2022年的基因體研究證實了大規模遷徙（東部最高76%），但地區差異很大，原住民與移民的後代混葬於同一墓地。 |
| 简体中文 | 盎格鲁-撒克逊人杀光或赶走了所有不列颠人。 | 2022年的基因组研究证实了大规模迁徙（东部最高76%），但地区差异很大，原住民与移民的后代混葬于同一墓地。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 볼가강 하류 / Lower Volga / ヴォルガ川下流 / 伏爾加河下游 / 伏尔加河下游 | 47.0, 47.5 | [1] |
| 위치 | 드니스테르강 / Dniester River / ドニエストル川 / 聶斯特河 / 德涅斯特河 | 29.5, 46.9 | [1] |
| 위치 | 아드 살리케스 / Ad Salices / アド・サリケス / 阿德薩利切斯 / 阿德萨利切斯 | 28.45, 44.25 | [1] |
| 위치 | 캅카스의 고개 / Caucasus passes / カフカスの峠 / 高加索山口 / 高加索山口 | 44.63, 42.74 | [2] |
| 위치 | 파트라스만 북쪽 기슭 / North shore of the Gulf of Patras / パトラ湾の北岸 / 帕特雷灣北岸 / 帕特雷湾北岸 | 21.7, 38.4 | [3] |
| 위치 | 아카이아 해안 / Coast of Achaea / アカイアの海岸 / 亞該亞海岸 / 亚该亚海岸 | 21.6, 38.15 | [3] |
| 위치 | 피레네산맥의 고개 / Pass in the Pyrenees / ピレネー山脈の峠 / 庇里牛斯山口 / 比利牛斯山口 | -1.319, 43.02 | [4] |
| 위치 | 율리아 트라둑타 / Iulia Traducta / ユリア・トラドゥクタ / 尤利亞特拉杜克塔 / 尤利亚特拉杜克塔 | -5.44, 36.13 | [4] |
| 위치 | 팅기스 / Tingis / ティンギス / 廷吉斯 / 廷吉斯 | -5.804, 35.785 | [4] |
| 위치 | 티서강 평원 / Tisza plain / ティサ川の平原 / 蒂薩河平原 / 蒂萨河平原 | 20.2, 46.6 | [2] |
| 위치 | 우투스강 / Utus River / ウトゥス川 / 烏圖斯河 / 乌图斯河 | 24.75, 43.6 | [2] |
| 위치 | 아틸라의 궁정(추정) / Attila’s court (approximate) / アッティラの宮廷(推定) / 阿提拉的宮廷（推定） / 阿提拉的宫廷（推定） | 20.0, 47.3 | [10] |
| 위치 | 카탈라우니아 평원 / Catalaunian Plains / カタラウヌムの平原 / 卡塔勞尼亞平原 / 卡塔劳尼姆平原 | 4.36, 48.95 | [2] [5] |
| 위치 | 민초강 / Mincio River / ミンチョ川 / 明喬河 / 明乔河 | 10.96, 45.08 | [11] |
| 위치 | 네다오강(위치 모름) / Nedao (site unknown) / ネダオ川(場所不明) / 尼達奧河（位置不明） / 尼达奥河（位置不明） | 17.9, 46.3 | [13] |
| 위치 | 앙겔른 / Angeln / アンゲルン / 安格恩 / 安格恩 | 9.7, 54.7 | [16] |
| 위치 | 아이더강 어귀 / Mouth of the Eider / アイダー川河口 / 艾德河口 / 艾德河口 | 8.95, 54.28 | [16] |
| 위치 | 엘베강 어귀 / Mouth of the Elbe / エルベ川河口 / 易北河口 / 易北河口 | 8.7, 53.86 | [16] |
| 위치 | 험버강 어귀 / Mouth of the Humber / ハンバー川河口 / 亨伯河口 / 亨伯河口 | 0.15, 53.53 | [16] |
| 위치 | 켄트 / Kent / ケント / 肯特 / 肯特 | 1.36, 51.33 | [16] |
| 연대 | 볼가강 하류 / Lower Volga / ヴォルガ川下流 / 伏爾加河下游 / 伏尔加河下游 | AD 370 | [1] [2] |
| 연대 | 돈강 하류(타나이스) / Lower Don (Tanais) / ドン川下流(タナイス) / 頓河下游（塔奈斯） / 顿河下游（塔奈斯） | AD 372 | [1] |
| 연대 | 드니스테르강 / Dniester River / ドニエストル川 / 聶斯特河 / 德涅斯特河 | AD 375 | [1] |
| 경로 | 훈족 / Huns / フン族 / 匈人 / 匈人 | 볼가강 하류 → 돈강 하류(타나이스) | [1] |
| 경로 | 훈족 / Huns / フン族 / 匈人 / 匈人 | 돈강 하류(타나이스) → 드니스테르강 | [1] |
| 경로 | 테르빙기 고트족 / Tervingi Goths / テルヴィンギ / 瑟文吉哥德人 / 瑟文吉哥特人 | 드니스테르강 → 두로스토룸 | [1] |
| 연대 | 아드 살리케스 / Ad Salices / アド・サリケス / 阿德薩利切斯 / 阿德萨利切斯 | AD 377 | [1] |
| 경로 | 테르빙기 고트족 / Tervingi Goths / テルヴィンギ / 瑟文吉哥德人 / 瑟文吉哥特人 | 마르키아노폴리스 → 아드 살리케스 | [1] |
| 경로 | 발렌스의 로마군 / Valens’ Roman army / ウァレンスのローマ軍 / 瓦倫斯的羅馬軍 / 瓦伦斯的罗马军 | 안티오키아 → 칼케돈 | [1] |
| 경로 | 테르빙기 고트족 / Tervingi Goths / テルヴィンギ / 瑟文吉哥德人 / 瑟文吉哥特人 | 아드 살리케스 → 아드리아노폴리스 | [1] |
| 연대 | 캅카스의 고개 / Caucasus passes / カフカスの峠 / 高加索山口 / 高加索山口 | AD 395 | [2] |
| 연대 | 안티오키아 / Antioch / アンティオキア / 安條克 / 安条克 | AD 395 | [2] |
| 연대 | 아테네 / Athens / アテナイ / 雅典 / 雅典 | AD 396 | [3] |
| 연대 | 에페이로스 / Epirus / エペイロス / 伊庇魯斯 / 伊庇鲁斯 | AD 397 | [3] |
| 경로 | 캅카스를 넘은 훈족 / Huns over the Caucasus / カフカスを越えたフン族 / 越過高加索的匈人 / 越过高加索的匈人 | 캅카스의 고개 → 멜리테네 | [2] |
| 경로 | 캅카스를 넘은 훈족 / Huns over the Caucasus / カフカスを越えたフン族 / 越過高加索的匈人 / 越过高加索的匈人 | 멜리테네 → 안티오키아 | [2] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 마르키아노폴리스 → 테살리아(라리사) | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 테살리아(라리사) → 아테네 | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 아테네 → 아카이아 해안 | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 아카이아 해안 → 파트라스만 북쪽 기슭 | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 파트라스만 북쪽 기슭 → 에페이로스 | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 에페이로스 → 아퀼레이아 | [3] |
| 경로 | 알라리쿠스의 고트족 / Alaric’s Goths / アラリックのゴート族 / 亞拉里克的哥德人 / 亚拉里克的哥特人 | 아퀼레이아 → 폴렌티아 | [3] |
| 연대 | 피레네산맥의 고개 / Pass in the Pyrenees / ピレネー山脈の峠 / 庇里牛斯山口 / 比利牛斯山口 | AD 409 | [4] |
| 연대 | 브라카라(브라가) / Bracara (Braga) / ブラカラ(ブラガ) / 布拉卡拉（布拉加） / 布拉卡拉（布拉加） | AD 411 | [4] |
| 연대 | 에메리타(메리다) / Emerita (Mérida) / エメリタ(メリダ) / 埃梅里塔（梅里達） / 埃梅里塔（梅里达） | AD 411 | [4] |
| 연대 | 히스팔리스(세비야) / Hispalis (Seville) / ヒスパリス(セビリア) / 希斯帕利斯（塞維亞） / 希斯帕利斯（塞维利亚） | AD 428 | [4] |
| 연대 | 율리아 트라둑타 / Iulia Traducta / ユリア・トラドゥクタ / 尤利亞特拉杜克塔 / 尤利亚特拉杜克塔 | AD 429.5 | [4] |
| 연대 | 히포 레기우스 / Hippo Regius / ヒッポ・レギウス / 希波 / 希波 | AD 430 | [4] |
| 경로 | 수에비족 / Suebi / スエビ族 / 蘇維匯人 / 苏维汇人 | 피레네산맥의 고개 → 브라카라(브라가) | [4] |
| 경로 | 알란족 / Alans / アラン族 / 阿蘭人 / 阿兰人 | 피레네산맥의 고개 → 에메리타(메리다) | [4] |
| 경로 | 반달족 / Vandals / ヴァンダル族 / 汪達爾人 / 汪达尔人 | 피레네산맥의 고개 → 히스팔리스(세비야) | [4] |
| 경로 | 반달족 / Vandals / ヴァンダル族 / 汪達爾人 / 汪达尔人 | 히스팔리스(세비야) → 율리아 트라둑타 | [4] |
| 경로 | 반달족 / Vandals / ヴァンダル族 / 汪達爾人 / 汪达尔人 | 율리아 트라둑타 → 팅기스 | [4] |
| 경로 | 반달족 / Vandals / ヴァンダル族 / 汪達爾人 / 汪达尔人 | 팅기스 → 히포 레기우스 | [4] |
| 연대 | 비미나키움 / Viminacium / ウィミナキウム / 維米納丘姆 / 维米纳丘姆 | AD 441 | [2] |
| 연대 | 나이수스 / Naissus / ナイッスス / 奈蘇斯 / 奈苏斯 | AD 442 | [2] |
| 연대 | 우투스강 / Utus River / ウトゥス川 / 烏圖斯河 / 乌图斯河 | AD 447 | [2] |
| 연대 | 마르키아노폴리스 / Marcianopolis / マルキアノポリス / 馬爾西安堡 / 马尔西安堡 | AD 447 | [2] |
| 연대 | 테르모필레 / Thermopylae / テルモピュライ / 溫泉關 / 温泉关 | AD 447 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 티서강 평원 → 비미나키움 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 비미나키움 → 나이수스 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 티서강 평원 → 우투스강 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 우투스강 → 마르키아노폴리스 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 마르키아노폴리스 → 테르모필레 | [2] |
| 연대 | 아틸라의 궁정(추정) / Attila’s court (approximate) / アッティラの宮廷(推定) / 阿提拉的宮廷（推定） / 阿提拉的宫廷（推定） | AD 449 | [10] |
| 경로 | 동로마의 사절 / East Roman envoys / 東ローマの使節 / 東羅馬使節 / 东罗马使节 | 나이수스 → 아틸라의 궁정(추정) | [10] |
| 연대 | 메스 / Metz / メス / 梅斯 / 梅斯 | AD 451.4 | [2] |
| 연대 | 오를레앙 / Orléans / オルレアン / 奧爾良 / 奥尔良 | AD 451.6 | [2] |
| 연대 | 카탈라우니아 평원 / Catalaunian Plains / カタラウヌムの平原 / 卡塔勞尼亞平原 / 卡塔劳尼姆平原 | AD 451.6 | [2] [5] |
| 연대 | 아퀼레이아 / Aquileia / アクイレイア / 阿奎萊亞 / 阿奎莱亚 | AD 452 | [2] |
| 연대 | 민초강 / Mincio River / ミンチョ川 / 明喬河 / 明乔河 | AD 452 | [11] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 아틸라의 궁정(추정) → 메스 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 메스 → 오를레앙 | [2] |
| 경로 | 아에티우스의 군대 / Aetius’ army / アエティウスの軍 / 埃提烏斯的軍隊 / 埃提乌斯的军队 | 아를 → 오를레앙 | [2] |
| 경로 | 툴루즈의 서고트족 / Visigoths of Toulouse / トゥールーズの西ゴート族 / 土魯斯的西哥德人 / 图卢兹的西哥特人 | 툴루즈 → 오를레앙 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 오를레앙 → 카탈라우니아 평원 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 티서강 평원 → 아퀼레이아 | [2] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 아퀼레이아 → 밀라노 | [2] |
| 경로 | 레오 1세의 사절단 / Leo I’s embassy / レオ一世の使節団 / 利奧一世使團 / 利奥一世使团 | 로마 → 민초강 | [11] |
| 경로 | 아틸라의 군대 / Attila’s army / アッティラの軍 / 阿提拉的軍隊 / 阿提拉的军队 | 밀라노 → 민초강 | [11] |
| 연대 | 네다오강(위치 모름) / Nedao (site unknown) / ネダオ川(場所不明) / 尼達奧河（位置不明） / 尼达奥河（位置不明） | AD 454 | [13] |
| 연대 | 베로나 / Verona / ヴェローナ / 維洛納 / 维罗纳 | AD 489.9 | [17] |
| 경로 | 훈족 / Huns / フン族 / 匈人 / 匈人 | 티서강 평원 → 네다오강(위치 모름) | [13] |
| 경로 | 게피드족 / Gepids / ゲピド族 / 格皮德人 / 格皮德人 | 티서강 평원 → 네다오강(위치 모름) | [13] |
| 경로 | 훈족 / Huns / フン族 / 匈人 / 匈人 | 네다오강(위치 모름) → 드니스테르강 | [13] |
| 경로 | 동고트족 / Ostrogoths / 東ゴート族 / 東哥德人 / 东哥特人 | 노바이 → 시르미움 | [17] |
| 경로 | 동고트족 / Ostrogoths / 東ゴート族 / 東哥德人 / 东哥特人 | 시르미움 → 이손초강 | [17] |
| 경로 | 동고트족 / Ostrogoths / 東ゴート族 / 東哥德人 / 东哥特人 | 베로나 → 라벤나 | [17] |
| 연대 | 켄트 / Kent / ケント / 肯特 / 肯特 | AD 449 | [16] |
| 연대 | 엘베강 어귀 / Mouth of the Elbe / エルベ川河口 / 易北河口 / 易北河口 | AD 450 | [16] |
| 연대 | 아이더강 어귀 / Mouth of the Eider / アイダー川河口 / 艾德河口 / 艾德河口 | AD 500 | [16] |
| 연대 | 험버강 어귀 / Mouth of the Humber / ハンバー川河口 / 亨伯河口 / 亨伯河口 | AD 500 | [16] |
| 수치 | 동부 잉글랜드 무덤의 대륙 계통 비율(최대) / Continental ancestry in eastern English graves (up to) / 東部イングランドの墓の大陸系の割合(最大) / 英格蘭東部墓葬的歐陸血統比例（最高） / 英格兰东部墓葬的欧陆血统比例（最高） | 76% | [14] [15] |
| 경로 | 색슨인의 배 / Ships of the Saxons / サクソン人の船 / 撒克遜人的船 / 撒克逊人的船 | 엘베강 어귀 → 켄트 | [16] |
| 경로 | 앵글인의 배 / Ships of the Angles / アングル人の船 / 盎格魯人的船 / 盎格鲁人的船 | 앙겔른 → 아이더강 어귀 | [16] |
| 경로 | 앵글인의 배 / Ships of the Angles / アングル人の船 / 盎格魯人的船 / 盎格鲁人的船 | 아이더강 어귀 → 험버강 어귀 | [16] |

### 출처 · Sources

1. Ammianus Marcellinus 31.2–13 — 훈족의 등장, 376년 도하, 아드리아노폴리스 — 문헌
2. O. J. Maenchen-Helfen, The World of the Huns (1973) — 문헌
3. P. Heather, Goths and Romans 332–489 (1991); Empires and Barbarians (2009) — 문헌
4. Hydatius, Chronicle — 409년 피레네, 429년 바다를 건넘 — 문헌
5. 우산노트 로마 제국 지도 9·10장면(라인강·카탈라우니아·라벤나) <https://usannote.com/roman-empire-map.html> — 기존 편과 같은 값
6. G. A. Gnecchi-Ruscone et al., Ancient genomes reveal trans-Eurasian connections between the European Huns and the Xiongnu Empire, PNAS 122(9) (2025) <https://pmc.ncbi.nlm.nih.gov/articles/PMC11892651> — 웹 확인
7. Max Planck Society, Origin and diversity of Hun Empire populations (2025) <https://www.mpg.de/24237990/0221-evan-origin-and-diversity-of-hun-empire-populations-150495-x> — 웹 확인
8. Crossing of the Rhine — 얼음은 기번의 추측, 405년설과 406년설 <https://en.wikipedia.org/wiki/Crossing_of_the_Rhine> — 웹 확인
9. M. S. Morin, Fleuve glacé, pont de glace — 라인강 결빙 기록 검토 <https://rodin.uca.es/xmlui/handle/10498/18450?show=full> — 웹 확인
10. Priscus at the court of Attila (J. B. Bury 번역) <https://www.asu.edu/lib/jod/texts/priscus.html> — 웹 확인
11. Medievalists.net, Why did Attila leave Italy? (J. Linn 발표 요약) <https://www.medievalists.net/2015/05/why-did-attila-leave-italy/> — 웹 확인
12. Weapons and Warfare, 452년 히다티우스 기록 인용 — 기근·질병·마르키아누스의 군대 <https://weaponsandwarfare.com/?p=10695> — 웹 확인
13. Jordanes, Getica 181, 217, 259–264 — 병력 500,000명, 네다오 전투 — 문헌
14. J. Gretzinger et al., The Anglo-Saxon migration and the formation of the early English gene pool, Nature 610 (2022) <https://pubmed.ncbi.nlm.nih.gov/36131019/> — 웹 확인
15. University of Birmingham 연구 목록 — 같은 논문의 초록(최대 76%) <https://research.birmingham.ac.uk/en/publications/the-anglo-saxon-migration-and-the-formation-of-the-early-english-/> — 웹 확인
16. Bede, Historia ecclesiastica 1.15; Gildas, De excidio 23–26 — 문헌
17. H. Wolfram, History of the Goths (1988) — 문헌

## 14. 춘추전국과 진의 통일 — 낙읍에서 사구까지 · Warring States to Qin — From Luoyi to Shaqiu · 春秋戦国と秦の統一 — 洛邑から沙丘まで · 春秋戰國與秦的統一 — 從洛邑到沙丘 · 春秋战国与秦的统一 — 从洛邑到沙丘

### 수정 · Corrections

**14-1** [추정] [4] [5]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 유왕이 포사를 웃기려고 거짓 봉화를 올려 서주가 망했다. | 전국시대의 죽간 「계년」에는 봉화 이야기가 없고, 후계 다툼 끝에 견융이 들어왔다고 적혀 있다. 지도에는 봉화를 넣지 않는다. |
| English | Western Zhou fell because King You lit false beacons to make Bao Si laugh. | The Xinian, a bamboo text of the Warring States period, has no beacons. It tells of a succession quarrel that ended with the Quanrong attack, so the map leaves the beacons out. |
| 日本語 | 幽王が褒姒を笑わせようと偽の烽火を上げたため西周は滅びた。 | 戦国時代の竹簡『繋年』に烽火の話はなく、後継争いの末に犬戎が攻め入ったと記す。地図に烽火は載せない。 |
| 繁體中文 | 周幽王為博褒姒一笑烽火戲諸侯，西周因此滅亡。 | 戰國竹簡《繫年》並無烽火一事，而是記載繼承之爭終致犬戎入侵。本圖不收錄烽火故事。 |
| 简体中文 | 周幽王为博褒姒一笑烽火戏诸侯，西周因此灭亡。 | 战国竹简《系年》并无烽火一事，而是记载继承之争终致犬戎入侵。本图不收录烽火故事。 |

**14-2** [9]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 손빈과 손무는 같은 사람이다. | 1972년 은작산 한나라 무덤에서 「손자병법」과 다른 「손빈병법」이 따로 나와, 두 책과 두 사람을 나누어 본다. |
| English | Sun Bin and Sun Wu were the same man. | In 1972 the Han tombs at Yinqueshan yielded a Sun Bin text separate from the Art of War, so the two books and the two men are now told apart. |
| 日本語 | 孫臏と孫武は同じ人物である。 | 1972年、銀雀山の漢墓から『孫子』とは別の『孫臏兵法』が出土し、二つの書と二人を区別する。 |
| 繁體中文 | 孫臏與孫武是同一人。 | 1972年，銀雀山漢墓同時出土《孫子兵法》與另一部《孫臏兵法》，兩書與兩人因而區分開來。 |
| 简体中文 | 孙膑与孙武是同一人。 | 1972年，银雀山汉墓同时出土《孙子兵法》与另一部《孙膑兵法》，两书与两人因而区分开来。 |

**14-3** [추정] [1] [10] [11]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 장평에서 항복한 400,000명이 산 채로 묻혔다는 것은 확인된 사실이다. | 400,000명과 450,000명은 「사기」의 수다. 1995년 영록촌에서 뼈 구덩이가 나와 학살은 뒷받침되지만, 수와 죽인 방법은 확정되지 않았다. 지도에는 기록된 수라고 밝힌다. |
| English | It is proven that 400,000 prisoners were buried alive at Changping. | The figures of 400,000 and 450,000 are from the Shiji. Bone pits found at Yonglu in 1995 support a massacre, but neither the number nor the method is settled, so the map labels them as recorded figures. |
| 日本語 | 長平で降伏した400,000人が生き埋めにされたことは確認された事実である。 | 400,000人と450,000人は『史記』の数である。1995年に永録村で人骨坑が見つかり虐殺は裏づけられるが、数と方法は確定していない。地図では記録上の数と明記する。 |
| 繁體中文 | 長平40萬降卒遭活埋已獲證實。 | 40萬與45萬均為《史記》所載。1995年永錄村發現的屍骨坑可佐證屠殺，但人數與方式仍無定論，本圖標明為史載數字。 |
| 简体中文 | 长平40万降卒遭活埋已获证实。 | 40万与45万均为《史记》所载。1995年永录村发现的尸骨坑可佐证屠杀，但人数与方式仍无定论，本图标明为史载数字。 |

**14-4** [13]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 지금 보는 만리장성은 시황제가 쌓았다. | 진나라는 연·조·진의 옛 성벽을 잇고 고쳤다. 오늘날 널리 알려진 벽돌 성벽은 대부분 명나라 때의 것이며 자리도 다르다. |
| English | The Great Wall we see today was built by the First Emperor. | Qin linked and repaired older walls of Yan, Zhao and Qin. The familiar brick walls are mostly Ming work and stand on a different line. |
| 日本語 | 今見る万里の長城は始皇帝が築いた。 | 秦は燕・趙・秦の古い城壁をつなぎ、直した。今日よく知られる煉瓦の城壁は大半が明代のもので、位置も違う。 |
| 繁體中文 | 今日所見的萬里長城是始皇帝修築的。 | 秦連接並修繕了燕、趙、秦的舊城牆。今日常見的磚牆多為明代所建，位置也不同。 |
| 简体中文 | 今日所见的万里长城是始皇帝修筑的。 | 秦连接并修缮了燕、赵、秦的旧城墙。今日常见的砖墙多为明代所建，位置也不同。 |

**14-5** [추정] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 서복은 일본에 도착해 나라를 세웠다. | 「사기」는 그가 넓은 들과 못을 얻어 돌아오지 않았다고만 적는다. 일본이라고 한 것은 후대의 글이며 유적은 없다. 지도에는 낭야 앞바다까지만 그리고 간 곳을 모른다고 적는다. |
| English | Xu Fu reached Japan and founded a state. | The Shiji says only that he found broad plains and marshes and never returned. Japan appears in later writings and no site confirms it, so the map stops off Langya and marks the destination unknown. |
| 日本語 | 徐福は日本に着いて国を建てた。 | 『史記』は、広い平野と沢を得て帰らなかったとだけ記す。日本とするのは後世の書で、遺跡はない。地図は琅邪の沖までを描き、行き先不明とする。 |
| 繁體中文 | 徐福抵達日本並建國。 | 《史記》僅載其「得平原廣澤」而不歸。日本之說見於後世文獻，並無遺跡佐證。本圖只繪至琅邪外海，並標明去向不明。 |
| 简体中文 | 徐福抵达日本并建国。 | 《史记》仅载其“得平原广泽”而不归。日本之说见于后世文献，并无遗迹佐证。本图只绘至琅琊外海，并标明去向不明。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 위치 | 견융의 땅(추정) / Quanrong lands (approximate) / 犬戎の地(推定) / 犬戎之地（推定） / 犬戎之地（推定） | 106.7, 35.8 | [3] |
| 위치 | 포성 / Pu / 蒲城 / 蒲城 / 蒲城 | 110.95, 36.41 | [2] |
| 위치 | 적인의 땅(추정) / Land of the Di (approximate) / 狄の地(推定) / 狄人之地（推定） / 狄人之地（推定） | 110.6, 37.5 | [2] |
| 위치 | 강(晉나라) / Jiang (Jin) / 絳(晋) / 絳（晉） / 绛（晋） | 111.55, 35.73 | [2] |
| 위치 | 성복 / Chengpu / 城濮 / 城濮 / 城濮 | 115.45, 35.55 | [2] |
| 위치 | 활 / Hua / 滑 / 滑 / 滑 | 112.85, 34.6 | [2] |
| 위치 | 효산 / Mount Xiao / 崤山 / 崤山 / 崤山 | 111.3, 34.68 | [2] |
| 위치 | 백거 / Boju / 柏挙 / 柏舉 / 柏举 | 115.0, 31.15 | [2] |
| 위치 | 창장강 어귀 / Mouth of the Yangtze / 長江河口 / 長江口 / 长江口 | 122.2, 31.4 | [2] |
| 위치 | 부함 / Fuhan / 負函 / 負函 / 负函 | 114.08, 32.13 | [7] |
| 위치 | 계릉 / Guiling / 桂陵 / 桂陵 / 桂陵 | 114.7, 35.25 | [8] |
| 위치 | 마릉 / Maling / 馬陵 / 馬陵 / 马陵 | 115.45, 36.05 | [8] |
| 위치 | 동쪽 바다(간 곳 모름) / Eastern sea (destination unknown) / 東の海(行き先不明) / 東方海上（去向不明） / 东方海上（去向不明） | 123.3, 35.2 | [1] |
| 경로 | 견융의 군대 / Quanrong force / 犬戎の軍 / 犬戎軍 / 犬戎军 | 견융의 땅(추정) → 호경 | [3] |
| 연대 | 포성 / Pu / 蒲城 / 蒲城 / 蒲城 | BC 655 | [2] |
| 연대 | 적인의 땅(추정) / Land of the Di (approximate) / 狄の地(推定) / 狄人之地（推定） / 狄人之地（推定） | BC 655 | [2] [6] |
| 연대 | 임치(제나라) / Linzi (Qi) / 臨淄(斉) / 臨淄（齊） / 临淄（齐） | BC 643 | [2] [6] |
| 연대 | 상구(송나라) / Shangqiu (Song) / 商丘(宋) / 商丘（宋） / 商丘（宋） | BC 638 | [2] |
| 연대 | 영(초나라) / Ying (Chu) / 郢(楚) / 郢（楚） / 郢（楚） | BC 637 | [2] |
| 연대 | 옹(秦나라) / Yong (Qin) / 雍(秦) / 雍（秦） / 雍（秦） | BC 637 | [2] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 포성 → 적인의 땅(추정) | [2] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 적인의 땅(추정) → 임치(제나라) | [2] [6] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 임치(제나라) → 상구(송나라) | [2] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 상구(송나라) → 영(초나라) | [2] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 영(초나라) → 옹(秦나라) | [2] |
| 경로 | 중이 일행 / Chong’er’s party / 重耳の一行 / 重耳一行 / 重耳一行 | 옹(秦나라) → 강(晉나라) | [2] |
| 경로 | 진(晉)나라군 / Jin army / 晋軍 / 晉軍 / 晋军 | 강(晉나라) → 성복 | [2] |
| 경로 | 초나라군 / Chu army / 楚軍 / 楚軍 / 楚军 | 상구(송나라) → 성복 | [2] |
| 경로 | 진(秦) 목공의 군대 / Duke Mu of Qin’s army / 秦の穆公の軍 / 秦穆公的軍隊 / 秦穆公的军队 | 옹(秦나라) → 활 | [2] |
| 경로 | 진(秦) 목공의 군대 / Duke Mu of Qin’s army / 秦の穆公の軍 / 秦穆公的軍隊 / 秦穆公的军队 | 활 → 효산 | [2] |
| 경로 | 진(晉)나라군 / Jin army / 晋軍 / 晉軍 / 晋军 | 강(晉나라) → 효산 | [2] |
| 연대 | 낭야 / Langya / 琅邪 / 琅邪 / 琅琊 | BC 485 | [2] |
| 경로 | 오나라군 / Wu army / 呉軍 / 吳軍 / 吴军 | 고소(오나라) → 백거 | [2] |
| 경로 | 오나라군 / Wu army / 呉軍 / 吳軍 / 吴军 | 백거 → 영(초나라) | [2] |
| 경로 | 오나라 함대 / Wu fleet / 呉の艦隊 / 吳國艦隊 / 吴国舰队 | 한성(邗城, 양저우) → 화이인 | [2] |
| 경로 | 오나라 함대 / Wu fleet / 呉の艦隊 / 吳國艦隊 / 吴国舰队 | 창장강 어귀 → 낭야 | [2] |
| 경로 | 월나라군 / Yue army / 越軍 / 越軍 / 越军 | 회계(월나라) → 고소(오나라) | [2] |
| 연대 | 제구(衛나라) / Diqiu (Wey) / 帝丘(衛) / 帝丘（衛） / 帝丘（卫） | BC 497 | [7] |
| 연대 | 상구(송나라) / Shangqiu (Song) / 商丘(宋) / 商丘（宋） / 商丘（宋） | BC 492 | [7] |
| 연대 | 진(陳) / Chen / 陳 / 陳 / 陈 | BC 492 | [7] |
| 연대 | 부함 / Fuhan / 負函 / 負函 / 负函 | BC 489 | [7] |
| 수치 | 떠나 있던 햇수 / Years away from Lu / 魯を離れた年数 / 離開魯國的年數 / 离开鲁国的年数 | 14년 | [1] [7] |
| 경로 | 공자 일행 / Confucius and his students / 孔子の一行 / 孔子一行 / 孔子一行 | 제구(衛나라) → 상구(송나라) | [7] |
| 경로 | 공자 일행 / Confucius and his students / 孔子の一行 / 孔子一行 / 孔子一行 | 상구(송나라) → 진(陳) | [7] |
| 경로 | 공자 일행 / Confucius and his students / 孔子の一行 / 孔子一行 / 孔子一行 | 진(陳) → 부함 | [7] |
| 경로 | 공자 일행 / Confucius and his students / 孔子の一行 / 孔子一行 / 孔子一行 | 부함 → 제구(衛나라) | [7] |
| 연대 | 계릉 / Guiling / 桂陵 / 桂陵 / 桂陵 | BC 353 | [8] |
| 연대 | 대량(魏나라) / Daliang (Wei) / 大梁(魏) / 大梁（魏） / 大梁（魏） | BC 342 | [8] |
| 연대 | 마릉 / Maling / 馬陵 / 馬陵 / 马陵 | BC 341 | [8] |
| 경로 | 제나라군 / Qi army / 斉軍 / 齊軍 / 齐军 | 임치(제나라) → 계릉 | [8] |
| 경로 | 위(魏)나라군 / Wei army / 魏軍 / 魏軍 / 魏军 | 한단(조나라) → 계릉 | [8] |
| 경로 | 제나라군 / Qi army / 斉軍 / 齊軍 / 齐军 | 임치(제나라) → 대량(魏나라) | [8] |
| 경로 | 제나라군 / Qi army / 斉軍 / 齊軍 / 齐军 | 대량(魏나라) → 마릉 | [8] |
| 경로 | 위(魏)나라군 / Wei army / 魏軍 / 魏軍 / 魏军 | 신정(정나라·한나라) → 마릉 | [8] |
| 수치 | 조나라가 잃은 병사(사기) / Zhao losses (Shiji) / 趙の損失(史記) / 趙軍損失（史記） / 赵军损失（史记） | 450,000명 | [1] [10] |
| 수치 | 초나라로 간 병력(사기) / Army sent against Chu (Shiji) / 楚へ向かった兵(史記) / 伐楚兵力（史記） / 伐楚兵力（史记） | 600,000명 | [1] |
| 경로 | 왕전의 군대 / Wang Jian’s army / 王翦の軍 / 王翦的軍隊 / 王翦的军队 | 함양(셴양) → 수춘(초나라) | [1] |
| 경로 | 왕분의 군대 / Wang Ben’s army / 王賁の軍 / 王賁的軍隊 / 王贲的军队 | 대량(魏나라) → 요동(랴오양) | [1] |
| 경로 | 왕분의 군대 / Wang Ben’s army / 王賁の軍 / 王賁的軍隊 / 王贲的军队 | 요동(랴오양) → 임치(제나라) | [1] |
| 수치 | 북쪽으로 간 몽염의 병력(사기) / Meng Tian’s army (Shiji) / 蒙恬の兵(史記) / 蒙恬兵力（史記） / 蒙恬兵力（史记） | 300,000명 | [1] |
| 경로 | 서복의 배 / Xu Fu’s ships / 徐福の船 / 徐福的船 / 徐福的船 | 낭야 → 동쪽 바다(간 곳 모름) | [1] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 함양(셴양) → 운몽 | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 운몽 → 회계(월나라) | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 회계(월나라) → 낭야 | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 낭야 → 지부 | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 지부 → 사구 | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 사구 → 구원 | [1] [12] |
| 경로 | 시황제의 행렬 / The First Emperor’s procession / 始皇帝の行列 / 始皇帝的車駕 / 始皇帝的车驾 | 구원 → 함양(셴양) | [1] [12] |

### 출처 · Sources

1. 司馬遷『史記』 — 周本紀, 秦本紀, 秦始皇本紀, 孔子世家, 孫子吳起列傳, 白起王翦列傳 — 문헌
2. 『春秋左氏傳』 — 희공 4~33년, 정공 4년, 애공 9·10·22년 — 문헌
3. Li Feng, Landscape and Power in Early China (2006) — 서주의 멸망과 견융의 위치 — 문헌
4. 淸華簡『繫年』을 다룬 홍콩침례대학 요종이국학원 논문 <https://jas.hkbu.edu.hk/content/dam/jas-assets/publications/bulletin-of-the-jao-tsung-i-academy-of-sinology/issue---10/i10-4.pdf> — 웹 확인
5. 清华大学, 惊世清华简 — 봉화 이야기가 보이지 않는다는 설명 <https://www.tsinghua.edu.cn/info/1182/117352.htm> — 웹 확인
6. The Exile and Triumph of Duke Wen of Jin — 적에서 12년, 제에서 5년 <https://ancientwarhistory.com/?p=18629> — 웹 확인
7. 錢穆『先秦諸子繫年』 — 공자가 여러 나라를 다닌 순서 — 문헌
8. 楊寬『戰國史』(증보판, 1998) — 계릉·마릉의 해와 위치 — 문헌
9. 『銀雀山漢墓竹簡』 — 1972년에 나온 손빈병법과 손자병법 — 문헌
10. 香港電台, 解密秦朝 第四講 長平之戰 — 1995년 영록촌 발굴과 수의 과장 가능성 <https://www.rthk.hk/oldassets/files/extra_file/20260401150047_2019888636.pdf> — 웹 확인
11. A Study on the Battle of Changping, Journal of Chinese Military History (2024) — 과장이라고 단정할 수 없다는 견해 <https://opus.lib.uts.edu.au/handle/10453/183828> — 웹 확인
12. Qin Shi Huang’s imperial tours — 다섯 차례의 순행 <https://en.wikipedia.org/wiki/Qin_Shi_Huang%27s_imperial_tours> — 웹 확인
13. A. Waldron, The Great Wall of China: From History to Myth (1990) — 문헌

## 15. 30년 전쟁 — 프라하에서 뮌스터까지 · The Thirty Years’ War — From Prague to Münster · 三十年戦争 — プラハからミュンスターまで · 三十年戰爭 — 從布拉格到明斯特 · 三十年战争 — 从布拉格到明斯特

### 수정 · Corrections

**15-1** [3] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 30년 전쟁은 가톨릭과 프로테스탄트의 종교 전쟁이었다. | 종교는 중요한 까닭이었지만 제국의 권력 다툼과 왕가의 경쟁이 함께 얽혔다. 가톨릭 국가 프랑스는 루터파 스웨덴에 돈을 대고 가톨릭 스페인과 싸웠다. |
| English | The Thirty Years’ War was simply a religious war between Catholics and Protestants. | Religion mattered, but so did the struggle for power in the Empire and rivalry between dynasties. Catholic France paid Lutheran Sweden and fought Catholic Spain. |
| 日本語 | 三十年戦争はカトリックとプロテスタントの宗教戦争だった。 | 宗教は大きな理由だったが、帝国の権力争いと王家の競争も絡んだ。カトリック国フランスはルター派のスウェーデンに資金を出し、カトリックのスペインと戦った。 |
| 繁體中文 | 三十年戰爭就是天主教與新教的宗教戰爭。 | 宗教固然重要，但帝國內部的權力鬥爭與王朝競爭同樣交織其中。天主教法國資助信奉路德宗的瑞典，並與天主教西班牙作戰。 |
| 简体中文 | 三十年战争就是天主教与新教的宗教战争。 | 宗教固然重要，但帝国内部的权力斗争与王朝竞争同样交织其中。天主教法国资助信奉路德宗的瑞典，并与天主教西班牙作战。 |

**15-2** [추정] [2] [1]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 독일 인구의 절반이 전쟁으로 사라졌다. | 피터 윌슨은 제국 인구가 5분의 1쯤 줄고 적어도 5,000,000명이 죽은 것으로 본다. 더 높은 추정도 있고 지역 차이가 컸으며, 질병과 굶주림으로 죽은 사람이 많았다. |
| English | Half the population of Germany was lost. | Peter Wilson puts the loss at about a fifth of the Empire’s people, with at least 5,000,000 dead. Some estimates are higher, regions differed widely, and many died of disease and hunger. |
| 日本語 | ドイツの人口の半分が戦争で失われた。 | ピーター・ウィルソンは帝国の人口が約五分の一減り、少なくとも5,000,000人が死んだとみる。より高い推定もあり、地域差が大きく、病と飢えによる死者が多かった。 |
| 繁體中文 | 德意志人口因戰爭減少了一半。 | 彼得·威爾遜估計帝國人口減少約五分之一，至少5,000,000人死亡。也有更高的估計，地區差異極大，許多人死於疾病與飢餓。 |
| 简体中文 | 德意志人口因战争减少了一半。 | 彼得·威尔逊估计帝国人口减少约五分之一，至少5,000,000人死亡。也有更高的估计，地区差异极大，许多人死于疾病与饥饿。 |

**15-3** [추정] [4]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 창밖으로 던져진 세 사람은 거름 더미에 떨어져 살았다. | 당시 사람들은 모르던 이야기이며, 성모가 구했다는 가톨릭 쪽 주장에 맞서 뒤에 나온 것으로 보인다. 세 사람이 살아남은 것만 사실로 적는다. |
| English | The three men thrown from the window lived because they landed on a dung heap. | People at the time did not know this tale. It seems to have been coined later in answer to the Catholic claim that the Virgin Mary saved them. The map states only that all three survived. |
| 日本語 | 窓から落とされた三人は肥の山に落ちて助かった。 | 当時の人々は知らなかった話で、聖母が救ったとするカトリック側の主張に対して後に生まれたとみられる。三人が助かったことだけを事実として記す。 |
| 繁體中文 | 被拋出窗外的3人因落在糞堆上而生還。 | 當時的人並不知道這個說法，應是後來為回應天主教方「聖母相救」之說而出現。本圖只記載3人均生還。 |
| 简体中文 | 被抛出窗外的3人因落在粪堆上而生还。 | 当时的人并不知道这个说法，应是后来为回应天主教方“圣母相救”之说而出现。本图只记载3人均生还。 |

**15-4** [12]

| | 통설 | 채택 |
|---|---|---|
| 한국어 | 1648년 베스트팔렌 조약이 주권 국가 체제를 만들었다. | 조약문은 종교와 영토, 제국의 헌법 문제를 다루며 ‘주권 국가 체제’를 선언하지 않았다. 이 해석은 19~20세기에 굳어진 것이다. |
| English | The Peace of Westphalia in 1648 created the system of sovereign states. | The treaties dealt with religion, territory and the constitution of the Empire and did not proclaim a system of sovereign states. That reading took shape in the nineteenth and twentieth centuries. |
| 日本語 | 1648年のウェストファリア条約が主権国家体制をつくった。 | 条約の文は宗教、領土、帝国の国制を扱い、「主権国家体制」を宣言していない。この解釈は十九〜二十世紀に固まった。 |
| 繁體中文 | 1648年的西發利亞和約創立了主權國家體系。 | 條約處理的是宗教、領土與帝國憲制問題，並未宣告「主權國家體系」。這種解讀是19至20世紀才定型的。 |
| 简体中文 | 1648年的威斯特伐利亚和约创立了主权国家体系。 | 条约处理的是宗教、领土与帝国宪制问题，并未宣告“主权国家体系”。这种解读是19至20世纪才定型的。 |

### [추정] · Estimated

| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |
|---|---|---|---|
| 경로 | 보헤미아군 / Bohemian army / ボヘミア軍 / 波希米亞軍 / 波希米亚军 | 프라하 → 빈 | [1] |
| 경로 | 프리드리히 5세 / Frederick V / フリードリヒ五世 / 腓特烈五世 / 腓特烈五世 | 하이델베르크 → 프라하 | [1] |
| 경로 | 틸리의 군대 / Tilly’s army / ティリーの軍 / 蒂利的軍隊 / 蒂利的军队 | 린츠 → 백산 | [1] |
| 수치 | 로마에 닿은 필사본 / Manuscripts reaching Rome / ローマに着いた写本 / 抵達羅馬的手抄本 / 抵达罗马的手抄本 | 3,500~3,700권 | [6] [5] |
| 경로 | 하이델베르크의 책 / Books of Heidelberg / ハイデルベルクの本 / 海德堡的藏書 / 海德堡的藏书 | 뮌헨 → 코모 | [5] |
| 경로 | 하이델베르크의 책 / Books of Heidelberg / ハイデルベルクの本 / 海德堡的藏書 / 海德堡的藏书 | 코모 → 로마 | [5] |
| 연대 | 유틀란트 북부(올보르) / Northern Jutland (Aalborg) / ユラン半島北部(オールボー) / 日德蘭北部（奧爾堡） / 日德兰北部（奥尔堡） | AD 1627.10 | [1] |
| 경로 | 발렌슈타인의 군대 / Wallenstein’s army / ヴァレンシュタインの軍 / 華倫斯坦的軍隊 / 华伦斯坦的军队 | 에거(헤프) → 데사우 다리 | [1] |
| 경로 | 덴마크군 / Danish army / デンマーク軍 / 丹麥軍 / 丹麦军 | 제게베르크 → 루터 | [1] |
| 경로 | 틸리의 군대 / Tilly’s army / ティリーの軍 / 蒂利的軍隊 / 蒂利的军队 | 슈타트론 → 루터 | [1] |
| 경로 | 발렌슈타인의 군대 / Wallenstein’s army / ヴァレンシュタインの軍 / 華倫斯坦的軍隊 / 华伦斯坦的军队 | 데사우 다리 → 유틀란트 북부(올보르) | [1] |
| 경로 | 발렌슈타인의 군대 / Wallenstein’s army / ヴァレンシュタインの軍 / 華倫斯坦的軍隊 / 华伦斯坦的军队 | 유틀란트 북부(올보르) → 슈트랄준트 | [1] |
| 수치 | 우제돔에 내린 병력 / Troops landed on Usedom / ウーゼドムに上陸した兵 / 登陸烏瑟多姆的兵力 / 登陆乌瑟多姆的兵力 | 13,000~14,000명 | [10] |
| 수치 | 마그데부르크에서 죽은 사람 / Dead at Magdeburg / マクデブルクの死者 / 馬格德堡的死者 / 马格德堡的死者 | 20,000~25,000명 | [9] [1] |
| 경로 | 스웨덴 함대 / Swedish fleet / スウェーデン艦隊 / 瑞典艦隊 / 瑞典舰队 | 우제돔섬(페네뮌데) → 슈테틴 | [10] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 슈테틴 → 브라이텐펠트 | [10] |
| 경로 | 틸리의 군대 / Tilly’s army / ティリーの軍 / 蒂利的軍隊 / 蒂利的军队 | 마그데부르크 → 브라이텐펠트 | [10] |
| 연대 | 볼가스트 / Wolgast / ヴォルガスト / 沃爾加斯特 / 沃尔加斯特 | AD 1633.7 | [10] |
| 연대 | 뉘셰핑 / Nyköping / ニュヒェーピング / 尼雪平 / 尼雪平 | AD 1633.8 | [10] |
| 경로 | 발렌슈타인의 군대 / Wallenstein’s army / ヴァレンシュタインの軍 / 華倫斯坦的軍隊 / 华伦斯坦的军队 | 프라하 → 뉘른베르크 | [1] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 뉘른베르크 → 뤼첸 | [10] |
| 경로 | 구스타브 아돌프의 운구 행렬 / Gustavus Adolphus’ funeral cortège / グスタフ・アドルフの葬列 / 古斯塔夫·阿道夫的靈柩隊伍 / 古斯塔夫·阿道夫的灵柩队伍 | 뤼첸 → 볼가스트 | [10] |
| 경로 | 구스타브 아돌프의 운구 행렬 / Gustavus Adolphus’ funeral cortège / グスタフ・アドルフの葬列 / 古斯塔夫·阿道夫的靈柩隊伍 / 古斯塔夫·阿道夫的灵柩队伍 | 볼가스트 → 뉘셰핑 | [10] |
| 연대 | 밀라노 / Milan / ミラノ / 米蘭 / 米兰 | AD 1634.6 | [1] |
| 연대 | 인스브루크 / Innsbruck / インスブルック / 因斯布魯克 / 因斯布鲁克 | AD 1634.7 | [1] |
| 수치 | 알프스를 넘은 병력 / Troops crossing the Alps / アルプスを越えた兵 / 翻越阿爾卑斯山的兵力 / 翻越阿尔卑斯山的兵力 | 11,700명 | [7] |
| 수치 | 황제·스페인 연합군 / Imperial and Spanish army / 皇帝・スペイン連合軍 / 皇帝與西班牙聯軍 / 皇帝与西班牙联军 | 33,000명 | [7] |
| 수치 | 스웨덴·독일 연합군 / Swedish and German army / スウェーデン・ドイツ連合軍 / 瑞典與德意志聯軍 / 瑞典与德意志联军 | 25,700명 | [7] |
| 경로 | 추기경 왕자의 군대 / The Cardinal-Infante’s army / 枢機卿王子の軍 / 樞機主教親王的軍隊 / 枢机主教亲王的军队 | 밀라노 → 인스브루크 | [7] |
| 경로 | 추기경 왕자의 군대 / The Cardinal-Infante’s army / 枢機卿王子の軍 / 樞機主教親王的軍隊 / 枢机主教亲王的军队 | 인스브루크 → 뇌르틀링겐 | [1] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 아우크스부르크 → 뇌르틀링겐 | [1] |
| 경로 | 추기경 왕자의 군대 / The Cardinal-Infante’s army / 枢機卿王子の軍 / 樞機主教親王的軍隊 / 枢机主教亲王的军队 | 뇌르틀링겐 → 브뤼셀 | [1] [8] |
| 경로 | 스페인군 / Spanish army / スペイン軍 / 西班牙軍 / 西班牙军 | 브뤼셀 → 코르비 | [1] |
| 경로 | 스페인 함대 / Spanish fleet / スペイン艦隊 / 西班牙艦隊 / 西班牙舰队 | 아코루냐 → 다운스 정박지 | [11] |
| 경로 | 네덜란드 함대 / Dutch fleet / オランダ艦隊 / 荷蘭艦隊 / 荷兰舰队 | 헬레부츠라위스 → 다운스 정박지 | [11] |
| 경로 | 스페인군 / Spanish army / スペイン軍 / 西班牙軍 / 西班牙军 | 브뤼셀 → 로크루아 | [1] |
| 경로 | 프랑스군 / French army / フランス軍 / 法軍 / 法军 | 아미앵 → 로크루아 | [1] |
| 연대 | 스톡홀름 / Stockholm / ストックホルム / 斯德哥爾摩 / 斯德哥尔摩 | AD 1649 | [13] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 라이프치히 → 얀카우 | [1] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 얀카우 → 빈 | [1] |
| 경로 | 스웨덴군 / Swedish army / スウェーデン軍 / 瑞典軍 / 瑞典军 | 빈 → 브륀(브르노) | [1] |
| 경로 | 쾨니히스마르크의 부대 / Königsmarck’s force / ケーニヒスマルクの部隊 / 柯尼希斯馬克的部隊 / 柯尼希斯马克的部队 | 바이덴 → 프라하 | [1] |
| 경로 | 프라하에서 실려 간 책과 그림 / Books and art taken from Prague / プラハから運ばれた本と絵 / 自布拉格運走的書畫 / 自布拉格运走的书画 | 프라하 → 비스마어 | [13] |
| 경로 | 프라하에서 실려 간 책과 그림 / Books and art taken from Prague / プラハから運ばれた本と絵 / 自布拉格運走的書畫 / 自布拉格运走的书画 | 비스마어 → 달라뢰 | [13] |
| 경로 | 프라하에서 실려 간 책과 그림 / Books and art taken from Prague / プラハから運ばれた本と絵 / 自布拉格運走的書畫 / 自布拉格运走的书画 | 달라뢰 → 스톡홀름 | [13] |

### 출처 · Sources

1. P. H. Wilson, Europe’s Tragedy: A History of the Thirty Years War (2009) — 문헌
2. P. H. Wilson, The 30 Years’ War and the Second Defenestration of Prague, Gresham College (2018) <https://www.gresham.ac.uk/sites/default/files/2018-05-23_PeterWilson_ThirtyYearsWar-T.pdf> — 웹 확인
3. P. H. Wilson, Gründe und Verlauf einer europäischen Tragödie, bpb (2018) <https://www.bpb.de/shop/zeitschriften/apuz/272818/gruende-und-verlauf-einer-europaeischen-tragoedie/> — 웹 확인
4. Third Defenestration of Prague — 거름 더미 이야기는 뒤에 나왔다는 설명 <https://wikiwand.com/en/Third_Defenestration_of_Prague> — 웹 확인
5. Universitätsbibliothek Heidelberg, Bibliotheca Palatina – The Story of a World-Famous Library <https://digi.ub.uni-heidelberg.de/en/bpd/bibliotheca_palatina/geschichte.html> — 웹 확인
6. Universität Heidelberg, The Bibliotheca Palatina — 필사본 3,700권 <https://uni-heidelberg.de/presse/meldungen/2018/the-bibliotheca-palatina.html> — 웹 확인
7. Battle of Nördlingen (1634) — 양쪽 병력, 스텔비오 고개 <https://en.wikipedia.org/wiki/Battle_of_N%C3%B6rdlingen_(1634)> — 웹 확인
8. Royal Collection Trust, The Battle of Nördlingen, 1634 — 브뤼셀 도착 1634년 11월 4일 <https://rct.uk/collection/400100> — 웹 확인
9. H. Medick, Der Dreißigjährige Krieg: Zeugnisse vom Leben mit Gewalt (2018) — 마그데부르크 — 문헌
10. M. Roberts, Gustavus Adolphus: A History of Sweden 1611–1632 (1953–58) — 문헌
11. J. I. Israel, The Dutch Republic (1995) — 1639년 다운스 해전 — 문헌
12. A. Osiander, Sovereignty, International Relations, and the Westphalian Myth, International Organization 55(2) (2001) — 문헌
13. 프라하 전리품과 은자 성서(Codex Argenteus)의 이동 — 웁살라 대학교 도서관 소장 경위 — 문헌
