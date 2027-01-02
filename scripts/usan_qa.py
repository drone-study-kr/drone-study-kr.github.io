#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""우산노트 전편 자동 QA  (GitHub → Actions → Usan QA → Run workflow)

한 번 실행으로 아래를 모두 검사하고 qa_report.html · qa_summary.json 을 만든다.
  링크    모든 페이지·그림·MP3·JS·CSS·초상화의 HTTP 상태
  실행    콘솔 에러, pageerror, 가로 넘침 (390×844 · 1440×900)
  깜빡임  재생 중 2초 연속 프레임의 밝기 급락·검은 타일
          V02 는 정한 장면을 처음부터 끝까지 초당 12장으로 재고, NaN 화소를 일부러 넣어 본다
  화질    원본보다 크게 늘린 그림, W03 탈점토·모자이크 게이트(scripts/anti_clay_qa.py, 70점 미만은 심각)
  UX      재생 단추, 탐험 모드 재생 단추, 우측 상단 공용 단추, usannote.com, 내부 개발 수치 노출
  자막    5개국어 빈칸, 언어 섞임, 약어·숫자, 언어별 숫자 불일치, 타임코드 겹침
  음성    MP3 존재, 0바이트, 무음, 장면 길이 불일치, 라우드니스(-14 LUFS / -1.5 dBTP)
  해안선  이중 해안선(M06): 영토 테두리가 해안선에서 벗어난 길이와 선 높이
  연표    연도·좌표·스포·5개국어·받아쓰기(T03~T09). 규칙 자료는 scripts/qa_rules/timeline_checks.json 한 곳이며 한 줄씩 더한다

쓰는 법
  python scripts/usan_qa.py                       라이브(https://usannote.com) 전체
  python scripts/usan_qa.py --local               저장소 파일을 로컬 서버로 띄워 검사(배포 전)
  python scripts/usan_qa.py --scope maps|works    지도만 | 명작관·스페셜만
  python scripts/usan_qa.py --only roman          이름에 roman 이 들어간 편만
  python scripts/usan_qa.py --timeline            지도와 3D 영상 지도의 연표 자료만 브라우저 없이 몇 초 만에(T03~T09)
  python scripts/usan_qa.py --tier quick --local --only ww1-map     엔진 QA 5단계(quick·standard·full·master·nightly)
  python scripts/usan_qa.py --guard-verify        검사 기준이 사유 없이 바뀌지 않았는지(GUARD)
  python scripts/usan_qa.py --selftest            일부러 넣은 버그를 검사기가 모두 잡는지 확인
필요한 것: playwright(크롬), pillow, numpy, ffmpeg

새 작품은 *-map.html, museum/*.html, specials/*-3d.html 로 올리면 자동으로 목록에 들어온다.
"""
import argparse, asyncio, base64, contextlib, functools, glob, gzip, hashlib, html, http.server, io, json, math, os, re, shutil
import subprocess, sys, tempfile, threading, time, urllib.error, urllib.parse, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import play_qa as PLAY, route_qa as ROUTE, view_qa as VIEW         # S37 재생 단추 · M05 길과 화살표 · S38 여러 화면
import usan_engine_qa as EQA                                     # F01~F10 · G01~G15 · GUARD · 출고 전 V02
import anti_clay_qa as W03                                       # 탈점토·모자이크 게이트. 점토 계산은 그 파일에만 있다

VERSION = '1.0'
LIVE = 'https://usannote.com'
KST = timezone(timedelta(hours=9))
RED, YEL, GRN = 'red', 'yellow', 'green'
RANK = {RED: 0, YEL: 1, GRN: 2}
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
LANG_KO = {'ko': '한국어', 'en': '영어', 'ja': '일본어', 'zh-TW': '번체', 'zh-CN': '간체'}
VIEWS = [('mobile', 390, 844), ('desktop', 1440, 900)]
# T01: 우주·천문·지질 규모를 다루는 편. 억·조·million·10⁸ 없이 쉼표가 든 풀 숫자만 쓴다. 이런 새 편을 만들면 여기와 CLAUDE.md 2장에 이름을 더한다
COSMIC = {'stardust-3d', 'cosmic-zoom', 'impact-to-humans-3d', 'earth-time-machine-3d', 'mass-extinctions-3d'}
# 사람이 승인한 검사 예외. CLAUDE.md 8장의 예외 표와 함께 고친다: (번호, 파일, 걸리는 글, 이유)
EXEMPT = [
    ('E01', 'history-map', '李勣', '당나라 장수 이적의 이름. 규범자 𪟝 은 구형 기기에서 빈 네모로 보일 수 있어 그대로 둔다'),
    ('E02', 'cosmic-zoom', '384×192', '달 표면 그림. 화면에서 수십 픽셀 이하라 큰 그림으로 바꿔도 차이가 없다'),
]
NO_PLAY = {'museum/world-architecture-3d.html'}     # 재생이 없는 전시형 작품(설계상)
SPEC_WORK = 'museum/100-inventions-3d.html'          # --spec 이 S11 를 재는 대표 작품. 전편은 전체 검사가 본다
CATS = ['링크', '실행', '넘침', '깜빡임', '화질', 'UX', '규격', '자막', '음성', '연표', '엔진']

# 기준값은 여기서만 바꾼다
LUFS, LUFS_TOL, TP_MAX, TP_TOL = -14.0, 1.0, -1.5, 0.1   # TP_TOL: 재는 도구의 반올림 오차
SILENCE_DB, SILENCE_SEC = -50, 1.5
FILM_TOL = 1.5            # 통합본 영상 길이와 MP3 길이의 허용 차이(초)
RATE_TOL = 0.60           # 같은 편 안에서 글자 수 대비 낭독 길이가 이만큼 벗어나면 장면이 뒤바뀐 의심
LOAD_LIMIT = 180          # 로딩 화면이 이 시간 안에 끝나야 한다(초). GPU 없는 GitHub 서버는 PC 화면 3D 가 75초를 넘기도 한다
DROP, RECOVER = 0.60, 0.85
EXPLORER = 'https://usannote.com'
# V02: 처음부터 끝까지 이어서 재는 장면(1부터). 3D 연출이 있는 장면을 고치거나 새로 만들면 여기에 더한다
BLACKOUT = {'exploration-map': [7]}
BLACK_VIEWS = [(390, 844), (844, 390)]
BLACK_FPS = 12


# ────────────────────────────── 확정 규격 ──────────────────────────────
# CLAUDE.md 8장의 표와 한 쌍이다. 새 규격은 두 곳에 같은 번호로 함께 넣는다. 한쪽만 있으면 --check-sync(자가 점검에 포함)가 실패한다.
# 번호: (무엇을, 결과 제목을 알아보는 식). 리포트 제목 앞에 [번호]가 붙는다
# 새 지도 화면(assets/shell/usn-zen.js, S40)을 쓰는 지도. 옛 막대 · ⚙ 자리를 재는 S01 · S08 · S09 · S10 · S11 · S14(⚙ 색) · S18 대신 S40 를 잰다. 한 편씩 사람의 승인을 받아 더한다
ZEN = ('exploration-map.html', 'roman-empire-map.html')
SPEC = {
    'H01': ('홈·로딩 화면에 한글 우산노트 워드마크 0건', r'^H01'),
    'H02': ('과학·우주와 3D 명작관 목록의 작품 중복 0건', r'^H02'),
    'H03': ('목록에 적힌 편수 = 실제 카드 수', r'^H03'),
    'H04': ('우산은 하나: 구형(노란 채움·테두리 상자) 0건, 서명은 오른쪽 아래 fixed 고정(자막이 바뀌어도 0px)·투명·0·1 비, 펼치기 1회', r'^H04'),
    'H05': ('홈 헤더 언어 칸의 ▾ 0건', r'^H05'),
    'H06': ('홈 목록 카드의 공유 버튼 0건', r'^H06'),
    'H07': ('멍 때리기 시계 단추 4개 360×780 잘림 0px', r'^H07'),
    'H08': ('🔒 로딩 화면 영구 잠금: assets/usannote-loader.js v3.6 파일 전체와 홈 첫 화면(index.html 의 usanSplash)이 승인본 그대로, 우산 바깥 둥근 띠 0개', r'^H08'),
    'H09': ('홈 통합 연표: 공개 작품 전부(scripts/build_home_timeline.py), 막대·범위 목록 색 = theme-map.json 6색, 범위는 줄 오른쪽 끝의 단추 하나와 아래로 열리는 세로 목록, 이름 잘림 0, 눈금은 BC/AD, 5개국어', r'^H09'),
    'H10': ('홈 모서리: 카드 12px, 버튼·입력 8px, 칩·배지 999px, 원형 아이콘 50%. 7~18px 예외 0', r'^H10'),
    'H11': ('로딩 화면 전편: 쪽의 스타일이 번지지 않음(0·1 에 테두리 0, 눈알·얼룩 0), 움직이는 것은 svg 가 아니라 그것을 담은 상자', r'^H11'),
    'C01': ('작품 색 = 인트로·아웃트로 색: theme-map.json, 홈 카드, 404, 작품 화면, usannote_ 영상 파일 이름', r'^C01'),
    'M01': ('지도와 3D 영상 지도: 육지 위의 배 0척', r'^M01'),
    'M02': ('지도와 3D 영상 지도: 바다 위의 병사 0명', r'^M02'),
    'M03': ('유적은 실제 위치에 작게(건물 12px·배 84px 안)', r'^M03'),
    'M04': ('유적은 화면에 들어온 뒤 2초 안에 완공', r'^M04'),
    'M05': ('이어지는 이동 경로는 한 점에서 만나고, 그린 선이 끊기거나 묻히지 않으며, 화살촉은 나아가는 쪽을 향함(scripts/route_qa.py)', r'^M05'),
    'M06': ('지도의 해안선은 한 줄: 영토 도형이 해안선(geo.land)과 같고, 해안선·국경·영토 면의 높이가 같음(scripts/align_coast.py)', r'^M06'),
    'S01': ('위쪽 조작: 접힌 ⚙(바로 왼쪽에 🔍) → 홈 가로 한 줄 · 지도(칸 6개, 위쪽 캡슐에 화면 전환 단추 없음 · 서명 옆 [전체화면][화면 회전])와 명작관·스페셜(4×2 칸)은 보조 옵션 줄이 있는 패널', r'^우측 상단|^S01'),
    'S02': ('usannote.com 서명 보임', r'usannote\.com 워터마크'),
    'S03': ('네이티브 select 0개', r'^S03'),
    'S04': ('브라우저 기계음(speechSynthesis) 0회', r'^S04'),
    'S05': ('재생 단추 있음(지도는 탐험 모드도)', r'재생 단추|재생이 없는'),
    'S06': ('가로 넘침 0', r'가로 (?:넘침|스크롤)'),
    'S07': ('내부 개발 수치 노출 0', r'내부 개발 수치'),
    'S08': ('범례 또는 설명 창·화면 잠금·3D 지구본 회전·배율은 ⚙ 패널 안에만 있고(지도의 전체화면·화면 회전은 서명 왼쪽 단추) 화면 위에 따로 떠 있지 않음', r'^S08'),
    'S09': ('지도 9편 하단 재생 바: 세 화면 × 영상·탐험·학습 × 접기 3단계에서 ▶ 가 보이고(28px 이상, 화면 안) 모양이 같음', r'^S09'),
    'S10': ('지도 9편 상단 바 1열 고정: 상단 접기 단추·⚙ 패널의 상단 바 줄 없음, 예전 저장값이 남아도 접히지 않음(세 화면 × 영상·탐험·학습)', r'^S10'),
    'S11': ('명작관·스페셜 상단 압축: 제목 + 🔍 + 네모 ⚙ 28~32px(누르는 자리 44px), 필터는 바로 아래, 누르면 패널로 커지고 3.5초 뒤 접힘. 전편 ⚙: 접혀도 펼쳐도 오른쪽 위 같은 자리(0px), 한 번 = 펼침 → 설정, 두 번 = 접기, 열면 반시계 90도 · 접으면 시계 방향, 동작 줄이기는 즉시', r'^S11'),
    'S12': ('usannote.com 서명: 우산 안쪽 = 작품 색(theme-map.json) 60%. 공용 셸의 편은 모두, 따로 그리는 편은 SIGN_FILL', r'^S12'),
    'S13': ('대항해시대 3D(discovery-3d.html) 오른쪽 위: 🔍 + 네모 ⚙ + 한 번에 켜고 끄는 그래픽 버전 단추(표준 / 울트라 · 풀 연출)', r'^S13'),
    'S14': ('전편 ⚙ 와 펼친 상자 · 설정 창의 색 = theme-map.json 의 장르 색(바탕 band, 테두리·선택 color), 홈은 탭을 바꾸는 즉시, 전체 탭은 딥 네이비, 글자 명암비 4.5:1 이상', r'^S14'),
    'S15': ('지도 9편: 장면·자막·범례가 바뀌어도 지도 상자·범례 띠·연표 창·설명 창·재생 바의 자리와 크기가 그대로(출렁임 0px)', r'^S15'),
    'S16': ('지도·3D 화면의 아래 모서리 라운드 = 위 모서리(overflow: hidden 포함)', r'^S16'),
    'S17': ('지도 9편 장면 설명의 크기 조절 − ↺ + 는 머리줄 맨 왼쪽, 누르는 자리 36×44px 이상', r'^S17'),
    'S18': ('⚙ 는 3D 화면의 위와 오른쪽에서 12px(폰의 세로·가로 같음). 펼쳐도 같은 자리·모양, 한 번 눌러 펼침, 두 번 눌러 접힘', r'^S18'),
    'S19': ('usannote.com 서명: 화면 고정, 테두리·바탕 없음, 우산은 안쪽 작품 색 60%·연회색(#D3D7DE) 선 55%·바늘 없음, 한 번 펴지고 0·1 비, 글씨 연회색 45~55%(S25)·굵기 700, 경계 자료 출처와 겹침 0', r'^S19'),
    'S20': ('지도 명언은 머리글 바로 아래 얇은 배너: 지도 가운데 60% 를 0% 가림, 버튼은 별표와 OFF', r'^S20'),
    'S21': ('지도 장면 전환은 0.3~0.5초 크로스페이드 한 번: 단계 되돌아감·보이는 카메라 튐·재마운트 0', r'^S21'),
    'S22': ('장면 안내 글("모식 재현")은 3D 화면 왼쪽 위: 네 화면 × 5개국어에서 화면 세로 25% 안, ⚙·머리글·지점 단추와 겹침 0, 문구와 모양은 assets/shell/usn-note.js 한 곳', r'^S22'),
    'S23': ('뒤로 가기 = 맨 위 창 하나만 닫기(assets/shell/usn-back.js): 같은 주소 유지, ×·바깥·Esc 로 닫으면 쌓은 칸 정리, 창이 없으면 한 번에 앞 페이지', r'^S23'),
    'S24': ('전편 🔍 바로열기: ⚙ 바로 왼쪽 같은 크기·같은 높이, 누르는 자리 44px. 누르거나 / 를 치면 열리고, 뒤로 가기는 창만 닫으며, 찾기 0.1초 안, 결과는 ?scene= 주소, 머리줄은 장르 색 60%', r'^S24'),
    'S25': ('usannote.com 서명 색: 글씨 연회색 #D3D7DE 50%(45~55%), 우산 선 55%. 3D 영상 9편은 그림 안에서도 한 번 펴지는 우산과 0·1 비(assets/usannote-watermark.js)', r'^S25'),
    'S26': ('홈 ⚙ 메뉴: 평소에는 ⚙ 한 칸, 한 번 누르면 머리글 안쪽에 가로 한 줄 [단어장 · 멍 때리기 · 언어 · ⚙ · ×] 로 펼쳐짐. 머리글 밖 0px · 겹침 0px · 칸마다 40px 이상. × 한 번 · 바깥 · 뒤로 가기로 닫히고 ⚙ 는 시계 방향으로 제자리에', r'^S26'),
    'S27': ('추천 영화는 팝업에서 바로 재생되는 것만 싣는다: 영상 ID 와 채널 이름 없는 영화 0편, YouTube 검색 결과로 나가는 링크 0건(assets/films/usn-films.js)', r'^S27'),
    'S28': ('왼쪽 아래 구형 워터마크·옛 우산·글자 표시 0건: 전 쪽 × 세 화면, 퀴즈·단어장 출력물, PDF, 공유 그림. 서명은 오른쪽 아래 하나', r'^S28'),
    'S29': ('AI로 더 묻기: 공개한 모든 작품과 홈이 assets/usannote-ask.js 를 부르고 AI 4종 주소가 맞음(scripts/test_ask.js)', r'^S29'),
    'S30': ('지도 3D 지구본 회전: ⚙ 패널의 스위치(켜면 3D 지구본 회전 = 기본값, 끄면 화면 고정), 끈 동안만 반투명 미니 조이스틱과 − + · ↺ 기본 구도, 장면이 바뀌어도 구도 변화 0px, ⚙·🔍·서명·자막·안내 글과 겹침 0(세 화면 × 5개국어)', r'^S30'),
    'S31': ('지도 사진 저장·녹화: ⚙ 패널의 단추, 저장본에 조작 단추 0개, 공용 서명(UsanWatermark, 작품 색 60% 우산 + 연회색 50%)이 언제나 들어감', r'^S31'),
    'S32': ('누를 때 번쩍임 0: 모든 쪽에서 브라우저의 누름 강조색이 꺼져 있고(-webkit-tap-highlight-color: transparent), 누르는 동안 바탕·테두리 빛을 칠하는 :active 규칙 0건', r'^S32'),
    'S33': ('🔒 자막·명언·설명 창 커스텀(assets/shell/usn-caption.js): 0.4초 꾹 눌러 옮기기, − ↺ + 크기, ↺ 한 번 원복, 저장, 단추는 조작 막대와 함께, 기본 자리는 안전 영역', r'^S33'),
    'S34': ('🔒 유물 팝업(assets/heritage/usn-heritage.js): 이름을 누르면 설명과 자체 도해, 팝업 안 글씨 크기 − ↺ +, 뒤로 가기는 팝업만 닫음, 자료 = 원본', r'^S34'),
    'S35': ('자막 이동·크기·팝업을 조작하는 동안 pause() 0회, 재생 시각이 계속 흐름', r'^S35'),
    'S36': ('다음 추천작 카드(assets/shell/usn-next.js): 장르 색, 같은 크기의 닫기, 저절로 넘어가지 않음, 7일 숨김과 설정에서 다시 켜기', r'^S36'),
    'S37': ('지도 전편 ▶/⏸: 재생 → 1초 → 일시정지 → 재생을 두 번 이어서 눌러도 진행과 자막이 되감기거나 왕복하지 않고, 아이콘 = 실제 재생 상태, 자막이 좌우 밖으로 잘리지 않음(scripts/play_qa.py)', r'^S37'),
    'S38': ('여러 화면(태블릿 768×1024·1024×768, 폴드 690×840, 노트북 1280×720, 와이드 1920×1080·2560×1440): 가로 넘침·자막과 단추 겹침·검은 여백·3D 시야 왜곡 0(scripts/view_qa.py)', r'^S38'),
    'S39': ('지도 FPV: ▶ 직후 [FPV ON/OFF] 단추(data-usn-fpv)가 1초 안에 나타나 3~5초 뒤 페이드아웃. 시간은 assets/hud-config.json 의 fpvHintMs', r'^S39'),
    'S40': ('새 지도 화면(assets/shell/usn-zen.js, 대항해시대 · 로마 제국 지도): 늘 보이는 단추 7개(탐색은 8개) · 48px, 지도는 화면 전체, 재생 중 3초 뒤 연도 · 사건명 · 자막만, UI 점유율 기본 15% · 감상 6% 이하, 학습 · 연표 · 더보기는 한 번에 하나인 바텀시트, 골드는 현재 연도와 고른 상태만', r'^S40'),
    'S41': ('장르 색 통일: 재생 바(메인 색 제외 네 색 · 지나간 구간 75~85% · 남은 구간 22% · 손잡이 = ▶ 샴페인 골드)와 미리보기 창 · 이름표 팝업 · 위쪽 막대 = theme-map.json(assets/shell/usn-tone.js)', r'^S41'),
    'V02': ('연속 프레임: 재생 중 검은 프레임·휘도 급변 0건, 점만 한 물체 0개, NaN 화소가 번지지 않음. 대상은 BLACKOUT. 영상 파일은 출고 전 60fps 모든 프레임(scripts/usan_engine_qa.py --tier master)', r'^V02'),
    'P01': ('설치와 오프라인: manifest.json 필수 값·아이콘 실제 크기, sw.js 문법·오프라인 화면·소리와 영상 제외', r'^P01'),
    'P02': ('사이트맵 주소 = 공개 페이지(scripts/build_sitemap.py)', r'^P02'),
    'P03': ('깨진 내부 링크·없는 파일 참조·JSON 문법 오류 0건(scripts/check_assets.py)', r'^P03'),
    'P04': ('통합 검색 자료 = 원본(scripts/build_search.py)', r'^P04'),
    'T01': ('우주·천문·지질 규모는 풀 숫자, 그 밖은 자연스러운 표기(K·M·B 축약 금지)', r'^숫자 줄임|^천 단위'),
    'T02': ('5개국어 빈칸·언어 섞임(번체·간체 포함) 0', r'^빈칸|^언어 섞임'),
    'T03': ('연표 카드에 그 해보다 뒤의 연도·결과를 미리 적지 않음', r'^T03'),
    'T04': ('지도·영상 원본 자료의 5개국어 빈칸·번체와 간체 섞임·영문 숫자 축약 0건, 확정 금지어 0건', r'^T04'),
    'T05': ('받아쓰기가 있는 편: 자막과 녹음의 길이·문장 수·날짜와 인원이 같음', r'^T05'),
    'T06': ('연도: 기원전·서기 표기 누락과 뒤바뀜, 시작 > 종료, 같은 사건의 다른 연도 0건', r'^T06'),
    'T08': ('한국어 조사: 받침에 맞는 을/를·과/와·으로/로, 수와 단위 뒤의 조사', r'^한국어 조사|^T08'),
    'T09': ('여러 편의 사건을 모은 연표(지구 타임머신의 압축 자료): 같은 사건·지명의 좌표가 같고, 수도 함락과 나라 멸망을 구분', r'^T09'),
    'T07': ('좌표: 경도 ±180·위도 ±90, 경도와 위도 뒤바뀜, 바다와 육지가 어긋난 핀 0건', r'^T07'),
    'A01': ('해설 MP3 -14 LUFS · -1.5 dBTP, 무음·0바이트 없음', r'^MP3 \d+개 정상|^음성 확인 필요|^0바이트'),
    'A02': ('낭독 MP3 48 kHz 모노 128 kbps · 타임코드 오차 0.1초 · 훅과 엔딩 잘림 0 · audioOffset 일치', r'^A02'),
    'A03': ('지도 해설 자막이 실제 말과 0.5초 넘게 어긋나지 않음', r'^A03'),
    'A04': ('지도 자막·명언과 3D 영상은 audio.currentTime 하나만 따르고, 명언은 말이 시작한 뒤 0.2초 안에 뜸(1.25배속)', r'^A04'),
    'A05': ('대항해시대 3D의 자막과 사건이 녹음이 말하는 시각에 뜸(0.5초 미만), 시각표와 녹음의 md5 일치', r'^A05'),
    'A06': ('첫 로드 → ▶ 1탭에 바로 소리(자동재생 제한을 켠 브라우저), 스피커 그림 = 실제 소리, 장면을 넘겨도 무음 재생 없음', r'^A06'),
    'W03': ('탈점토 점수 70점 이상, 하한선은 대항해시대 지도(scripts/anti_clay_qa.py)', r'^W03'),
    # 엔진 QA: 검사 코드와 기준값은 scripts/usan_engine_qa.py 에 있다(--tier). G 는 작품이 내보낸 3D 훅 자료가 있을 때만 판정한다
    'F01': ('FPS: PC 60·모바일 30의 95% 이상(scripts/usan_engine_qa.py)', r'^F01'),
    'F02': ('100ms 이상 멈칫: 30초에 경고 2·차단 6(scripts/usan_engine_qa.py)', r'^F02'),
    'F03': ('장면을 반복해 드나들어도(기본 5회, 최대 10회) 메모리와 GPU 자원이 쌓이지 않음(scripts/usan_engine_qa.py)', r'^F03'),
    'F04': ('WebGL 을 일부러 끊어도 예외 없이 되살아나 장면을 다시 그림(scripts/usan_engine_qa.py)', r'^F04'),
    'F05': ('최초 로딩: PC 8초·모바일 12초(scripts/usan_engine_qa.py)', r'^F05'),
    'F06': ('보이지 않는 동안 그리는 장 2장 이하(scripts/usan_engine_qa.py)', r'^F06'),
    'F07': ('GPU 부하: 그리기 호출·삼각형·텍스처 수(scripts/usan_engine_qa.py)', r'^F07'),
    'F08': ('30분 이어 재생해도 오류 0(scripts/usan_engine_qa.py)', r'^F08'),
    'F09': ('모든 장면을 돌고 돌아와도 버퍼·텍스처·프로그램이 늘지 않음(scripts/usan_engine_qa.py)', r'^F09'),
    'F10': ('pageerror·unhandledrejection 0(scripts/usan_engine_qa.py)', r'^F10'),
    'G01': ('3D 물리: 지면 접촉(공중에 뜸)(scripts/usan_engine_qa.py)', r'^G01'),
    'G02': ('3D 물리: 지형 관통(scripts/usan_engine_qa.py)', r'^G02'),
    'G03': ('3D 물리: 객체 겹침(scripts/usan_engine_qa.py)', r'^G03'),
    'G04': ('3D 물리: 이동 방향과 차체 방향(scripts/usan_engine_qa.py)', r'^G04'),
    'G05': ('3D 물리: 이동 속도와 발걸음(scripts/usan_engine_qa.py)', r'^G05'),
    'G06': ('3D 물리: 그림자 누락·방향(scripts/usan_engine_qa.py)', r'^G06'),
    'G07': ('3D 물리: 검은색·분홍색·미로딩 재질(scripts/usan_engine_qa.py)', r'^G07'),
    'G08': ('3D 물리: Z-fighting 깜빡임(scripts/usan_engine_qa.py)', r'^G08'),
    'G09': ('3D 물리: 카메라가 고체 안으로 들어감(scripts/usan_engine_qa.py)', r'^G09'),
    'G10': ('3D 물리: LOD 전환의 갑작스러운 크기 변화(scripts/usan_engine_qa.py)', r'^G10'),
    'G11': ('3D 물리: 파티클 수명(scripts/usan_engine_qa.py)', r'^G11'),
    'G12': ('3D 물리: 배의 부유와 항적 방향(scripts/usan_engine_qa.py)', r'^G12'),
    'G13': ('3D 물리: 이동 경로 끊김(scripts/usan_engine_qa.py)', r'^G13'),
    'G14': ('3D 물리: NaN·Infinity·비정상 좌표와 회전(scripts/usan_engine_qa.py)', r'^G14'),
    'G15': ('3D 물리: 병사 동작의 지나친 동기화(scripts/usan_engine_qa.py)', r'^G15'),
}


def spec_id(r):
    m = re.match(r'([A-Z]\d\d) ', r['title'])
    if m:
        return m.group(1)
    cat = {'S': ('UX', '넘침'), 'T': ('자막',), 'A': ('음성',)}
    return next((k for k, (_, rx) in SPEC.items() if k[0] in cat and r['cat'] in cat[k[0]] and re.search(rx, r['title'])), '')


def check_sync(root):
    """CLAUDE.md 8장 표의 번호와 SPEC 의 번호가 같은지"""
    t = open(os.path.join(root, 'CLAUDE.md'), encoding='utf-8').read()
    doc = set(re.findall(r'^\| ([A-Z]\d\d) \|', t, flags=re.M))
    have = set(SPEC) | {e[0] for e in EXEMPT}
    return sorted(have - doc), sorted(doc - have)


def engine_static(R, root):
    """GUARD(기준을 사유 없이 지우거나 느슨하게 바꾸지 못하게)와 검사기 문법. 브라우저 없이 바로 끝난다"""
    sev = {EQA.BLOCK: RED, EQA.REVIEW: YEL, EQA.WARN: YEL, EQA.PASS: GRN}
    for g in (EQA.verify_lock(root), EQA.check_syntax(root)):
        if g['verdict'] in sev:                                   # 재지 못한 것(SKIP)은 통과로 적지 않는다
            t = g['title'] if g['title'].startswith('GUARD') else 'SYNTAX ' + g['title']
            R.add('엔진', sev[g['verdict']], '사이트 전체', t, g.get('detail', ''), g.get('items'))


# ────────────────────────────── 결과 모음 ──────────────────────────────
class Report:
    def __init__(self):
        self.rows, self.img, self.sheet = [], {}, []

    def add(self, cat, sev, page, title, detail='', items=None, shot=None):
        items = [str(x) for x in (items or [])]
        self.rows.append(dict(cat=cat, sev=sev, page=page, title=title, detail=str(detail),
                              items=items[:40], more=max(0, len(items) - 40), shot=shot))

    def image(self, im, width=None, q=58):
        if width and im.width > width:
            im = im.resize((width, round(im.height * width / im.width)))
        b = io.BytesIO()
        im.convert('RGB').save(b, 'JPEG', quality=q, optimize=True)
        k = 'i' + hashlib.md5(b.getvalue()).hexdigest()[:10]
        self.img[k] = b.getvalue()
        return k


# ────────────────────────────── 대상 페이지 ──────────────────────────────
def title_of(path):
    try:
        s = open(path, encoding='utf-8').read(20000)
    except OSError:
        return os.path.basename(path)
    m = re.search(r'<title>([^<]+)</title>', s)
    t = html.unescape(m.group(1)) if m else os.path.basename(path)
    return re.split(r'\s+[—|·-]\s+', t)[0].strip()[:40]


def is_zen(root, rel):
    return rel in ZEN and 'shell/usn-zen.js' in open(os.path.join(root, rel), encoding='utf-8', errors='replace').read()


def discover(root, scope, only):
    out = []
    def put(kind, rel):
        out.append(dict(kind=kind, path=rel, url='' if rel == 'index.html' else rel,
                        name='메인' if rel == 'index.html' else title_of(os.path.join(root, rel)), zen=kind == 'map' and is_zen(root, rel)))
    if scope == 'all':
        put('main', 'index.html')
    if scope in ('all', 'maps'):
        for f in sorted(glob.glob(os.path.join(root, '*-map.html'))):
            put('map', os.path.relpath(f, root))
    if scope in ('all', 'works'):
        for f in sorted(glob.glob(os.path.join(root, 'museum', '*.html'))):
            put('museum', os.path.relpath(f, root))
        for f in sorted(glob.glob(os.path.join(root, 'specials', '*-3d.html'))):
            put('special', os.path.relpath(f, root))
    return [p for p in out if not only or only in p['path']]


# ────────────────────────────── HTTP ──────────────────────────────
def http_get(url, method='GET', tries=3):
    err = 0
    for k in range(tries):
        try:
            rq = urllib.request.Request(url, method=method, headers={
                'User-Agent': 'UsanQA/' + VERSION, 'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=40) as r:
                body = r.read() if method == 'GET' else b''
                n = r.headers.get('content-length')
                return r.status, body, int(n) if n and n.isdigit() else (len(body) if body else None)
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                return e.code, b'', None
            err = e.code
        except Exception as e:                                   # 시간 초과·연결 끊김
            err = 'ERR ' + type(e).__name__
        time.sleep(1.5 * (k + 1))
    return err, b'', None


ASSET = r'(?:html|js|mjs|css|json|png|jpe?g|webp|avif|gif|svg|ico|mp3|m4a|ogg|wav|mp4|webm|woff2?|ttf|otf|pdf|xml|webmanifest|srt|vtt|glb|gltf|bin|wasm|hdr|ktx2)'


def refs_in_html(s):
    """HTML 태그가 가리키는 주소. <script> 안의 글은 따로 다룬다."""
    out = []
    bare = re.sub(r'(<script\b[^>]*>).*?</script>', r'\1</script>', s, flags=re.S | re.I)
    bare = re.sub(r'<!--.*?-->', '', bare, flags=re.S)
    styles = re.findall(r'<style\b[^>]*>(.*?)</style>', bare, flags=re.S | re.I)
    bare = re.sub(r'<style\b[^>]*>.*?</style>', '', bare, flags=re.S | re.I)
    for tag in re.findall(r'<[a-zA-Z][^>]*>', bare):
        for m in re.finditer(r'\b(?:href|src|poster|data-src|data-poster|data-href)\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', tag):
            v = m.group(1) or m.group(2) or ''
            if m.group(0).startswith('data-') and not re.search(r'[./]', v):     # data-src="refs" 같은 이름표
                continue
            out.append(v)
        for m in re.finditer(r'\bsrcset\s*=\s*"([^"]*)"', tag):
            out += [x.strip().split(' ')[0] for x in m.group(1).split(',') if not x.strip().startswith('data:')]
        m = re.search(r'(?:property|name)="(?:og:image|twitter:image|og:video)"[^>]*content="([^"]+)"', tag)
        if m:
            out.append(m.group(1))
        out += css_urls(tag)
    for st in styles:
        out += css_urls(st)
    return [html.unescape(x).strip() for x in out]


def css_urls(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    return [m.group(2) for m in re.finditer(r'url\(\s*(["\']?)([^"\')]{1,400})\1\s*\)', s) if not m.group(2).startswith(('data:', '#', '%23'))]


def refs_in_code(s):
    """JS·JSON 문자열 속 파일 주소. 뒤에 글자를 이어 붙이는 조각은 뺀다."""
    out = set()
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    for m in re.finditer(r'(["\'`])((?:https://usannote\.com/|\.{0,2}/)?[\w][\w\-./]*/[\w\-.]+\.' + ASSET + r')(?:\?[\w=.\-]*)?\1', s):
        tail = s[max(0, m.start() - 12):m.start()].rstrip()
        if not tail.endswith('+') and '...' not in m.group(2) and not re.search(r'[가-힣]', m.group(2)):
            out.add(m.group(2))
    return out


def check_links(R, base, root, pages, scope, local):
    origin = base.rstrip('/')
    host = urllib.parse.urlparse(origin).netloc
    ok_hosts = {host, 'usannote.com', 'www.usannote.com'}
    seen, src, bad = {}, defaultdict(set), []

    def norm(u, page):
        if not u or u.startswith(('#', 'data:', 'javascript:', 'mailto:', 'tel:', 'blob:', 'about:')) or '${' in u or '{{' in u:
            return None
        a = urllib.parse.urlparse(urllib.parse.urljoin(origin + '/' + page, u))
        if a.scheme not in ('http', 'https') or a.netloc not in ok_hosts:
            return None
        if local and a.path.startswith('/usanspec'):             # 다른 저장소라 로컬에는 없다
            return None
        return urllib.parse.quote(urllib.parse.unquote(a.path.lstrip('/')), safe="/~!$&'()*+,;=:@")

    start = [p['url'] for p in pages]
    if scope == 'all':
        for sm in glob.glob(os.path.join(root, 'sitemap*.xml')) + glob.glob(os.path.join(root, 'blog', '*.xml')):
            rel = os.path.relpath(sm, root)
            start.append(rel)
            for loc in re.findall(r'<loc>\s*([^<\s]+)', open(sm, encoding='utf-8').read()):
                v = norm(loc, '')
                if v is not None:
                    src[v].add(rel); start.append(v)
        start += ['404.html', 'robots.txt', 'sw.js', 'manifest.json', 'manifest.webmanifest']
    todo = list(dict.fromkeys(start))
    code = defaultdict(set)

    def visit(u):
        parse = u == '' or u.endswith(('/', '.html', '.css', '.js', '.json', '.webmanifest'))
        st, body, n = http_get(origin + '/' + u, 'GET' if parse else 'HEAD')
        return u, st, body, n

    with ThreadPoolExecutor(12) as ex:
        while todo:
            nxt = []
            for u, st, body, n in ex.map(visit, todo):
                seen[u] = (st, n)
                if st != 200:
                    bad.append(u); continue
                if not body or u.startswith('usanspec/'):
                    continue
                s = body.decode('utf-8', 'replace')
                found = []
                if u == '' or u.endswith(('/', '.html')):
                    if scope != 'all' and u not in start:
                        continue
                    found = refs_in_html(s)
                    for c in refs_in_code('\n'.join(re.findall(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, flags=re.S | re.I))):
                        code[c].add(u)
                elif u.endswith('.css'):
                    found = css_urls(s)
                elif u.endswith('.webmanifest') or u == 'manifest.json':
                    found = re.findall(r'"src"\s*:\s*"([^"]+)"', s)
                else:
                    for c in refs_in_code(s):
                        code[c].add(u)
                for f in found:
                    v = norm(f, u)
                    if v is None:
                        continue
                    src[v].add(u or 'index.html')
                    if v not in seen and v not in nxt and v not in todo:
                        nxt.append(v)
            todo = list(dict.fromkeys(nxt))

        # 코드 안에 글자로만 적힌 주소: 페이지·루트·파일 기준 중 하나라도 열리면 정상
        def probe(c):
            cand = []
            for b in list(code[c])[:4]:
                for d in (b, '', 'museum/x', 'specials/x', 'assets/x'):
                    v = norm(c, d)
                    if v is not None and v not in cand:
                        cand.append(v)
            for v in cand:
                st = seen.get(v, (None,))[0] or http_get(origin + '/' + v, 'HEAD', 2)[0]
                seen.setdefault(v, (st, None))
                if st == 200:
                    return None
            return c if cand else None
        soft = [c for c in ex.map(probe, sorted(code)) if c]

        # 저장소에 있는 파일이 라이브에도 같은 크기로 올라가 있는지(배포 지연·누락)
        stale = []
        if not local:
            files = subprocess.run(['git', 'ls-files', '-z'], cwd=root, capture_output=True, text=True).stdout.split('\0')
            files = [f for f in files if f and not f.startswith(('.', '_', 'scripts/')) and '/_backup/' not in f and f != 'CNAME' and not f.endswith('.md')
                     and (scope == 'all' or f in {p['path'] for p in pages} or f.startswith(('assets/', 'audio/')))]
            def same(f):
                st, _, n = http_get(origin + '/' + urllib.parse.quote(f), 'HEAD', 2)
                z = os.path.getsize(os.path.join(root, f))
                return None if st == 200 and (n is None or n == z) else '%s: %s, 라이브 %s B / 저장소 %d B' % (f, st, n, z)
            stale = [x for x in ex.map(same, files) if x]

    n_ok = sum(1 for v in seen.values() if v[0] == 200)
    by = defaultdict(list)
    for u in bad:
        st = seen[u][0]
        by['5xx' if isinstance(st, int) and st >= 500 else '연결 실패' if isinstance(st, str) else str(st)].append(
            '%s  %s  ← %s' % (st, u or '/', ', '.join(sorted(src[u])[:3]) or '사이트맵·목록'))
    for k, v in sorted(by.items()):
        R.add('링크', RED, '사이트 전체', 'HTTP %s %d개' % (k, len(v)), '페이지가 실제로 가리키는 주소가 열리지 않습니다.', sorted(v))
    if not bad:
        R.add('링크', GRN, '사이트 전체', '주소 %d개 모두 HTTP 200' % n_ok, '페이지·그림·MP3·JS·CSS·사이트맵')
    if soft:
        R.add('링크', YEL, '사이트 전체', '코드 안에 적힌 주소 %d개를 찾지 못함' % len(soft),
              '실제로 쓰이는 주소인지 확인이 필요합니다(옛 코드일 수 있음).', ['%s  ← %s' % (c, ', '.join(sorted(x or 'index.html' for x in code[c])[:2])) for c in soft])
    if stale:
        R.add('링크', YEL, '사이트 전체', '라이브와 저장소가 다른 파일 %d개' % len(stale), '방금 푸시했다면 배포가 끝난 뒤 다시 실행하세요.', stale)
    elif not local:
        R.add('링크', GRN, '사이트 전체', '라이브 파일 = 저장소 파일', '크기까지 일치')
    return dict(checked=len(seen), ok=n_ok, bad=len(bad), code_missing=len(soft), stale=len(stale))


# ────────────────────────────── 브라우저 ──────────────────────────────
GL_HOOK = r"""
(() => {
  // GPU 없는 서버에서 3D 한 장이 몇 초씩 걸리면 화면을 찍을 틈이 없다. __qaHold 동안 다음 프레임을 미뤄 둔다
  const raf = window.requestAnimationFrame.bind(window), held = [];
  window.requestAnimationFrame = f => window.__qaHold ? (held.push(f), -held.length) : raf(f);
  window.__qaGo = () => { window.__qaHold = false; held.splice(0).forEach(f => raf(f)); };
  const S = window.__usanQA = { pr: {}, tex: [], id: 0, speak: 0, loader: null };
  try { const sp = speechSynthesis.speak.bind(speechSynthesis); SpeechSynthesis.prototype.speak = function (u) { S.speak++; return sp(u); }; } catch (e) {}
  new MutationObserver((_, o) => { const l = document.getElementById('usLoader'); if (l) { S.loader = l.textContent; o.disconnect(); } }).observe(document, { childList: true, subtree: true });
  const meta = new WeakMap(), pinfo = new WeakMap(), tinfo = new WeakMap();
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const P = C.prototype, own = k => typeof P[k] === 'function';
    const wrap = (k, f) => { if (!own(k)) return; const o = P[k]; P[k] = function (...a) { try { f.call(this, a); } catch (e) {} return o.apply(this, a); }; };
    wrap('shaderSource', a => { meta.set(a[0], a[1]); });
    wrap('attachShader', a => {
      const s = meta.get(a[1]) || '', p = pinfo.get(a[0]) || { type: 'raw', f: {}, s: { lit: false, spec: false, drv: false, noise: false, tex: 0, patch: false } };
      const m = /#define SHADER_TYPE (\w+)/.exec(s); if (m) p.type = m[1];
      for (const k of ['MAP', 'NORMALMAP', 'BUMPMAP', 'ENVMAP', 'ROUGHNESSMAP', 'SHADOWMAP']) if (s.includes('#define USE_' + k + '\n')) p.f[k] = 1;
      // 셰이더가 실제로 하는 계산(W03 탈점토 게이트가 쓴다)
      const c = s.replace(/#define[^\n]*/g, ''), q = p.s, own = /\b(fbm|vn|noise\w*|snoise|h[0-9]{2}|ridge\w*)\s*\(/.test(c);
      q.noise = q.noise || own; q.patch = q.patch || own; q.drv = q.drv || /dFdx|fwidth/.test(c); q.spec = q.spec || /pow\s*\([^;]{0,80}(reflect|dot)/.test(c);
      q.lit = q.lit || /dot\s*\(\s*\w*[nN]\w*\s*,|max\s*\(\s*dot/.test(c);
      q.tex = Math.max(q.tex, new Set((c.match(/uniform\s+(?:\w+\s+)?sampler2D\s+[^;]+/g) || []).join(',').replace(/uniform|sampler2D|(low|medium|high)p/g, '').match(/\w+/g) || []).size);
      pinfo.set(a[0], p);
    });
    wrap('useProgram', function (a) { this.__qp = a[0] ? pinfo.get(a[0]) : null; });
    const draw = (n, c) => function (a) {
      const p = this.__qp; if (!p) return;
      const cnt = a[n] | 0, k = p.id || (p.id = ++S.id);
      const e = S.pr[k] || (S.pr[k] = { type: p.type, f: Object.keys(p.f), s: p.s, n: 0, c: {} });
      e.n++; if (a[0] === 4) e.c[cnt] = (e.c[cnt] || 0) + 1;
    };
    wrap('drawArrays', draw(2)); wrap('drawElements', draw(1)); wrap('drawArraysInstanced', draw(2)); wrap('drawElementsInstanced', draw(1));
    wrap('activeTexture', function (a) { this.__qu = a[0]; });
    wrap('bindTexture', function (a) { (this.__qt || (this.__qt = {}))[(this.__qu || 33984) + ':' + a[0]] = a[1]; });
    const cur = (g, t) => { const x = (g.__qt || {})[(g.__qu || 33984) + ':' + t]; if (!x) return null; let i = tinfo.get(x); if (!i) { i = { w: 0, h: 0, src: '', near: false }; tinfo.set(x, i); S.tex.push(i); } return i; };
    const upload = function (a) {
      const s = a[a.length - 1]; if (!s || typeof s !== 'object' || ArrayBuffer.isView(s)) return;
      const n = s.constructor && s.constructor.name, i = cur(this, a[0]); if (!i || a[1] !== 0) return;
      i.w = Math.max(i.w, s.naturalWidth || s.videoWidth || s.width || 0); i.h = Math.max(i.h, s.naturalHeight || s.videoHeight || s.height || 0);
      i.src = n; if (s.currentSrc || s.src) i.url = String(s.currentSrc || s.src).slice(0, 160);
    };
    wrap('texImage2D', upload); wrap('texSubImage2D', upload);
    wrap('texParameteri', function (a) { if (a[1] === 10240 || a[1] === 10241) { const i = cur(this, a[0]); if (i && a[1] === 10240) i.near = a[2] === 9728; } });
  }
})();
"""

# 접힌 ⚙(assets/shell/usn-shell.js 의 USN_GEAR.dress): 한 칸짜리 정사각형만 있고 나머지 단추는 눌리지 않는지 본 뒤 펼친다
GEAR_JS = r"""
() => {
  const m = document.querySelector('.usn-morph,.usn-cap.usn-gear'), b = m && m.querySelector(':scope > .usn-gear-b'); if (!b) return false;
  const r = b.getBoundingClientRect(), f = m.querySelector(':scope > .usn-find-b'), rest = [...m.querySelectorAll('button')].filter(e => e !== b && e !== f && e.getClientRects().length);   /* 접힌 동안 눌리는 것은 ⚙ 와 그 왼쪽의 🔍 둘뿐(S24) */
  const ok = !m.classList.contains('is-open') && r.width >= 22 && r.width <= 34 && Math.abs(r.width - r.height) < 1 && r.right <= innerWidth && r.top >= 0 && rest.length > 1 && rest.every(e => e.closest('[inert]'));
  b.click(); return ok;
}
"""
PAGE_JS = r"""
(W) => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!(r.width > 4 && r.height > 4) || s.visibility === 'hidden' || s.display === 'none') return false;
    return r.right > 0 && r.left < W && r.bottom > 0 && r.top < innerHeight; };
  const alpha = e => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const name = e => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 60);
  const root = document.scrollingElement || document.documentElement;
  const out = { sw: Math.max(root.scrollWidth, document.documentElement.scrollWidth), iw: W };
  const clipped = e => { for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.position === 'fixed') return true; } return false; };
  out.wide = out.sw > W + 1 ? [...document.querySelectorAll('html *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right + scrollX > W + 1 && getComputedStyle(e).position !== 'fixed' && !clipped(e); })
    .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).slice(0, 5).map(e => name(e) + ' 오른쪽 끝 ' + Math.round(e.getBoundingClientRect().right + scrollX) + 'px') : [];
  // 워터마크
  out.mark = [...document.querySelectorAll('html *')].filter(e => !e.closest('#usLoader') && [...e.childNodes].some(n => n.nodeType === 3 && /usannote\.com/i.test(n.data)) && vis(e)).map(e => ({ n: name(e), o: +alpha(e).toFixed(2) }));
  // 홈 머리글의 가로 한 줄(S26): 다섯 칸이 왼쪽부터 한 줄에 있다
  const B = ['#hdrBook', '#hdrAmb', '#langPill', '.usn-gear-b', '.usn-gear-x'].map(k => document.querySelector('#hdrCapsule.is-open ' + k)).filter(e => e && vis(e)).map(e => { const r = e.getBoundingClientRect(); return { l: (e.getAttribute('aria-label') || name(e)).trim().slice(0, 14), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  out.row5 = B.length === 5 && B.every((z, i) => !i || z.x - B[i - 1].x > 30 && Math.abs(z.y - B[0].y) < 2) ? B.map(z => z.l) : null;
  // 공용 셸의 캡슐 한 줄(assets/shell/usn-shell.js). 5초 뒤 숨은 상태여도 자리가 있으면 있는 것으로 본다
  const box = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.right > 0 && r.left < W && r.bottom > 0 && r.top < innerHeight; };
  const cap = [...document.querySelectorAll('.usn-cap .usn-cells button, .usn-cap > button:not(.usn-gear-b)')].filter(box).map(e => (e.getAttribute('aria-label') || e.textContent || '').trim());
  out.bar = cap.length >= 3 ? cap : null;
  out.caprot = [...document.querySelectorAll('.usn-cap button')].filter(e => e.dataset.k === 'rot' || /가로.?세로|회전|rotate/i.test(e.getAttribute('aria-label') || '')).length;
  // 2027-01-01 지도 메뉴 개편: [전체화면] · [화면 회전] 단추는 ⚙ 패널이 아니라 서명 왼쪽(.usn-wz .usn-wctl)에 나란히 선다. 지도 칸은 세로·가로 화면 칸 없이 6개
  out.wctl = [...document.querySelectorAll('.usn-wz .usn-wctl button')].filter(box).map(e => ({ k: e.dataset.k, h: Math.round(e.getBoundingClientRect().height), l: (e.getAttribute('aria-label') || e.textContent || '').trim() }));
  out.cells = [...document.querySelectorAll('.usn-cap .usn-cells button')].filter(box).map(e => e.dataset.k);
  // 명작관·스페셜의 4×2 박스
  const tools = [...document.querySelectorAll('#uwb .uwb-box button:not(.usn-gear-b)')].filter(e => !e.closest('.usn-opts')).filter(box).map(e => ({ l: e.getAttribute('aria-label') || '', r: e.getBoundingClientRect() }));
  const row = [...new Set(tools.map(t => Math.round(t.r.top / 8)))];
  out.box42 = tools.length === 8 && row.length === 2 && row.every(y => tools.filter(t => Math.round(t.r.top / 8) === y).length === 4) ? tools.map(t => t.l) : null;
  // 보조 조작은 ⚙ 패널 안에만 있다(S08). 패널에 있어야 할 것과, 화면 위에 따로 떠 있는 것
  const P = document.querySelector('.usn-cap.usn-gear') || document.querySelector('#uwb .uwb-box'), has = q => !!P && !!P.querySelector(q), lack = [];
  if (P && P.matches('.usn-cap')) { if (!has('[data-k=lg]')) lack.push('범례'); if (!has('.usn-ends button')) lack.push('화면 잠금'); if (!has('.usn-opts [data-o=g3d] .usn-sw')) lack.push('3D 지구본 회전'); }   /* 전체화면 · 화면 회전은 서명 옆(.usn-wz)으로 옮겼다(S01) */
  else if (P) { if (!has('[data-k=fullscreen]')) lack.push('전체화면'); if (!has('[data-k=lock]')) lack.push('화면 잠금'); }
  for (const [q, n] of [['gfx', '그래픽'], ['cap', '자막'], ['csz', '자막 크기'], ['zoom', '배율']]) if (!has('.usn-opts [data-o=' + q + ']')) lack.push(n);
  const mh = document.querySelector('#museum-hud'), loose = [...document.querySelectorAll('.usn-quad,.usn-chips,#usnHud,#mapCtrl,#mvAuto,#zoomGauge')].concat(mh && mh.shadowRoot ? [mh.shadowRoot.querySelector('#b')] : []).filter(e => e && box(e) && alpha(e) > .05 && getComputedStyle(e).visibility !== 'hidden');
  out.panel = P ? lack : ['⚙ 패널']; out.loose = loose.map(name);
  out.select = [...document.querySelectorAll('select')].filter(vis).map(name);
  // 구형 마크: 옛 우산 지붕(M14 38c… · M32 20c…)과 옛 서명 우산(M3 24C3 15…)을 노랗게 채운 SVG. 지금 서명(.usn-wm)은 안쪽을 장르 색 60%(네이비와 섞은 어두운 색)로 칠하므로 여기 걸리지 않는다
  out.oldmark = [...document.querySelectorAll('svg path')].filter(e => /^M(14 38c0-10 8-18|32 20c10 0 18 8|3 24C3 15)/.test(e.getAttribute('d') || '')).filter(e => { const c = (getComputedStyle(e).fill.match(/[\d.]+/g) || []).map(Number); return c.length >= 3 && (c[3] ?? 1) > .1 && c[0] > 190 && c[1] > 140 && c[2] < 150 && c[0] - c[2] > 70; })
    .map(e => { const g = e.closest('svg'), h = g.id || g.getAttribute('class') ? g : g.parentElement; return name(h) + (vis(g) && alpha(g) > .05 ? ' (화면에 보임)' : ' (숨겨져 있지만 코드에 남음)'); });
  // 서명과 페이지 안의 우산에 테두리·배경 상자·채움이 붙었는지(서명의 안쪽 색은 S12·S19 가 본다). 바로 바깥을 감싼 비슷한 크기의 상자도 본다
  out.boxmark = [...document.querySelectorAll('.usan-bare,.usn-wm,.usn-umb')].map(e => { const bad = [], see = (x, w) => { const c = getComputedStyle(x); if (!/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(c.backgroundColor) || c.backgroundImage !== 'none') bad.push(w + '배경 ' + c.backgroundColor); if (['Top', 'Right', 'Bottom', 'Left'].some(k => parseFloat(c['border' + k + 'Width']) > 0 && c['border' + k + 'Style'] !== 'none')) bad.push(w + '테두리'); if (c.boxShadow !== 'none') bad.push(w + '그림자 상자'); };
    see(e, ''); const q = e.parentElement, a = e.getBoundingClientRect(), b = q && q.getBoundingClientRect(); if (q && a.width > 4 && b.width < a.width * 1.5 && b.height < a.height * 1.8) see(q, '감싼 상자의 ');
    const d = e.querySelector('svg path'); if (d && e.matches('.usan-bare:not(.usn-umb)') && getComputedStyle(d).fill !== 'none') bad.push('지붕 채움'); return bad.length ? name(e) + ': ' + bad.join(', ') : ''; }).filter(Boolean);
  // 재생 단추(자동 숨김은 자리로 판단)
  const PLAY = /^(재생(?! ?속도)|일시 ?정지|일시 ?멈춤|멈춤|음성 설명|영화 모드|이야기 (재생|시작)|Play|Pause)/;
  const pl = [...document.querySelectorAll('#gvPlay,#play,#playBtn,button,[role=button]')].filter(e => box(e) && (/^(gvPlay|play|playBtn|pl)$/i.test(e.id) || PLAY.test((e.getAttribute('aria-label') || e.textContent || '').trim())));
  out.play = pl.length ? { n: name(pl[0]), l: (pl[0].getAttribute('aria-label') || pl[0].textContent || '').trim().slice(0, 24) } : null;
  out.explore = document.documentElement.classList.contains('mv-explore');
  // 그림 늘림(화면 표시 크기 > 원본)
  out.up = [...document.images].filter(i => i.complete && i.naturalWidth > 1 && vis(i) && !/\.svg|^data:image\/svg/.test(i.currentSrc || '')).map(i => { const r = i.getBoundingClientRect(), f = getComputedStyle(i).objectFit, z = f === 'contain' ? Math.min(r.width / i.naturalWidth, r.height / i.naturalHeight) : Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight); return { u: (i.currentSrc || '').slice(0, 5) === 'data:' ? 'data:' : (i.currentSrc || '').split('/').slice(-2).join('/'), w: i.naturalWidth, r: Math.round(r.width), z: +(z * Math.min(devicePixelRatio, 2)).toFixed(2) }; }).filter(i => i.z > 1.6 && i.r > 90);
  out.broken = [...document.images].filter(i => i.complete && !i.naturalWidth && i.getAttribute('src')).map(i => (i.currentSrc || i.src).slice(0, 120));
  // 글 전체(접힌 창 포함)
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, { acceptNode: n => /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(n.parentElement.tagName) ? 2 : 1 });
  const T = []; let n; while ((n = w.nextNode())) { const s = n.data.trim(); if (s.length > 1) T.push([s.slice(0, 400), n.parentElement.offsetParent !== null || getComputedStyle(n.parentElement).position === 'fixed' ? 1 : 0]); }
  out.text = T;
  return out;
}
"""

# 자막·장면 글과 타임코드를 페이지가 실제로 쓰는 값에서 읽는다
DATA_JS = r"""
() => {
  const L = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], out = { rec: [], cues: [], audio: [] };
  const R = window.ROME, C = window.USANNOTE_HYBRID_CONFIG;
  if (R && R.scene && R.SCENES) {
    const strip = s => typeof s === 'string' ? s.replace(/<[^>]+>/g, '').trim() : '';
    for (let i = 0; i < R.SCENES.length; i++) {
      const S = L.map(l => { try { return R.scene(i, l) || {}; } catch (e) { return {}; } });
      const put = (k, f) => { const t = {}; L.forEach((l, j) => { let v; try { v = f(S[j]); } catch (e) {} t[l] = strip(v); }); if (t.ko) out.rec.push(['장면 ' + (i + 1) + ' ' + k, t]); };
      for (const k of ['title', 'chip', 'headline', 'lede', 'exam', 'link', 'step', 'tagYear']) put(k, s => s[k]);
      (S[0].points || []).forEach((_, p) => put('points ' + (p + 1), s => s.points[p]));
      (S[0].pins || []).forEach((_, p) => ['name', 'short', 'yearTxt', 'place', 'lede', 'exam'].forEach(k => put('핀 ' + (p + 1) + ' ' + k, s => s.pins[p][k])));
      const q = R.SCENES[i].quote;
      let u = '';
      try { u = window.USN && USN.slot ? USN.slot(i, 'ko') : ''; } catch (e) {}
      if (!u && C && C.audio) u = new URL((C.audio.base || '') + (C.audio.prefix || '') + String(i + 1).padStart(C.audio.pad || 2, '0') + (C.audio.ext || '.mp3'), location.href).href;
      const s0 = S[0];
      out.audio.push({ i, u, chars: [s0.headline, s0.lede].concat((s0.points || []).length ? s0.points : (s0.pins || []).map(p => p.exam)).map(strip).join('').replace(/\s/g, '').length, q: q && q.t1 != null ? [q.t0, q.t1] : null });
    }
  }
  const chap = (n, A) => { const c = []; A.chapters.forEach((x, i) => (x.cues || []).forEach((t, k) => c.push([(x.id || i) + '·' + (k + 1), t, x.ends && x.ends[k] != null ? x.ends[k] : null]))); out.cues.push({ n, d: A.duration, c }); };
  for (const n of ['NAUTILUS', 'COMEDY', 'XIYOUJI']) try { if (window[n] && window[n].chapters) chap(n, window[n]); } catch (e) {}
  try { if (window.CHIBI && CHIBI.phases) out.cues.push({ n: 'CHIBI', d: CHIBI.duration, c: CHIBI.phases.map(p => [p.id, p.start, p.end]) }); } catch (e) {}
  try { if (window.IMPACT && IMPACT.chapters) { const c = []; IMPACT.chapters.forEach(x => x.lines.forEach((t, k) => c.push([x.id + '·' + (k + 1), t, null]))); out.cues.push({ n: 'IMPACT', d: IMPACT.duration, c }); } } catch (e) {}
  try { if (window.__S && __S.starts) out.cues.push({ n: 'scenes', d: typeof __S.total === 'number' ? __S.total : null, c: __S.starts.map((t, i) => ['장면 ' + (i + 1), t, null]) }); } catch (e) {}
  return out;
}
"""

DEV_WORDS = [
    (RED, r'\b(?:CLS|LCP|INP|FCP|TBT)\b'), (RED, r'\b(?:PASS|FAIL(?:ED)?)\b'), (RED, r'pageerror|콘솔 에러|console error'),
    (RED, r'커밋 [0-9a-f]{7}|commit [0-9a-f]{7}'), (RED, r'잘림 0|겹침 0|넘침 0'), (YEL, r'(?<![\d\w])[-−–]\s?\d+(?:\.\d+)?\s?%'),
]


async def one_view(pw, args, R, base, pg, view, store):
    from PIL import Image
    vname, W, H = view
    tag = '%s (%s)' % (pg['name'], pg['path'])
    vlab = '390×844' if vname == 'mobile' else '1440×900'
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
                                       '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-dev-shm-usage'],
                                 executable_path=args.chrome or None)
    try:
        ctx = await b.new_context(viewport=dict(width=W, height=H), locale='ko-KR', timezone_id='Asia/Seoul',
                                  is_mobile=vname == 'mobile', has_touch=vname == 'mobile', device_scale_factor=1)
        await ctx.add_init_script(GL_HOOK)
        p = await ctx.new_page()
        host = urllib.parse.urlparse(base).netloc
        cons, perr, bad, ext = [], [], [], []

        def on_console(m):
            if m.type != 'error':
                return
            u = (m.location or {}).get('url', '')
            foreign = u and urllib.parse.urlparse(u).netloc not in ('', host)
            (ext if foreign and 'Failed to load' in m.text else cons).append(m.text[:300] + (' @' + u[-90:] if u else ''))
        p.on('console', on_console)
        p.on('pageerror', lambda e: perr.append(str(e)[:400]))
        p.on('response', lambda r: bad.append('%d %s' % (r.status, r.url[:160])) if r.status >= 400 and urllib.parse.urlparse(r.url).netloc == host else None)
        crashed = []
        p.on('crash', lambda *_: crashed.append(1))
        t0 = time.time()
        await p.goto(base.rstrip('/') + '/' + pg['url'], wait_until='load', timeout=120000)
        stuck = False
        try:
            await p.wait_for_function("!document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot')", timeout=LOAD_LIMIT * 1000)
        except Exception:
            stuck = True
        load = time.time() - t0
        await p.wait_for_timeout(1800)
        for sel in ('#gvTutSkip',):                              # 첫 방문 안내 닫기
            try:
                if await p.locator(sel).first.is_visible():
                    await p.locator(sel).first.click(timeout=2500)
                    await p.wait_for_timeout(500)
            except Exception:
                pass

        async def shot():
            await p.evaluate('() => { window.__qaHold = true; }')
            try:
                return Image.open(io.BytesIO(await p.screenshot(type='jpeg', quality=80, timeout=100000))).convert('RGB')
            finally:
                await p.evaluate('() => window.__qaGo && window.__qaGo()')
        im = await shot()
        key = R.image(im, 390 if vname == 'mobile' else 860)
        R.sheet.append(dict(page=pg['name'], path=pg['path'], view=vlab, img=key))
        gear = await p.evaluate(GEAR_JS)
        if gear:
            await p.wait_for_timeout(700)
        d = await p.evaluate(PAGE_JS, W)
        d['gear'] = gear
        S = store.setdefault(pg['path'], {})
        S[vname] = dict(d=d, shot=key, load=round(load, 1))

        # ① 실행
        if stuck:
            R.add('실행', RED, tag, '%s 로딩 화면이 %d초 안에 끝나지 않음' % (vlab, LOAD_LIMIT), '', shot=key)

        # ② 재생 → 2초 연속 캡처
        frames = []
        cdp = await ctx.new_cdp_session(p)

        def on_frame(e):
            frames.append((e['metadata'].get('timestamp', time.time()), e['data']))
            asyncio.ensure_future(ack(e['sessionId']))

        async def ack(i):
            try:
                await cdp.send('Page.screencastFrameAck', dict(sessionId=i))
            except Exception:
                pass
        cdp.on('Page.screencastFrame', on_frame)

        async def press_play():
            return await p.evaluate(r"""() => { const v = e => { const r = e.getBoundingClientRect(); return r.width > 4 && getComputedStyle(e).visibility !== 'hidden'; };
              const b = [...document.querySelectorAll('#gvPlay,#play,#playBtn,button')].filter(e => v(e) && (/^(gvPlay|play|playBtn)$/i.test(e.id) || /^(재생(?! ?속도)|Play|이야기 (재생|시작)|영화 모드 재생|음성 설명 재생)/.test((e.getAttribute('aria-label') || e.textContent || '').trim())))[0];
              if (!b) return ''; const l = (b.getAttribute('aria-label') || '').trim();
              if (/정지|멈춤|Pause/.test(l)) return 'playing'; b.click(); return 'clicked'; }""")
        played = ''
        if pg['kind'] != 'main':
            try:
                played = await press_play()
            except Exception:
                pass
        await cdp.send('Page.startScreencast', dict(format='jpeg', quality=60, maxWidth=W, maxHeight=H, everyNthFrame=1))
        t1 = time.time()
        while time.time() - t1 < 2.0 or (len(frames) < 10 and time.time() - t1 < 12.0):
            await p.wait_for_timeout(120)
        await cdp.send('Page.stopScreencast')
        flicker(R, tag, vlab, frames, key)
        S[vname]['frames'] = len(frames)

        # ③ 탐험 모드 재생 단추 (지도)
        if pg['kind'] == 'map':
            try:
                found = await p.evaluate("""() => { const b = [...document.querySelectorAll('button')].find(e => /탐험 모드/.test(e.getAttribute('aria-label') || '') && e.getBoundingClientRect().width > 4); if (b) b.click(); return !!b; }""")
                await p.wait_for_timeout(1500)
                e = await p.evaluate(PAGE_JS, W)
                k2 = R.image(await shot(), 390 if vname == 'mobile' else 860)
                S[vname]['explore'] = (found, e['play'], k2)
            except Exception as e:
                R.add('UX', YEL, tag, '%s 탐험 모드 확인 실패' % vlab, str(e)[:160], shot=key)

        # ④ 자막·타임코드 자료
        S[vname]['speak'], S[vname]['loader'] = await p.evaluate('() => window.__usanQA ? [__usanQA.speak, __usanQA.loader || ""] : [0, ""]')
        if vname == 'mobile':
            q = p
            try:
                if pg['kind'] == 'map':
                    await p.evaluate('() => { window.__qaHold = true; }')   # 첫 화면은 세워 두고
                    # 번역 묶음은 외국어 화면에서만 내려받는다
                    c2 = await b.new_context(viewport=dict(width=W, height=H), locale='ko-KR', is_mobile=True, has_touch=True)
                    await c2.add_init_script("try{localStorage.setItem('usan_lang','en')}catch(e){}")
                    q = await c2.new_page()
                    await q.goto(base.rstrip('/') + '/' + pg['url'], wait_until='load', timeout=120000)
                    try:
                        await q.wait_for_function("window.ROME && ROME.scene && !/[가-힣]/.test(ROME.scene(0, 'en').title)", timeout=90000)
                    except Exception:
                        if await q.evaluate("() => !!(window.ROME && ROME.scene)"):
                            R.add('자막', RED, tag, '영어로 열어도 장면 제목이 한국어', '번역 파일을 읽지 못했거나 연결이 끊겼습니다.', shot=key)
                        else:
                            R.add('자막', YEL, tag, '영어 화면이 90초 안에 준비되지 않아 번역을 확인하지 못함', '검사 서버가 느려서일 수 있습니다. 정상이라는 뜻이 아닙니다.', shot=key)
                S['data'] = await q.evaluate(DATA_JS)
            except Exception as e:
                R.add('자막', YEL, tag, '장면 자료를 읽지 못함', str(e)[:200])

        # 정리: 실행 결과
        errs = perr + cons
        if crashed:
            R.add('실행', RED, tag, '%s 페이지가 멈춤(크래시)' % vlab, '', shot=key)
        if errs or bad:
            c = Counter(errs + ['HTTP ' + x for x in bad])
            R.add('실행', RED, tag, '%s 오류 %d건 (pageerror %d · 콘솔 %d · HTTP 4xx/5xx %d)' % (vlab, len(errs) + len(bad), len(perr), len(cons), len(bad)),
                  '', ['%s%s' % (k, ' ×%d' % n if n > 1 else '') for k, n in c.most_common()], shot=key)
        elif not stuck and not crashed:
            R.add('실행', GRN, tag, '%s 오류 0' % vlab, '첫 화면까지 %.1f초(소프트웨어 렌더러)' % load, shot=key)
        if ext and not args.local:
            R.add('실행', YEL, tag, '%s 바깥 서버 파일 %d개를 못 받음' % (vlab, len(ext)), '', sorted(set(ext)), shot=key)
        if d['broken']:
            R.add('실행', RED, tag, '%s 깨진 그림 %d장' % (vlab, len(d['broken'])), '', d['broken'], shot=key)
        # 넘침
        if d['sw'] > W + 1:
            R.add('넘침', RED, tag, '%s 가로 스크롤 %dpx 넘침' % (vlab, d['sw'] - W), 'scrollWidth %d > %d' % (d['sw'], W), d['wide'], shot=key)
        else:
            R.add('넘침', GRN, tag, '%s 가로 넘침 0' % vlab, '', shot=key)
    finally:
        try:
            await asyncio.wait_for(b.close(), 20)
        except Exception:
            pass


def analyse_frames(ims, times):
    """[(심각도, 설명, 프레임 번호)]. 밝기가 뚝 떨어졌다가 곧 돌아오면 깜빡임, 장면 전환(돌아오지 않음)은 아니다."""
    import numpy as np
    n = len(ims)
    if n < 3:
        return []
    G = [np.asarray(i.convert('L').resize((96, 192)), dtype=float) for i in ims]
    zones = {'상단': slice(int(192 * .08), int(192 * .34)), '중앙': slice(int(192 * .34), int(192 * .68))}
    out = []
    for z, s in zones.items():
        L = [g[s].mean() for g in G]
        for i in range(1, n - 1):
            a = max(L[max(0, i - 2):i])
            if a > 14 and L[i] < a * DROP:
                back = [j for j in range(i + 1, min(n, i + 4)) if L[j] > a * RECOVER and times[j] - times[i] < 0.9]
                if back:
                    out.append((RED, '%s 밝기 %.0f → %.0f → %.0f (%.2f초)' % (z, a, L[i], L[back[0]], times[back[0]] - times[i - 1]), i))
    T = np.stack([g[:192, :96].reshape(12, 16, 6, 16).mean((1, 3)) for g in G])     # 12×6 칸
    for i in range(1, n - 1):
        pre = T[i - 1]
        for j in range(i + 1, min(n, i + 4)):
            hit = (pre > 32) & (T[i] < 9) & (T[j] > pre * RECOVER) & (T[j] < pre * 1.25)
            if hit.sum() >= 2 and times[j] - times[i] < 0.9:
                out.append((RED, '검은 타일 %d칸이 나타났다 사라짐' % hit.sum(), i)); break
    return out


def flicker(R, tag, vlab, frames, key):
    from PIL import Image
    if len(frames) < 3:
        R.add('깜빡임', GRN, tag, '%s 정지 화면(프레임 %d장)' % (vlab, len(frames)), '2초 동안 바뀐 화면이 거의 없어 깜빡임 없음', shot=key)
        return
    ims = [Image.open(io.BytesIO(base64.b64decode(d))).convert('RGB') for _, d in frames[:150]]
    ts = [t for t, _ in frames[:150]]
    hits = analyse_frames(ims, ts)
    if hits:
        i = hits[0][2]
        pick = ims[max(0, i - 1):i + 3]
        h = 420
        pick = [x.resize((round(x.width * h / x.height), h)) for x in pick]
        strip = Image.new('RGB', (sum(x.width for x in pick) + 8 * (len(pick) - 1), h), '#ff3b30')
        x = 0
        for q in pick:
            strip.paste(q, (x, 0)); x += q.width + 8
        R.add('깜빡임', hits[0][0], tag, '%s 깜빡임 의심 %d회 / %d프레임' % (vlab, len(hits), len(ims)),
              '캡처는 문제 순간 앞뒤 프레임을 왼쪽부터 이어 붙인 것입니다.', ['프레임 %d: %s' % (i + 1, m) for _, m, i in hits], shot=R.image(strip, 1000))
    else:
        R.add('깜빡임', GRN, tag, '%s %d프레임 밝기 급락 0' % (vlab, len(ims)), '%.1f초 연속 캡처' % (ts[-1] - ts[0]), shot=key)


def judge_page(R, pg, S):
    """두 화면을 함께 보는 UX·화질 판정"""
    tag = '%s (%s)' % (pg['name'], pg['path'])
    views = [(v, S[v]) for v in ('mobile', 'desktop') if v in S]
    if not views:
        return
    lab = {'mobile': '390×844', 'desktop': '1440×900'}
    if pg['kind'] != 'main':
        lost = [(v, x) for v, x in views if not x['d']['play'] and not x['d']['explore']]
        shot = (lost[0][1] if lost else views[0][1])['shot']
        if pg['path'] in NO_PLAY:
            R.add('UX', GRN, tag, '재생이 없는 전시형 작품(설계상)', '', shot=shot)
        else:
            R.add('UX', RED if lost else GRN, tag, '재생 단추 없음: ' + ', '.join(lab[v] for v, _ in lost) if lost else '재생 단추 있음', '', shot=shot)
        ex = [(v, x['explore']) for v, x in views if 'explore' in x]
        if ex:
            nob = [(v, e) for v, e in ex if not e[0]]
            nop = [(v, e) for v, e in ex if e[0] and not e[1]]
            if nob:
                R.add('UX', YEL, tag, '탐험 모드 단추를 찾지 못함: ' + ', '.join(lab[v] for v, _ in nob), '', shot=nob[0][1][2])
            if nop:
                R.add('UX', RED, tag, '탐험 모드에 재생 단추가 없음: ' + ', '.join(lab[v] for v, _ in nop), '감상 모드로 바꿔야만 재생할 수 있습니다.', shot=nop[0][1][2])
            if not nob and not nop:
                R.add('UX', GRN, tag, '탐험 모드 재생 단추 있음', '', shot=ex[0][1][2])
        miss = [(v, x) for v, x in views if not [m for m in x['d']['mark'] if m['o'] >= .3]]
        R.add('UX', YEL if miss else GRN, tag, 'usannote.com 워터마크 안 보임: ' + ', '.join(lab[v] for v, _ in miss) if miss else 'usannote.com 워터마크 보임', '',
              shot=(miss[0][1] if miss else views[0][1])['shot'])
    # 위쪽 조작(CLAUDE.md 3장): 접힌 ⚙ 하나 → 홈 가로 한 줄 · 지도 패널 · 명작관과 스페셜 4×2 패널
    zen = pg.get('zen')                                         # 새 지도 화면: 위쪽 조작과 보조 옵션은 S40 가 잰다
    nog = [] if zen else [(v, x) for v, x in views if not x['d'].get('gear')]
    if nog:
        R.add('UX', YEL, tag, '우측 상단 접힌 ⚙ 없음: ' + ', '.join(lab[v] for v, _ in nog), '처음에는 네모 ⚙ 하나만 보이고 나머지 단추는 접혀 있어야 합니다(assets/shell/usn-shell.js 의 USN_GEAR).', shot=nog[0][1]['shot'])
    key, what = {'main': ('row5', '가로 한 줄 단추'), 'map': ('bar', '패널')}.get(pg['kind'], ('box42', '4×2 박스'))
    miss = [(v, x) for v, x in views if not x['d'][key]]
    if not zen:
        R.add('UX', YEL if miss else GRN, tag, '우측 상단 %s 없음: %s' % (what, ', '.join(lab[v] for v, _ in miss)) if miss else '우측 상단 %s 있음' % what,
              '' if miss else ' · '.join(views[0][1]['d'][key]), shot=(miss[0][1] if miss else views[0][1])['shot'])
    if pg['kind'] == 'map' and not zen:
        if any(x['d']['caprot'] for _, x in views):
            R.add('규격', RED, tag, 'S01 위쪽 캡슐에 화면 전환 단추가 남아 있음', '세로 화면 · 가로 화면 칸은 없앴습니다. 전체화면 · 화면 회전은 오른쪽 아래 서명 옆(.usn-wz)에 둡니다.', shot=views[0][1]['shot'])
        wb = [(v, x) for v, x in views if sorted(q['k'] for q in x['d'].get('wctl', [])) != ['full', 'rot'] or any(not 36 <= q['h'] <= 44 for q in x['d'].get('wctl', []))]
        oc = [(v, x) for v, x in views if any(k in ('port', 'wide') for k in x['d'].get('cells', []))]
        if wb or oc:
            R.add('규격', RED, tag, 'S01 지도 서명 옆 [전체화면] · [화면 회전] 단추가 없음', '지도의 전체화면 · 화면 회전은 오른쪽 아래 서명 왼쪽(.usn-wz .usn-wctl, 높이 40px)에 두고, 위쪽 캡슐에는 세로·가로 화면 칸을 두지 않습니다.',
                  ['%s: 단추 %s · 칸 %s' % (lab[v], ','.join(q['k'] for q in x['d'].get('wctl', [])) or '없음', ','.join(x['d'].get('cells', [])) or '없음') for v, x in wb + oc], shot=views[0][1]['shot'])
        elif views and not any(x['d']['caprot'] for _, x in views):
            R.add('규격', GRN, tag, 'S01 위쪽 캡슐에 화면 전환 단추 없음 · 서명 옆 [전체화면] [화면 회전] 있음', '지도 칸 6개(연표·단어집·범례·⚙ / 공유·언어) · 서명 옆 단추 높이 40px', shot=views[0][1]['shot'])
    if pg['kind'] != 'main' and not zen:
        lack = ['%s: %s' % (lab[v], ', '.join(x['d']['panel'])) for v, x in views if x['d']['panel']]
        loose = ['%s: %s' % (lab[v], ', '.join(x['d']['loose'])) for v, x in views if x['d']['loose']]
        if lack or loose:
            R.add('규격', RED, tag, 'S08 ' + ' · '.join((['⚙ 패널에 없는 옵션'] if lack else []) + (['화면 위에 따로 떠 있는 보조 단추'] if loose else [])), '보조 옵션은 모두 ⚙ 패널 안에 둡니다(assets/shell/usn-shell.js 의 rowsInit).', lack + loose, shot=views[0][1]['shot'])
    old = list(dict.fromkeys(o for _, x in views for o in x['d']['oldmark']))
    if old:
        R.add('규격', RED, tag, 'H04 구형 노란 채움 우산 %d곳' % len(old), '우산 마크는 공용 파일의 새 모양만 씁니다.', old, shot=views[0][1]['shot'])
    boxed = list(dict.fromkeys(o for _, x in views for o in x['d']['boxmark']))
    if boxed:
        R.add('규격', RED, tag, 'H04 투명 우산에 테두리·배경이 붙음 %d곳' % len(boxed), '서명과 페이지 안의 우산은 테두리·배경 상자·채움이 없습니다.', boxed, shot=views[0][1]['shot'])
    sel = list(dict.fromkeys(o for _, x in views for o in x['d']['select']))
    if sel:
        R.add('규격', YEL, tag, 'S03 네이티브 <select> %d개 보임' % len(sel), '<usn-select> 를 씁니다.', sel, shot=views[0][1]['shot'])
    if any(x.get('speak') for _, x in views):
        R.add('규격', RED, tag, 'S04 브라우저 기계음을 불렀음', 'speechSynthesis 는 쓰지 않습니다.', shot=views[0][1]['shot'])
    if any('우산노트' in (x.get('loader') or '') for _, x in views):
        R.add('규격', RED, tag, 'H01 로딩 화면에 한글 우산노트', '로딩 화면은 마크 하나만 씁니다.', shot=views[0][1]['shot'])
    if not old and not sel and not boxed:
        R.add('규격', GRN, tag, '공용 규격 위반 0', '구형 마크 · 네이티브 select · 기계음 · 로딩 글자', shot=views[0][1]['shot'])
    # 내부 개발 수치
    hit = {}
    for v, x in views:
        for t, on in x['d']['text']:
            for sev, rx in DEV_WORDS:
                m = re.search(rx, t)
                if m:
                    s = sev if on else YEL
                    k = m.group(0) + ' … ' + t[max(0, m.start() - 24):m.end() + 24].replace('\n', ' ')
                    if k not in hit or RANK[s] < RANK[hit[k][0]]:
                        hit[k] = (s, on)
    if hit:
        R.add('UX', min((s for s, _ in hit.values()), key=RANK.get), tag, '내부 개발 수치로 보이는 글 %d건' % len(hit),
              '역사·과학 수치라면 정상입니다.', ['%s%s' % (k, '' if on else ' (접힌 글)') for k, (s, on) in hit.items()], shot=views[0][1]['shot'])
    else:
        R.add('UX', GRN, tag, '내부 개발 수치 노출 0', 'CLS · PASS · -% 등', shot=views[0][1]['shot'])
    # 화질
    up = {(i['u'], i['w']): i for _, x in views for i in x['d']['up']}
    if up:
        R.add('화질', YEL, tag, '원본보다 크게 늘린 그림 %d장' % len(up), '', ['%s 원본 %dpx → 화면 %dpx (%.1f배)' % (i['u'], i['w'], i['r'], i['z']) for i in up.values()], shot=views[-1][1]['shot'])
    if S.get('W03'):
        S['clay'] = {k: v for k, v in S['W03'].items() if k != 'shot'}
        W03.add_row(R, tag, S['W03'], S['W03']['shot'])
        ok = [e[2] for e in EXEMPT if e[0] == 'E02' and e[1] in pg['path']]
        small = [t for t in S['W03'].get('m', {}).get('small', []) if not any(e in t for e in ok)]
        if small:
            R.add('화질', YEL, tag, '1024px 미만 전체 지도형(2:1) 그림 %d장' % len(small), '', small, shot=S['W03']['shot'])


HOME_JS = r"""
() => {
  const shown = e => { if (!e.getClientRects().length) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || +c.opacity < .05) return false; } return true; };
  const id = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '');
  const list = q => [...document.querySelectorAll(q + ' li')].map(l => ({ bm: l.dataset.bm || '', href: (l.querySelector('a') || { getAttribute() { return ''; } }).getAttribute('href') || '', t: (l.querySelector('h3 [data-l="ko"]') || l.querySelector('h3') || l).textContent.trim().slice(0, 40) }));
  const num = q => { const e = document.querySelector(q); return e ? [...new Set((e.textContent.match(/\d+/g) || []).map(Number))] : null; };
  const pill = document.getElementById('langPill'), arrow = [];
  if (pill) for (const e of [pill, ...pill.querySelectorAll('*')]) {
    if (e !== pill && shown(e) && /[▾▼▿⌄]/.test([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(''))) arrow.push(id(e));
    for (const q of ['::before', '::after']) { const c = getComputedStyle(e, q); if (c.content !== 'none' && c.content !== 'normal' && c.display !== 'none' && (/[▾▼▿⌄]/.test(c.content) || (parseFloat(c.borderTopWidth) > 2 && parseFloat(c.width) < 1))) arrow.push(id(e) + q); }
  }
  return {
    word: [...document.querySelectorAll('body *')].filter(e => !/^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(e.tagName) && [...e.childNodes].some(n => n.nodeType === 3 && /^\s*우산노트\s*$/.test(n.data)) && shown(e)).map(id),
    sci: list('#sci3'), mus: list('#mus3'), sciN: num('#sci3N'), musN: num('#mus3N'), topN: num('#mw3N'), pill: !!pill, arrow,
    share: [...document.querySelectorAll('.card.acc, :is(#mw3,#sci3,#mus3) li')].filter(c => [...c.querySelectorAll('button,a')].some(b => /공유|share|分享|共有/i.test((b.getAttribute('aria-label') || '') + ' ' + b.id + ' ' + b.className + ' ' + b.textContent.trim().slice(0, 12)))).map(c => c.dataset.bm || id(c)),
    cards: document.querySelectorAll('.card.acc, :is(#mw3,#sci3,#mus3) li').length,
  };
}
"""
AXIS_JS = r"""
async () => {
  /* 범위 단추 하나 → 세로 목록. 열어서 재고, 고르기 · 바깥 · Esc · 뒤로 가기로 닫아 본다. 처음 고른 범위로 돌려놓는다 */
  const PICK = async () => {
    const now = document.getElementById('trackNow'), menu = document.getElementById('trackMenu'), hint = document.getElementById('trackHint');
    if (!now || !menu) return null;
    const pause = t => new Promise(f => setTimeout(f, t)), on = () => menu.getClientRects().length > 0, D = () => (history.state && history.state.usnDepth) || 0, url = location.href, fail = [];
    const a = now.getBoundingClientRect(), h = hint && hint.getBoundingClientRect(), old = now.dataset.trk, loose = document.querySelectorAll('#trackPanel [data-trk]').length - menu.querySelectorAll('[data-trk]').length;
    const open = async () => { if (!on()) now.click(); await pause(900); return on(); };
    const shut = async (n, f) => { if (!await open()) { fail.push('열리지 않음(' + n + ' 차례)'); return; } f(); await pause(900); if (on()) { fail.push(n + ' 뒤에도 닫히지 않음'); now.click(); await pause(900); } else if (D() || location.href !== url) fail.push(n + ' 뒤에 방문 기록이 남거나 주소가 바뀜'); };
    await open();
    const m = menu.getBoundingClientRect(), b = now.getBoundingClientRect();
    const opts = [...menu.querySelectorAll('.trk-opt')].map(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), z = document.elementFromPoint(r.right - 8, r.top + r.height / 2); return { t: e.textContent, h: r.height, hit: !!t && e.contains(t) && !!z && e.contains(z) }; });
    const o = { loose, h: a.height, dot: !!now.querySelector('.trk-dot'), caret: /▾/.test(now.textContent), row: !h || (h.right <= a.left + 1 && Math.abs(a.right - now.closest('.trk-row').getBoundingClientRect().right) <= 1 && Math.max(h.bottom, a.bottom) - Math.min(h.top, a.top) <= 48), out: Math.max(0, -m.left, m.right - innerWidth, -m.top, m.bottom - innerHeight), down: m.top >= b.bottom - 1, wide: document.documentElement.scrollWidth - innerWidth, sel: menu.querySelectorAll('[aria-selected="true"]').length, opts, fail };
    const last = menu.querySelector('.trk-opt:last-child'), fire = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: 2, clientY: 2 }));
    if (last) await shut('고르기', () => last.click());
    if (last && now.dataset.trk !== last.dataset.trk) fail.push('골라도 바뀌지 않음');
    await shut('바깥 누르기', () => { fire(document.body, 'pointerdown'); fire(document.body, 'pointerup'); });
    await shut('Esc', () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    if (await open() && !D()) { fail.push('뒤로 가기 칸이 쌓이지 않음'); now.click(); await pause(700); } else await shut('뒤로 가기', () => history.back());   /* 칸이 없는데 되돌리면 쪽을 떠난다 */
    if (await open()) { const e = [...menu.querySelectorAll('.trk-opt')].find(x => x.dataset.trk === old); if (e) e.click(); await pause(700); }
    return o;
  };
  const ax = document.getElementById('axis'), tp = document.getElementById('trackPanel'), bt = document.querySelector('.trk-btn'), wait = t => new Promise(f => setTimeout(f, t));
  if (!ax) return null;
  const closed = tp && bt && !tp.classList.contains('is-open');
  if (closed) bt.click();
  for (let i = 0; i < 50 && !ax.querySelector('a[data-bm]'); i++) await wait(100);
  await wait(700);
  const pick = await PICK();
  const hex = e => { const m = e && getComputedStyle(e).backgroundColor.match(/[\d.]+/g); return m ? '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : ''; };
  const A = ax.getBoundingClientRect(), cut = e => Math.max(0, e.scrollWidth - e.clientWidth), box = e => { const b = e.getBoundingClientRect(); return [b.left, b.right]; };
  const rows = [...ax.querySelectorAll('a[data-bm]')].map(a => { const n = a.querySelector('.ax-name'), b = a.querySelector('i'); return { bm: a.dataset.bm, t: n.textContent, cut: cut(n), name: box(n), bar: box(b), color: hex(b) }; });
  const years = [...ax.querySelectorAll('span')].map(e => ({ t: e.textContent, x: box(e), y: e.getBoundingClientRect().top, h: e.getBoundingClientRect().height }));
  const chips = [...document.querySelectorAll('#trackMenu .trk-opt')].map(e => ({ k: e.dataset.trk, t: e.textContent, cut: cut(e), color: hex(e.querySelector('.trk-dot')) }));
  if (closed) bt.click();
  const low = Math.max(0, ...[...ax.querySelectorAll('a[data-bm]')].map(a => a.getBoundingClientRect().bottom));
  return { low, left: A.left, right: A.right, rows, years, chips, pick, w: innerWidth };
}
"""
AXIS_YEARS = ['BC 3500', 'BC 500', 'AD 500', 'AD 1500', 'AD 2026']


def axis_bad(root, d, l):
    """H09 화면: 한 언어의 통합 연표에서 어긋난 것"""
    if not d:
        return ['%s: 통합 연표(#axis)를 찾지 못함' % l]
    cats = json.load(open(os.path.join(root, 'assets/theme-map.json'), encoding='utf-8'))['categories']
    want = {w: c['color'].upper() for c in cats.values() for w in c['works']}
    try:
        works = [w['id'] for w in json.load(open(os.path.join(root, 'assets/home-timeline.json'), encoding='utf-8'))['works']]
    except (OSError, ValueError, KeyError):
        works = []
    have, bad = [x['bm'] for x in d['rows']], []
    bad += ['빠진 막대 %s' % w for w in works if w not in have]
    bad += ['막대 %s: 색 %s ≠ %s' % (x['bm'], x['color'], want.get(x['bm'])) for x in d['rows'] if x['color'] != want.get(x['bm'])]
    bad += ['이름 잘림 "%s" %dpx' % (x['t'], x['cut']) for x in d['rows'] if x['cut'] > 0 or re.search(r'…|\.\.\.', x['t'])]
    bad += ['이름과 막대 겹침 "%s"' % x['t'] for x in d['rows'] if x['name'][1] > x['bar'][0] and x['name'][0] < x['bar'][1]]
    bad += ['막대가 화면 밖 %s' % x['bm'] for x in d['rows'] if x['bar'][1] > d['right'] + 1]
    yr = [x['t'] for x in d['years']]
    bad += [] if yr == AXIS_YEARS else ['눈금 %s' % ' · '.join(yr)]
    bad += ['눈금 겹침 %s ↔ %s' % (a['t'], b['t']) for a, b in zip(d['years'], d['years'][1:]) if a['x'][1] > b['x'][0]]
    bad += ['눈금 글이 쪼개지거나 막대 줄을 침범 %s(높이 %dpx)' % (x['t'], x['h']) for x in d['years'] if x['h'] > 26 or x['y'] < d['low'] - 1]
    chips = [x for x in d['chips'] if x['k'] != 'all']
    used = {want.get(w) for w in have}
    if {x['color'] for x in chips} != used or len(chips) != len(used):
        bad.append('범위 목록 색 %s' % ' '.join(x['color'] for x in chips))
    bad += ['범위 이름 잘림 "%s"' % x['t'] for x in d['chips'] if x['cut']]
    k = d['pick']
    if not k:
        return ['%s: %s' % (l, x) for x in bad + ['범위 단추(#trackNow)와 목록(#trackMenu)이 없음']]
    bad += ['범위 단추가 하나가 아님(밖에 나온 것 %d개)' % k['loose']] if k['loose'] != 1 else []
    bad += ['범위 단추 높이 %dpx < 40px' % k['h']] if k['h'] < 39.5 else []
    bad += ['범위 단추에 색 점이나 ▾ 가 없음'] if not (k['dot'] and k['caret']) else []
    bad += ['범위 단추가 안내 글과 같은 줄의 오른쪽 끝이 아님'] if not k['row'] else []
    bad += ['범위 목록이 화면 밖으로 %dpx 잘림' % k['out']] if k['out'] > 1 else []
    bad += ['범위 목록이 단추 아래로 열리지 않음'] if not k['down'] else []
    bad += ['범위 목록을 열면 가로 넘침 %dpx' % k['wide']] if k['wide'] > 0 else []
    bad += ['지금 범위 표시가 %d개' % k['sel']] if k['sel'] != 1 else []
    bad += ['범위 항목 "%s" %s' % (x['t'], '높이 %dpx' % x['h'] if x['h'] < 39.5 else '가려짐') for x in k['opts'] if x['h'] < 39.5 or not x['hit']]
    bad += ['범위 목록: ' + x for x in k['fail']]
    return ['%s: %s' % (l, x) for x in bad]


RADIUS_KEEP = re.compile(r'brand-mark|bm-svg|hs-stage|ft-logo|hdr-|hdrCapsule|hdrBook')   # 로고와 머리글 ⚙ 묶음은 제 모양이 따로 있다(H04 · S26)
RADIUS_JS = r"""
() => {
  const want = { '12px': '.card.acc, .c34-thumb, .mtl-card, .ad-slot, .trk-menu, .theme-pop, .filter-pop, #pv3Menu, .axis-tip', '8px': '.hero-btn, .mw3-all, .ft-ico, #toTopBtn, .cf-open, .trk-opt, .theme-pop .thm, .theme-pop .lng, .pv3-opt, .fopt, .mp-btn-open, .mp-btn-close', '999px': '.hero-badge, .plainbar .cnt, .cf-chip, .trk-now, .pb-actions', '50%': '.bm-btn, .trk-dot' }, bad = new Set();
  for (const r in want) for (const e of document.querySelectorAll(want[r])) { const c = getComputedStyle(e); for (const k of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) if (c[k] !== r) { bad.add('.' + [...e.classList].slice(0, 2).join('.') + (e.id && !/^card-/.test(e.id) ? '#' + e.id : '') + ' ' + c[k] + ' ≠ ' + r); break; } }
  return [...bad];
}
"""


def radius_bad(root):
    """H10 코드: index.html 에 적힌 7~18px 모서리는 카드 12px 과 버튼 8px 뿐이다"""
    s, bad = open(os.path.join(root, 'index.html'), encoding='utf-8').read(), []
    for m in re.finditer(r'(?<![-\w])border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}"\']+)', s):
        odd = [x for x in re.findall(r'(?<![\d.])([\d.]+)px', m.group(1)) if 7 <= float(x) <= 18 and float(x) not in (8, 12)]
        a = s.rfind('{', 0, m.start())
        sel = re.split(r'[{}>]\s*|\*/', s[max(0, a - 400):a])[-1].strip()
        if odd and not RADIUS_KEEP.search(sel):
            bad.append('index.html:%d %s %s' % (s.count('\n', 0, m.start()) + 1, sel[-60:], m.group(1).strip()))
    return bad


def axis_static(R, root):
    """H09 자료: assets/home-timeline.json = 지금 공개된 작품"""
    import build_home_timeline as HT
    HT.ROOT = root
    try:
        bad = HT.diff()
    except (SystemExit, OSError, KeyError, ValueError) as e:
        bad = str(e).split('\n')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'H09 통합 연표 자료가 공개 작품과 다름 %d건' % len(bad) if bad else 'H09 통합 연표 자료 = 공개 작품',
          'python3 scripts/build_home_timeline.py 를 한 번 돌리고 함께 커밋하세요.' if bad else '역사 연대가 없어 뺀 작품: ' + ', '.join(HT.OUT), bad)


CLOCK_JS = r"""
() => [...document.querySelectorAll('#ambSt .amb-chip')].map(e => {
  const r = e.getBoundingClientRect(), b = { l: 0, t: 0, r: innerWidth, b: innerHeight };
  for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(c.overflowX + c.overflowY)) { const q = p.getBoundingClientRect(); b.l = Math.max(b.l, q.left); b.t = Math.max(b.t, q.top); b.r = Math.min(b.r, q.right); b.b = Math.min(b.b, q.bottom); } }
  return { t: e.textContent.trim(), cut: Math.max(0, Math.round(Math.max(b.l - r.left, b.t - r.top, r.right - b.r, r.bottom - b.b))), txt: Math.max(0, e.scrollWidth - e.clientWidth), y: Math.round(r.top) };
})
"""


def umbrella_static(R, root):
    """H04 의 나머지: 서명 자리는 한 곳에서만 정하고, 펼치기는 한 번뿐이며, 로딩 화면은 공용 우산과 같은 수치를 쓴다"""
    rd = lambda f: open(os.path.join(root, f), encoding='utf-8', errors='replace').read() if os.path.exists(os.path.join(root, f)) else ''
    # 로딩 화면에서 지붕에 맞은 숫자는 구르지 않고 튕긴다(사람이 2027-01-02 에 정함). 그 수치는 H08 의 지문이 지키고, 여기서는 분침만 견준다
    live, load, css, bad = rd('assets/usannote-logo-live.js'), rd('assets/usannote-loader.js'), rd('assets/shell/usn-shell.css'), []
    code = re.sub(r'/\*.*?\*/', '', live, flags=re.S)
    if live:
        if re.search(r'\b(?:flap|refold)\b|FOLD\s*=', code):
            bad.append('assets/usannote-logo-live.js: 우산을 다시 접는 코드가 있음(펼치기는 처음 한 번만)')
        if 'busy = !open' in code and len(re.findall(r'(?<![.\w])busy = ', code)) > 2:
            bad.append('assets/usannote-logo-live.js: 펼치는 동작이 다시 시작될 수 있음')
    if css:
        m = re.search(r'\n(html\.usn \.usn-wm\.usn-wm\{[^}]*\})', css)
        z = re.sub(r'\s', '', m.group(1)) if m else ''
        want = {'position:fixed': 'position:fixed', '오른쪽 max(12px, env(safe-area-inset-right))': 'max(12px,env(safe-area-inset-right,0px))', '아래 max(10px, env(safe-area-inset-bottom))': 'max(10px,env(safe-area-inset-bottom,0px))',
                '배경 투명': 'background:transparent', '테두리 0': 'border:0', '움직임 없음': 'transition:none', '이동 없음': 'translate:none'}
        bad += ['assets/shell/usn-shell.css: 서명에 %s 가 없음' % k for k, v in want.items() if v not in z]
        for f in sorted(glob.glob(os.path.join(root, '**', '*.css'), recursive=True) + glob.glob(os.path.join(root, '**', '*.html'), recursive=True)):
            rel = os.path.relpath(f, root)
            if rel.startswith(('_backup', '.git')):
                continue
            t = open(f, encoding='utf-8', errors='replace').read()
            if '.usn-wm' not in t:
                continue
            t, rules = re.sub(r'/\*.*?\*/', '', t, flags=re.S), []
            for m in re.finditer(r'\.usn-wm(?![\w-])', t):      # 선택자 앞뒤의 괄호까지만 본다. 글꼴이 박힌 큰 파일에서도 빠르다
                i, j = max(t.rfind(c, 0, m.start()) for c in '{}>'), t.find('{', m.end())
                if 0 < j < m.end() + 400 and '}' not in t[m.end():j]:
                    rules.append((t[i + 1:j], t[j + 1:t.find('}', j)]))
            for a in rules:
                own = rel == 'assets/shell/usn-shell.css' and '.usn-wm.usn-wm' in a[0]
                if not own and not re.search(r'\.usn-wm(?::{1,2}[\w-]+|\s+\w)[^,]*$', a[0].strip()) and re.search(r'(?:^|;|\s)(?:position|inset|top|right|bottom|left|margin[\w-]*|transform|translate|background[\w-]*|border[\w-]*|visibility|display)\s*:', a[1]):
                    bad.append('%s: 서명의 자리나 모양을 따로 바꿈 %s' % (rel, a[0].strip()[-60:]))
    if live and load:
        num = lambda rx, t: (re.search(rx, t) or [None, ''])[1].replace(' ', '')
        for k, a, b in (('분침', num(r'var TICK = \[([^\]]+)\]', live), num(r'var TICK = \[([^\]]+)\]', load)),):
            if not a or a != b:
                bad.append('로딩 화면의 우산이 공용 우산과 다름: %s %s ≠ %s' % (k, a or '없음', b or '없음'))
        if re.search(r"usl-km\{[^}]*infinite", load):
            bad.append('assets/usannote-loader.js: 펴진 뒤에도 시곗바늘이 계속 움직임')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'H04 우산 단일 기준 위반 %d건' % len(bad) if bad else 'H04 우산 단일 기준: 서명 고정·투명, 펼치기 1회, 로딩 화면과 같은 수치', '모양과 움직임은 assets/usannote-logo-live.js, 서명 자리는 assets/shell/usn-shell.css 의 1번에서만 바꿉니다.' if bad else '', bad)


# 서명 고정(H04). 자막을 짧게 · 1 · 2 · 3배로 바꾸고 숨기며 자리를 잰다. 서명을 가리는 글자와 단추도 찾는다
# 지도의 서명은 [전체화면] [화면 회전]과 한 묶음(.usn-wz) 안에 선다(S01). 그때는 묶음이 화면에 고정(fixed)돼 있어야 하고, 서명은 그 안에서 제자리(static)여야 한다. 그 밖의 쪽은 서명 자신이 fixed 여야 한다
WM_POS = "(w => { const z = w.parentElement, p = getComputedStyle(w).position; return z && z.matches('.usn-wz') ? (p === 'static' && getComputedStyle(z).position === 'fixed' ? 'fixed' : p + '(묶음 ' + getComputedStyle(z).position + ')') : p; })"
WM_JS = r"""() => { const s = document.querySelector('.usn-wm'); if (!s) return null; const a = s.getBoundingClientRect(), W = innerWidth, H = innerHeight, c = getComputedStyle(s), u = s.querySelector('[data-usan-live]');
  const op = e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const k = getComputedStyle(n); if (k.visibility === 'hidden' || k.display === 'none') return 0; o *= +k.opacity; } return o; };
  const hit = []; for (const e of document.querySelectorAll('button,input,#gvCap *,#cap,#card *,.uwb-chip *,#hint,#dock *,footer *')) { if (s.contains(e) || e.closest('#usLoader') || !e.getClientRects().length) continue;
    const rs = /^(BUTTON|INPUT)$/.test(e.tagName) ? [e.getBoundingClientRect()] : [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).flatMap(n => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()]; });
    for (const q of rs) { let l = q.left, t = q.top, r = q.right, b = q.bottom; for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflowY !== 'visible') { const z = n.getBoundingClientRect(); l = Math.max(l, z.left); t = Math.max(t, z.top); r = Math.min(r, z.right); b = Math.min(b, z.bottom); }
      const x0 = Math.max(l, a.left), x1 = Math.min(r, a.right), y0 = Math.max(t, a.top), y1 = Math.min(b, a.bottom); if (x1 - x0 < 1 || y1 - y0 < 1 || op(e) < .1) continue;
      const p = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2); if (p && !s.contains(p) && !p.contains(e) && !e.contains(p) && getComputedStyle(e).pointerEvents !== 'none') continue;      /* 막대 뒤로 지나가는 본문 */
      hit.push((e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' ' + (e.textContent || '').trim().slice(0, 14)); break; } }
  const rings = [a.left, a.top, a.right, a.bottom].map(v => Math.round(v * 10) / 10); return { at: rings, r: W - a.right, b: H - a.bottom, pos: WM_POS(s), seen: op(s), rain: u ? u.getAttribute('data-usan-live') : '', hit: [...new Set(hit)].slice(0, 4) }; }""".replace('WM_POS', WM_POS)
# 재생 중인 작품은 자막을 곧 다시 쓴다. 지도는 원래 자막 글(#gvCapMain)을 잠깐 감추고 같은 자리에 같은 글꼴의 시험 글을 세운다.
# 그 밖의 편은 글이 바뀌면 시험 글로 되돌리되, 서로 끝없이 되쓰지 않게 50ms 에 40번까지만 한다. 돌려주는 값은 자막의 높이(줄 수가 정말 바뀌었는지 본다)
WM_CAP = """async n => { if (window.__sgT) { __sgT.disconnect(); clearInterval(window.__sgI); } const m = document.querySelector('#gvCapMain'), old = document.querySelector('#sgCap'); if (old) old.remove(); if (m) m.style.removeProperty('display'); if (n === null) return 0;
  let t = n ? '자막이 길어져도 서명은 움직이지 않습니다. '.repeat(n * 2) : '짧은 자막', Q = '#cap,#card p,#card .desc,.cardx .desc,#hint,.uwb-chip p'; let left = 40, c = document.querySelector('#cap');
  if (m && m.getClientRects().length) { const k = getComputedStyle(m); c = document.createElement('div'); c.id = 'sgCap'; c.textContent = t; c.style.cssText = 'display:block;font:' + k.font + ';text-align:' + k.textAlign + ';word-break:' + k.wordBreak; m.after(c); m.style.setProperty('display', 'none', 'important'); }
  if (!m && c && n && c.getClientRects().length) { const old = c.textContent, hi = () => { const g = document.createRange(); g.selectNodeContents(c); return new Set([...g.getClientRects()].map(r => Math.round(r.top))).size; }; c.textContent = t; while (hi() > n && t.length > 8) { t = t.slice(0, -3); c.textContent = t; } c.textContent = old; }      /* 글자가 큰 편: n 줄에 맞춰 줄인다 */
  const put = () => left-- > 0 && document.querySelectorAll(Q).forEach(e => { if (e.getClientRects().length && e.textContent !== t) e.textContent = t; }); put(); window.__sgI = setInterval(() => { left = 40; put(); }, 50);
  window.__sgT = new MutationObserver(put); document.querySelectorAll('#cap,#card,.cardx,#hint,.uwb-chip').forEach(e => __sgT.observe(e, { childList: true, characterData: true, subtree: true })); await new Promise(r => setTimeout(r, 60));
  if (!c || !c.getClientRects().length) return 0; const g = document.createRange(); g.selectNodeContents(c); return Math.round(g.getBoundingClientRect().height); }"""


async def sign_check(p, at, out):
    """한 화면에서 자막을 네 가지 길이로 바꾸며 서명의 자리를 잰다. 어긋난 것을 out 에 적는다"""
    seat, tall = None, set()
    for n in (None, 0, 1, 2, 3):
        if n is not None:
            tall.add(await p.evaluate(WM_CAP, n))
        for wait in ((0, 400) if n is not None else (400,)):      # 바뀌는 순간과 자리 잡은 뒤
            await p.wait_for_timeout(wait)
            d = await p.evaluate(WM_JS)
            if not d or d['seen'] < .5:
                out.append('%s: 서명이 보이지 않음' % at)
                return
            if seat is None:
                seat = d
                if d['pos'] != 'fixed' or abs(d['r'] - 12) > 1 or abs(d['b'] - 10) > 1:
                    out.append('%s: 오른쪽 %.0fpx · 아래 %.0fpx · %s (fixed 12px · 10px 이어야 함)' % (at, d['r'], d['b'], d['pos']))
                if d['rain'] not in ('on', 'paused'):
                    out.append('%s: 우산에 0·1 비가 없음' % at)
            elif d['at'] != seat['at']:
                out.append('%s: 자막이 바뀌자 서명이 움직임 %s → %s' % (at, seat['at'], d['at']))
                return
            if wait and d['hit']:
                out.append('%s: 서명과 겹침 %s' % (at, ', '.join(d['hit'])))
                await p.evaluate(WM_CAP, None)
                return
    await p.evaluate(WM_CAP, None)
    if tall != {0} and len(tall) < 3:                           # 자막이 있는 화면인데 줄 수가 바뀌지 않았으면 확인한 것이 아니다
        out.append('%s: 자막 줄 수를 바꾸지 못해 확인하지 못함(높이 %s)' % (at, sorted(tall)))


def old_mark_static(R, root):
    """브라우저로 열지 않는 쪽·스크립트까지, 옛 우산 지붕을 노랗게 칠한 코드"""
    hit = []
    fs = [f for x in ('*.html', '*.js', '*.svg') for f in glob.glob(os.path.join(root, '**', x), recursive=True)]
    for f in sorted(fs):
        rel = os.path.relpath(f, root)
        if rel.startswith(('_backup', 'scripts', '.git')):
            continue
        s = open(f, encoding='utf-8', errors='replace').read()
        hit += ['%s: 옛 서명 우산' % rel] * len(re.findall(r'M3 24C3 15', s))      # 2026-12-31 에 폐기한 노란 서명. 색을 CSS 로 칠해 도형으로 찾는다
        for m in re.finditer(r'<svg\b[^>]*>(?:(?!</svg>).){0,900}?<path\b([^>]*\bd=\\?["\']M(?:14 38c0-10 8-18|32 20c10 0 18 8)[^>]*)>', s, flags=re.S):
            tag = m.group(0)
            c = re.search(r'fill=\\?["\'](#[0-9a-fA-F]{3,6}|gold|yellow|currentColor)', m.group(1)) or re.search(r'^<svg\b[^>]*fill=\\?["\'](#[0-9a-fA-F]{3,6}|gold|yellow)', tag)
            if not c:
                continue
            v = c.group(1)
            if v[0] == '#':
                v = ''.join(x * 2 for x in v[1:]) if len(v) == 4 else v[1:]
                rr, g, b = (int(v[i:i + 2], 16) for i in (0, 2, 4)) if len(v) == 6 else (0, 0, 0)
                if not (rr > 190 and g > 140 and b < 150 and rr - b > 70):
                    continue
            elif v == 'currentColor':
                continue
            hit.append('%s: fill %s' % (rel, c.group(1)))
        # 2027-01-01 에 폐기한 모양: 앱 아이콘(금테 상자)을 페이지 안에 그림으로 넣은 것, 금색 손잡이를 단 상자 우산
        if not rel.startswith('icons'):
            hit += ['%s: 금테 상자 아이콘을 페이지에 넣음' % rel for g in re.findall(r'<img\b[^>]{0,300}', s) if re.search(r'src=\\?["\'](?:[^"\']*(?:icon|favicon)(?:-bv\d)?\.svg|\{\{ICON\}\})|icons/icon', g)]
            hit += ['%s: 옛 변형 우산(손잡이만 금색)' % rel] * len(re.findall(r'M256 116 ?C158 116', s))
            if not rel.startswith(('favicon', 'assets/brand')):
                hit += ['%s: 테두리 상자를 두른 우산' % rel for g in re.findall(r'<svg\b.{0,6000}?</svg>', s, flags=re.S) if re.search(r'<rect\b[^>]*\brx=', g) and re.search(r'\bd=\\?["\']M(?:14 38c0-10|32 20c10 0)', g)]
    umbrella_static(R, root)
    n = Counter(hit)
    R.add('규격', RED if n else GRN, '사이트 전체', 'H04 구형 노란 채움 우산을 직접 칠한 코드 %d곳' % sum(n.values()) if n else 'H04 구형 노란 채움 우산 코드 0', '', ['%s%s' % (k, ' ×%d' % c if c > 1 else '') for k, c in n.items()])


SIGN_FILL = {'discovery-3d.html': 'world_history', 'worldciv-3d.html': 'world_history', 'korea-3d.html': 'world_history', 'crusades-3d.html': 'war', 'roman-empire-3d.html': 'war', 'ww1-3d.html': 'war', 'ww2-3d.html': 'war',
             'bible-3d.html': 'religion_civ', 'moneypower-3d.html': 'economy'}   # S12 · S25: 서명을 영상 그림 안에 그리는 3D 영상 쪽 → theme-map.json 의 분류
SIGN_INK = '#D3D7DE'   # S25 서명의 연회색


def film_clock_static(R, root):
    """A04: 나레이션이 나오는 동안 3D 영상의 시각은 audio.currentTime 이다. tick 이 player.js 의 __U3D_CLOCK 을 묻는지 본다"""
    bad, n = [], 0
    for f in sorted(glob.glob(os.path.join(root, '*-3d.html'))):
        t = open(f, encoding='utf-8').read()
        if 'window.__U3D=' not in t:
            continue
        n += 1
        m = re.search(r'function tick\(now\)\s*\{.*?\n?\}', t, re.S)
        if not m or '__U3D_CLOCK(clockT)' not in m.group(0):
            bad.append('%s: 영상의 시계가 나레이션(__U3D_CLOCK)을 따르지 않음' % os.path.basename(f))
    p = os.path.join(root, 'assets/usannote-3d/player.js')
    if os.path.exists(p):
        m = re.search(r'W\.__U3D_CLOCK = function.*?\n  \};', open(p, encoding='utf-8').read(), re.S)
        if not m or 'audio.currentTime' not in m.group(0):
            bad.append('assets/usannote-3d/player.js: __U3D_CLOCK 이 audio.currentTime 을 돌려주지 않음')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'A04 3D 영상이 나레이션의 시각을 따르지 않음 %d곳' % len(bad) if bad else 'A04 3D 영상 %d편의 시계가 audio.currentTime 하나' % n, '', bad)


def sign_static(R, root):
    """S12 · S13 · S25. 홈 목록 밖의 3D 영상 쪽이라 브라우저 검사 목록에 없다. 파일의 코드로 본다"""
    cats = {}
    rd = lambda rel: open(os.path.join(root, rel), encoding='utf-8', errors='replace').read() if os.path.isfile(os.path.join(root, rel)) else ''
    try:
        cats = json.load(open(os.path.join(root, 'assets', 'theme-map.json'), encoding='utf-8')).get('categories', {})
    except (OSError, ValueError):
        pass
    bad, old, films = [], [], 0
    for rel, cat in SIGN_FILL.items():
        s, col = rd(rel), cats.get(cat, {}).get('color', '')
        if not s:
            continue
        films += 1
        m = re.search(r"BRAND=window\.UsanWatermark&&UsanWatermark\.film\(gl,'(#[0-9a-fA-F]{6})'", s)
        if not m or m.group(1).lower() != col.lower():
            bad.append('%s: 그림 안 서명 %s ≠ %s 60%%' % (rel, m.group(1) if m else '채움 없음', col))
        if rel == 'discovery-3d.html':
            m = re.search(r'#u3dWm svg path:first-child\{fill:(#[0-9a-fA-F]{6});fill-opacity:([\d.]+)', s)
            if not m or m.group(1).lower() != col.lower() or float(m.group(2)) != .6:
                bad.append('%s: 화면 서명 %s ≠ %s 60%%' % (rel, m.groups() if m else '채움 없음', col))
            m = re.search(r'#u3dWm b\{opacity:([\d.]+)', s)
            if not m or not .45 <= float(m.group(1)) <= .55 or not re.search(r'#u3dWm\{[^}]*color:' + SIGN_INK, s) or 'UsanLogoLive.mount(wm.firstChild)' not in s:
                old.append('%s: 화면 서명이 연회색 45~55%%가 아니거나 우산이 움직이지 않음' % rel)
        src = [s.find(x) for x in ('<script src="assets/usannote-logo-live.js', '<script src="assets/usannote-watermark.js', 'BRAND=')]
        if min(src) < 0 or src != sorted(src) or not re.search(r'put\(BRAND\.at\(t-\(HK\.shots\?HK\.dur-CUT:0\)\),', s):
            old.append('%s: 그림 안 서명이 움직이는 공용 서명(usannote-watermark.js)이 아님' % rel)
    if films:
        R.add('규격', RED if bad else GRN, '사이트 전체', 'S12 서명 우산 안쪽 색이 다름 %d건' % len(bad) if bad else 'S12 서명 우산 안쪽 = 작품 색 60%', '', bad)
    wm, css = rd('assets/usannote-watermark.js'), rd('assets/shell/usn-shell.css')
    m = re.search(r"INK = '(#[0-9a-fA-F]{6})', TEXT = ([\d.]+), LINE = ([\d.]+), FILL = ([\d.]+)", wm)
    if films and (not m or m.group(1).upper() != SIGN_INK or not .45 <= float(m.group(2)) <= .55 or float(m.group(4)) != .6):
        old.append('assets/usannote-watermark.js: 색이나 투명도가 다름 %s' % (m.groups() if m else '(없음)',))
    if css:
        m = re.search(r'\.usn-wm b\{[^}]*opacity:([\d.]+)', css)
        if not m or not .45 <= float(m.group(1)) <= .55 or not re.search(r'html\.usn \.usn-wm\.usn-wm\{[^}]*color:%s; opacity:1;' % SIGN_INK, css) or not re.search(r'\.usn-umb\{[^}]*--usan-line:#D3D7DE; --usan-lo:\.55;[^}]*--usan-hands:none', css):
            old.append('assets/shell/usn-shell.css: 서명 글씨가 %s 45~55%%가 아님' % SIGN_INK)
    core = rd('assets/core-v3.js')
    if core and (not re.search(r'#ucBrand\{[^}]*color:%s;' % SIGN_INK, core) or '#ucBrand b{opacity:.5;' not in core or 'UsanLogoLive.mount(el.Brand.firstChild)' not in core):
        old.append('assets/core-v3.js: 지도 촬영 화면(?clean=1)의 서명이 다름')
    if films or css or core:
        R.add('규격', RED if old else GRN, '사이트 전체', 'S25 서명 색이나 움직임이 다름 %d건' % len(old) if old else 'S25 서명: 연회색 글씨 50%, 움직이는 우산', '', old)
    # 공용 셸: 안쪽은 작품 색(--usn-cat, usn-shell.js 의 genre) 60%, 바탕과 테두리는 없다. 화면에 그려진 색은 S19 가 잰다
    sh, lg = (open(os.path.join(root, p), encoding='utf-8', errors='replace').read() if os.path.isfile(os.path.join(root, p)) else '' for p in ('assets/shell/usn-shell.js', 'assets/usannote-logo-live.js'))
    cs = open(os.path.join(root, 'assets/shell/usn-shell.css'), encoding='utf-8', errors='replace').read() if os.path.isfile(os.path.join(root, 'assets/shell/usn-shell.css')) else ''
    bad = [n for n, ok in (('usn-shell.js: 서명에 0·1 비를 붙이지 않음', 'UsanLogoLive.mount(e,o)' in sh and 'bare:true,once:' in sh and '<span class="usn-umb"' in sh), ('usn-shell.css: 서명 우산 안쪽이 작품 색 60%가 아님', bool(re.search(r'\.usn-umb\{[^}]*--usan-fill:var\(--usn-cat,transparent\);', cs))), ('usannote-logo-live.js: 안쪽 색이 60%가 아님', 'dome: mixHex(c, base, .6)' in lg), ('usn-shell.css: 서명 바탕이 투명하지 않거나 position: fixed 가 아님', re.search(r'html\.usn \.usn-wm\.usn-wm\{ position:fixed;[^}]*background:transparent;', cs))) if not ok]
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S12 공용 셸의 서명 규격이 다름 %d건' % len(bad) if bad else 'S12 공용 셸 서명: 작품 색 60% · 바탕 없음', '', bad)
    f = os.path.join(root, 'discovery-3d.html')
    if os.path.isfile(f):
        s = open(f, encoding='utf-8', errors='replace').read()
        bad = [n for n, rx in (('⚙ 없음(USN_GEAR)', r'window\.USN_GEAR\(\{'), ('⚙ 왼쪽에 🔍 없음(find:true)', r'window\.USN_GEAR\(\{[^\n]*find:true'), ('공용 셸을 부르지 않음', r'<script src="assets/shell/usn-shell\.js'), ('그래픽 버전 단추 없음(#oeGfx)', r'<button[^>]*id="oeGfx"[^>]*role="switch"'),
                               ('한 번 누름으로 바뀌지 않음', r"gx\.addEventListener\('click',function\(\)\{pick\(!ultra\(\)\);\}\)"), ('바다 장면 연결 없음', r'WORLD\.film\(gl,')) if not re.search(rx, s)]
        R.add('규격', RED if bad else GRN, '사이트 전체', 'S13 대항해시대 3D 오른쪽 위 단추가 빠짐 %d건' % len(bad) if bad else 'S13 대항해시대 3D: ⚙ 와 그래픽 버전 단추 있음', '', bad)


def films_static(R, root):
    """S27. 추천 영화에는 팝업에서 바로 재생할 영상(yt)과 확인한 채널(ch)이 있는 것만 싣는다. 검색 결과로 내보내지 않는다"""
    f = os.path.join(root, 'assets', 'films', 'usn-films.js')
    if not os.path.isfile(f):
        return
    s, bad = open(f, encoding='utf-8', errors='replace').read(), []
    rows = {m.group(1): m.group(2) for m in re.finditer(r'^  (\w+): \{ y: \d{4},([^\n]*)$', s, re.M)}
    for k, v in rows.items():
        if not re.search(r"\byt: '[\w-]{11}'", v):
            bad.append('%s: 재생할 영상 ID 가 없음. 이 영화를 빼거나 공식 예고편을 넣으세요' % k)
        elif not re.search(r"\bch: '[^']+'", v):
            bad.append('%s: 확인한 채널 이름(ch)이 없음' % k)
    if re.search(r'youtube\.com/results|search_query', s):
        bad.append('YouTube 검색 결과로 나가는 링크가 있음')
    block = re.search(r'var SETS = \{(.*?)\};', s, re.S)
    sets = {m.group(1): re.findall(r"'(\w+)'", m.group(2)) for m in re.finditer(r'(\w+): \[([^\]]*)\]', block.group(1))} if block else {}
    for k, v in sets.items():
        bad += ['묶음 %s: 영화 목록에 없는 이름 %s' % (k, x) for x in v if x not in rows]
        if not v:
            bad.append('묶음 %s: 영화가 없음' % k)
    if not rows or not sets:
        bad.append('영화 목록을 읽지 못함')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S27 바로 재생되지 않는 추천 영화 %d건' % len(bad) if bad else 'S27 추천 영화 %d편 모두 팝업에서 바로 재생' % len(rows), '', bad)
MARK_WORD = r'(?:usannote(?:\.com)?|usan ?note|우산노트)'
OLD_PDF = re.compile(r'^\W*' + MARK_WORD, re.I)


def pdf_words(f):
    """PDF 의 낱말 [(쪽, 왼쪽, 위, 오른쪽, 아래) 0~1, 글]. 읽을 도구가 없으면 None"""
    try:
        import pymupdf
        with pymupdf.open(f) as d:
            return [(i + 1, w[0] / p.rect.width, w[1] / p.rect.height, w[2] / p.rect.width, w[3] / p.rect.height, w[4]) for i, p in enumerate(d) for w in p.get_text('words')]
    except ImportError:
        pass
    if not shutil.which('pdftotext'):
        return None
    t, out, n, W, H = subprocess.run(['pdftotext', '-bbox', f, '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout, [], 0, 1, 1
    for m in re.finditer(r'<page width="([\d.]+)" height="([\d.]+)"|<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">([^<]*)<', t):
        if m.group(1):
            n, W, H = n + 1, float(m.group(1)), float(m.group(2))
        else:
            x0, y0, x1, y1 = map(float, m.groups()[2:6])
            out.append((n, x0 / W, y0 / H, x1 / W, y1 / H, m.group(7)))
    return out


def old_og(im, tpl):
    """공유 그림 왼쪽 아래에 옛 usannote.com 글자가 박혀 있으면 닮은 정도(0~1)"""
    import numpy as np
    w = 1200
    im = im.convert('L').resize((w, max(1, round(im.height * w / im.width))))
    a = np.asarray(im, dtype=np.float32)[int(im.height * .8):, 40:420]
    best = 0
    for t in tpl:
        if a.shape[0] < t.shape[0]:
            continue
        v = np.lib.stride_tricks.sliding_window_view(a, t.shape)
        z = t - t.mean()
        num = np.einsum('ijkl,kl->ij', v, z, optimize=True)
        den = np.sqrt(np.maximum((v.astype(np.float64) ** 2).sum((2, 3)) - v.mean((2, 3)) ** 2 * t.size, 1)) * np.sqrt((z ** 2).sum())
        best = max(best, float((num / den).max()))
    return best


def corner_static(R, root):
    """S28 파일 쪽: 서명을 따로 그리는 코드, 왼쪽 아래로 보내는 CSS, PDF, 공유 그림"""
    bad, note, n = [], [], Counter()
    skip = ('_backup', 'scripts', '.git', 'blog', 'docs')
    fs = [os.path.relpath(f, root) for x in ('*.html', '*.js', '*.css') for f in glob.glob(os.path.join(root, '**', x), recursive=True)]
    for rel in sorted(fs):
        if rel.startswith(skip) or rel == 'assets/usannote-watermark.js':
            continue
        s = open(os.path.join(root, rel), encoding='utf-8', errors='replace').read()
        n['코드'] += 1
        for m in re.finditer(r"""fillText\(\s*['"]usannote\.com|ops\.push\(\[['"]usannote\.com|\btext\((?:[^\n;]{0,60}\|\|)?['"](?:usannote\.com|USANNOTE)['"]""", s, re.I):
            bad.append('%s:%d 서명을 따로 그림 %s' % (rel, s.count('\n', 0, m.start()) + 1, m.group(0)[:50]))
        for m in re.finditer(r'(?<![\w-])(?:#uw|#wm|#usnWm|#fsWm|#u3dWm|\.wm|\.usn-wm|\.usn-sgn)(?:\[[^\]{}]*\]|\.[\w-]+|:not\([^){}]*\))*\s*\{([^{}]{0,700})\}', s):
            v = {k: re.findall(r'(?<![\w-])%s\s*:\s*([^;!}]+)' % k, m.group(1)) for k in ('left', 'bottom', 'right')}
            on = lambda k: bool(v[k]) and v[k][-1].strip() != 'auto'
            if on('left') and on('bottom') and not on('right'):
                bad.append('%s:%d 왼쪽 아래 자리 %s' % (rel, s.count('\n', 0, m.start()) + 1, m.group(0)[:90]))
    for f in sorted(glob.glob(os.path.join(root, '*.pdf')) + glob.glob(os.path.join(root, 'pdf', '**', '*.pdf'), recursive=True)):
        rel, ws = os.path.relpath(f, root), pdf_words(f)
        if ws is None:
            note.append('%s: PDF 를 읽는 도구(pymupdf · pdftotext)가 없어 확인하지 못함' % rel)
            continue
        n['PDF'] += 1
        hit = sorted({p for p, x0, y0, x1, y1, t in ws if y0 > .93 and x0 < .2 and OLD_PDF.match(t)})
        if hit:
            bad.append('%s: 왼쪽 아래 글자 표시 · %s쪽' % (rel, ', '.join(map(str, hit[:12]))))
    tf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa_rules', 'old_mark_og.png')
    try:
        import numpy as np
        from PIL import Image
        t = np.asarray(Image.open(tf).convert('L'), dtype=np.float32)
        tpl = [t[:22], t[22:, :187]]
        for d in ('assets/og', 'museum/img', 'specials/img', 'img'):
            for f in sorted(glob.glob(os.path.join(root, d, '*.*'))):
                if not f.endswith(('.jpg', '.png', '.webp')):
                    continue
                with Image.open(f) as im:
                    if im.width < 600 or im.width < im.height:
                        continue
                    n['그림'] += 1
                    k = old_og(im, tpl)
                if k > .7:
                    bad.append('%s: 왼쪽 아래에 옛 글자 표시(닮음 %.2f)' % (os.path.relpath(f, root), k))
    except (ImportError, OSError) as e:
        note.append('공유 그림을 확인하지 못함: %s' % e)
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S28 왼쪽 아래 구형 표시 %d곳(파일)' % len(bad) if bad else 'S28 왼쪽 아래 구형 표시 0 (코드 %d개 · PDF %d개 · 공유 그림 %d장)' % (n['코드'], n['PDF'], n['그림']), '', bad)
    if note:
        R.add('규격', YEL, '사이트 전체', 'S28 확인하지 못한 출력물 %d건' % len(note), '', note)


MARK_JS = r"""() => { const W = innerWidth, H = innerHeight, old = [], ink = [], sign = [];
  const info = e => { let a = 1, fx = false, show = true; for (let p = e; p; p = p.parentElement || (p.getRootNode().host || null)) { if (p.nodeType !== 1) continue; const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden') show = false; a *= +c.opacity; if (/fixed|absolute|sticky/.test(c.position)) fx = true; } return { a, fx, show }; };
  const low = b => b.width > 2 && b.height > 2 && b.bottom > 0 && b.top < H && b.right > 0 && b.left < W && (b.left + b.right) / 2 < W * .42 && (b.top + b.bottom) / 2 > H * .6;
  const nm = e => e.id ? '#' + e.id : e.getAttribute('class') ? '.' + e.getAttribute('class').split(' ')[0] : e.tagName.toLowerCase();
  const walk = root => { const t = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n; while ((n = t.nextNode())) {
    if (n.nodeType === 1) { if (n.shadowRoot) walk(n.shadowRoot); if (n.tagName.toLowerCase() === 'path' && /^M ?(14 38c0-10 8-18|32 (19\.15|20)c1|3 24C3 15)/.test(n.getAttribute('d') || '') && !n.closest('#usLoader,#usanSplash')) { const g = n.ownerSVGElement, i = info(g); if (i.show && i.fx && i.a > .02 && low(g.getBoundingClientRect())) old.push('우산 ' + nm(g.parentElement || g)); } continue; }
    if (!/^[\s☂️·|©]*(usannote(\.com)?|usan ?note|우산노트)[\s·|]*$/i.test(n.data)) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|TITLE)$/.test(e.tagName) || e.closest('#usLoader,#usanSplash')) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(), i = info(e); if (i.show && i.fx && i.a > .02 && low(b)) old.push('글자 "' + n.data.trim() + '" ' + nm(e) + ' (' + Math.round(b.left) + ', ' + Math.round(b.top) + ')'); } };
  walk(document);
  for (const w of document.querySelectorAll('.usn-wm,#u3dWm,a#wm')) { const b = w.querySelector('b'), g = w.querySelector('svg'), q = w.getBoundingClientRect(); if (!b || !g || w.hidden) continue; const c = getComputedStyle(b), s = getComputedStyle(g); sign.push([Math.round(q.left), Math.round(q.top)]);
    if (c.color !== 'rgb(211, 215, 222)') ink.push('글씨 색 ' + c.color); if (+c.opacity < .45 || +c.opacity > .55) ink.push('글씨 불투명도 ' + c.opacity); if (c.fontWeight !== '700') ink.push('글씨 굵기 ' + c.fontWeight); if (+getComputedStyle(w).opacity !== 1 && !w.getAnimations().length) ink.push('서명 전체의 투명도 ' + getComputedStyle(w).opacity); if (s.stroke !== 'rgb(211, 215, 222)' || Math.abs(s.strokeOpacity - .55) > .01) ink.push('우산 선 ' + s.stroke + ' ' + s.strokeOpacity);
    if (q.width && (q.left + q.right) / 2 < W / 2) old.push('서명이 왼쪽에 있음 (' + Math.round(q.left) + ', ' + Math.round(q.top) + ')'); }
  return { old, ink, sign }; }"""


async def corner_spec(args, R, base, root):
    """S28 · S25 화면 쪽: 블로그를 뺀 모든 쪽 × 세 화면. 그리기는 기다리지 않고 자리와 색만 본다"""
    from playwright.async_api import async_playwright
    ps = sorted(os.path.relpath(f, root).replace(os.sep, '/') for x in ('*.html', 'museum/*.html', 'specials/*.html', 'assets/relics/*.html') for f in glob.glob(os.path.join(root, x)))
    if args.only:
        ps = [p for p in ps if args.only in p]
    old, ink, lost, seen = [], [], [], 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
        sem = asyncio.Semaphore(2)

        async def one(path):
            nonlocal seen
            async with sem:
                c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', has_touch=True)
                p = await c.new_page()
                try:
                    await p.goto(base + '/' + path, wait_until='domcontentloaded', timeout=90000)
                    if await p.evaluate('!!document.querySelector("script[src*=usn-shell]")'):
                        try:
                            await p.wait_for_function("document.querySelector('.usn-wm,#u3dWm')", timeout=30000)
                        except Exception:
                            pass                                 # 홈과 목록 쪽에는 서명이 없다
                    for W, H in ((390, 844), (844, 390), (1440, 900)):
                        await p.set_viewport_size(dict(width=W, height=H))
                        await p.wait_for_timeout(900)
                        r = await p.evaluate(MARK_JS)
                        at = '%s %d×%d' % (path, W, H)
                        old.extend('%s: %s' % (at, x) for x in r['old'])
                        ink.extend('%s: %s' % (at, x) for x in r['ink'])
                        seen += len(r['sign'])
                except Exception as e:
                    lost.append('%s: 확인하지 못함 (%s)' % (path, str(e).split('\n')[0][:120]))
                await c.close()
        await asyncio.gather(*[one(x) for x in ps])
        await b.close()
    bad = old + lost
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S28 왼쪽 아래 구형 표시 %d곳(화면)' % len(bad) if bad else 'S28 왼쪽 아래 구형 표시 0 (%d쪽 × 세 화면)' % len(ps), '', bad)
    R.add('규격', RED if ink else GRN, '사이트 전체', 'S25 화면의 서명 글씨가 규격과 다름 %d곳' % len(ink) if ink else 'S25 화면의 서명 글씨 연회색 50%% (%d곳)' % seen, '', ink)


def ask_static(R, root):
    """S29. 작품마다 단추를 부르는지, 버전이 하나인지, 링크 속성과 AI 4종 주소(scripts/test_ask.js)가 맞는지 파일로 본다"""
    bad, vers = [], {}
    pages = [p for d, rx in (('', r'(?:[\w-]+-map|[\w-]+-3d|index)\.html$'), ('museum', r'(?:[\w-]+-3d|cosmic-zoom)\.html$'), ('specials', r'(?:[\w-]+-3d|index)\.html$'))
             for p in sorted(glob.glob(os.path.join(root, d, '*.html'))) if re.match(rx, os.path.basename(p))]
    for p in pages:
        s, rel = open(p, encoding='utf-8', errors='replace').read(), os.path.relpath(p, root).replace(os.sep, '/')
        if re.search(r'<meta[^>]+name="robots"[^>]+noindex', s):   # 공개하지 않은 쪽
            continue
        m = re.search(r'<script src="(?:\.\./)?assets/usannote-ask\.js\?v=([\w.]+)" defer></script>', s)
        if m:
            vers.setdefault(m.group(1), rel)
        else:
            bad.append('%s: 단추를 부르지 않음' % rel)
    if len(vers) > 1:
        bad.append('?v= 값이 여러 개: ' + ', '.join('%s(%s)' % x for x in vers.items()))
    f = os.path.join(root, 'assets', 'usannote-ask.js')
    if os.path.isfile(f):
        s = open(f, encoding='utf-8').read()
        bad += ['usannote-ask.js: %s' % n for n, rx in (('새 탭 링크에 noopener noreferrer 가 없음', r'target="_blank" rel="noopener noreferrer"'), ('공용 뒤로 가기에 연결되지 않음', r"USN_BACK\.add\(\{ id: 'ask'"), ('촬영 화면(clean=1)에서 숨기지 않음', r"get\('clean'\)")) if not re.search(rx, s)]
        try:
            t = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ask.js'), f], capture_output=True, text=True, timeout=60)
            if t.returncode:
                bad.append('단위 검사 실패: ' + ' '.join((t.stderr or t.stdout).split())[:300])
        except (OSError, subprocess.TimeoutExpired) as e:
            bad.append('단위 검사를 돌리지 못함(node 필요): %s' % e)
    else:
        bad.append('assets/usannote-ask.js: 파일 없음')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S29 AI로 더 묻기 위반 %d건' % len(bad) if bad else 'S29 AI로 더 묻기: %d쪽에 있고 AI 4종 주소 정상' % len(pages), '', bad)


def touch_static(R, root):
    """S32. 쪽 안의 <style> 이나 그 쪽이 부르는 css·js 에 html,*{…transparent!important} 한 줄이 있는지 보고, 누르는 동안 바탕을 칠하는 규칙을 찾는다"""
    off = re.compile(r'(?:^|[\s}/>\'"])html,\*\{-webkit-tap-highlight-color:transparent!important\}')
    skip, seen, bad, n = ('_backup', 'scripts', '.git', 'docs', 'assets'), {}, [], 0

    def has(f):
        if f not in seen:
            seen[f] = os.path.isfile(f) and bool(off.search(open(f, encoding='utf-8', errors='replace').read()))
        return seen[f]
    fs = sorted(os.path.relpath(f, root).replace(os.sep, '/') for x in ('*.html', '*.js', '*.css') for f in glob.glob(os.path.join(root, '**', x), recursive=True))
    for rel in fs:
        if not rel.endswith('.html') or rel.startswith(skip):
            continue
        n += 1
        f = os.path.join(root, rel)
        if not has(f):
            s = open(f, encoding='utf-8', errors='replace').read()
            refs = re.findall(r'<(?:link|script)\b[^>]*?(?:href|src)="([^"?#:]+\.(?:css|js))[?"#]', s)
            if not any(has(os.path.normpath(os.path.join(root, u.lstrip('/')) if u.startswith('/') else os.path.join(os.path.dirname(f), u))) for u in refs):
                bad.append('%s: 누름 강조색을 끄지 않음' % rel)
    for rel in fs:
        if rel.startswith(('_backup', 'scripts', '.git')):
            continue
        s = open(os.path.join(root, rel), encoding='utf-8', errors='replace').read()
        for m in re.finditer(r'(?<!forced-colors):active\b[^{};]{0,200}\{([^{}]{0,300})\}', s):
            v = re.search(r'(?<![\w-])(?:background(?:-color)?|box-shadow|outline|filter)\s*:(?!\s*(?:none|transparent|0\b|inherit))[^;}]+', m.group(1))
            if v:
                bad.append('%s:%d 누르는 동안 칠함 %s' % (rel, s.count('\n', 0, m.start()) + 1, v.group(0)[:60]))
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S32 누를 때 번쩍임 위반 %d건' % len(bad) if bad else 'S32 누를 때 번쩍임 0: %d쪽' % n, '누른 표시는 눌린 단추 자신의 opacity .78 만 씁니다.' if bad else '', bad)


# 첫 ▶ 1탭에 소리(A06). 다른 검사는 자동재생 제한을 끄고 돌아서 이 버그를 볼 수 없다. 여기서는 제한을 켜고, 상태도 '사용자 조작'으로 세지 않는 방법(CDP)으로만 읽는다
SOUND_INIT = """(() => { if (window.top !== window) return; const P = HTMLMediaElement.prototype, g = k => Object.getOwnPropertyDescriptor(P, k).get, G = { paused: g('paused'), muted: g('muted'), vol: g('volume'), t: g('currentTime') }, L = [], play = P.play; let tap = false, sync = null;
  ['click', 'touchend'].forEach(k => addEventListener(k, e => { if (e.isTrusted) { tap = true; setTimeout(() => { tap = false; }, 0); } }, true));
  P.play = function () { if (this.tagName === 'AUDIO') { if (!L.includes(this)) L.push(this); if (sync === null && navigator.userActivation.hasBeenActive) sync = tap; } return play.apply(this, arguments); };
  window.__qaSound = () => { const q = s => document.querySelector(s), m = q('#uxAudioBtn'), f = q('#u3dSound'), b = m || f, S = window.USAN_SOUND; return { icon: !!b && (m ? m.dataset.on === '1' : f.getAttribute('aria-pressed') === 'true'), voice: m ? !(S && S.state().novoice) : !!f && f.getClientRects().length > 0, sync, els: L.map(e => ({ paused: G.paused.call(e), muted: G.muted.call(e), vol: G.vol.call(e), t: G.t.call(e) })) }; };
  window.__qaHit = s => { const b = q => document.querySelector(q), e = b(s); if (!e || e.disabled) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return r.width > 8 && h && (h === e || e.contains(h)) ? [x, y] : null; }; })();"""


def sound_on(a, b):
    """두 번 읽은 사이에 실제로 소리가 나아갔는지"""
    return any(not y['paused'] and not y['muted'] and y['vol'] > 0 and y['t'] > x['t'] + .05 for x, y in zip(a['els'], b['els']))


def sound_judge(before, steps):
    """before: 누르기 전 한 번 · steps: [(무엇을 눌렀나, 첫째 값, 둘째 값)] → 위반"""
    bad = ['누르기 전인데 스피커 그림이 켜짐'] if before['icon'] else []
    for what, a, b in steps:
        on = sound_on(a, b)
        if not b['voice']:
            if b['icon']:
                bad.append(what + ': 녹음이 없는데 스피커 그림이 켜짐')
            continue
        if not on:
            bad.append('%s: 소리가 나지 않음%s' % (what, '(그림은 켜짐)' if b['icon'] else ''))
        elif not b['icon']:
            bad.append(what + ': 소리가 나는데 그림은 음소거')
        if b['sync'] is False:
            bad.append(what + ': play() 를 누른 click 밖에서 부름')
    return bad


async def sound_spec(args, R, base, root):
    """A06: 지도와 3D 영상 전편. 390×844 손가락, 첫 방문(안내는 본 것으로)"""
    from playwright.async_api import async_playwright
    ps = [os.path.basename(f) for f in sorted(glob.glob(os.path.join(root, '*-map.html')) + glob.glob(os.path.join(root, '*-3d.html')))]
    ps = [p for p in ps if (not args.only or args.only in p) and re.search(r'core-v3\.js|window\.__U3D\b', open(os.path.join(root, p), encoding='utf-8').read())]
    bad, lost, ok, none = [], [], 0, []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=document-user-activation-required'], executable_path=args.chrome or None)

        async def one(path):
            nonlocal ok
            c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
            try:
                await c.add_init_script(SOUND_INIT + "try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}")
                p = await c.new_page()
                cdp = await c.new_cdp_session(p)

                async def ev(x):
                    r = await cdp.send('Runtime.evaluate', dict(expression=x, returnByValue=True, userGesture=False))
                    if 'exceptionDetails' in r:
                        raise RuntimeError(str(r['exceptionDetails'].get('exception', {}).get('description', r['exceptionDetails']))[:160])
                    return r['result'].get('value')

                async def tap(sel, limit=LOAD_LIMIT):
                    for _ in range(limit * 2):
                        at = await ev('window.__qaHit&&!document.documentElement.classList.contains("us-boot")&&__qaHit(%s)' % json.dumps(sel))
                        if at:
                            break
                        await asyncio.sleep(.5)
                    else:
                        raise RuntimeError(sel + ' 를 누를 수 없음')
                    if wait:
                        await asyncio.sleep(2.5)
                    was = await ev('__qaSound()')
                    await cdp.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[dict(x=at[0], y=at[1])]))
                    await asyncio.sleep(.06)
                    await cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
                    return was

                async def read(what):
                    for _ in range(12):                            # 느린 검사 서버: 9초 안에 한 번이라도 나아가면 된다
                        await asyncio.sleep(.75)
                        x = await ev('__qaSound()')
                        await asyncio.sleep(.5)
                        y = await ev('__qaSound()')
                        if not y['voice'] or len(x['els']) == len(y['els']) and sound_on(x, y):
                            break
                    return what, x, y
                await p.goto(base + '/' + path, wait_until='domcontentloaded', timeout=LOAD_LIMIT * 1000)
                is_map = path.endswith('-map.html')
                wait = True
                before = await tap('#gvPlay' if is_map else '#u3dPlay', LOAD_LIMIT if os.path.basename(path) != 'badfilm-3d.html' else 5)
                steps = [await read('▶ 1탭')]
                if is_map and steps[0][2]['voice']:
                    wait = False
                    await tap('#gvNext', 10)
                    await asyncio.sleep(1)
                    steps.append(await read('⏭ 다음 장면'))
                x = sound_judge(before, steps)
                bad.extend('%s: %s' % (path, i) for i in x)
                if not steps[0][2]['voice']:
                    none.append(path)
                elif not x:
                    ok += 1
            except Exception as e:
                lost.append('%s: 확인하지 못함 (%s)' % (path, str(e).split('\n')[0][:160]))
            await c.close()
        for x in ps:
            await one(x)
            print('  첫 ▶ 소리 %s' % x, flush=True)
        await b.close()
    bad += lost
    R.add('규격', RED if bad else GRN, '사이트 전체', 'A06 첫 ▶ 1탭에 소리가 나지 않거나 그림이 다름 %d곳' % len(bad) if bad else 'A06 첫 ▶ 1탭에 바로 소리 (%d편, 녹음 없는 편 %d)' % (ok, len(none)), '자동재생 제한을 켠 브라우저 · 390×844', bad or none)


def pwa_static(R, root):
    """P01 · P02 · P03. 브라우저 없이 파일만 읽는다(몇 초)"""
    bad = []
    try:
        m = json.load(open(os.path.join(root, 'manifest.json'), encoding='utf-8'))
        bad += ['manifest.json: %s 없음' % k for k in ('id', 'name', 'short_name', 'start_url', 'scope', 'theme_color', 'background_color') if not m.get(k)]
        if m.get('display') != 'standalone':
            bad.append('manifest.json: display 가 standalone 이 아님')
        from PIL import Image
        got = set()
        for ic in m.get('icons', []):
            f = os.path.join(root, ic.get('src', '').lstrip('/').split('?')[0])
            if not os.path.isfile(f):
                bad.append('manifest.json: 아이콘 없음 ' + ic.get('src', '')); continue
            if f.endswith('.svg'):
                continue
            size = '%dx%d' % Image.open(f).size
            if size != ic.get('sizes'):
                bad.append('manifest.json: %s 실제 크기 %s ≠ %s' % (ic['src'], size, ic.get('sizes')))
            got |= {(size, x) for x in ic.get('purpose', 'any').split()}
        bad += ['manifest.json: %s %s 아이콘 없음' % x for x in (('192x192', 'any'), ('512x512', 'any'), ('512x512', 'maskable')) if x not in got]
    except (OSError, ValueError) as e:
        bad.append('manifest.json 을 읽을 수 없음: %s' % e)
    home = os.path.join(root, 'index.html')
    if os.path.exists(home) and not re.search(r'<link rel="manifest" href="/manifest\.json"', open(home, encoding='utf-8').read()):
        bad.append('index.html: manifest.json 연결 없음')
    try:
        sw = open(os.path.join(root, 'sw.js'), encoding='utf-8').read()
        bad += ['sw.js: %s 없음' % k for k in ("addEventListener('install'", "addEventListener('activate'", "addEventListener('fetch'", 'caches.delete') if k not in sw]
        skip = re.search(r'MEDIA\s*=\s*/(.+?)/i?;', sw)
        bad += ['sw.js: .%s 를 저장소에서 빼지 않음' % x for x in ('mp3', 'mp4') if not skip or x not in skip.group(1)]
        for u in re.findall(r"'(/[\w\-./]*)'", ' '.join(re.findall(r'(?:PRECACHE|OFFLINE)\s*=[^;]+;', sw))):
            if not os.path.isfile(os.path.join(root, (u + 'index.html' if u.endswith('/') else u).lstrip('/'))):
                bad.append('sw.js: 미리 저장할 파일 없음 ' + u)
        if 'offline.html' not in sw:
            bad.append('sw.js: 오프라인 화면 offline.html 을 쓰지 않음')
        if shutil.which('node'):
            p = subprocess.run(['node', '--check', os.path.join(root, 'sw.js')], capture_output=True, text=True)
            if p.returncode:
                bad.append('sw.js 문법 오류: ' + ' '.join(p.stderr.split('\n')[1:5])[:200])
    except OSError as e:
        bad.append('sw.js 를 읽을 수 없음: %s' % e)
    R.add('규격', RED if bad else GRN, '사이트 전체', 'P01 설치·오프라인 파일 이상 %d건' % len(bad) if bad else 'P01 manifest.json·sw.js 정상', '', bad)
    import build_sitemap as SM
    rows, left = SM.scan(root)
    d = SM.drift(rows, root)
    R.add('규격', RED if d else GRN, '사이트 전체', 'P02 사이트맵과 공개 페이지가 다름 %d건' % len(d) if d else 'P02 사이트맵 %d개 주소 = 공개 페이지' % len(rows), 'python3 scripts/build_sitemap.py 를 한 번 돌리고 함께 커밋하세요.' if d else '', d)
    import check_assets as CA
    r = CA.scan(root)
    b = ['%s  ← %s' % (k, ', '.join(sorted(v)[:3])) for k, v in sorted(r['bad'].items())]
    R.add('규격', RED if b else GRN, '사이트 전체', 'P03 깨진 내부 링크·없는 파일 참조 %d건' % len(b) if b else 'P03 내부 주소 %d개 이상 0' % r['refs'], 'python3 scripts/check_assets.py 가 전부 보여 줍니다.' if b else '', b)
    import build_search as BS
    b = BS.problems(root)
    R.add('규격', RED if b else GRN, '사이트 전체', 'P04 통합 검색 자료가 원본과 다름 %d건' % len(b) if b else 'P04 통합 검색 자료 = 원본', 'python3 scripts/build_search.py 를 돌리고 함께 커밋하세요.' if b else '', b)


# C01 매핑표. 인트로·아웃트로 파일 이름 usannote_… 에 드는 색 이름 → (색, 딥 틴트, 작품). 색을 정하는 곳은 assets/theme-map.json 이고, 이 표는 그것이 몰래 바뀌지 않았는지 보는 짝이다
CLIP = {
    'navy': ('#56779B', '#132336', ['exploration-map', 'world-civ-map', 'history-map', 'mongol-empire-map']),
    'burgundy': ('#A3625A', '#2A1716', ['alexander-map', 'crusades-map', 'ww1-map', 'ww2-map', 'roman-empire-map', 'naval-battles-12-3d', 'chibi-battle-3d']),
    'purple': ('#84709A', '#1F1829', ['bible-map', 'stardust-3d', 'cosmic-zoom']),
    'teal': ('#46858C', '#102428', ['100-inventions-3d', 'first-ocean-crossings-3d', '20000-leagues-3d']),
    'green': ('#5C8468', '#13241B', ['earth-time-machine-3d', 'mass-extinctions-3d', 'impact-to-humans-3d', 'earth-at-night-3d', 'mountaineering-3d']),
    'gold': ('#A67C1A', '#221C11', ['money-power-map', 'human-migration-3d', 'world-architecture-3d', 'silkroad-trade-3d', 'lost-cities-10-3d', 'divine-comedy-3d', 'journey-to-the-west-3d', 'storm-sea-showcase-3d']),
}
# 홈 탭(data-sub) → 색 이름. 전체 탭은 기본 딥 네이비(data-mark-theme="all")
TAB_CLIP = {'world': 'navy', 'wars': 'burgundy', 'religion': 'purple', 'economy': 'gold', 'science': 'purple', 'museum': 'gold'}
MAP_CALLERS = ['assets/shell/usn-tone.js', 'assets/usannote-loader.js', 'assets/usannote-logo-live.js', 'assets/ambient/ambient-studio.js', 'assets/shell/usn-shell.js', 'museum/silkroad/ui.js', 'assets/films/usn-films.js', 'assets/usannote-ask.js']


def color_spec(root, R):
    """C01 작품마다 theme-map 의 색과 인트로·아웃트로 색 이름이 매핑표와 같고, 홈·404·작품 화면·영상 파일 이름도 그 색인지"""
    rd = lambda rel: open(os.path.join(root, rel), encoding='utf-8', errors='replace').read() if os.path.isfile(os.path.join(root, rel)) else ''
    slug = lambda u: re.sub(r'\.html$', '', u.split('?')[0].split('#')[0].rstrip('/').split('/')[-1])
    bad, want = [], {w: c for c, v in CLIP.items() for w in v[2]}
    try:
        cats = json.loads(rd('assets/theme-map.json'))['categories']
    except (ValueError, KeyError):
        cats = {}
        bad.append('assets/theme-map.json 을 읽을 수 없음')
    got, topic = defaultdict(list), {}
    for k, c in cats.items():
        clip = c.get('clip')
        topic[c.get('topic')] = topic[k] = clip
        if clip not in CLIP:
            bad.append('theme-map %s: clip 이 6색 이름이 아님(%s)' % (k, clip)); continue
        for f, v in (('color', CLIP[clip][0]), ('band', CLIP[clip][1])):
            if str(c.get(f)).upper() != v:
                bad.append('theme-map %s: %s %s ≠ %s 의 %s' % (k, f, c.get(f), clip, v))
        for w in c.get('works', []):
            got[w].append(clip)
    pages = {slug(p['path']): p['path'] for p in discover(root, 'all', '') if p['kind'] != 'main'}
    for w in sorted(set(pages) | set(got) | set(want)):
        g = got.get(w, [])
        if w not in pages:
            bad.append('%s: 색은 있는데 작품 파일이 없음' % w)
        elif w not in want:
            bad.append('%s: 매핑표(usan_qa.py CLIP)에 없음' % w)
        elif not g:
            bad.append('%s: theme-map.json 에 없음(매핑표 %s)' % (w, want[w]))
        elif len(g) > 1:
            bad.append('%s: theme-map.json 에 %d번 적힘' % (w, len(g)))
        elif g[0] != want[w]:
            bad.append('%s: theme-map %s ≠ 인트로·아웃트로 usannote_ %s' % (w, g[0], want[w]))
    # 홈 카드. 한 작품이 두 탭에 있어도 색은 하나다
    for m in re.finditer(r'<(?:article|li)\b[^>]*\bdata-topic="([^"]*)"[^>]*>', rd('index.html')):
        b = re.search(r'\bdata-bm="([^"]+)"', m.group(0))
        if b and b.group(1) in want and topic.get(m.group(1)) != want[b.group(1)]:
            bad.append('홈 카드 %s: data-topic %s 는 %s ≠ %s' % (b.group(1), m.group(1), topic.get(m.group(1)), want[b.group(1)]))
    for m in re.finditer(r'<button\b[^>]*\bdata-sub="([\w-]+)"[^>]*\bdata-mark-theme="([^"]*)"', rd('index.html')):
        c = 'all' if m.group(2) == 'all' else topic.get(m.group(2))
        if c != ('all' if m.group(1) == 'all' else TAB_CLIP.get(m.group(1))):
            bad.append('홈 탭 %s: %s ≠ %s' % (m.group(1), c, 'all' if m.group(1) == 'all' else TAB_CLIP.get(m.group(1))))
    # 404 의 띠: 작품에 적은 색, 없으면 분류 색
    group = ''
    for ln in rd('404.html').split('\n'):
        m = re.match(r"\s*\['(#\w{6})','/#history", ln)
        if m:
            group = m.group(1)
            t = re.search(r"#history/([\w-]+)", ln)
            if t and t.group(1) in TAB_CLIP and group.upper() != CLIP[TAB_CLIP[t.group(1)]][0]:
                bad.append('404.html 분류 %s: %s ≠ %s' % (t.group(1), group, TAB_CLIP[t.group(1)]))
        m = re.match(r"\s*\['([^']+\.html)',.*?(?:'(#\w{6})')?\]", ln)
        if m and slug(m.group(1)) in want and (m.group(2) or group).upper() != CLIP[want[slug(m.group(1))]][0]:
            bad.append('404.html %s: %s ≠ %s' % (slug(m.group(1)), m.group(2) or group, want[slug(m.group(1))]))
    # 작품 화면에 직접 적힌 색, 로딩 화면 색을 따로 지정한 meta(theme-map 보다 먼저 읽힌다), 작품이 부르는 영상
    for w, rel in pages.items():
        t = rd(rel) if w in want else ''
        for c, v in CLIP.items():
            if t and c != want[w] and re.search(v[0], t, re.I):
                bad.append('%s: 다른 색 %s(%s)가 직접 적혀 있음' % (w, c, v[0]))
        m = re.search(r'<meta name="usan-theme" content="([^"]*)"', t)
        if m and topic.get(m.group(1)) != want[w]:
            bad.append('%s: meta usan-theme %s ≠ %s' % (w, m.group(1), want[w]))
        for f, c in set(re.findall(r'(usannote_[\w.-]*?(%s)[\w.-]*)' % '|'.join(CLIP), t, re.I)):
            if c.lower() != want[w]:
                bad.append('%s: 영상 %s ≠ %s' % (w, f, want[w]))
    # 주소의 버전이 갈리면 한쪽만 옛 색으로 남는다
    ver = {f: sorted(set(re.findall(r'theme-map\.json(\?v=[\w.]+)?', re.sub(r'/\*.*?\*/', '', rd(f), flags=re.S)))) for f in MAP_CALLERS if rd(f)}
    ver = {f: v for f, v in ver.items() if v}
    if len({x for v in ver.values() for x in v}) > 1:
        bad += ['theme-map.json 주소의 버전이 다름: %s %s' % (f, '·'.join(v) or '없음') for f, v in ver.items()]
    lg = rd('assets/usannote-logo-live.js')
    if lg and 'dome: mixHex(c, base, .6)' not in lg:
        bad.append('assets/usannote-logo-live.js: 홈 우산 안쪽이 장르 색 60%가 아님')
    R.add('규격', RED if bad else GRN, '사이트 전체', 'C01 작품 색과 인트로·아웃트로 색이 어긋남 %d건 BLOCK' % len(bad) if bad else 'C01 작품 %d편의 색 = 인트로·아웃트로 6색' % len(pages),
          'assets/theme-map.json 과 scripts/usan_qa.py 의 CLIP 을 함께 고치세요. 푸시하지 않습니다.' if bad else '', bad)


# 🔒 승인한 로딩 화면의 지문. 사람이 대화에서 잠금을 풀라고 직접 말했을 때만 바꾼다(_backup/loader-v36-approved/ 도 함께)
LOADER_LOCK = {'assets/usannote-loader.js': '982148c9dcc2bbef', 'index.html 의 usanSplash': '7cb352553aa8dacd'}
RING = re.compile(r'usl-o\b|ring[RA]\s*:|M-107 0a107')      # v3.3 까지 있던 우산 바깥의 둥근 띠(반원 고리)


def loader_parts(root):
    """잠근 글 두 덩어리. 색표를 부르는 ?v= 숫자는 색을 바꿀 때 올려야 하므로 뺀다"""
    rd = lambda f: open(os.path.join(root, f), encoding='utf-8').read() if os.path.exists(os.path.join(root, f)) else ''
    load, home = re.sub(r'(theme-map\.json\?v=)[\w.]+', r'\1', rd('assets/usannote-loader.js')), rd('index.html')
    m = re.search(r'<div id="usanSplash".*?</script>', home, re.S)
    css = [x.strip() for x in home.split('\n') if x.startswith(('#usanSplash', '@media (prefers-reduced-motion:reduce){#usanSplash'))]
    return dict(zip(LOADER_LOCK, (load, '\n'.join(css) + (m.group(0) if m else ''))))


def loader_spec(root, R):
    """H08 로딩 화면이 승인본과 글자까지 같은지, 우산 바깥의 둥근 띠가 되살아나지 않았는지"""
    if not os.path.exists(os.path.join(root, 'assets/usannote-loader.js')):
        return
    bad = []
    for k, t in loader_parts(root).items():
        if hashlib.sha256(t.encode()).hexdigest()[:16] != LOADER_LOCK[k]:
            bad.append('%s: 잠근 내용이 바뀜' % k)
        if RING.search(t):
            bad.append('%s: 우산 바깥의 둥근 띠(호·고리)가 있음' % k)
    R.add('규격', RED if bad else GRN, '사이트 전체', 'H08 로딩 화면이 승인한 확정본과 다름' if bad else 'H08 🔒 로딩 화면 = 승인한 확정본, 둥근 띠 0',
          '로딩 화면은 영구 잠금입니다(CLAUDE.md). 되돌리세요. 사람이 잠금을 풀라고 직접 말하기 전에는 지문도 바꾸지 않습니다.' if bad else '', bad)


# ────────────────────────────── 로딩 화면 번짐 H11 ──────────────────────────────
# 쪽에 적힌 svg{stroke:…;stroke-width:1.8} 은 눈금이 1 인 숫자 그림에서 글자보다 굵은 테두리가 되어 0·1 이 눈알과 얼룩처럼 보인다(2027-01-02 별의 먼지)
LEAK = """(() => { const o = window.__qaLeak = { seen: 0, paths: 0, bad: {}, svg: {} }; (function f() {
  const e = document.querySelector('#usLoader,#usanSplash'); if (e && e.querySelector('.usl-z')) { o.seen++;
    e.querySelectorAll('.usl-z path,.usl-r path').forEach(p => { const c = getComputedStyle(p), k = []; o.paths++; if (c.stroke !== 'none' && parseFloat(c.strokeWidth) > 0) k.push('테두리 ' + c.strokeWidth); if (c.fill !== getComputedStyle(p.closest('.usl-z,.usl-r')).color) k.push('색 ' + c.fill); if (c.filter !== 'none') k.push('필터'); if (k.length) o.bad[k.join(', ')] = 1; });
    (e.getAnimations ? e.getAnimations({ subtree: true }) : []).forEach(a => { const t = a.effect && a.effect.target; if (t instanceof SVGElement && a.animationName) o.svg[a.animationName] = 1; }); }
  if (o.seen < 40) requestAnimationFrame(f); })(); })()"""


def leak_judge(o):
    bad = ['0·1 에 쪽의 스타일이 번짐: %s' % k for k in o['bad']]
    if o['svg']:
        bad.append('svg 를 바로 움직임(휴대폰에서 멈출 수 있음): %s' % ', '.join(o['svg']))
    return bad


async def leak_spec(args, R, base, root):
    """H11: 로딩 화면을 부르는 쪽을 모두 연다(새 작품도 저절로 들어온다)"""
    from playwright.async_api import async_playwright
    ps = []
    for dp, dn, fn in os.walk(root):
        dn[:] = [x for x in dn if not x.startswith(('_', '.')) and x not in ('node_modules', 'vendor')]
        ps += [os.path.relpath(os.path.join(dp, f), root).replace(os.sep, '/') for f in fn if f.endswith('.html') and 'usannote-loader.js' in open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()]
    ps = sorted(p for p in ps if not args.only or args.only in p)
    if not ps:
        return
    bad, lost = [], []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
        for x in ps:
            o = None
            for _ in range(3):                                  # 아주 빨리 열려 로딩 화면을 보지 못하면 다시 연다
                c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR')
                try:
                    await c.add_init_script(LEAK)
                    p = await c.new_page()
                    await p.goto(base + '/' + x, wait_until='commit', timeout=LOAD_LIMIT * 1000)
                    await asyncio.sleep(2)
                    o = await p.evaluate('__qaLeak')
                except Exception:
                    o = None
                await c.close()
                if o and o['seen'] and o['paths']:
                    break
            if not o or not o['paths']:
                lost.append(x)
            else:
                bad += ['%s: %s' % (x, k) for k in leak_judge(o)]
        await b.close()
    R.add('규격', RED if bad else YEL if lost else GRN, '사이트 전체', 'H11 로딩 화면 번짐 %d건' % len(bad) if bad else 'H11 로딩 화면을 확인하지 못한 쪽 %d' % len(lost) if lost else 'H11 로딩 화면 번짐 0: %d쪽' % len(ps),
          '로딩 화면은 잠겨 있습니다. 먼저 그 쪽의 svg{…}·path{…} 규칙을 그 쪽의 상자 안으로 좁히고, 그래도 안 되면 사람에게 알립니다.' if bad else '', bad or lost)


# ────────────────────────────── 장르 색 통일 S41 ──────────────────────────────
TONE_OLD = ('E06D53', 'D9A043', '4E90C8', '5BAE7F')               # 예전 재생 바의 네 원색. 다시 들어오면 불합격
TONE_MATE = {'discovery': 'exploration', 'korea': 'history', 'worldciv': 'world-civ', 'moneypower': 'money-power'}   # 3D 영상은 짝이 되는 지도의 색
TONE_JS = """() => { const q = s => document.querySelector(s), bg = e => e ? getComputedStyle(e).backgroundColor : '', R = getComputedStyle(document.documentElement), v = k => R.getPropertyValue('--tn-' + k).trim();
  const map = !!q('#uxPlayGauge'), pair = s => [...document.querySelectorAll(s)].map(e => [bg(e.matches('button') ? null : e.matches('.sg') ? e.querySelector('i') : e), bg(e.querySelector('b,u,s'))]);
  return { cat: v('cat'), base: v('base'), seg: [1, 2, 3, 4].map(v), champ: v('champ'), part: map ? pair('#uxPlayGauge .ux-pg-seg') : q('#tr>#seg') ? pair('#tr>#seg>u') : [1, 2, 3, 4].map(i => [v(i + '-off'), v(i + '-on')]),
    bar: map || !!q('#tr>#seg') || (q('#u3dRange') ? /--tn-4-on/.test(q('#u3dRange').style.getPropertyValue('--tn-bar')) : true), knob: map ? bg(q('#uxPgKnob')) : v('champ'), play: q('#zen') ? v('champ') : bg(q('#gvPlay') || q('#u3dPlay') || q('#play')), top: map ? getComputedStyle(q('.top')).boxShadow : '' }; }"""
TONE_POP = """() => { const q = s => document.querySelector(s), m = q('.mon[data-mon]'); if (!window.USN_HERITAGE || !USN_HERITAGE.open(m ? m.dataset.mon : 'hagia-sophia')) return null; const e = q('#usnPop .usn-her'), c = getComputedStyle(e).borderTopColor; USN_HERITAGE.close(); return c; }"""
TONE_HOME = """s => { const k = [...document.querySelectorAll('.card.acc.c34[data-kind=map]')].find(e => (e.getAttribute('data-href') || '').includes(s)); if (!k) return null; k.querySelector('h3').click(); const m = document.querySelector('#mapPreviewModal'), c = getComputedStyle(m), v = n => c.getPropertyValue('--tn-' + n).trim(), g = e => e ? getComputedStyle(e) : {};
  const o = { cat: v('cat'), base: v('base'), seg: [1, 2, 3, 4].map(v), champ: v('champ'), deep: v('deep'), bar: true, part: [...m.querySelectorAll('.mp-g-seg')].map(e => [g(e).backgroundColor, g(e.querySelector('.mp-g-fill')).backgroundColor]), dots: [...m.querySelectorAll('.mp-g-dot')].map(e => g(e).backgroundColor),
    knob: g(m.querySelector('.mp-g-ph')).backgroundColor, play: v('champ'), edge: g(m.querySelector('.mp-card')).borderTopColor, chip: g(m.querySelector('.mp-era')).backgroundColor, open: g(m.querySelector('.mp-btn-open')).backgroundColor }; document.querySelector('#mpCloseBtn').click(); return o; }"""


def tone_rgb(x):
    """#RRGGBB · rgb() · color(srgb …) → 0~255 셋"""
    x = (x or '').strip()
    if re.match(r'#[0-9a-fA-F]{6}$', x):
        return [int(x[i:i + 2], 16) for i in (1, 3, 5)]
    n = [float(i) for i in re.findall(r'[\d.]+', x.replace('srgb', ''))[:3]]
    return [i * 255 for i in n] if x.startswith('color(') else n if len(n) == 3 else [0, 0, 0]


def tone_ratio(a, b):
    f = lambda c: sum(k * (x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4) for k, x in zip((.2126, .7152, .0722), (i / 255 for i in c)))
    a, b = sorted((f(a), f(b)))
    return (b + .05) / (a + .05)


def tone_judge(o, own):
    """화면에서 읽은 색 → 위반. own = 그 작품의 메인 색"""
    bad, six, near = [], {v[0].upper() for v in CLIP.values()}, lambda a, b, d=4: all(abs(x - y) <= d for x, y in zip(tone_rgb(a), b))
    seg, base = [x.upper() for x in o['seg']], tone_rgb(o['base'])
    if o['cat'].upper() != own.upper():
        bad.append('메인 색 %s ≠ %s' % (o['cat'], own))
    if own.upper() in seg:
        bad.append('재생 바에 메인 색 %s 가 들어 있음' % own)
    if len(set(seg)) != 4 or not set(seg) <= six:
        bad.append('구간 색이 theme-map 의 서로 다른 네 색이 아님: %s' % ' '.join(seg))
        return bad
    if not o['bar'] or not o['part']:
        bad.append('재생 바에 구간 색이 입혀지지 않음')
    mix = lambda h, t: [x * t + y * (1 - t) for x, y in zip(tone_rgb(h), base)]
    for off, on in o['part']:
        if not any(near(on, mix(h, t / 100)) for h in seg for t in range(75, 86)):
            bad.append('지나간 구간이 75~85%% 가 아님: %s' % on)
        if not any(near(off, mix(h, .22)) for h in seg):
            bad.append('남은 구간이 22%% 가 아님: %s' % off)
        if tone_ratio(tone_rgb(on), base) < 3 or tone_ratio(tone_rgb(on), tone_rgb(off)) < 2:
            bad.append('지나간 구간이 바탕·남은 구간과 또렷하게 갈리지 않음: %.1f:1 · %.1f:1' % (tone_ratio(tone_rgb(on), base), tone_ratio(tone_rgb(on), tone_rgb(off))))
        if tone_ratio(tone_rgb(o['knob']), tone_rgb(on)) < 2 or tone_ratio(tone_rgb(o['knob']), base) < 4.5:
            bad.append('손잡이가 막대·바탕과 또렷하게 갈리지 않음')
    if not near(o['knob'], tone_rgb(o['champ'])) or not near(o['play'], tone_rgb(o['champ'])):
        bad.append('손잡이 %s · ▶ %s 가 샴페인 골드 %s 가 아님' % (o['knob'], o['play'], o['champ']))
    if 'edge' in o:
        if not near(o['edge'], tone_rgb(own)):
            bad.append('미리보기 창 테두리 %s ≠ 메인 색' % o['edge'])
        if not near(o['chip'], tone_rgb(o['deep'])) or not near(o['open'], tone_rgb(o['deep'])) or tone_ratio(tone_rgb(o['deep']), [255] * 3) < 4.5:
            bad.append('연도 칩·[지도 열기] 색이 장르 색이 아니거나 흰 글자가 4.5:1 에 못 미침')
        if [tone_rgb(x) for x in o['dots']] != [tone_rgb(x) for x in seg]:
            bad.append('점 4개의 색이 막대와 다름')
    if o.get('pop') and not near(o['pop'], tone_rgb(own)):
        bad.append('이름표 팝업 테두리 %s ≠ 메인 색' % o['pop'])
    if o.get('top') and not any(near(x, tone_rgb(own)) for x in re.findall(r'(?:rgb|color)\([^)]*\)', o['top'])):
        bad.append('위쪽 막대 구분선이 메인 색이 아님: %s' % o['top'][:60])
    return list(dict.fromkeys(bad))


def tone_pages(root):
    """재생 바나 이름표가 있는 쪽: 지도 · 3D 영상 · 명작관 · 스페셜"""
    rd = lambda f: open(f, encoding='utf-8', errors='replace').read()
    ps = glob.glob(os.path.join(root, '*-map.html')) + [f for f in glob.glob(os.path.join(root, '*-3d.html')) if 'u3dRange' in rd(f)] + glob.glob(os.path.join(root, 'museum/*.html')) + [f for f in glob.glob(os.path.join(root, 'specials/*.html')) if not f.endswith('index.html')]
    return sorted(os.path.relpath(f, root).replace(os.sep, '/') for f in ps)


def tone_static(R, root):
    """S41: 옛 원색이 되돌아오거나 새 작품이 usn-tone.js 를 빠뜨린 것을 브라우저 없이 본다"""
    rd = lambda f: open(os.path.join(root, f), encoding='utf-8', errors='replace').read() if os.path.exists(os.path.join(root, f)) else ''
    bad, ver = [], set()
    if not rd('assets/shell/usn-tone.js'):
        bad.append('assets/shell/usn-tone.js: 파일 없음')
    for f in ('index.html', 'assets/core-v3.js', 'assets/map-ux.js', 'assets/usannote-3d/player.css', 'assets/usannote-3d/player.js', 'assets/shell/usn-tone.js'):
        bad += ['%s: 옛 원색 #%s' % (f, h) for h in TONE_OLD if re.search(h, rd(f), re.I)]
    for f in tone_pages(root) + ['index.html']:
        m = re.search(r'assets/shell/usn-tone\.js\?v=([\w.]+)', rd(f))
        ver |= {m.group(1)} if m else set()
        bad += [] if m else ['%s: usn-tone.js 를 부르지 않음' % f]
    if len(ver) > 1:
        bad.append('usn-tone.js 의 ?v= 가 다름: %s' % ' · '.join(sorted(ver)))
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S41 장르 색 연결 위반 %d건' % len(bad) if bad else 'S41 장르 색 연결: 옛 원색 0, 전편이 usn-tone.js 를 부름', '색은 assets/theme-map.json, 셈은 assets/shell/usn-tone.js 한 곳에서만 합니다.' if bad else '', bad)


async def tone_spec(args, R, base, root):
    """S41: 지도 전편 · 3D 영상 전편 · 별의 먼지의 재생 바와 팝업, 홈 미리보기 창을 실제 화면의 색으로 잰다"""
    from playwright.async_api import async_playwright
    clip = {w: v[0] for v in CLIP.values() for w in v[2]}
    own = lambda p: clip.get(os.path.basename(p)[:-5]) or clip.get((lambda k: TONE_MATE.get(k, k))(re.sub(r'-3d$', '', os.path.basename(p)[:-5])) + '-map')
    ps = [p for p in tone_pages(root) if (not args.only or args.only in p) and ('/' not in p or p == 'specials/stardust-3d.html' or args.only) and own(p) and os.path.exists(os.path.join(root, 'assets/shell/usn-tone.js'))]
    if not ps:
        return
    bad, n = [], 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR')
        await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}")
        for x in ps + ([] if args.only else ['index.html']):
            p = await c.new_page()
            try:
                await p.goto(base + '/' + x, wait_until='domcontentloaded', timeout=LOAD_LIMIT * 1000)
                await p.wait_for_function('window.USN_TONE && USN_TONE.of("exploration-map")', timeout=LOAD_LIMIT * 1000)
                if x == 'index.html':
                    await asyncio.sleep(3)
                    for s in ('exploration-map', 'roman-empire-map', 'bible-map', 'money-power-map'):
                        o = await p.evaluate(TONE_HOME, s)
                        bad += ['홈 미리보기 %s: %s' % (s, i) for i in (tone_judge(o, clip[s]) if o else ['카드를 찾지 못함'])]
                        n += 1
                        await asyncio.sleep(.6)
                else:
                    if x.endswith('-map.html'):
                        await p.wait_for_selector('html:not(.us-boot) #uxPlayGauge .ux-pg-seg b', state='attached', timeout=LOAD_LIMIT * 1000)
                        await p.wait_for_function('window.USN_HERITAGE && USN_HERITAGE.state().ready', timeout=60000)
                    elif '/' not in x:
                        await p.wait_for_function("document.querySelector('#u3dRange').style.getPropertyValue('--tn-bar')", timeout=LOAD_LIMIT * 1000)
                    elif 'stardust' in x:
                        await p.wait_for_selector('#tr>#seg>u[data-tn-i]', state='attached', timeout=LOAD_LIMIT * 1000)
                    await asyncio.sleep(1.5)
                    o = await p.evaluate(TONE_JS)
                    if x.endswith('-map.html'):
                        o['pop'] = await p.evaluate(TONE_POP) or 'rgb(0,0,0)'
                    if '/' in x and 'stardust' not in x:
                        o['play'] = o['champ']
                    bad += ['%s: %s' % (x, i) for i in tone_judge(o, own(x))]
                    n += 1
            except Exception as e:
                bad.append('%s: 확인하지 못함 (%s)' % (x, str(e).split('\n')[0][:160]))
            await p.close()
        await b.close()
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S41 장르 색 위반 %d건' % len(bad) if bad else 'S41 장르 색: 재생 바 · 미리보기 창 · 이름표 팝업 · 위쪽 막대 %d곳 일치' % n, '색은 assets/theme-map.json, 셈은 assets/shell/usn-tone.js 에서만 바꿉니다.' if bad else '', bad)


# ────────────────────────────── 지도 FPV 안내 S39 ──────────────────────────────
FPV_LOG = """(() => { const o = { at: 0, log: [] }, see = e => { let a = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return 0; a *= +c.opacity; } const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 ? a : 0; };
  const e = document.querySelector('[data-usn-fpv]'), p = document.querySelector('#gvPlay'); if (!e || !p) return false; window.__qaFpv = o; o.before = see(e); o.text = e.textContent.trim();
  p.addEventListener('click', () => { if (o.at) return; o.at = performance.now(); const t = setInterval(() => { const n = document.querySelector('[data-usn-fpv]'), d = performance.now() - o.at; o.log.push([Math.round(d), n ? +see(n).toFixed(2) : 0]); if (d > 8000) clearInterval(t); }, 100); }, true); return true; })()"""


def fpv_judge(o):
    """▶ 를 누른 뒤의 [밀리초, 보이는 정도] → 위반. 나타나기 1초 안, 머무는 시간 3~5초, 사라지는 데 1.2초까지"""
    bad, log = [], o['log']
    if o['before'] > .05:
        bad.append('▶ 를 누르기 전부터 보임')
    if not re.match(r'FPV\s*(?:ON|OFF)$', o['text']):
        bad.append('글자가 FPV ON/OFF 가 아님 "%s"' % o['text'][:20])
    on = [t for t, v in log if v >= .6]
    if not on or on[0] > 1000:
        bad.append('▶ 뒤 1초 안에 나타나지 않음')
    elif not any(t > on[0] and v <= .05 for t, v in log):
        bad.append('저절로 사라지지 않음')
    else:
        gone = next(t for t, v in log if t > on[0] and v <= .05) - on[0]
        if not 2900 <= gone <= 6400:
            bad.append('%.1f초 만에 사라짐(3~5초 머문 뒤 페이드아웃)' % (gone / 1000))
    return bad


async def fpv_spec(args, R, base, root):
    """S39: FPV 가 들어간 지도만. 아직 한 편도 없으면 브라우저를 띄우지 않는다"""
    rd = lambda f: open(os.path.join(root, f), encoding='utf-8', errors='replace').read() if os.path.exists(os.path.join(root, f)) else ''
    core = 'data-usn-fpv' in ''.join(rd(f) for f in ('assets/core-v3.js', 'assets/shell/usn-shell.js', 'assets/usannote-hud.js'))
    has, bad = [], []
    for f in sorted(glob.glob(os.path.join(root, '*-map.html'))):
        p, t = os.path.basename(f), rd(os.path.basename(f))
        ep = re.search(r'episodes/[\w-]+/episode\.json', t)
        if (not args.only or args.only in p) and (core or 'data-usn-fpv' in t + (rd(ep.group(0)) if ep else '')):
            has.append(p)
    if has and os.path.exists(os.path.join(root, 'assets/hud-config.json')):
        ms = json.loads(rd('assets/hud-config.json')).get('fpvHintMs')
        if not isinstance(ms, (int, float)) or not 3000 <= ms <= 5000:
            bad.append('assets/hud-config.json: fpvHintMs 가 3000~5000 이 아님(%s)' % ms)
    if has:
        from playwright.async_api import async_playwright
        async with async_playwright() as pw:
            b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
            for x in has:
                c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR')
                try:
                    await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}")
                    p = await c.new_page()
                    await p.goto(base + '/' + x, wait_until='domcontentloaded', timeout=LOAD_LIMIT * 1000)
                    await p.wait_for_selector('html:not(.us-boot) #gvPlay', state='attached', timeout=LOAD_LIMIT * 1000)
                    await asyncio.sleep(3)
                    if await p.evaluate(FPV_LOG):
                        await p.evaluate("document.querySelector('#gvPlay').click()")
                        await asyncio.sleep(8.5)
                        bad += ['%s: %s' % (x, i) for i in fpv_judge(await p.evaluate('__qaFpv'))]
                    elif not core:
                        bad.append('%s: FPV 단추나 ▶ 를 찾지 못함' % x)
                except Exception as e:
                    bad.append('%s: 확인하지 못함 (%s)' % (x, str(e).split('\n')[0][:160]))
                await c.close()
            await b.close()
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S39 지도 FPV 안내 위반 %d건' % len(bad) if bad else 'S39 지도 FPV 안내: 대상 %d편' % len(has), '▶ 직후 나타나 3~5초 뒤 페이드아웃합니다. 시간은 assets/hud-config.json 의 fpvHintMs 에서만 바꿉니다.' if bad else '', bad)


async def home_spec(pw, args, R, base):
    """홈에만 있는 확정 규격 H01~H07 · H09 · H10. 360×780 휴대폰, 5개국어"""
    from PIL import Image
    tag = '메인 (index.html)'
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    word, clock, turn, genre, line, corner, found, text, H = [], [], [], [], [], [], [], None, None
    try:
        for l in LANGS:
            c = await b.new_context(viewport=dict(width=360, height=780), locale='ko-KR', is_mobile=True, has_touch=True)
            await c.add_init_script(GL_HOOK + "try{localStorage.setItem('usan_lang','%s');localStorage.setItem('usannote_ambient_tour_v1','1')}catch(e){}" % l)
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/', wait_until='domcontentloaded', timeout=120000)
            sp = await p.evaluate("() => { const s = document.getElementById('usanSplash'); return s ? s.innerText : ''; }")
            if '우산노트' in sp:
                word.append('%s 첫 화면' % LANG_KO[l])
            await p.wait_for_load_state('load', timeout=120000)
            await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000)
            await p.wait_for_timeout(900)
            d = await p.evaluate(HOME_JS)
            word += ['%s %s' % (LANG_KO[l], w) for w in d['word']]
            if l == 'ko':
                H = d
                shot = R.image(Image.open(io.BytesIO(await p.screenshot(type='jpeg', quality=80))), 360)
                found = await find_bad(p)
                turn, text = await gear_turn(p)
                menu = await menu_bad(p)
                genre = genre_bad(args.root, await p.evaluate(GENRE_JS), '')
                for sub, key in await p.evaluate("() => [...document.querySelectorAll('.subtab[data-mark-theme]')].map(e => [e.dataset.sub, e.dataset.markTheme === 'all' ? '' : e.dataset.markTheme]).reverse()"):   # 전체 탭이 마지막: 딥 네이비로 돌아오는지까지
                    await p.evaluate("s => document.querySelector('.subtab[data-sub=\"' + s + '\"]').click()", sub)
                    await p.wait_for_timeout(250)
                    genre += genre_bad(args.root, await p.evaluate(GENRE_JS), key)
            else:
                H['arrow'] += [x for x in d['arrow'] if x not in H['arrow']]
            line += axis_bad(args.root, await p.evaluate(AXIS_JS), LANG_KO[l])
            if l == 'ko':
                corner = radius_bad(args.root) + await p.evaluate(RADIUS_JS)
            try:
                await p.evaluate("() => document.getElementById('hdrAmb').click()")
                await p.wait_for_timeout(500)
                if await p.evaluate("() => document.querySelector('#ambSt').offsetParent === null"):
                    await p.evaluate("() => document.querySelector('#ambientCtlBtn').click()")
                await p.wait_for_timeout(600)
                k = await p.evaluate(CLOCK_JS)
                if l == 'ko':
                    cs = R.image(Image.open(io.BytesIO(await p.screenshot(type='jpeg', quality=80))), 360)
                if len(k) != 4:
                    clock.append('%s: 시계 단추가 4개가 아니라 %d개' % (LANG_KO[l], len(k)))
                clock += ['%s [%s] %s' % (LANG_KO[l], x['t'], ' · '.join(([('%dpx 잘림(위치 y=%d)' % (x['cut'], x['y']))] if x['cut'] else []) + (['글자 %dpx 넘침' % x['txt']] if x['txt'] > 1 else []))) for x in k if x['cut'] or x['txt'] > 1]
            except Exception as e:
                clock.append('%s: 배경화면 설정을 열지 못함 %s' % (LANG_KO[l], str(e)[:120])); cs = shot
            await c.close()
    finally:
        await b.close()

    def put(i, bad, ok, items=(), detail='', sh=None):
        R.add('규격', RED if bad else GRN, tag, '%s %s' % (i, bad or ok), detail, items, shot=sh or shot)
    put('H01', word and '한글 우산노트 워드마크 %d곳' % len(word), '한글 우산노트 워드마크 0', word, '홈과 로딩 화면에는 마크만 씁니다.' if word else '')
    if not H['sci'] or not H['mus']:
        R.add('규격', RED, tag, 'H02 과학·우주 또는 3D 명작관 목록을 찾지 못함', '목록 구조가 바뀌었으면 scripts/usan_qa.py 의 HOME_JS 를 고치세요.', shot=shot)
    else:
        ids = {x['href'] or x['bm'] for x in H['sci']}
        dup = [x['t'] for x in H['mus'] if (x['href'] or x['bm']) in ids]
        put('H02', dup and '과학·우주와 3D 명작관에 겹치는 작품 %d편' % len(dup), '과학·우주와 3D 명작관 중복 0', dup)
        rows = [('과학·우주', H['sciN'], len(H['sci'])), ('3D 명작관', H['musN'], len(H['mus'])), ('전체 탭 3D 명작관', H['topN'], len(H['mus']))]
        bad = ['%s: 표시 %s · 실제 %d편' % (n, '없음' if not v else '/'.join(map(str, v)), c) for n, v, c in rows if v != [c]]
        # 편수를 손으로 적어 두면 지금은 맞아도 다음 작품에서 어긋난다
        raw = http_get(base.rstrip('/') + '/')[1].decode('utf-8', 'replace')
        hard = ['%s: 편수가 코드에 손으로 적혀 있음(%s)' % (n, m.group(1)) for n, i in (('과학·우주', 'sci3N'), ('3D 명작관', 'mus3N'), ('전체 탭 3D 명작관', 'mw3N'))
                for m in [re.search(r'id="%s"[^>]*>\s*(?:<span[^>]*>)?\s*(\d+[^<]*)' % i, raw)] if m]
        put('H03', (bad or hard) and '편수 %s %d곳' % ('불일치' if bad else '자동 계산 아님', len(bad or hard)), '편수 자동 계산 = 실제 카드 수', bad + hard,
            '' if bad or hard else ' · '.join('%s %d편' % (n, c) for n, _, c in rows))
    gears = []
    b2 = await pw.chromium.launch(args=['--mute-audio'], executable_path=args.chrome or None)
    try:
        for w, h in ((390, 844), (844, 390)):
            c = await b2.new_context(viewport=dict(width=w, height=h), locale='ko-KR', is_mobile=True, has_touch=True)
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/', wait_until='load', timeout=120000)
            await p.wait_for_timeout(4500)
            gears += ['%d×%d: %s' % (w, h, x) for x in await gear_spec(p)]
            await c.close()
    finally:
        await b2.close()
    gear_row(R, tag, gears)
    menu += await menu_fit(pw, args, base)
    put('H05', H['arrow'] and '언어 칸에 ▾ %d곳' % len(H['arrow']) if H['pill'] else '언어 칸(#langPill)을 찾지 못함', '언어 칸 ▾ 0', H['arrow'])
    put('H06', H['share'] and '목록 카드에 공유 버튼 %d개' % len(H['share']), '목록 카드 공유 버튼 0', H['share'], '' if H['share'] else '카드 %d장' % H['cards'])
    put('H07', clock and '멍 때리기 시계 단추 잘림 %d건' % len(clock), '멍 때리기 시계 단추 4개 잘림 0px', clock, '360×780, 설정을 연 직후 스크롤 없이 보이는지 5개국어로 잽니다.', cs)
    put('H09', line and '통합 연표 위반 %d건' % len(line), '통합 연표: 작품 전부 · 장르 6색 · 범위 단추 하나와 세로 목록 · 잘림 0 · BC/AD', line, '360×780, 5개국어')
    put('H10', corner and '홈 모서리 규격 위반 %d건' % len(corner), '홈 모서리: 카드 12 · 버튼 8 · 칩·배지 999 · 원형 50%', corner)
    put('S11', turn and '⚙ 자리·누르기·회전 위반 %d건' % len(turn), '⚙ 자리·누르기·회전 정상', turn, '한 번 = 펼침, 설정 · × 한 번 = 접기 · 열면 반시계, 접으면 시계 방향으로 제자리')
    put('S26', menu and '홈 ⚙ 메뉴 위반 %d건' % len(menu), '홈 ⚙ 메뉴: 가로 한 줄 잘림 0px · 겹침 0px · 칸 40px 이상, × 한 번 · 바깥 · 뒤로 가기로 닫힘', menu, '일곱 화면 × 5개국어')
    put_find(R, tag, found)
    put_genre(R, tag, genre, text, '탭을 바꿀 때마다 새로고침 없이 바뀌고, 전체 탭에서는 딥 네이비로 돌아옵니다')


# 지도 9편의 짝인 3D 영상 지도(같은 이름이 아닌 것만 적는다)
FILM = {'exploration': 'discovery', 'history': 'korea', 'money-power': 'moneypower', 'world-civ': 'worldciv'}
MAP_JS = """() => { const L = window.__SEALOG || [], T = window.__LANDLOG || [], arm = x => /^(army|siege|battle)/.test(x.k || ''), bad = x => arm(x) ? (x.sea > 0 || x.d < 0) : x.d < 0;
  const u = f => [...new Set(L.filter(f).map(x => x.k || x.act || '배'))], S = L.filter(x => !arm(x)), A = L.filter(arm);
  const M = window.USAN_MON && USAN_MON.state ? USAN_MON.state() : null, o = { ships: S.length, shipBad: u(x => !arm(x) && bad(x)), troops: A.length + T.length, troopBad: u(x => arm(x) && bad(x)).concat([...new Set(T.filter(x => x.d < 0).map(x => (x.act || '병사') + ' ' + x.t + '초'))]),
    mons: M ? (M.list || []).filter(m => m.on) : [], build: window.USAN_MON ? USAN_MON.build || 0 : null };
  if (window.__SEALOG) window.__SEALOG.length = 0; return o; }"""


async def map_spec(pw, args, R, base, pg):
    """지도 확정 규격 M01~M04. 390×844 에서 모든 장면의 30%·75% 를 본다. 배와 병사 자리는 지도가 스스로 적는 기록(__SEALOG)으로 잰다"""
    slug = os.path.basename(pg['path'])[:-len('-map.html')]
    tag = '%s (%s)' % (pg['name'], pg['path'])
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    ship, troop, far, slow, n, seen, film = [], [], [], [], [0, 0], set(), ''
    try:
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
        await c.add_init_script("window.__SEALOG=[];try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko')}catch(e){}")
        p = await c.new_page()
        await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
        await p.wait_for_function("window.USAN_MON && window.USAN_MON.items !== null && (window.__qaStub || window.USAN_DGATE && document.documentElement.classList.contains('mv-ready'))", timeout=180000)
        await p.wait_for_timeout(2000)
        eras = await p.evaluate("() => [...document.querySelectorAll('#steps .step[data-era]')].map(e => e.dataset.era)") or ['']
        for e in eras:
            if e:
                await p.evaluate("e => document.querySelector('#steps .step[data-era=\"' + e + '\"]').click()", e)
                await p.wait_for_timeout(800)
            for q in (30, 75):
                await p.evaluate("q => { if (window.USAN_DGATE) { USAN_DGATE.seek(q); USAN_DGATE.play(); } }", q)
                await p.wait_for_timeout(700)
                await p.evaluate("() => { if (window.USAN_DGATE) USAN_DGATE.pause(); if (window.__SEALOG) __SEALOG.length = 0; }")
                await p.wait_for_timeout(2600)
                d = await p.evaluate(MAP_JS)
                at = '%s장면 %d%%' % (int(e) + 1, q) if e else '첫 화면'
                n[0] += d['ships']; n[1] += d['troops']
                ship += ['%s: %s' % (at, ', '.join(d['shipBad'][:6]))] if d['shipBad'] else []
                troop += ['%s: %s' % (at, ', '.join(d['troopBad'][:6]))] if d['troopBad'] else []
                for m in d['mons']:
                    seen.add(m['id'])
                    if (m.get('far') or 0) > (84 if m.get('ship') else 12) or max(m.get('w') or 0, m.get('h') or 0) > 84:
                        far.append('%s: %s 제자리에서 %dpx · 크기 %d×%d' % (at, m['id'], m.get('far') or 0, m.get('w') or 0, m.get('h') or 0))
                    if m.get('sec') is None or m['sec'] > 2:          # 화면에 들어와 짓기 시작한 때부터 잰 시간
                        slow.append('%s: %s %s초에 %d%% 지어짐' % (at, m['id'], m.get('sec', '?'), (m.get('p') or 0) * 100))
                if d['build'] is not None and not 0 < d['build'] <= 2 and not any('설정값' in x for x in slow):
                    slow.append('짓는 시간 설정값 %s초(2초 이하여야 함)' % d['build'])
        rel = FILM.get(slug, slug) + '-3d.html'
        if http_get(base.rstrip('/') + '/' + rel)[0] == 200:           # 짝이 되는 3D 영상 지도: 켜질 때 모든 배와 병사의 길을 한 번에 적는다
            film = rel
            f = await c.new_page()
            await f.goto(base.rstrip('/') + '/' + rel + '?t=30', wait_until='load', timeout=180000)
            await f.wait_for_function('window.__READY', timeout=180000)
            d = await f.evaluate(MAP_JS)
            n[0] += d['ships']; n[1] += d['troops']
            ship += ['%s: %s' % (rel, ', '.join(d['shipBad'][:6]))] if d['shipBad'] else []
            troop += ['%s: %s' % (rel, ', '.join(d['troopBad'][:6]))] if d['troopBad'] else []
    finally:
        await b.close()

    def put(i, bad, title, ok, note):
        R.add('규격', RED if bad else GRN, tag, '%s %s' % (i, (title % len(bad)) if bad else ok), note, bad)
    put('M01', ship, '육지 위에 배가 있는 구간 %d곳', '육지 위의 배 0', '배 자리 %d번 확인%s' % (n[0], ' · ' + film if film else ''))
    put('M02', troop, '바다 위에 병사가 있는 구간 %d곳', '바다 위의 병사 0', '병사 자리 %d번 확인' % n[1])
    put('M03', far, '제자리를 벗어나거나 너무 큰 유적 %d건', '유적이 모두 실제 위치에 있음', '화면에 나온 유적 %d종' % len(seen))
    put('M04', slow, '2초 안에 다 짓지 못한 유적 %d건', '유적이 모두 2초 안에 완공', '')


BAR_VIEWS = [(390, 844), (844, 390), (1440, 900)]
BAR_MODES = [('watch', '영상'), ('explore', '탐험'), ('study', '학습')]
BAR_FOLD = ['풀', '간단', '최소']
BAR_JS = """() => { const out = {}, W = innerWidth, H = innerHeight;
  const see = e => { if (!e) return null; const r = e.getBoundingClientRect(); let v = r.width > 0 && r.height > 0, o = 1; for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.display === 'none' || c.visibility === 'hidden') v = false; }
    v = v && o > .5; const t = v && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { v, h: r.height, hit: !!t && (e === t || e.contains(t)), inside: r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1, box: [r.x, r.y, r.width, r.height].map(Math.round) }; };
  const q = s => see(document.querySelector(s));
  out.sign = q('.usn-wz') || q('.usn-wm'); out.play = q('#gvPlay'); out.fold = q('.usn-dfold'); out.top = q('.usn-tfold'); out.head = q('.top'); out.cap = q('.usn-cap');
  out.tf = document.documentElement.classList.contains('usn-tf'); out.headRow = !!document.querySelector('.usn-cap .usn-opts [data-o=head]');   /* 2027-01-01 지도 메뉴 개편: 상단 접기 단추와 ⚙ 패널의 '상단 바' 줄은 없다 */
  out.shape = ['#gvFooter', '.usn-now', '#steps', '#uxPlayGauge', '#uxAudioBtn', '#gvPrev', '#gvPlay', '#gvNext', '#docentRateBtn', '.usn-dfold'].map(k => { const x = q(k); return k + ' ' + (x && x.v ? x.box.join(',') : '없음'); }); return out; }"""


def corner(d, w, h):
    """접기 단추는 오른쪽 아래 모서리에 선다. 모서리의 맨 끝은 고정된 서명 자리라, 세로 화면은 서명 바로 위, 그 밖은 서명 바로 왼쪽이다.
    지도에서는 서명과 [전체화면] [화면 회전]이 한 묶음(.usn-wz)이므로 묶음의 위와 왼쪽으로 잰다"""
    x, y, bw, bh = d['fold']['box']
    s = d['sign']['box'] if d.get('sign') and d['sign']['v'] else [w, h, 0, 0]
    if w < h:
        return x + bw > w - 12 and 0 <= s[1] - (y + bh) <= 12
    return 0 <= s[0] - (x + bw) <= 14 and y + bh > h - 12


# S18. 자리(위 = 오른쪽 = 12px) → 1탭 펼침(같은 자리·모양, 톱니 반시계) → 두 번 탭 접기(시계). 손가락 터치로 누른다
GEAR_POS_JS = r"""() => { const b = [...document.querySelectorAll('.usn-gear-b')].find(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); if (!b) return null;
  const m = b.parentElement, r = b.getBoundingClientRect(), g = b.querySelector('svg'), a = g ? parseFloat(getComputedStyle(g).rotate) || 0 : 0, mb = document.querySelector('#mapbox'); let top = 0;
  if (mb) { top = Math.max(0, mb.getBoundingClientRect().top); const h = document.querySelector('.top'); if (h && getComputedStyle(h).visibility !== 'hidden') top = Math.max(top, h.getBoundingClientRect().bottom); }
  return { right: Math.round((innerWidth - r.right) * 10) / 10, top: Math.round((r.top - top) * 10) / 10, w: Math.round(r.width), x: r.left + r.width / 2, y: r.top + r.height / 2, deg: Math.round(a), open: m.classList.contains('is-open'), op: +getComputedStyle(b).opacity, menu: m.classList.contains('has-x') }; }"""


async def gear_spec(p):
    bad, a = [], None
    was = None
    for _ in range(40):                                           # 앞 검사에서 펼쳐 둔 것이 접히고, 머리글과 ⚙ 가 다 움직일 때까지
        a = await p.evaluate(GEAR_POS_JS)
        if a and not a['open'] and was and (a['x'], a['y'], a['top']) == was:
            break
        was = a and (a['x'], a['y'], a['top'])
        await p.wait_for_timeout(400)
    if not a:
        return ['⚙ 가 없음']
    if abs(a['right'] - 12) > .6 or abs(a['top'] - 12) > .6:
        bad.append('⚙ 여백이 위 %s · 오른쪽 %s (둘 다 12px 이어야 함)' % (a['top'], a['right']))
    if a['open'] or not hasattr(p, 'touchscreen'):
        return bad + ['처음부터 펼쳐져 있음']

    async def until(f, n=24):
        o = None
        for _ in range(n):
            await p.wait_for_timeout(150)
            o = await p.evaluate(GEAR_POS_JS)
            if o and f(o):
                break
        return o
    await p.touchscreen.tap(a['x'], a['y'])
    o = await until(lambda o: o['open'] and abs(o['deg'] + 90) < 2)
    if not o or not o['open']:
        return bad + ['한 번 눌러도 펼쳐지지 않음']
    if abs(o['deg'] + 90) >= 2:
        bad.append('펼칠 때 톱니가 반시계로 돌지 않음(%d도)' % o['deg'])
    if not o['menu'] and (abs(o['x'] - a['x']) > .6 or abs(o['y'] - a['y']) > .6 or o['w'] != a['w']) or o['op'] < .99:   # 홈의 펼친 자리는 S26 이 잰다
        bad.append('펼치면 ⚙ 의 자리나 모양이 바뀜')
    await p.wait_for_timeout(350)
    # 느린 검사 서버에서는 두 번의 터치가 1초 넘게 벌어진다. 누른 시각이 붙은 클릭 두 번을 화면 안에서 바로 이어 보낸다
    await p.evaluate("([x, y]) => { const X = document.querySelector('.has-x.is-open > .usn-gear-x'); if (X) { X.click(); return; } const b = document.elementFromPoint(x, y).closest('.usn-gear-b'); for (const n of [1, 2]) b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: n })); }", [a['x'], a['y']])
    o = await until(lambda o: not o['open'] and o['deg'] == 0, 14)
    if not o or o['open']:
        bad.append('× 를 눌러도 접히지 않음' if a['menu'] else '두 번 눌러도 접히지 않음')
    elif o['deg']:
        bad.append('접은 뒤 톱니가 제자리로 돌아오지 않음(%d도)' % o['deg'])
    return bad


def gear_row(R, tag, bad):
    R.add('규격', RED if bad else GRN, tag, 'S18 ⚙ 자리·동작 위반 %d건' % len(bad) if bad else 'S18 ⚙ 위·오른쪽 12px, 1탭 펼침 · 두 번 탭 접기 정상', '', bad)


async def bar_spec(pw, args, R, base, pg):
    """S09 · S10. 예전에 저장된 접기 값(재생 단추를 통째로 숨기던 값)을 일부러 심고 연다"""
    tag = '%s (%s)' % (pg['name'], pg['path'])
    lost, diff, tops, gears, sign, shape, shots, turn, text, genre, found = [], [], [], [], [], {}, 0, None, None, [], []
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    try:
        for mode, ko in BAR_MODES:
            c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','%s');localStorage.setItem('usannote_barmode_v1','line');localStorage.setItem('usannote_dock_fold_v1','2');sessionStorage.setItem('usannote_mapbar_v1','0,1')}catch(e){}" % mode)   # 예전 상단 접기 저장값(top=1)이 남아 있어도 무시해야 한다(S10)
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
            await p.wait_for_function("window.__qaStub || /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot')", timeout=180000)
            await p.wait_for_timeout(1200)
            if turn is None:
                found = await find_bad(p)
                turn, text = await gear_turn(p)
                genre = genre_bad(args.root, await p.evaluate(GENRE_JS), genre_of(args.root, pg['path']))
            for w, h in BAR_VIEWS:
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(900)
                await sign_check(p, '%d×%d %s' % (w, h, ko), sign)
                for k, name in enumerate(BAR_FOLD):
                    at = '%d×%d %s %s' % (w, h, ko, name)
                    for t in range(6):                             # 느린 검사 서버: 배치가 끝날 때까지 잠깐 기다린다
                        d = await p.evaluate(BAR_JS)
                        x = d['play']
                        ok = x and x['v'] and x['h'] >= 28 and x['inside'] and x['hit']
                        if ok and d['fold'] and d['fold']['v']:
                            break
                        await p.wait_for_timeout(300)
                    for t in range(8):                             # 접히는 도중이 아니라 멈춘 뒤의 좌표를 잰다: 두 번 이어서 같을 때까지
                        await p.wait_for_timeout(200)
                        e = await p.evaluate(BAR_JS)
                        same, d = e['shape'] == d['shape'], e
                        if same:
                            break
                    x = d['play']
                    ok = x and x['v'] and x['h'] >= 28 and x['inside'] and x['hit']
                    shots += 1
                    if not ok:
                        lost.append('%s: %s' % (at, '▶ 가 없음' if not x or not x['v'] else '높이 %dpx' % x['h'] if x['h'] < 28 else '화면 밖' if not x['inside'] else '다른 것에 가림'))
                    if not (d['fold'] and d['fold']['v'] and d['fold']['inside'] and d['fold']['hit'] and corner(d, w, h)):
                        lost.append('%s: 접기 단추가 오른쪽 아래 모서리(서명 바로 위 또는 바로 왼쪽)에 없음' % at)
                        continue
                    shape.setdefault((w, h, name), {})[ko] = d['shape']
                    await p.click('.usn-dfold')
                    await p.wait_for_timeout(420)
                # 상단 바는 늘 1열 고정(S10): 접기 단추(.usn-tfold) 없음, 예전 저장값(top=1)이 남아 있어도 머리글이 접히지 않는다
                at = '%d×%d %s' % (w, h, ko)
                d = await p.evaluate(BAR_JS)
                if d['top'] and d['top']['v']:
                    tops.append('%s: 상단 접기 단추(.usn-tfold)가 남아 있음' % at)
                elif d['tf']:
                    tops.append('%s: 머리글이 접혀 있음(usn-tf)' % at)
                elif d['headRow']:
                    tops.append('%s: ⚙ 패널에 상단 바 줄이 남아 있음' % at)
                elif not (d['head'] and d['head']['v']):
                    tops.append('%s: 머리글이 보이지 않음' % at)
                elif not (d['cap'] and d['cap']['v']):
                    tops.append('%s: ⚙ 캡슐이 보이지 않음' % at)
                if mode == 'watch' and w < 1000:
                    gears += ['%d×%d: %s' % (w, h, x) for x in await gear_spec(p)]
            await c.close()
    finally:
        await b.close()
    for (w, h, name), m in shape.items():
        a = list(m.items())
        for ko, v in a[1:]:
            bad = [x + ' ↔ ' + y for x, y in zip(a[0][1], v) if x != y]
            if bad:
                diff.append('%d×%d %s: %s ↔ %s %s' % (w, h, name, a[0][0], ko, ' / '.join(bad[:3])))
    R.add('규격', RED if lost else GRN, tag, 'S09 ▶ 재생 단추나 접기 단추가 보이지 않음 %d곳' % len(lost) if lost else 'S09 ▶ 재생 단추가 모든 모드·단계에서 보임', '세 화면 × 영상·탐험·학습 × 풀·간단·최소 = %d번 확인' % shots, lost)
    if diff:
        R.add('규격', RED, tag, 'S09 하단 바 모양이 모드마다 다름 %d곳' % len(diff), '세 모드가 assets/shell/usn-shell.css 의 규칙 하나를 함께 씁니다.', diff)
    R.add('규격', RED if sign else GRN, tag, 'H04 서명 고정 위반 %d건' % len(sign) if sign else 'H04 서명 고정: 자막이 1·2·3줄로 바뀌어도 이동 0px, 겹침 0', '세 화면 × 영상·탐험·학습 × 자막 길이 4가지', sign)
    R.add('규격', RED if tops else GRN, tag, 'S10 상단 바 1열 고정 위반 %d곳' % len(tops) if tops else 'S10 상단 바 1열 고정 정상(접기 없음)', '', tops)
    R.add('규격', RED if turn else GRN, tag, 'S11 ⚙ 자리·누르기·회전 위반 %d건' % len(turn) if turn else 'S11 ⚙ 자리·누르기·회전 정상', '오른쪽 위 고정 0px · 한 번 = 펼침, 설정 · 두 번 = 접기 · 열면 반시계, 접으면 시계 방향', turn or ())
    put_find(R, tag, found)
    put_genre(R, tag, genre, text)
    gear_row(R, tag, gears)


# 지도 명언 배너(S20) · 장면 전환(S21) · 명언이 뜨는 시각(A04). 390×844, 소리 켬, 1.25배속. 명언마다 말이 시작하기 직전으로 가서 재고, 그 장면 끝에서 다음 장면으로 넘긴다
QUOTE_JS = '''t=>new Promise(ok=>{const a=document.getElementById('docentAudio'),s=document.getElementById('speechBar'),t0=performance.now();a.currentTime=Math.max(0,t-1.2);
 (function f(){const on=s.classList.contains('on')&&a.currentTime>=t-.1;if(!on&&performance.now()-t0<12000)return requestAnimationFrame(f);const at=a.currentTime;setTimeout(()=>{const r=s.getBoundingClientRect(),m=document.getElementById('mapbox').getBoundingClientRect(),f=document.getElementById('gvFooter'),b=Math.min(m.bottom,f&&f.getClientRects().length&&getComputedStyle(f).position==='fixed'?f.getBoundingClientRect().top:innerHeight),T=Math.max(m.top,(document.querySelector('.top')||s).getBoundingClientRect().bottom),h=b-T,x=T+h*.2,y=T+h*.8;
 const C=(window.__qaCues||[])[ROME.cur()],n=a.currentTime,g=document.getElementById('gvCapMain').textContent,row=z=>{let k=0;while(k+1<C.length&&z>=C[k+1][0])k++;return C[k][2]},cap=!C||[n,n-.15].some(z=>row(z)===g);
 ok({on,cap,late:+(at-t).toFixed(2),box:[r.left,r.top,r.right,r.bottom].map(Math.round),cover:+(Math.max(0,Math.min(r.bottom,y)-Math.max(r.top,x))/(y-x)*100).toFixed(1),out:r.left<0||r.right>innerWidth+1,btn:[...s.querySelectorAll('button')].map(b=>b.className)})},400)})()})'''
CUT_JS = '''()=>new Promise(ok=>{const a=document.getElementById('docentAudio'),v=EXPLORATION_GLOBE.v2,c=ROME.cur(),S=['#globeCanvas','#legend','.top','#gvCap','#gvFooter'],N=S.map(q=>document.querySelector(q)),t0=performance.now();
 const done=r=>ok(r);document.addEventListener('exp:scene',function g(){if(ROME.cur()===c)return;document.removeEventListener('exp:scene',g);const t1=performance.now(),st=[];let fade=0,last=null,jump=0;
 (function f(){const t=performance.now()-t1,p=v.probe(),x=document.querySelector('.usn-xf'),o=x?+getComputedStyle(x).opacity:0;if(o<.97&&st[st.length-1]!==p.stage)st.push(p.stage);if(x)fade=Math.round(t);if(last&&t<1500&&o<.97)jump=Math.max(jump,Math.hypot(p.cam[0]-last[0],p.cam[1]-last[1])/Math.max(.3,p.cam[2]-1));last=p.cam;if(t<1700)requestAnimationFrame(f);else done({to:ROME.cur()+1,st,fade,jump:+jump.toFixed(2),remount:S.filter((q,i)=>document.querySelector(q)!==N[i])})})()});
 a.currentTime=Math.max(0,a.duration-.8);setTimeout(()=>done(null),15000)})'''


def voice_judge(quotes, cuts):
    """잰 값 → (S20 위반, S21 위반, A04 위반)"""
    s20, s21, a04 = [], [], []
    for q in quotes:
        at = '%d장면' % q['sc']
        if not q['on']:
            a04.append(at + ': 명언이 뜨지 않음'); continue
        if q['cover'] > 0 or q['out'] or q['box'][3] - q['box'][1] > 120:
            s20.append('%s: 지도 가운데를 %.1f%% 가림 %s' % (at, q['cover'], q['box']))
        if q['btn'] != ['ux-q-star', 'ux-q-off']:
            s20.append('%s: 버튼이 별표·OFF 둘이 아님 %s' % (at, q['btn']))
        if not q.get('cap', True):
            a04.append(at + ': 화면 자막이 시각표의 문장이 아님')
        if not -.1 <= q['late'] <= .2:
            a04.append('%s: 말이 시작하고 %.2f초 뒤에 뜸' % (at, q['late']))
    for c in cuts:
        at = '→%d장면' % c['to']
        if any(b < a for a, b in zip(c['st'], c['st'][1:])):
            s21.append('%s: 단계가 되돌아감 %s' % (at, c['st']))
        if not c['fade']:
            s21.append('%s: 크로스페이드 없이 바뀜' % at)
        if c['jump'] > 3:
            s21.append('%s: 카메라가 튐 %.1f' % (at, c['jump']))
        if c['remount']:
            s21.append('%s: 다시 만들어진 요소 %s' % (at, ' '.join(c['remount'])))
    return s20, s21, a04


async def voice_spec(pw, args, R, base, pg):
    tag = '%s (%s)' % (pg['name'], pg['path'])
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=args.chrome or None)
    try:
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
        await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('docent_rate','1.25')}catch(e){}")
        p = await c.new_page()
        await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
        await p.wait_for_function("window.__qaStub || window.ROME && window.EXPLORATION_GLOBE && /(^| )mv-ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot')", timeout=180000)
        if await p.evaluate('!!window.__qaStub'):
            return
        await p.wait_for_timeout(2500)
        L = await p.evaluate("ROME.SCENES.map((s,i)=>s.quote&&s.quote.t0!=null?[i,s.quote.t0]:null).filter(Boolean)")
        ready = "!document.getElementById('docentAudio').paused && document.getElementById('docentAudio').duration > 1 && isFinite(document.getElementById('docentAudio').duration)"
        await p.evaluate("USAN_AUDIO_ON() || document.querySelector('#uxAudioBtn').click()")
        quotes, cuts, N = [], [], await p.evaluate('ROME.N')
        await p.evaluate("fetch(document.querySelector('link[href*=\"episode.json\"]').href).then(r=>r.json()).then(e=>{window.__qaCues=e.audio&&e.audio.cues&&e.audio.cues.ko})")
        for i, t in (L or [[0, None]]):
            if await p.evaluate('ROME.cur()') != i:
                await p.evaluate("i=>{const b=document.getElementById('docentAllBtn');if(b.getAttribute('data-on')==='true')b.click();document.querySelector('#steps .step[data-era=\"'+i+'\"]').click()}", i)
                await p.wait_for_timeout(700)
            await p.evaluate("document.getElementById('docentAllBtn').getAttribute('data-on')==='true' || UsannoteHUD.startVoice()")
            await p.wait_for_timeout(300)
            await p.evaluate("document.getElementById('docentAllBtn').getAttribute('data-on')==='true' || document.getElementById('docentAllBtn').click()")
            await p.wait_for_function(ready, timeout=30000)
            if t is not None:
                best = None
                for _ in range(3):                                # 느린 검사 서버: 가장 잘 나온 값으로 판정한다
                    q = await p.evaluate(QUOTE_JS, t)
                    best = q if best is None or q['on'] and (not best['on'] or abs(q['late']) < abs(best['late'])) else best
                    if best['on'] and best['late'] <= .2:
                        break
                quotes.append(dict(best, sc=i + 1))
            if i + 1 < N:
                r = await p.evaluate(CUT_JS)
                if r:
                    cuts.append(r)
                    await p.wait_for_timeout(400)
    finally:
        await b.close()
    s20, s21, a04 = voice_judge(quotes, cuts)
    if quotes:
        R.add('규격', RED if s20 else GRN, tag, 'S20 명언 배너가 지도를 가림 %d곳' % len(s20) if s20 else 'S20 명언 배너가 지도 가운데 60%% 를 비움 (명언 %d개)' % len(quotes), '', s20)
        R.add('규격', RED if a04 else GRN, tag, 'A04 명언이 말보다 늦거나 빠름 %d곳' % len(a04) if a04 else 'A04 명언이 말과 함께 뜸 (최대 %.2f초)' % max(q['late'] for q in quotes), '1.25배속, audio.currentTime 기준', a04)
    if cuts:
        R.add('규격', RED if s21 else GRN, tag, 'S21 장면 전환이 튐 %d곳' % len(s21) if s21 else 'S21 장면 전환 %d번 모두 크로스페이드 한 번' % len(cuts), '', s21)


# 화면 틀 S15~S19. 상자 자리는 매 프레임 적어 두고, 장면을 넘기는 동안 한 가지였는지 본다
FRAME_REC = """() => { const S = { '지도': '#mapbox', '범례': '#legend', '연표 창': '#timelinePanel', '설명 창': '.side', '하단 바': '#gvFooter', '재생 바': '#bar', '재생 막대': '#zen .z-bar', '위 줄': '#zen .z-top' }, L = window.__qaFrame = {}; cancelAnimationFrame(window.__qaRaf);
  const f = () => { const port = innerWidth < 960 && innerHeight > 520, study = document.documentElement.classList.contains('mv-sc');
    for (const k in S) { const e = document.querySelector(S[k]); if (!e || !e.getClientRects().length) continue; if (k === '범례' && (!study || innerHeight <= 520)) continue; if ((k === '설명 창' || k === '연표 창') && !study) continue;
      const r = e.getBoundingClientRect(), y = k.endsWith(' 바') ? 0 : scrollY; (L[k] = L[k] || []).push([r.left, r.top + y, r.width, k === '설명 창' && port ? 0 : r.height]); }
    window.__qaRaf = requestAnimationFrame(f); }; f(); }"""
FRAME_GET = """() => { cancelAnimationFrame(window.__qaRaf); return Object.entries(window.__qaFrame || {}).map(([k, L]) => [k, ['왼쪽', '위', '폭', '높이'].map((n, i) => { const v = L.map(b => b[i]); return [n, Math.min(...v), Math.max(...v)]; }).filter(x => x[2] - x[1] > 1)]).filter(x => x[1].length); }"""
CORNER_JS = """() => { const out = [], seen = new Set(), W = innerWidth, H = innerHeight, px = v => v.split(' ').map(parseFloat);
  const look = e => { if (seen.has(e)) return; seen.add(e); const c = getComputedStyle(e), t = [c.borderTopLeftRadius, c.borderTopRightRadius], b = [c.borderBottomLeftRadius, c.borderBottomRightRadius], n = e.id ? '#' + e.id : e.className || e.tagName;
    if (t.some((v, i) => Math.abs(px(v)[0] - px(b[i])[0]) > .5)) out.push(n + ': 위 ' + t.join('·') + ' ↔ 아래 ' + b.join('·')); else if (px(t[0])[0] > 0 && e.tagName !== 'CANVAS' && !/hidden|clip/.test(c.overflowX + c.overflowY)) out.push(n + ': 라운드 ' + t[0] + ' 인데 overflow 가 ' + c.overflowX); };
  const m = document.querySelector('#mapbox'); if (m && m.getClientRects().length) look(m);
  document.querySelectorAll('canvas').forEach(e => { const r = e.getBoundingClientRect(); if (r.width * r.height < W * H * .2) return; for (let n = e; n && n !== document.body; n = n.parentElement) { const q = n.getBoundingClientRect(); if (Math.abs(q.width - r.width) > 6 || Math.abs(q.height - r.height) > 6) break; look(n); } }); return out; }"""
SIZE_JS = """() => { const h = document.querySelector('#descHead'), out = []; if (!h) return ['장면 설명 머리줄(#descHead)이 없음']; h.scrollIntoView({ block: 'center', behavior: 'instant' });
  const a = h.getBoundingClientRect(), b = ['descMinus', 'descReset', 'descPlus'].map(i => document.getElementById(i)); if (b.some(x => !x)) return ['크기 조절 − ↺ + 단추가 없음'];
  const r = b.map(x => x.getBoundingClientRect()); if (r[0].left - a.left > 32 || !(r[0].left < r[1].left && r[1].left < r[2].left)) out.push('크기 조절이 머리줄 왼쪽 끝에 없음(왼쪽에서 ' + Math.round(r[0].left - a.left) + 'px)');
  h.querySelectorAll('*').forEach(e => { if (!e.closest('#descSize') && !e.classList.contains('tl-grip') && e.getClientRects().length && e.getBoundingClientRect().width > 1 && e.getBoundingClientRect().left < r[2].right - 1) out.push('크기 조절보다 왼쪽에 ' + (e.id || e.className)); });
  b.forEach((x, i) => { const q = r[i], cx = q.left + q.width / 2, cy = q.top + q.height / 2; if (q.width < 35.5 || [-21, 21].some(d => { const t = document.elementFromPoint(cx, cy + d); return t !== x && !x.contains(t); })) out.push('−↺+'[i] + ' 누르는 자리가 36×44px 보다 작음'); });
  const t = document.querySelector('.side .ctitle'), f = () => parseFloat(getComputedStyle(t).fontSize); if (t) { const f0 = f(); b[2].click(); const f1 = f(); b[1].click(); const f2 = f(); b[0].click(); const f3 = f(); b[1].click(); if (!(f1 > f0 && f3 < f0 && Math.abs(f2 - f0) < .1)) out.push('눌러도 설명 글 크기가 바뀌지 않음(' + [f0, f1, f2, f3].join(' → ') + ')'); } return out; }"""
GEAR_JS = """() => { const g = document.querySelector('.usn-cap .usn-gear-b, #uwb .uwb-box .usn-gear-b'); if (!g) return null; const r = g.getBoundingClientRect(), m = document.querySelector('#mapbox'), q = m && m.getBoundingClientRect(), h = document.querySelector('.top');
  const top = q ? Math.max(q.top, h && h.getClientRects().length ? h.getBoundingClientRect().bottom : 0) : 0; return { t: r.top - top, r: (q ? q.right : innerWidth) - r.right, head: !!g.closest('.in-top') }; }"""
SIGN_JS = """() => { const w = document.querySelector('.usn-wm'), out = []; if (!w) return ['서명(.usn-wm)이 없음']; const c = getComputedStyle(w), u = w.querySelector('.usn-umb'), pa = u && u.querySelector('path'), pc = pa && getComputedStyle(pa), s = document.querySelector('.usn-src'), a = w.getBoundingClientRect(), b = s && s.getBoundingClientRect();
  const at = WM_POS(w); if (at !== 'fixed') out.push('position 이 ' + at); if (parseFloat(c.borderTopWidth) || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none') out.push('테두리나 바탕이 있음');
  if (!u || !u.querySelector('canvas') || !/^(on|paused|still)$/.test(u.getAttribute('data-usan-live'))) out.push('우산에 0·1 비가 없음'); const rgb = v => { const m = (v || '').match(/[\\d.]+/g) || []; return [m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join(''), m.length > 3 ? +m[3] : 1]; }, cat = getComputedStyle(document.documentElement).getPropertyValue('--usn-cat').trim().toLowerCase(), t = w.querySelector('b'), tc = t && getComputedStyle(t); if (!pc || !cat || '#' + rgb(pc.fill)[0] !== cat || Math.abs(pc.fillOpacity - .6) > .01) out.push('우산 안쪽 ' + (pc ? pc.fill + ' ' + pc.fillOpacity : '없음') + ' ≠ 작품 색 ' + (cat || '없음') + ' 60%'); if (!pc || rgb(pc.stroke)[0] !== 'd3d7de' || Math.abs(rgb(pc.stroke)[1] * pc.strokeOpacity - .55) > .01) out.push('우산 선 ' + (pc ? pc.stroke : '없음') + ' ≠ #D3D7DE 55%'); if (u && [...u.querySelectorAll('.uh,circle')].some(e => e.getClientRects().length)) out.push('시곗바늘이 보임'); if (!tc || rgb(tc.color)[0] !== 'd3d7de' || tc.opacity < .45 || tc.opacity > .55 || tc.fontWeight !== '700' || +c.opacity !== 1) out.push('글씨가 연회색 45~55%가 아님(' + (tc ? tc.color + ' ' + tc.opacity + ' 굵기 ' + tc.fontWeight : '없음') + ')'); if (w.querySelector('small')) out.push('경계 자료 출처가 서명 안에 있음');
  if (b && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom - .5 && b.top < a.bottom - .5) out.push('경계 자료 출처와 겹침'); return out; }""".replace('WM_POS', WM_POS)


def gear_bad(g, want=12):
    if not g:
        return ['⚙ 가 없음']
    return [] if g['head'] or abs(g['t'] - want) <= 1 and abs(g['r'] - want) <= 1 else ['여백이 다름: 위 %.0fpx · 오른쪽 %.0fpx (둘 다 %dpx)' % (g['t'], g['r'], want)]


# 연속 프레임(V02). 화면 갱신을 한 장씩 직접 밀어, 느린 검사 서버에서도 이야기 시간으로 초당 12장을 빠짐없이 찍는다
# 밝기만 보면 모자란다: 화소보다 작은 삼각형이 내는 NaN 은 그래픽 장치에 따라 나타나고, 검사 서버의 소프트웨어 렌더러에서는 나타나지 않는다(2027-01-01 포토시).
# 그래서 ① 찍힌 화면의 밝기 ② 점만 하게 줄인 채 그리는 물체 ③ NaN 화소를 일부러 넣었을 때의 밝기를 함께 본다
V02_INIT = r"""try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','watch');localStorage.setItem('usannote_gfx_v1','ultra')}catch(e){}
(() => { const nat = window.requestAnimationFrame.bind(window), can = window.cancelAnimationFrame.bind(window); let q = [], id = 1e9, hold = false, now = 0, kit;
  window.requestAnimationFrame = f => { if (!hold) return nat(f); q.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { if (i >= 1e9) q = q.filter(x => x[0] !== i); else can(i); };
  const V = window.__v02 = { hold: () => { hold = true; now = performance.now(); }, step: ms => { now += ms; const b = q; q = []; b.forEach(x => { try { x[1](now); } catch (e) { console.error('V02 ' + e); } }); }, stage: null, lost: 0 };
  Object.defineProperty(window, 'USAN_FX_THREE', { configurable: true, get: () => kit, set: x => { kit = Object.assign({}, x, { create: (cv, o) => { const u = x.create(cv, o); V.stage = u; V.cv = cv; return u; } }); } });
  /* 점만 하게(0.003 미만) 줄인 채 시야 안에 그리는 물체 */
  V.tiny = () => { const u = V.stage; if (!u || !V.cv.isConnected) return 0; let n = 0; u.K.scene.traverse(o => { if (!o.isInstancedMesh || !o.visible || (o.parent && !o.parent.visible)) return; const m = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) { const k = i * 16, L = [0, 4, 8].map(c => Math.hypot(m[k + c], m[k + c + 1], m[k + c + 2])); if (!(Math.min(...L) >= .003) && m[k + 13] > -5000) n++; } }); return n; };
  /* NaN 화소 2×2 를 장면 안(0)이나 빛 번짐 단계(1)에 넣고 다시 그린 밝기 */
  V.luma = () => { const c = document.createElement('canvas'); c.width = 32; c.height = 48; const x = c.getContext('2d'); x.drawImage(V.cv, 0, 0, 32, 48); const d = x.getImageData(0, 0, 32, 48).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; return t / 1536; };
  V.poison = p => { const u = V.stage; if (!u || !V.cv.isConnected || V.cv.width < 20) return null; const T = u.THREE, out = []; USAN_DGATE.seek(p); V.step(1); out.push(V.luma());
    for (const to of [u.K.scene, u.K.after]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)); const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { z: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(.1,.05,0.,1.);gl_PointSize=2.;}', fragmentShader: 'uniform float z;void main(){gl_FragColor=vec4(vec3(z/z),1.);}' });
      const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 99; to.add(o); USAN_DGATE.seek(p); V.step(1); out.push(V.luma()); to.remove(o); g.dispose(); m.dispose(); } USAN_DGATE.seek(p); V.step(1); return out; }; })();"""


def luma_judge(F):
    """[(진행률, 밝기)] → 위반 목록. 검은 프레임, 어두워졌다가 곧 돌아옴, 번쩍였다가 곧 돌아옴, 한 장 만에 절반 넘게 바뀜"""
    L, out, was = [x[1] for x in F], [], -9
    for i, v in enumerate(L):
        n = len(out)
        near = L[max(0, i - 3):i] + L[i + 1:i + 4]
        a, z = L[max(0, i - 2):i], L[i + 1:i + 4]
        at = '%.2f%%: ' % F[i][0]
        if v < 8:
            out.append(at + '검은 프레임(밝기 %.1f, 앞뒤 %.0f)' % (v, max(near or [0])))
        elif a and z and v < max(a) * DROP and max(z) > max(a) * RECOVER:
            out.append(at + '어두워졌다가 돌아옴 %.0f → %.0f → %.0f' % (max(a), v, max(z)))
        elif a and z and v > 20 and v * DROP > max(min(a), min(z)):
            out.append(at + '번쩍임 %.0f → %.0f → %.0f' % (min(a), v, min(z)))
        elif i and was != i - 1 and abs(v - L[i - 1]) > .5 * max(v, L[i - 1], 24):   # 바로 앞 장에서 이미 잡은 것은 두 번 세지 않는다
            out.append(at + '한 장 만에 밝기가 %.0f → %.0f' % (L[i - 1], v))
        if len(out) > n:
            was = i
    return out


async def play_spec(pw, args, R, base, pg):
    """S37. 모든 장면에서 소리를 끈 채로, 켠 채로 ▶ 를 눌러 본다. --spec 은 편마다 네 장면만"""
    bad, n = await PLAY.page_scan(pw, base, pg['path'], args.chrome, True, few=4 if args.spec else 0)
    R.add('규격', RED if bad else GRN, '%s (%s)' % (pg['name'], pg['path']), 'S37 재생 단추 위반 %d건' % len(bad) if bad else 'S37 재생 단추: %d번 모두 되감김 0, 아이콘 일치, 자막 잘림 0' % n, '재생 → 1초 → 일시정지 → 재생을 두 번', bad)


async def route_spec(pw, args, R, base, pg):
    """M05 그리기. 지도가 실제로 그린 길에서 끊긴 곳과 돌아간 촉을 찾는다"""
    bad, yel, n, other = await ROUTE.page_scan(pw, base, pg['path'], args.chrome)
    tail = ' · 다른 그림판에 그리는 길 %d개는 좌표만 봄' % other if other else ''
    if bad or yel or n or other:
        R.add('규격', RED if bad else YEL if yel else GRN, '%s (%s)' % (pg['name'], pg['path']), 'M05 그린 길이 끊기거나 촉이 돌아감 %d건' % len(bad) if bad else 'M05 그린 길을 찾지 못함 %d건' % len(yel) if yel else 'M05 그린 길 %d개 끊김 0%s' % (n, tail), '', bad or yel)


async def view_spec(pw, args, R, base, pg):
    """S38. 태블릿 · 폴드 · 노트북 · 와이드 PC 여섯 화면"""
    red, yel = await VIEW.page_scan(pw, base, pg['path'], args.chrome, beats=2 if args.spec else 3)
    R.add('규격', RED if red else YEL if yel else GRN, '%s (%s)' % (pg['name'], pg['path']) if pg['kind'] != 'main' else '메인 (index.html)',
          'S38 여러 화면 위반 %d건' % len(red) if red else 'S38 여러 화면 확인 필요 %d건' % len(yel) if yel else 'S38 여섯 화면에서 넘침·겹침·검은 여백·시야 왜곡 0', '태블릿 · 폴드 · 노트북 · 와이드 PC', red + yel)


def route_static(R, root, pages):
    """M05 좌표. 이어지는 길의 끝점과 다음 길의 시작점이 한 점인지 파일로 본다"""
    name = {os.path.basename(p['path'])[:-5]: '%s (%s)' % (p['name'], p['path']) for p in pages if p['kind'] == 'map'}
    for slug, rows in ROUTE.data_check(root).items():
        if slug not in name:
            continue
        red, yel = [x for b, x in rows if b], [x for b, x in rows if not b]
        R.add('규격', RED if red else YEL if yel else GRN, name[slug], 'M05 이어지는 길이 끊김 %d곳' % len(red) if red else 'M05 이어지는 길인지 확인 %d곳' % len(yel) if yel else 'M05 이어지는 길 모두 한 점에서 만남', '', red + yel)


async def black_spec(pw, args, R, base, pg):
    """V02. BLACKOUT 에 적은 장면을 '울트라 · 풀 연출'로 처음부터 끝까지 이어서 찍는다"""
    import numpy as np
    from PIL import Image
    tag, slug = '%s (%s)' % (pg['name'], pg['path']), os.path.basename(pg['path'])[:-5]
    for w, h in BLACK_VIEWS:
        for sc in BLACKOUT[slug]:
            at, bad, F, keep, wins = '%d×%d %d장면' % (w, h, sc), [], [], {}, {}
            b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
            try:
                c = await b.new_context(viewport=dict(width=w, height=h), locale='ko-KR', is_mobile=True, has_touch=True)
                await c.add_init_script(V02_INIT)
                p = await c.new_page()
                await p.goto('%s/%s?scene=%d' % (base.rstrip('/'), pg['path'], sc), wait_until='load', timeout=180000)
                await p.wait_for_function("window.USAN_DGATE && window.USAN_DFX && !document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot')", timeout=LOAD_LIMIT * 1000)
                await p.wait_for_timeout(2500)
                r = await p.evaluate("() => { const r = document.getElementById('mapbox').getBoundingClientRect(); __v02.hold(); USAN_DGATE.seek(0); USAN_DGATE.play(); return [r.left, r.top, r.width, r.height]; }")
                await p.wait_for_timeout(300)
                clip = dict(x=max(0, r[0]), y=max(0, r[1]), width=min(r[2], w), height=min(r[3], h - max(0, r[1])), scale=.25)
                cdp, tiny, tn = await c.new_cdp_session(p), 0, []
                for n in range(BLACK_FPS * 120):
                    s = await p.evaluate("ms => { __v02.step(ms); const g = USAN_DGATE.state(), d = USAN_DFX.state(); return [g.scene + 1, g.pct, g.playing, d.win, d.on, !!(d.fx && d.fx.full), d.busy || !!(d.fx && d.fx.busy), __v02.tiny()]; }", 1000 / BLACK_FPS)
                    if s[0] != sc or s[1] >= 99.95:
                        break
                    if s[6]:                                     # 3D 를 세우는 동안은 이야기 시계보다 내려받기가 늦다. 실제 재생처럼 잠깐 기다려 준다
                        await p.wait_for_timeout(250)
                    im = Image.open(io.BytesIO(base64.b64decode((await cdp.send('Page.captureScreenshot', dict(format='jpeg', quality=70, clip=clip)))['data']))).convert('RGB')
                    g = np.asarray(im.convert('L'), dtype=float)
                    F.append((s[1], g[int(g.shape[0] * .12):int(g.shape[0] * .6)].mean()))
                    keep[len(F) - 1] = im
                    if s[7]:
                        tiny = max(tiny, s[7]); tn.append(s[1])
                    if s[4] and s[5]:
                        wins.setdefault(s[3], []).append(s[1])
                if len(F) < BLACK_FPS * 10 or F[-1][0] < 97:
                    raise RuntimeError('장면 끝까지 재생하지 못함(%d장, %.0f%%)' % (len(F), F[-1][0] if F else 0))
                if not wins:
                    raise RuntimeError('울트라 3D 연출이 한 번도 나오지 않음')
                bad += luma_judge(F)
                if tiny:
                    bad.append('점만 한 물체를 그림: 최대 %d개, %.1f~%.1f%% (화소보다 작은 삼각형은 NaN → 검은 프레임의 원인)' % (tiny, tn[0], tn[-1]))
                for k, P in wins.items():                        # 3D 구간마다 가운데에서 한 번씩
                    mid = P[len(P) // 2]
                    await p.evaluate('p => { USAN_DGATE.seek(p); __v02.step(1); }', mid)
                    for _ in range(60):
                        if await p.evaluate("k => { __v02.step(1); const d = USAN_DFX.state(); return d.win === k && d.on && !!(d.fx && d.fx.full) && !d.busy; }", k):
                            break
                        await p.wait_for_timeout(500)
                    v = await p.evaluate('p => __v02.poison(p)', mid)
                    if not v:
                        raise RuntimeError('NaN 방어를 확인하지 못함(%.1f%%)' % mid)
                    bad += ['%.1f%%: NaN 화소 4개를 %s 에 넣으면 화면이 검어짐(밝기 %.0f → %.0f)' % (mid, n, v[0], x) for n, x in zip(('장면', '빛 번짐 단계'), v[1:]) if x < v[0] * .8]
            finally:
                await b.close()
            shot = None
            i = next((i for i, x in enumerate(F) if bad and bad[0].startswith('%.2f%%' % x[0])), None)
            if i is not None:
                P = [keep[j] for j in range(max(0, i - 1), min(len(F), i + 3))]
                strip = Image.new('RGB', (sum(x.width for x in P) + 6 * (len(P) - 1), P[0].height), '#ff3b30'); x = 0
                for q in P:
                    strip.paste(q, (x, 0)); x += q.width + 6
                shot = R.image(strip, 1000)
            R.add('규격', RED if bad else GRN, tag, 'V02 %s %s' % (at, '검은 프레임·휘도 급변 %d건' % len(bad) if bad else '검은 프레임 0건 · 휘도 급변 0건'),
                  '초당 %d장, %d장 연속(%.1f~%.1f%%), 3D 구간 %d곳, 밝기 %.0f~%.0f. 소프트웨어 렌더러' % (BLACK_FPS, len(F), F[0][0], F[-1][0], len(wins), min(x[1] for x in F), max(x[1] for x in F)), bad, shot=shot)


async def frame_spec(pw, args, R, base, pg):
    """지도 확정 규격 S15~S19. 학습은 세 화면, 영상·탐험은 390×844 에서 재생하며 장면을 넘긴다. 짝이 되는 3D 영상 지도의 모서리도 본다"""
    tag, slug = '%s (%s)' % (pg['name'], pg['path']), os.path.basename(pg['path'])[:-5]
    move, corner, size, gear, sign, n = [], [], [], [], [], 0
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    try:
        for mode, ko in BAR_MODES:
            c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','%s')}catch(e){}" % mode)
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
            await p.wait_for_function("window.__qaStub || /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot')", timeout=180000)
            await p.wait_for_timeout(4500)
            for w, h in (BAR_VIEWS if mode == 'study' else BAR_VIEWS[:1]):
                at = '%d×%d %s' % (w, h, ko)
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(2200)
                await p.evaluate("() => { const s = document.querySelector('#steps .step'); if (s) s.click(); }")
                await p.wait_for_timeout(1500)
                await p.evaluate(FRAME_REC)
                await p.evaluate("() => { const e = document.querySelector('#gvPlay'); if (e) e.click(); }")
                await p.wait_for_timeout(1200)
                for _ in range(min(9, await p.evaluate("() => document.querySelectorAll('#steps .step').length") - 1)):
                    await p.evaluate("() => { const e = document.querySelector('#gvNext'); if (e) e.click(); }")
                    await p.wait_for_timeout(900)
                    n += 1
                move += ['%s: %s %s' % (at, k, ', '.join('%s %.0f~%.0fpx' % tuple(x) for x in v)) for k, v in await p.evaluate(FRAME_GET)]
                corner += ['%s: %s' % (at, x) for x in await p.evaluate(CORNER_JS)]
                g = await p.evaluate(GEAR_JS)
                gear += [] if pg.get('zen') else ['%s: %s' % (at, x) for x in gear_bad(g)]
                sign += ['%s: %s' % (at, x) for x in await p.evaluate(SIGN_JS)]
                if mode == 'study':
                    if pg.get('zen'):                             # 새 화면의 장면 설명은 학습 시트 안에 있다. 재는 기준은 같다
                        await p.evaluate("() => { USN_ZEN.sheet('study'); document.querySelector('#zen-study .z-tabs button').click(); }")
                        await p.wait_for_timeout(900)
                    size += ['%s: %s' % (at, x) for x in await p.evaluate(SIZE_JS)]
                    if pg.get('zen'):
                        await p.evaluate("() => USN_ZEN.sheet('')")
                    await p.evaluate('() => scrollTo(0, 0)')
            await c.close()
        s = slug[:-len('-map')]
        rel = FILM.get(s, s) + '-3d.html'
        if http_get(base.rstrip('/') + '/' + rel)[0] == 200:
            f = await b.new_page(viewport=dict(width=390, height=844))
            await f.goto(base.rstrip('/') + '/' + rel, wait_until='load', timeout=180000)
            await f.wait_for_timeout(3000)
            corner += ['%s: %s' % (rel, x) for x in await f.evaluate(CORNER_JS)]
    finally:
        await b.close()
    for k, v, no, ok in (('S15', move, '장면을 넘길 때 화면이 출렁임', '장면 전환 %d번 출렁임 0px' % n), ('S16', corner, '지도·3D 화면의 아래 모서리 라운드 누락', '아래 모서리 라운드 = 위'), ('S17', size, '장면 설명 크기 조절 위반', '장면 설명 크기 조절 왼쪽'),
                         ('S18', gear, '⚙ 여백이 다름', '⚙ 여백 대칭'), ('S19', sign, '서명 규격 위반', '서명 정상')):
        if k != 'S18' or not pg.get('zen'):
            R.add('규격', RED if v else GRN, tag, '%s %s' % (k, '%s %d곳' % (no, len(v)) if v else ok), '', v)


# 명작관·스페셜 상단 압축(S11). 접힌 모습 → ⚙ 가장자리를 눌러 펼침 → 손대지 않고 접힐 때까지. ⚙ 를 입힌 상자는 USN_GEAR.dress 가 만든다
TOP_JS = """() => { const g = document.querySelector('#uwb .uwb-box.usn-morph'), b = g && g.querySelector('.usn-gear-b'), p = g && g.querySelector('.usn-gear-plate'); if (!b || !p) return null;
  const r = e => { const x = e.getBoundingClientRect(); return { l: x.left, t: x.top, r: x.right, b: x.bottom, w: x.width, h: x.height }; }, s = getComputedStyle(p), B = r(b), cx = (B.l + B.r) / 2, cy = (B.t + B.b) / 2;
  const seen = e => { if (!e || !e.getClientRects().length) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || +c.opacity < .06) return false; } return true; };
  return { b: B, p: r(p), open: g.classList.contains('is-open'), box: seen(p), gear: seen(b),
    hit: [[0, 0], [-21, 0], [21, 0], [0, -21], [0, 21]].every(d => { const e = document.elementFromPoint(cx + d[0], cy + d[1]); return !!e && (e === b || b.contains(e)); }),
    ms: s.transitionDuration.split(',')[0].trim(), ease: s.transitionTimingFunction.replace(/\\s/g, ''), at: s.transformOrigin, w: p.offsetWidth,
    row: ['#filters', '.mu-arch', '#pick', '#inst', '#side', '#mode', '.num'].map(k => [k, document.querySelector(k)]).filter(x => seen(x[1])).map(x => [x[0], r(x[1]).t]).filter(x => x[1] < innerHeight * .4) }; }"""


# ⚙ 자리 · 누르기 · 회전(S11, 전편 공통)과 장르 색(S14). 모양은 모두 usn-shell.js 한 곳에 있다
# 화면이 그려질 때마다 각도와 자리를 적어, 끝만 맞고 거꾸로 돌거나(0 → +270도) 도중에 튀는 것도 잡는다. 누르기는 손가락과 같은 순서(pointerdown → pointerup → click)로 보낸다
TURN_JS = """async (tap) => { const m = document.querySelector('#uwb .uwb-box.usn-morph, .usn-cap.usn-gear, .usn-cap.usn-morph, #hdrCapsule.usn-morph'), g = m && m.usnGear, b = m && m.querySelector(':scope > .usn-gear-b'), s = b && b.querySelector('svg'), X = m && m.querySelector(':scope > .usn-gear-x'); if (!s) return null;
  const c = getComputedStyle(s), at = c.transformOrigin.split(' ').map(parseFloat), deg = () => Math.round((parseFloat(c.rotate) || 0) * 10) / 10, wait = n => new Promise(r => setTimeout(r, n)), P = [];
  const spot = () => { const r = b.getBoundingClientRect(), o = getComputedStyle(b); P.push([r.left, r.top, r.width, r.height, o.visibility === 'visible' && +o.opacity > .5 ? 1 : 0]); };
  const run = async f => { const L = [], t = performance.now(); f(); do { await new Promise(requestAnimationFrame); L.push(deg()); spot(); } while (performance.now() - t < 500 || performance.now() - t < 6000 && s.getAnimations().length); return L; };
  const hit = (n, b0) => { const b = b0 || m.querySelector(':scope > .usn-gear-b'), o = { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', isPrimary: true }; b.dispatchEvent(new PointerEvent('pointerdown', o)); b.dispatchEvent(new PointerEvent('pointerup', o)); b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: n })); };
  if (g) { g.fold(); g.show(); await run(() => {}); P.length = 0; spot(); }
  const open = await run(() => hit(1)), pl = m.querySelector('.usn-gear-plate, .usn-gear-p').getBoundingClientRect(), br = b.getBoundingClientRect(), mid2 = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, seat = X && mid2(m.querySelector('#themeGear')), end = [br.left, br.top, br.width, br.height], corner = X ? [mid2(b)[0] - seat[0], mid2(b)[1] - seat[1]] : [pl.right - br.right, br.top - pl.top], went = P.length ? P[0][0] - br.left : 0, opened = m.classList.contains('is-open');
  const q = m.querySelector('#themeGear, [data-k="set"], [data-u="set"]'), dlg = () => { const e = document.querySelector('#hybSet'); return !!e && !e.hidden && !!e.getClientRects().length; }, on = () => q ? q.getAttribute('aria-expanded') === 'true' : dlg(), low = (a, z) => !a ? z : !z ? a : a[0] < z[0] ? a : z; let set = null, text = null;   // 지도의 설정은 창 하나(#hybSet)다
  if (tap && g) { text = (TEXT)(); hit(1); for (let i = 0; i < 40 && !on(); i++) await wait(50); set = on(); await wait(300); text = low(text, (TEXT)());
    if (!q && set) { document.querySelector('#hybSetX').click(); await wait(300); if (!m.classList.contains('is-open')) await run(() => hit(1)); } }
  const shut = await run(() => { if (X) { hit(1, X); return; } hit(1); if (g) hit(2); }), home = Math.abs(b.getBoundingClientRect().left - P[0][0]);   // X: 홈의 ×(S26). 왼쪽으로 간 길은 went, 돌아온 자리는 home
  return { open, shut, opened, set, text, corner, left: m.classList.contains('is-open') || on(), touch: getComputedStyle(b).touchAction, x: !!X, went, home, move: Math.max(...P.map(x => Math.max(...x.slice(0, 4).map((v, i) => X ? Math.max(v - Math.max(P[0][i], end[i]), Math.min(P[0][i], end[i]) - v, 0) : Math.abs(v - P[0][i]))))), gone: P.some(x => !x[4]),
    ms: c.transitionDuration, prop: c.transitionProperty, mid: Math.abs(at[0] - parseFloat(c.width) / 2) < 1 && Math.abs(at[1] - parseFloat(c.height) / 2) < 1 }; }""".replace('TEXT', r"""() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true }), px = v => { x.clearRect(0, 0, 1, 1); x.fillStyle = v; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
    const lum = v => { const f = u => { u /= 255; return u <= .03928 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4; }; return .2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]); }, W = [...document.querySelectorAll('.theme-pop:not([hidden]), .uwb-pop:not([hidden]), #hybSet, .is-open .usn-opts')].filter(e => e.getClientRects().length).sort((a, b) => a.matches('.usn-opts') - b.matches('.usn-opts'))[0], plate = document.querySelector('.is-open > :is(.usn-gear-plate, .usn-gear-p)'); if (!W) return null; let low = [99, ''];
    for (const e of W.querySelectorAll('*')) { const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(''); if (!/[\p{L}\d]/u.test(t) || !e.getClientRects().length || e.closest('[disabled],.is-off')) continue;
      let bg = null; for (let n = e; n && !bg; n = n.parentElement) { const v = px(getComputedStyle(n).backgroundColor); if (v[3] > 200 || n === W) bg = v; } if (bg[3] <= 200 && plate) bg = px(getComputedStyle(plate).backgroundColor); const a = lum(px(getComputedStyle(e).color)), z = lum(bg), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (k < low[0]) low = [k, t.slice(0, 16)]; }
    return low; }""")


async def gear_turn(p):
    """⚙ 자리 · 누르기 · 회전 위반 목록과 설정 창 글자의 가장 낮은 명암비. 끝나면 동작 줄이기를 되돌린다"""
    bad = []
    for _ in range(3):                                           # 그림이 몇 초씩 멈추는 검사 서버에서는 3.5초 접힘이 재는 도중에 끼어든다. 세 번 모두 안 되면 진짜다
        t = await p.evaluate(TURN_JS, True)
        if not t or t['opened'] and t['set'] and not t['left']:
            break
    if not t:
        return ['⚙ 를 잴 수 없음: 공용 네모 ⚙ 가 없음'], None
    ok = lambda L, end: abs(L[-1] - end) < .6 and all(-90.6 < x < .6 for x in L)
    if not ok(t['open'], -90):
        bad.append('⚙ 회전이 다름: 열 때 반시계 0 → -90도여야 하는데 %s → %s도' % (t['open'][0], t['open'][-1]))
    if not ok(t['shut'], 0):
        bad.append('⚙ 회전이 다름: 접을 때 시계 방향으로 0도에 돌아와야 하는데 %s → %s도' % (t['shut'][0], t['shut'][-1]))
    if t['ms'] != '0.42s' or t['prop'] != 'rotate' or not t['mid']:
        bad.append('⚙ 회전 시간이나 축이 다름: %s %s · 가운데 축 %s' % (t['prop'], t['ms'], '맞음' if t['mid'] else '아님'))
    if t['move'] > .5 or t['gone']:
        bad.append('⚙ 가 접힘·펼침 사이에 %s' % ('%.1fpx 움직임' % t['move'] if t['move'] > .5 else '사라짐'))
    if t['x'] and max(map(abs, t['corner'])) > 1:
        bad.append('펼친 ⚙ 가 제 칸 한가운데가 아님(가로 %.1f, 세로 %.1f)' % tuple(t['corner']))
    if not t['x'] and not (-1 <= t['corner'][0] <= 14 and -1 <= t['corner'][1] <= 14):
        bad.append('펼친 상자에서 ⚙ 가 오른쪽 위 칸이 아님(오른쪽 %.0f, 위 %.0f)' % tuple(t['corner']))
    if t['x'] and (t['went'] < 40 or t['home'] > .6):
        bad.append('펼칠 때 ⚙ 가 한 칸 왼쪽으로 가지 않거나(%.1fpx) 접은 뒤 제자리로 돌아오지 않음(%.1fpx)' % (t['went'], t['home']))
    if not t['opened']:
        bad.append('접힌 ⚙ 를 한 번 눌러도 펼쳐지지 않음')
    if not t['set']:
        bad.append('펼친 ⚙ 를 한 번 눌러도 설정 창이 열리지 않음')
    if t['left']:
        bad.append('× 를 한 번 눌러도 접히지 않음' if t['x'] else '⚙ 를 두 번 눌러도 접히지 않음')
    if t['touch'] != 'manipulation':
        bad.append('⚙ 에 touch-action: manipulation 이 없음(두 번 누르면 화면이 확대됨)')
    await p.emulate_media(reduced_motion='reduce')
    q = await p.evaluate(TURN_JS, False)
    if any(q['open'] + q['shut']) or any(float(x) for x in re.findall(r'[\d.]+', q['ms'])):
        bad.append('동작 줄이기에서도 ⚙ 가 돌아감')
    await p.emulate_media(reduced_motion='no-preference')
    return bad, t['text']


# 홈 ⚙ 메뉴의 ×(S26). 손가락으로 눌러 여닫는다. 모양은 usn-shell.js 의 has-x, 뒤로 가기는 usn-back.js 의 gear-menu
MENU_JS = """() => { const m = document.querySelector('#hdrCapsule.usn-morph'), q = s => m && m.querySelector(':scope > ' + s), b = q('.usn-gear-b'), x = q('.usn-gear-x'), p = q('.usn-gear-plate'); if (!b || !x || !p) return null; const r = e => { const v = e.getBoundingClientRect(); return [v.left, v.top, v.width, v.height]; };
  return { b: r(b), x: r(x), p: r(p), n: m.querySelectorAll('.usn-gear-x').length, name: x.getAttribute('aria-label') || '', open: m.classList.contains('is-open'), see: +getComputedStyle(x).opacity > .5, set: !document.getElementById('themePop').hidden, depth: (history.state && history.state.usnDepth) || 0 }; }"""
MENU_IS = "([o, d]) => { const m = document.querySelector('#hdrCapsule'); return m.classList.contains('is-open') === o && ((history.state && history.state.usnDepth) || 0) === d && !m.querySelector(':scope > .usn-gear-b').getAnimations().length; }"


# 펼친 한 줄의 자리(S26). 칸 = 실제로 눌리는 자리: 칸의 네 귀퉁이 안쪽 2px 을 눌러 그 단추가 받는지까지 본다
ROW_JS = """() => { const m = document.querySelector('#hdrCapsule'), H = document.querySelector('header.top'), R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, q = s => m.querySelector(s);
  const see = e => { let o = 1; for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return false; o *= +c.opacity; } return o > .05; };
  const text = e => { const g = document.createRange(); g.selectNodeContents(e); return R(g); }, who = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest('button'); };
  const cells = [['단어장', '#hdrBook'], ['멍 때리기', '#hdrAmb'], ['언어', '#langPill'], ['⚙', '#themeGear', '.usn-gear-b'], ['×', '.usn-gear-x']].map(([n, s, t]) => { const r = R(q(s)), e = q(t || s), i = R(e.querySelector('svg')); return { n, r, i, hit: [[2, 2], [-2, 2], [2, -2], [-2, -2]].filter(([x, y]) => who(x > 0 ? r[0] + x : r[2] + x, y > 0 ? r[1] + y : r[3] + y) === e).length, mid: who((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) === e }; });
  return { W: document.documentElement.clientWidth, head: R(H), plate: R(q('.usn-gear-plate')), cells, brand: [['마크', '.hs-mark', R], ['이름', '.brand-name', text], ['부제', '.brand-sub', text]].map(([n, s, f]) => [n, H.querySelector(s), f]).filter(x => x[1] && see(x[1])).map(([n, e, f]) => [n, f(e)]) }; }"""


def row_bad(o, least=40):
    """펼친 한 줄의 위반: 머리글 밖으로 나감, 한 줄이 아님, 칸이 작음, 겹침, 로고와 만남"""
    bad, (l, t, r, b), P, C = [], o['head'], o['plate'], o['cells']
    cut = max(t - P[1], P[3] - b, l - P[0], P[2] - min(r, o['W']))
    if cut > 0:
        bad.append('펼친 줄이 머리글 밖으로 %.1fpx 나감' % cut)
    for c in C:
        x0, y0, x1, y1 = c['r']
        if min(x1 - x0, y1 - y0) < least or not c['mid']:
            bad.append('%s 누르는 자리 %.0f×%.0f%s' % (c['n'], x1 - x0, y1 - y0, '' if c['mid'] else ', 다른 것에 가림'))
        elif c['hit'] < (2 if c['n'] in ('단어장', '×') else 4):   # 양 끝 칸은 바깥쪽 두 모서리가 둥글다
            bad.append('%s 칸의 가장자리가 눌리지 않음' % c['n'])
        if max(y0 - c['i'][1], c['i'][3] - y1, x0 - c['i'][0], c['i'][2] - x1, P[1] - y0, y1 - P[3], P[0] - x0, x1 - P[2]) > .5:
            bad.append('%s 가 칸이나 줄 밖으로 나감' % c['n'])
    for c, d in zip(C, C[1:]):
        if d['r'][0] - c['r'][2] < -1.05 or abs(c['r'][1] - d['r'][1]) > .6 or d['r'][0] <= c['r'][0]:   # 1px 은 칸 사이의 선
            bad.append('%s 와 %s 가 겹치거나 한 줄이 아님' % (c['n'], d['n']))
    for n, v in o['brand']:
        if min(v[2], P[2]) - max(v[0], P[0]) > 0 and min(v[3], P[3]) - max(v[1], P[1]) > 0:
            bad.append('로고의 %s 와 겹침' % n)
    return bad


ROW_VIEWS = [(360, 800), (390, 844), (480, 900), (740, 360), (768, 1024), (1024, 768), (1440, 900)]


async def menu_fit(pw, args, base):
    """S26 · 일곱 화면 × 5개국어에서 펼친 한 줄을 잰다"""
    bad, b = [], await pw.chromium.launch(args=['--mute-audio'], executable_path=args.chrome or None)
    try:
        for l in LANGS:
            c = await b.new_context(viewport=dict(width=360, height=800), locale='ko-KR')
            await c.add_init_script("try{sessionStorage.setItem('usannote_splash_seen_v1','1')}catch(e){}")
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/?lang=' + l, wait_until='load', timeout=120000)
            try:
                await p.wait_for_selector('#hdrCapsule.usn-morph > .usn-gear-x', state='attached', timeout=12000)
            except Exception:
                return ['홈 ⚙ 메뉴가 없어 한 줄을 잴 수 없음']
            for w, h in ROW_VIEWS:
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(200)
                o = None
                for _ in range(3):                                # 느린 검사 서버에서 3.5초 접힘이 끼어들면 다시
                    await p.evaluate("() => { const m = document.querySelector('#hdrCapsule'); if (!m.classList.contains('is-open')) m.querySelector(':scope > .usn-gear-b').click(); }")
                    await p.wait_for_timeout(800)
                    o = await p.evaluate(ROW_JS)
                    if await p.evaluate("() => document.querySelector('#hdrCapsule').classList.contains('is-open')"):
                        break
                bad += ['%s %d×%d: %s' % (LANG_KO[l], w, h, x) for x in row_bad(o)]
                await p.evaluate("() => document.querySelector('#hdrCapsule > .usn-gear-x').click()")
                await p.wait_for_timeout(500)
            await c.close()
    finally:
        await b.close()
    return bad


async def menu_bad(p):
    """S26 위반 목록. 접힌 모습에서 시작하고 접힌 모습으로 끝낸다"""
    a = await p.evaluate(MENU_JS)
    if not a:
        return ['홈 ⚙ 메뉴에 × 없음(assets/shell/usn-shell.js 의 dress(상자,{x:true}))']
    bad, url = [], p.url

    async def tap(r):
        await p.touchscreen.tap(r[0] + r[2] / 2, r[1] + r[3] / 2)

    async def until(o, d):
        try:
            await p.wait_for_function(MENU_IS, arg=[o, d], timeout=12000)
            return True
        except Exception:
            return False
    await until(False, 0)
    a = await p.evaluate(MENU_JS)
    if a['open'] or a['see']:
        bad.append('평소에 ⚙ 한 칸이 아님')
    for how in ('× 한 번', '바깥 누르기', '뒤로 가기', '설정 창을 연 채 × 한 번'):
        await tap(a['b'])
        if not await until(True, 1):
            return bad + ['⚙ 를 한 번 눌러도 펼쳐지지 않거나 뒤로 가기 칸이 쌓이지 않음(%s 차례)' % how]
        o = await p.evaluate(MENU_JS)
        if how == '× 한 번':
            if o['n'] != 1 or not o['name']:
                bad.append('× 가 이름이 있는 단추 하나가 아님')
            bad += row_bad(await p.evaluate(ROW_JS))
        if how.startswith('설정'):
            await tap(o['b'])
            if not await until(True, 2):
                bad.append('펼친 ⚙ 를 한 번 눌러도 설정 창이 열리지 않음')
        if how.endswith('× 한 번'):
            await tap(o['x'])
        elif how == '바깥 누르기':
            # 일부러 링크 위를 누른다: 접히기만 하고 그 쪽으로 넘어가면 안 된다
            q = await p.evaluate("() => { const a = [...document.querySelectorAll('main a[href], .panel a[href], a[href$=\".html\"]')].map(e => e.getBoundingClientRect()).find(v => v.width > 40 && v.height > 20 && v.top > 90 && v.bottom < innerHeight - 20); return a ? [a.left + a.width / 2, a.top + a.height / 2] : [20, 20]; }")
            await p.touchscreen.tap(*q)
            await p.wait_for_timeout(700)
        else:
            await p.evaluate('() => history.back()')
        if not await until(False, 0) or (await p.evaluate(MENU_JS))['set'] or p.url != url:
            bad.append('%s에 닫히지 않음' % how)
            if p.url != url:
                return bad
            await p.evaluate("() => { __usanClosePops(); document.querySelector('#hdrCapsule').usnGear.fold(); }")
            await until(False, 0)
    return bad


# 🔍 바로열기(S24). 단추는 usn-shell.js, 화면은 assets/search/usn-search.js, 찾기는 search-engine.js
FIND_JS = """() => { const f = document.querySelector('.usn-find-b'), g = f && f.parentElement.querySelector('.usn-gear-b'); if (!f || !g) return null; const r = e => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height]; }, a = r(f), b = r(g), cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2;
  const on = (x, y) => { if (y < 0) return true; const e = document.elementFromPoint(x, y); return !!e && (e === f || f.contains(e)); }, c = getComputedStyle(f), d = getComputedStyle(g);
  return { find: a, gear: b, hit: on(cx, cy) && on(a[0] - 15, cy) && on(a[0] + a[2] - 2, cy) && on(cx, cy - 21) && on(cx, cy + 21), same: c.borderTopColor === d.borderTopColor && c.borderTopLeftRadius === d.borderTopLeftRadius, name: f.getAttribute('aria-label') || '' }; }"""
FIND_OPEN = "() => !!(window.USN_FIND && USN_FIND.isOpen())"
FIND_ROWS = """() => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true }), px = v => { x.clearRect(0, 0, 1, 1); x.fillStyle = v; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const d = document.getElementById('usnFind'), s = getComputedStyle(d), b = d.querySelector('.f-box').getBoundingClientRect(); return { kinds: [...d.querySelectorAll('section')].map(e => e.dataset.kind), links: [...d.querySelectorAll('.f-it')].map(e => e.getAttribute('href')), head: px(getComputedStyle(d.querySelector('.f-hd')).backgroundColor), cat: px(s.getPropertyValue('--c')), bg: px(s.getPropertyValue('--bg')),
    out: b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1, small: [...d.querySelectorAll('button')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 42).length, focus: document.activeElement === d.querySelector('input') }; }"""
FIND_TIME = """async L => { const out = []; for (const q of L) { let best = 1e9, n = 0; for (let i = 0; i < 3; i++) { const t = performance.now(), r = await USAN_SEARCH.searchQuery(q, { lang: 'ko', limit: 8 }); best = Math.min(best, performance.now() - t); n = r.total; } out.push([q, best, n]); } return out; }"""


async def find_bad(p, seat=True):
    """S24 위반 목록. 접힌 모습에서 시작하고, 끝나면 창을 닫아 둔다. seat=False: 새 지도 화면(S40). 단추가 ⋯ 안에 있어 자리는 재지 않는다"""
    bad = []
    for _ in range(20 if seat else 0):                                          # 앞 검사에서 펼친 상자가 접힐 때까지
        a = await p.evaluate(FIND_JS)
        if not a or a['hit']:
            break
        await p.wait_for_timeout(300)
    if not seat:
        a = dict(find=[0, 0, 0, 0], gear=[8, 0, 0, 0], hit=True, same=True, name='찾기')
    if not a:
        return ['⚙ 왼쪽에 🔍 없음(assets/shell/usn-shell.js 의 findBtn)']
    f, g = a['find'], a['gear']
    gap = g[0] - f[0] - f[2]
    if abs(f[1] - g[1]) > .6 or abs(f[2] - g[2]) > .6 or abs(f[3] - g[3]) > .6 or not 6 <= gap <= 12 or f[0] < 0:
        bad.append('🔍 가 ⚙ 바로 왼쪽에 같은 크기로 있지 않음: 🔍 %s · ⚙ %s' % ([round(x) for x in f], [round(x) for x in g]))
    if not a['hit']:
        bad.append('🔍 누르는 자리가 44×44px 보다 작거나 가려짐')
    if not a['same'] or not a['name']:
        bad.append('🔍 모양이 ⚙ 와 다르거나 이름이 없음')
    url = p.url
    try:
        await p.keyboard.press('/')
        await p.wait_for_function(FIND_OPEN, timeout=15000)
    except Exception:
        return bad + ['/ 를 쳐도 검색이 열리지 않음']
    await p.fill('#usnFind input', '희망봉')
    try:
        await p.wait_for_selector('#usnFind .f-it', timeout=15000)
        d = await p.evaluate(FIND_ROWS)
    except Exception:
        return bad + ['희망봉 을 찾지 못함']
    order = [k for k in ('work', 'scene', 'quote', 'word') if k in d['kinds']]
    if d['kinds'] != order or 'scene' not in order:
        bad.append('결과 묶음의 차례가 작품 · 사건/장면 · 명언 · 단어 가 아님: %s' % d['kinds'])
    if not any(re.search(r'-map\.html\?scene=\d+&lang=ko$', x) for x in d['links']):
        bad.append('장면 결과가 ?scene= 주소가 아님: %s' % d['links'][:2])
    if any(abs(h - (c * .6 + b * .4)) > 3 for h, c, b in zip(d['head'], d['cat'], d['bg'])):
        bad.append('머리줄이 장르 색 60%% 가 아님: %s (장르 %s)' % (d['head'], d['cat']))
    if d['out'] or d['small'] or not d['focus']:
        bad.append('검색 창이 %s' % ('화면 밖으로 나감' if d['out'] else '입력칸에 초점이 없음' if not d['focus'] else '누르는 자리가 작은 단추 %d개' % d['small']))
    for q, ms, n in await p.evaluate(FIND_TIME, ['희망봉', '포토시', 'BC 332', '이순신', '위안화', '명언']):
        if not n or ms > 100:
            bad.append('%s: %s' % (q, '결과 없음' if not n else '%.0fms(0.1초 안이어야 함)' % ms))
    try:                                                         # 쌓고 되감는 일은 usn-back.js 가 한다(S23)
        await p.wait_for_function('() => history.state && history.state.usnDepth > 0', timeout=8000)
        await p.evaluate('() => history.back()')
        await p.wait_for_function('() => !USN_FIND.isOpen()', timeout=8000)
        await p.wait_for_timeout(300)
        if p.url != url:
            bad.append('뒤로 가기가 창만 닫지 않고 주소를 바꿈')
    except Exception:
        bad.append('뒤로 가기로 창이 닫히지 않음')
        await p.evaluate('() => USN_FIND.close()')
    return bad


def put_find(R, tag, bad):
    R.add('규격', RED if bad else GRN, tag, 'S24 🔍 바로열기 위반 %d건' % len(bad) if bad else 'S24 🔍 바로열기 정상', '', bad)


GENRE_JS = """() => { const R = document.documentElement, b = document.querySelector(':is(.usn-morph, .usn-cap) > .usn-gear-b'), p = document.querySelector(':is(.usn-morph > .usn-gear-plate, .usn-cap > .usn-gear-p)'), rgb = v => (v.match(/[\\d.]+/g) || []).slice(0, 3).map(x => Math.round(+x)).join(',');
  return { k: R.getAttribute('data-usn-genre') || '', edge: b ? rgb(getComputedStyle(b).borderTopColor) : '', bg: p ? rgb(getComputedStyle(p).backgroundColor) : '' }; }"""


def genre_bad(root, g, key):
    """S14: ⚙ 테두리 = theme-map.json 의 color, 펼친 상자 바탕 = band 90% + color 10%"""
    C = json.load(open(os.path.join(root, 'assets/theme-map.json'), encoding='utf-8'))['categories'].get(key)
    if not C:
        return [] if not g['k'] else ['장르가 없어야 하는데 %s' % g['k']]
    h = lambda v: [int(v[i:i + 2], 16) for i in (1, 3, 5)]
    c, d = h(C['color']), h(C['band'])
    far = lambda v, w: len(v.split(',')) != 3 or any(abs(int(a) - b) > 2 for a, b in zip(v.split(','), w))
    out = ['장르가 %s 이어야 하는데 %s' % (key, g['k'] or '없음')] if g['k'] != key else []
    if far(g['edge'], c):
        out.append('%s: ⚙ 테두리가 장르 색 %s 이 아님(%s)' % (C.get('name', key), C['color'], g['edge'] or '없음'))
    if far(g['bg'], [d[i] * .9 + c[i] * .1 for i in range(3)]):
        out.append('%s: 펼친 상자 바탕이 장르 딥 틴트가 아님(%s)' % (C.get('name', key), g['bg'] or '없음'))
    return out


def genre_of(root, path):
    C = json.load(open(os.path.join(root, 'assets/theme-map.json'), encoding='utf-8'))['categories']
    n = os.path.basename(path).replace('.html', '')
    return next((k for k, v in C.items() if n in v.get('works', [])), 'museum' if path.startswith(('museum/', 'specials/')) else '')


def put_genre(R, tag, bad, text, note=''):
    if text and text[0] < 4.5:
        bad = bad + ['설정 창 글자 명암비 %.1f:1 (4.5:1 이상이어야 함): %s' % tuple(text)]
    R.add('규격', RED if bad else GRN, tag, 'S14 ⚙ 와 옵션 창의 장르 색 위반 %d건' % len(bad) if bad else 'S14 ⚙ 와 옵션 창이 장르 색과 같음', note or ('설정 창 글자 명암비 최저 %.1f:1' % text[0] if text else ''), bad)


async def work_spec(pw, args, R, base, pg):
    """명작관·스페셜 확정 규격 S11(390×844)과 서명 고정 H04(세 화면)"""
    tag = '%s (%s)' % (pg['name'], pg['path'])
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    bad, sign, note, gears, genre, text, face, found = [], [], '', [], None, None, [], ['⚙ 가 없어 🔍 도 없음']
    try:
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
        p = await c.new_page()
        await p.goto(base.rstrip('/') + '/' + pg['url'], wait_until='load', timeout=180000)
        await p.wait_for_function("!document.getElementById('usLoader') && !document.documentElement.classList.contains('usl')", timeout=LOAD_LIMIT * 1000)
        for _ in range(8):                                       # 느린 서버에서는 작품의 여는 막이 잠깐 더 덮고 있다. 6초 안에 눌려야 한다
            await p.wait_for_timeout(800)
            a = await p.evaluate(TOP_JS)
            if a and a['hit']:
                break
        face += ['S16 ' + x for x in await p.evaluate(CORNER_JS)] + ['S19 ' + x for x in await p.evaluate(SIGN_JS)]
        if not a:
            bad.append('네모 ⚙ 없음: 공용 셸(assets/shell/usn-shell.js)을 붙이지 않았거나 모양이 다름')
        else:
            g = a['b']
            if not (27.5 <= g['w'] <= 32.5 and 27.5 <= g['h'] <= 32.5):
                bad.append('⚙ 보이는 크기 %.0f×%.0f (28~32px 이어야 함)' % (g['w'], g['h']))
            if not a['hit']:
                bad.append('⚙ 누르는 자리가 44×44px 보다 작거나 다른 요소에 가려짐')
            if a['box'] or a['open'] or not a['gear']:
                bad.append('평소에 4×2 박스가 펼쳐져 있음' if a['box'] or a['open'] else '평소에 ⚙ 가 보이지 않음')
            if not 390 - 20 <= g['r'] <= 390 or g['t'] > 24:
                bad.append('⚙ 가 오른쪽 위 끝이 아님(오른쪽 끝 %.0f, 위 %.0f)' % (g['r'], g['t']))
            bad += ['%s 이 제목 줄에서 %.0fpx 떨어짐(16px 이하여야 함)' % (k, t - g['b']) for k, t in a['row'] if t - g['b'] > 16]
            face += ['S18 ' + x for x in gear_bad(await p.evaluate(GEAR_JS))]
            if a['ms'] != '0.42s' or 'cubic-bezier(0.22,1,0.36,1)' not in a['ease'] or a['at'].split()[-1] != '0px' or abs(float(a['at'].split()[0][:-2]) - a['w']) > 1:
                bad.append('펼치는 움직임이 다름: %s · %s · 기준점 %s' % (a['ms'], a['ease'][:40], a['at']))
            await p.evaluate("() => { const g = document.querySelector('#uwb .uwb-box'), L = window.__qaGear = []; new MutationObserver(() => { const o = g.classList.contains('is-open'); if (!L.length || L[L.length - 1][0] !== o) L.push([o, performance.now()]); }).observe(g, { attributes: true, attributeFilter: ['class'] }); }")
            await p.touchscreen.tap((g['l'] + g['r']) / 2 - 18, (g['t'] + g['b']) / 2 + 18)
            for _ in range(40):                                  # 느린 검사 서버에서는 0.42초가 더 길어 보인다
                await p.wait_for_timeout(150)
                o = await p.evaluate(TOP_JS)
                if o['box'] and o['p']['w'] >= o['w'] - 1:
                    break
            if not (o['box'] and o['p']['l'] >= 0 and o['p']['r'] <= 390 and o['p']['w'] > 120):
                bad.append('⚙ 를 눌러도 패널이 화면 안에 펼쳐지지 않음')
            mv = [k for (k, t), (k2, t2) in zip(a['row'], o['row']) if k == k2 and abs(t - t2) > 1]
            if mv:
                bad.append('펼칠 때 아래 줄이 밀림: ' + ', '.join(mv))
            try:
                await p.wait_for_function('window.__qaGear.length > 1', timeout=12000)
                L = await p.evaluate('window.__qaGear')
                sec = (L[1][1] - L[0][1]) / 1000
                note = '접힘 %.1f초' % sec
                if not 3.2 <= sec <= 6:
                    bad.append('무조작 %.1f초에 접힘(3.5초여야 함)' % sec)
            except Exception:
                bad.append('손대지 않아도 접히지 않음')
            found = await find_bad(p)
            turn, text = await gear_turn(p)
            bad += turn
            genre = genre_bad(args.root, await p.evaluate(GENRE_JS), genre_of(args.root, pg['path']))
            await p.emulate_media(reduced_motion='reduce')
            if any(float(x) for x in re.findall(r'[\d.]+', await p.evaluate("() => getComputedStyle(document.querySelector('#uwb .usn-gear-plate')).transitionDuration"))):
                bad.append('동작 줄이기에서 바로 펼쳐지지 않음')
            await p.emulate_media(reduced_motion='no-preference')
        for w, h in ((390, 844), (844, 390)):
            await p.set_viewport_size(dict(width=w, height=h))
            await p.wait_for_timeout(1500)
            gears += ['%d×%d: %s' % (w, h, x) for x in await gear_spec(p)]
        for w, h in BAR_VIEWS:
            await p.set_viewport_size(dict(width=w, height=h))
            await p.wait_for_timeout(1200)
            await sign_check(p, '%d×%d' % (w, h), sign)
    finally:
        await b.close()
    R.add('규격', RED if sign else GRN, tag, 'H04 서명 고정 위반 %d건' % len(sign) if sign else 'H04 서명 고정: 자막이 1·2·3줄로 바뀌어도 이동 0px, 겹침 0', '세 화면 × 자막 길이 4가지', sign)
    R.add('규격', RED if bad else GRN, tag, 'S11 상단 압축 위반 %d건' % len(bad) if bad else 'S11 상단 압축 정상', note or '제목 + 네모 ⚙ → 누르면 패널', bad)
    put_find(R, tag, found)
    if genre is not None:
        put_genre(R, tag, genre, text)
    for k, no, ok in (('S16', '3D 화면의 아래 모서리 라운드 누락', '아래 모서리 라운드 = 위'), ('S18', '⚙ 여백이 다름', '⚙ 여백 대칭'), ('S19', '서명 규격 위반', '서명 정상')):
        v = [x[4:] for x in face if x[:3] == k]
        R.add('규격', RED if v else GRN, tag, '%s %s' % (k, '%s %d곳' % (no, len(v)) if v else ok), '', v)
    gear_row(R, tag, gears)


# 장면 안내 글(S22). 문구가 적힌 요소를 모양 이름이 아니라 글로 찾는다. 새 편이 따로 만들어 붙여도 잡힌다
NOTE_FILE = 'assets/shell/usn-note.js'
NOTE_VIEWS = [(390, 844), (740, 360), (844, 390), (1440, 900)]     # 740×360: 폭 760px 미만인 가로 화면. ⚙ 캡슐이 머리글 아래로 내려와 예전 글이 화면 중간까지 밀리던 자리
NOTE_TEXT = r'(?:장면을 이해하기 위한 )?모식 재현|Schematic reconstruction|(?:場面を理解するための)?模式再現|(?:為理解場面所做的)?示意重現|(?:为理解场面所做的)?示意重现'
NOTE_JS = """rx => { const re = new RegExp('^(?:' + rx + ')$'), W = innerWidth, H = innerHeight;
  const seen = e => { if (!e || !e.getClientRects().length) return false; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.visibility === 'hidden' || o < .06) return false; } return true; };
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const note = [...document.querySelectorAll('body *')].filter(e => !/^(SCRIPT|STYLE)$/.test(e.tagName) && re.test([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('').trim()) && seen(e))[0];
  if (!note) return null;
  const list = [['⚙', '.usn-gear-b'], ['🔍', '.usn-find-b'], ['머리글', '.top'], ['위쪽 단추', '.u3d-top a, .u3d-top button, .usn-tfold'], ['지점 단추', '#stagePick'], ['범례', '#legend']], out = [];
  const b = box(note); for (const [k, s] of list) for (const e of document.querySelectorAll(s)) if (seen(e)) { const x = box(e); if (x.l < b.r - .5 && x.r > b.l + .5 && x.t < b.b - .5 && x.b > b.t + .5) out.push(k); }
  const z = document.querySelector('#zen .z-now'), zen = z && seen(z) ? box(z) : null; if (zen && zen.l < b.r - .5 && zen.r > b.l + .5 && zen.t < b.b - .5 && zen.b > b.t + .5) out.push('연도 · 제목');
  return { b, W, H, zen, text: note.textContent.trim(), cut: note.scrollWidth > note.clientWidth + 1 && getComputedStyle(note).display !== 'inline', hit: [...new Set(out)] }; }"""


def note_static(R, root):
    """S22: 문구를 usn-note.js 밖에 따로 적어 두면 자리도 따로 놀게 된다"""
    rx, bad = re.compile(r'[\'"`>](?:%s)[\'"`<]' % NOTE_TEXT), []
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in ('.git', '_backup', 'blog', 'scripts', 'node_modules', 'qa_out')]
        for f in fs:
            p = os.path.join(d, f)
            rel = os.path.relpath(p, root).replace(os.sep, '/')
            if f.endswith(('.html', '.js', '.css')) and rel != NOTE_FILE and rx.search(open(p, encoding='utf-8', errors='ignore').read()):
                bad.append(rel)
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S22 따로 적은 장면 안내 글 %d곳' % len(bad) if bad else 'S22 장면 안내 글은 한 파일에서만 정함', NOTE_FILE + ' 의 USN_NOTE 를 부르세요.', sorted(bad))


def note_pages(root, path):
    """장면 안내 글이 나오는 화면: 지도와 짝이 되는 3D 영상 지도"""
    slug = os.path.basename(path)[:-len('-map.html')]
    out = []
    for rel in (path, FILM.get(slug, slug) + '-3d.html'):
        f = os.path.join(root, rel)
        if os.path.exists(f) and re.search(r'usn-note\.js|cine/[\w-]+-map\.js|usan-world/stages/map\.js|' + NOTE_TEXT, open(f, encoding='utf-8', errors='ignore').read()):
            out.append(rel)
    return out


async def note_spec(pw, args, R, base, pg, rels):
    """S22. 안내 글이 떠 있는 장면을 한 번 띄우고 네 화면 × 5개국어로 잰다. 장면을 띄우지 못하면 노랑(정상이라는 뜻이 아니다)"""
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    try:
        for rel in rels:
            tag, film, bad, lost, n = '%s (%s)' % (pg['name'], rel), rel.endswith('-3d.html'), [], [], 0
            for l in LANGS:
                try:
                    c = await b.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
                    await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','%s');if(/exploration-map/.test(location.pathname)){localStorage.setItem('usannote_gfx_v1','ultra');localStorage.setItem('usannote_siege_quality_v1','full')}}catch(e){}" % l)   # 대항해시대 지도의 바다 장면은 울트라에서만 나온다
                    p = await c.new_page()
                    await p.goto(base.rstrip('/') + '/' + rel + ('?film=full' if film else ''), wait_until='load', timeout=180000)
                    stub = await p.evaluate('!!window.__qaStub')
                    if film:
                        await p.wait_for_function('window.__READY && window.__STAGE', timeout=120000)
                        await asyncio.wait_for(p.evaluate("() => { const o = __STAGE.list[0], t = (o.a + o.b) / 2; __seek(t); return __STAGE.ready(t).then(() => { __seek(t); }); }"), 120)
                    elif not stub:
                        await p.wait_for_function("window.USAN_DGATE && window.USAN_DFX && document.documentElement.classList.contains('mv-ready') && !document.documentElement.classList.contains('us-boot')", timeout=180000)
                        await p.wait_for_timeout(1500)
                        await p.evaluate("() => { window.__qaFx = window.USAN_WORLD && USAN_WORLD.mapStage || USAN_DFX; window.__qaAt = Object.keys(__qaFx.plan)[0]; document.querySelector('#steps .step[data-era=\"' + __qaAt + '\"]').click(); }")
                        await p.wait_for_timeout(900)
                        await p.evaluate("() => { const w = __qaFx.plan[__qaAt][0], a = 'a' in w ? [w.a, w.b] : w; USAN_DGATE.seek((a[0] + a[1]) / 2); USAN_DGATE.pause(); }")
                        await p.wait_for_function('__qaFx.state().on', timeout=120000)
                    for w, h in NOTE_VIEWS:
                        await p.set_viewport_size(dict(width=w, height=h))
                        at = '%d×%d %s' % (w, h, LANG_KO[l])
                        for t in range(40):                       # 화면을 돌린 뒤 자리를 잡는 0.25초와 느린 서버를 기다린다. 명언 배너가 떠 있으면 사라질 때까지(최대 20초)
                            await p.wait_for_timeout(500)
                            d = await asyncio.wait_for(p.evaluate(NOTE_JS, NOTE_TEXT), 60)
                            why = ['안내 글이 보이지 않음'] if not d else [x for x in (
                                '화면 세로 %.0f%% 자리(25%% 안이어야 함)' % (d['b']['b'] / h * 100) if d['b']['b'] > h * .25 and not d.get('zen') else '',
                                '왼쪽 끝에서 %.0fpx(12px 이어야 함)' % d['b']['l'] if not 11 <= d['b']['l'] <= 13 and not d.get('zen') else '',
                                '연도 · 제목 바로 아래 같은 왼쪽 선이 아님(왼쪽 %.0f · 아래로 %.0fpx)' % (d['b']['l'] - d['zen']['l'], d['b']['t'] - d['zen']['b']) if d.get('zen') and not (abs(d['b']['l'] - d['zen']['l']) <= 1 and 0 <= d['b']['t'] - d['zen']['b'] <= 12) else '',
                                '폭이 넘침' if d['cut'] or d['b']['r'] > w - 56 else '',
                                ' · '.join(d['hit']) + ' 와 겹침' if d['hit'] else '') if x]
                            if t and not why or t >= 9 and not await p.evaluate("() => !!document.querySelector('#speechBar.on')"):
                                break
                        n += 1
                        bad += ['%s: %s' % (at, ', '.join(why))] if why else []
                    await c.close()
                    if stub:
                        break
                except Exception as e:
                    lost.append('%s: %s %s' % (LANG_KO[l], type(e).__name__, str(e)[:120]))
            R.add('규격', RED if bad else YEL if lost else GRN, tag, 'S22 장면 안내 글 자리가 어긋남 %d곳' % len(bad) if bad else 'S22 장면 안내 글을 확인하지 못함' if lost else 'S22 장면 안내 글이 왼쪽 위에 있음', '네 화면 × 5개국어 = %d번 확인' % n, bad + lost)
    finally:
        await b.close()
# ────────────────────────────── 새 지도 화면 S40 ──────────────────────────────
# 값은 모두 사람이 정했다(2027-01-02). 점유율: 화면 위 UI 의 상자를 1px 격자에 합쳐(겹침은 한 번만) 화면 넓이로 나눈다.
# 바탕색이 있으면 상자 전체, 글만 있으면 글줄, 단추는 누르는 자리 전체. 지도 그림 안의 지명과 핀은 작품 내용이라 세지 않는다
ZEN_MAX = dict(basic=15, watch=6)
ZEN_GOLD = '214,182,116'
ZEN_AREA = r"""()=>{const W=innerWidth,H=innerHeight,g=new Uint8Array(W*H),L=[];
const vis=e=>{for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false}return true};
const add=(r,w)=>{const x0=Math.max(0,Math.floor(r.left)),y0=Math.max(0,Math.floor(r.top)),x1=Math.min(W,Math.ceil(r.right)),y1=Math.min(H,Math.ceil(r.bottom));if(x1<=x0||y1<=y0)return;let n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(!g[y*W+x]){g[y*W+x]=1;n++}if(n>60)L.push([w,n])};
const MAP='.globe-overlay,#globeOverlay,.mon-l,.mon-ul,canvas,svg#map,#labels,.usn-ring,#usBoot,.utg-msg,#sgMsg';
const alpha=c=>{const m=/rgba?\(([^)]+)\)/.exec(c);if(!m)return 0;const p=m[1].split(',');return p.length>3?+p[3]:1};
const all=[...document.querySelectorAll('body *, #usnRoot *, #usnCap *')];
/* 예전 배치: 지도 상자 밖은 모두 UI 가 쓰는 자리다 */
const mb=document.querySelector('#mapbox').getBoundingClientRect(),y1=Math.min(H,mb.bottom),x0=Math.max(0,mb.left),x1=Math.min(W,mb.right),y0=Math.max(0,mb.top);
add({left:0,top:0,right:W,bottom:y0},'지도밖');add({left:0,top:y1,right:W,bottom:H},'지도밖');add({left:0,top:y0,right:x0,bottom:y1},'지도밖');add({left:x1,top:y0,right:W,bottom:y1},'지도밖');
for(const e of all){if(e.closest(MAP)&&!e.closest('#uw'))continue;if(['mapbox','globeLayer','board','usnRoot','zen','usnCap'].includes(e.id)||e.matches('.app,.stage-col,html,body'))continue;
 const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.right<=0||r.bottom<=0||r.left>=W||r.top>=H||!vis(e))continue;const c=getComputedStyle(e),nm=(e.id?'#'+e.id:'.'+String(e.className.baseVal??e.className).split(' ')[0]);
 if(e.matches('button,a[href],input')){add(r,nm);continue}
 if(alpha(c.backgroundColor)>=.3||(c.backgroundImage!=='none'&&!/gradient/.test(c.backgroundImage))||parseFloat(c.borderTopWidth)>0&&alpha(c.borderTopColor)>.1&&c.borderTopStyle!=='none'){add(r,nm);continue}
 if(c.backgroundImage!=='none'&&r.width*r.height<W*H*.6&&/rgb\(|#/.test(c.backgroundImage)&&!/rgba\([^)]*, 0\)/.test(c.backgroundImage)){add(r,nm);continue}
 for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()){const q=document.createRange();q.selectNodeContents(n);for(const t of q.getClientRects())add(t,nm)}}
const u=document.querySelector('.usn-umb');if(u&&vis(u))add(u.getBoundingClientRect(),'우산');
let s=0;for(let i=0;i<g.length;i++)s+=g[i];
const B=[...document.querySelectorAll('button,a[href],input')].filter(e=>{const r=e.getBoundingClientRect();return !e.closest(MAP)&&r.width>4&&r.height>4&&r.right>0&&r.bottom>0&&r.left<W&&r.top<H&&vis(e)&&getComputedStyle(e).pointerEvents!=='none'});
return {pct:+(100*s/g.length).toFixed(1),buttons:B.length,top:L.sort((a,b)=>b[1]-a[1]).slice(0,9).map(x=>x[0]+' '+(100*x[1]/g.length).toFixed(2)).join(', ')}}"""
ZEN_JS = r"""() => { const W = innerWidth, H = innerHeight, q = s => document.querySelector(s), R = document.documentElement, rgb = v => (v.match(/[\d.]+/g) || []).slice(0, 3).map(x => Math.round(+x)).join(',');
  const seen = e => { if (!e || !e.getClientRects().length) return false; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.visibility === 'hidden' || o < .06) return false; } return true; };
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(x => Math.round(x * 10) / 10); };
  const btn = [...document.querySelectorAll('#zen .z-top button, #zen .z-bar button, #zen .z-compass')].filter(seen).map(e => ({ n: e.id || (e.getAttribute('aria-label') || '').slice(0, 14), b: box(e), hit: (r => { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === e || e.contains(t); })(e.getBoundingClientRect()) }));
  const more = [...document.querySelectorAll('button')].filter(e => seen(e) && !e.closest('#zen,.globe-overlay,#globeOverlay,.mon-l,.mon-ul,#usnPop,.usn-capt,.usn-joy,#speechBar,.hud-lock') && (r => r.width > 4 && r.height > 4 && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H && !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))(e.getBoundingClientRect())).map(e => e.id || e.className || e.textContent.trim().slice(0, 12));
  const y = q('#zen .z-year'), t = q('#zen .z-event'), cy = getComputedStyle(y), ct = getComputedStyle(t), m = q('#mapbox').getBoundingClientRect(), cm = getComputedStyle(q('#mapbox'));
  const gold = [...document.querySelectorAll('#zen *')].filter(e => seen(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && rgb(getComputedStyle(e).color) === 'GOLD' && !e.closest('.z-year,[aria-selected=true],[aria-pressed=true],[aria-checked=true],[aria-expanded=true],[aria-current]')).map(e => e.textContent.trim().slice(0, 12));
  const S = ['.z-name', '.z-top button:first-child', '.z-top button:last-child', '.z-now', '.z-bar', '.z-compass', '#gvCap', '.usn-wm', '.usn-src', '#speechBar.on', '.usn-scene-note', '.z-sheet:not([hidden])'], B = {}, hit = [];
  for (const k of S) { const e = q(k); if (!seen(e)) continue; let b = box(e); if (k === '#gvCap') { const c = window.USN_CAP && USN_CAP.rect('cap'); if (!c) continue; b = [c.l, c.t, c.r, c.b]; } if (b[2] - b[0] > 2) B[k] = b; }
  const K = Object.keys(B); K.forEach((a, i) => { const x = B[a]; if (x[0] < -1 || x[1] < -1 || x[2] > W + 1 || x[3] > H + 1) hit.push(a + ' 화면 밖'); K.slice(i + 1).forEach(c => { const z = B[c]; if (Math.min(x[2], z[2]) - Math.max(x[0], z[0]) > 1 && Math.min(x[3], z[3]) - Math.max(x[1], z[1]) > 1) hit.push(a + ' × ' + c); }); });
  const cut = [...document.querySelectorAll('#zen button,#zen .z-event,#zen .z-row')].filter(e => seen(e) && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && !e.closest('.side,#langPop,.usn-opts')).map(e => e.textContent.trim().slice(0, 14));
  return { W, H, btn, more, gold, hit, cut, year: [parseFloat(cy.fontSize), cy.fontFamily, rgb(cy.color), y.textContent], event: [parseFloat(ct.fontSize), rgb(ct.color), t.textContent], map: [m.left, m.top, m.right, m.bottom], edge: [cm.borderTopWidth, cm.borderTopLeftRadius], bar: rgb(getComputedStyle(q('#zen .z-bar')).backgroundColor), mode: USN_ZEN.mode(), hide: R.classList.contains('zen-hide'), sheets: [...document.querySelectorAll('#zen .z-sheet')].filter(seen).length }; }""".replace('GOLD', ZEN_GOLD)
ZEN_IN = {'tl': ['.z-list button', '.z-list [aria-current]'], 'study': ['.z-tabs button:nth-child(4)', '#descSize', '#card .ctitle'],
          'more': ['#uxAudioBtn', '.z-grid button:nth-child(8)', '#langPop', '.usn-opts [data-o=gfx]', '.usn-opts [data-o=g3d] .usn-sw', '.usn-opts [data-o=cap]', '.usn-opts [data-o=csz]', '.usn-opts [data-o=zoom]', '.usn-ends button', '.usn-shoot button']}


def zen_judge(d, explore=False):
    """ZEN_JS 가 잰 값 → 위반 목록. 조작이 보이는 화면에서 잰다"""
    bad, n = [], len(d['btn'])
    if n != (8 if explore else 7):
        bad.append('늘 보이는 단추 %d개(%d개여야 함)' % (n, 8 if explore else 7))
    bad += ['화면 위에 따로 떠 있는 단추 ' + ', '.join(map(str, d['more']))] if d['more'] else []
    for x in d['btn']:
        b = x['b']
        if min(b[2] - b[0], b[3] - b[1]) < 47.5:
            bad.append('%s 누르는 자리 %.0f×%.0f(48×48 이상)' % (x['n'], b[2] - b[0], b[3] - b[1]))
        if not x['hit'] or b[0] < -1 or b[1] < -1 or b[2] > d['W'] + 1 or b[3] > d['H'] + 1:
            bad.append('%s 가 화면 밖이거나 가려짐' % x['n'])
    row = [x['b'] for x in d['btn'] if x['b'][1] > d['H'] / 2 and abs(x['b'][1] - max(z['b'][1] for z in d['btn'])) < 2]
    gaps = [round(b[0] - a[2], 1) for a, b in zip(row, row[1:])]
    if len(row) != 5 or not all(7.5 <= g <= 12.5 for g in gaps):
        bad.append('아래 막대의 단추 %d개 · 간격 %s(5개 · 8~12px)' % (len(row), gaps))
    if row and d['W'] < d['H'] and row[0][1] < d['H'] * .7:
        bad.append('아래 막대가 화면 아래 30% 밖')
    if not 24 <= d['year'][0] <= 28 or d['year'][2] != ZEN_GOLD or 'Hahmlet' not in d['year'][1] or not d['year'][3]:
        bad.append('현재 연도가 24~28px 명조 골드가 아님 %s' % d['year'])
    if not 18 <= d['event'][0] <= 20 or d['event'][1] != '241,240,235' or not d['event'][2]:
        bad.append('사건 제목이 18~20px #F1F0EB 가 아님 %s' % d['event'])
    m = d['map']
    if abs(m[0]) > 1 or abs(m[1]) > 1 or abs(m[2] - d['W']) > 1 or abs(m[3] - d['H']) > 1 or d['edge'] != ['0px', '0px']:
        bad.append('지도가 화면 전체가 아니거나 테두리·라운드가 있음 %s %s' % ([round(x) for x in m], d['edge']))
    bad += ['막대 바탕이 #111D2E 가 아님(%s)' % d['bar']] if d['bar'] != '17,29,46' else []
    return bad + (['골드를 다른 글에 씀: ' + ', '.join(d['gold'])] if d['gold'] else []) + ['겹침 ' + x for x in d['hit']] + ['글자 잘림 ' + x for x in d['cut']]


ZEN_BAD = dict(W=390, H=844, btn=[dict(n='뒤로', b=[0, 0, 30, 30], hit=True)], more=['usn-wbtn'], gold=['사건'], hit=['.z-now × #gvCap'], cut=['연표'], year=[16, 'serif', '255,255,255', '1453'], event=[30, '214,182,116', '함락'], map=[8, 60, 382, 600], edge=['1px', '18px'], bar='0,0,0', mode='watch', hide=False, sheets=0)


async def zen_spec(pw, args, R, base, pg):
    """S40. 새 지도 화면. 세 화면은 한국어로 모든 상태를, 나머지 언어는 겹침과 잘림을 본다"""
    tag, bad, sign, find, area = '%s (%s)' % (pg['name'], pg['path']), [], [], [], []
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=args.chrome or None)
    try:
        for l in LANGS:
            c = await b.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','%s');localStorage.setItem('usannote_mv2_mode_v1','study')}catch(e){}" % l)   # 다른 지도에서 쓰던 모드가 남아 있어도 감상으로 연다
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
            await p.wait_for_function("window.USN_ZEN && document.querySelector('#zen .z-year') && document.querySelector('#zen .z-year').textContent && !document.documentElement.classList.contains('us-boot')", timeout=180000)
            await p.wait_for_timeout(1500)
            press = "() => document.querySelector('#gvPlay').click()"
            live = "() => document.querySelector('#gvPlay').getAttribute('aria-pressed') === 'true'"
            for w, h in BAR_VIEWS:
                at = '%d×%d %s' % (w, h, LANG_KO[l])
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(1200)

                async def look(explore=False):
                    o = None
                    for _ in range(5):                             # 자막이 내려오는 0.3초와 느린 서버. 다섯 번 모두 어기면 진짜다
                        await p.evaluate('() => USN_ZEN.wake()')
                        await p.wait_for_timeout(700)
                        await p.evaluate('() => USN_ZEN.wake()')
                        o = zen_judge(await p.evaluate(ZEN_JS), explore)
                        if not o:
                            break
                    return o
                bad += ['%s: %s' % (at, x) for x in await look()]
                if l == 'ko':
                    await sign_check(p, at, sign)
                    k = (await p.evaluate(ZEN_AREA))['pct']
                    area.append('%s 기본 %.1f%%' % (at, k))
                    bad += ['%s: 기본 점유율 %.1f%% > %d%%' % (at, k, ZEN_MAX['basic'])] if k > ZEN_MAX['basic'] else []
                    # 탐색: 지도를 끌면 나침반이 나오고, 누르면 처음 구도와 감상으로 돌아간다
                    if await p.evaluate(live):
                        await p.evaluate(press)
                        await p.wait_for_timeout(500)
                    await p.mouse.move(w * .5, h * .5); await p.mouse.down(); await p.mouse.move(w * .5 - 60, h * .5 + 10, steps=6); await p.mouse.up()
                    await p.wait_for_timeout(1500)
                    if await p.evaluate('() => USN_ZEN.mode()') != 'explore':
                        bad.append('%s: 지도를 끌어도 탐색으로 바뀌지 않음' % at)
                    else:
                        bad += ['%s 탐색: %s' % (at, x) for x in await look(True)]
                        await p.evaluate("() => document.querySelector('#zen .z-compass').click()")
                        await p.wait_for_timeout(1200)
                        if await p.evaluate("() => USN_ZEN.mode() !== 'watch' || MV2.current() !== 'watch'"):
                            bad.append('%s: 나침반을 눌러도 처음 구도로 돌아가지 않음' % at)
                    # 감상: 재생하고 손을 떼면 3초 뒤 조작이 물러난다
                    await p.mouse.click(w * .5, h * .42)
                    if not await p.evaluate(live):
                        await p.evaluate(press)
                    try:
                        await p.wait_for_function("() => document.documentElement.classList.contains('zen-hide')", timeout=15000)
                        await p.wait_for_timeout(900)
                        d, k = await p.evaluate(ZEN_JS), (await p.evaluate(ZEN_AREA))['pct']
                        if d['btn']:
                            bad.append('%s 감상: 단추 %d개가 남음' % (at, len(d['btn'])))
                        bad += ['%s 감상: 겹침 %s' % (at, x) for x in d['hit']]
                        area.append('감상 %.1f%%' % k)
                        bad += ['%s: 감상 점유율 %.1f%% > %d%%' % (at, k, ZEN_MAX['watch'])] if k > ZEN_MAX['watch'] else []
                    except Exception:
                        bad.append('%s: 재생하고 손을 떼도 조작이 물러나지 않음' % at)
                    await p.evaluate('() => USN_ZEN.wake()')
                    if await p.evaluate(live):
                        await p.evaluate(press)
                # 시트: 한 번에 하나, 다른 것과 겹치지 않고, 있어야 할 것이 들어 있다
                for k, need in ZEN_IN.items():
                    await p.evaluate("k => USN_ZEN.sheet(k)", k)
                    o = None
                    for _ in range(4):
                        await p.wait_for_timeout(700)
                        d = await p.evaluate(ZEN_JS)
                        o = ['시트 %d개가 떠 있음' % d['sheets']] * (d['sheets'] != 1) + ['겹침 ' + x for x in d['hit']] + ['글자 잘림 ' + x for x in d['cut']] + ['골드를 다른 글에 씀: ' + ', '.join(d['gold'])] * bool(d['gold'])
                        o += ['없음: ' + x for x in await p.evaluate("([k, L]) => L.filter(s => !document.querySelector('#zen-' + k + ' ' + s))", [k, need])]
                        if not o:
                            break
                    bad += ['%s %s 시트: %s' % (at, {'tl': '연표', 'study': '학습', 'more': '더보기'}[k], x) for x in o]
                await p.evaluate("() => USN_ZEN.sheet('')")
            if l == 'ko':
                await p.set_viewport_size(dict(width=390, height=844))
                await p.wait_for_timeout(800)
                find = await find_bad(p, False)
            await c.close()
        # 촬영 화면과 예전 화면에는 붙지 않는다
        for q in ('?clean=1', '?zen=0'):
            p = await b.new_page(viewport=dict(width=390, height=844))
            await p.goto(base.rstrip('/') + '/' + pg['path'] + q, wait_until='load', timeout=180000)
            await p.wait_for_timeout(2500)
            if await p.evaluate("() => !!document.querySelector('#zen') || document.documentElement.classList.contains('usn-zen')"):
                bad.append('%s 에도 새 화면이 붙음' % q)
            await p.close()
    finally:
        await b.close()
    R.add('규격', RED if bad else GRN, tag, 'S40 새 지도 화면 위반 %d곳' % len(bad) if bad else 'S40 새 지도 화면 정상: 단추 7개, 세 모드, 시트 3개', ' · '.join(area), bad)
    R.add('규격', RED if sign else GRN, tag, 'H04 서명 고정 위반 %d건' % len(sign) if sign else 'H04 서명 고정: 자막이 1·2·3줄로 바뀌어도 이동 0px, 겹침 0', '세 화면 × 자막 길이 4가지', sign)
    put_find(R, tag, find)


def zen_static(R, root):
    """S40. 승인한 편에만 붙고, 두 파일을 같은 ?v= 로 함께 부르며, 숨는 시간은 hud-config.json 한 곳에 있다"""
    bad = []
    for f in sorted(glob.glob(os.path.join(root, '**', '*.html'), recursive=True)):
        rel = os.path.relpath(f, root).replace(os.sep, '/')
        if rel.split('/')[0] in ('_backup', 'qa_out', 'node_modules'):
            continue
        s = open(f, encoding='utf-8', errors='replace').read()
        v = [re.findall(r'shell/usn-zen\.%s\?v=([\w.]+)' % x, s) for x in ('css', 'js')]
        if rel in ZEN and (len(v[0]) != 1 or v[0] != v[1]):
            bad.append('%s: usn-zen.css 와 usn-zen.js 를 같은 ?v= 로 한 번씩 부르지 않음 %s' % (rel, v))
        if rel not in ZEN and 'shell/usn-zen.' in s:
            bad.append('%s: 승인하지 않은 편에 새 지도 화면이 붙음' % rel)
    bad += ['%s: 파일 없음' % x for x in ZEN if not os.path.isfile(os.path.join(root, x))]
    try:
        t = json.load(open(os.path.join(root, 'assets/hud-config.json'), encoding='utf-8')).get('zenHideMs')
    except Exception:
        t = None
    bad += ['assets/hud-config.json: zenHideMs 가 3000 이 아님(%s)' % t] if t != 3000 else []
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S40 새 지도 화면의 연결 위반 %d건' % len(bad) if bad else 'S40 새 지도 화면은 승인한 %d편에만 붙음' % len(ZEN), 'assets/shell/usn-zen.js · usn-zen.css', bad)


# ────────────────────────────── 뒤로 가기 S23 ──────────────────────────────
GEAR = """() => { const b = document.querySelector('#hdrCapsule,.usn-cap,#uwb .uwb-box'), g = b.querySelector('.usn-gear-b'), on = b.classList.contains('is-open'); if (!on) g.click(); return on; }"""
GEAR2 = "() => document.querySelector(':is(#hdrCapsule,.usn-cap,#uwb .uwb-box) .usn-gear-b').click()"
def _c(q):
    return "() => document.querySelector('%s').click()" % q
# (이름, 여는 차례, 쌓이는 창 수, 닫는 길). 닫는 길: 'esc' 는 키보드, 'out' 은 빈 곳을 손가락으로, 나머지는 그 자바스크립트
BACK = {
    'main': [('제작 여정', [_c('#growthOpen')], 1, [('×', _c('#growthClose')), ('바깥', _c('#growthModal')), ('Esc', 'esc')]),
             ('소개 › 제작 여정(겹친 창)', [_c('#aboutOpen'), _c('#aboutGrowthBtn')], 2, []),
             ('⚙ 메뉴', [GEAR], 1, [('×', _c('#hdrCapsule > .usn-gear-x')), ('바깥', 'out')]),
             ('⚙ 메뉴 › 단어장(겹친 창)', [GEAR, _c('#hdrBook')], 2, [('×', _c('.uwb-dlg [data-usn-close]')), ('Esc', 'esc')]),
             ('⚙ 메뉴 › 설정(겹친 창)', [GEAR, GEAR2], 2, [('×', _c('#hdrCapsule > .usn-gear-x')), ('바깥', 'out'), ('Esc', 'esc')]),
             ('⚙ 메뉴 › 언어(겹친 창)', [GEAR, _c('#langPill')], 2, [('바깥', 'out')]),
             ('사용법', [_c('#guideOpen')], 1, [('×', _c('#guideClose'))]),
             ('나만의 연표', ["() => UsanMyTimeline.open('all')"], 1, [('×', _c('#mtl [data-usn-close]')), ('Esc', 'esc')]),
             ('멍 때리기', [_c('#hdrAmb')], 1, [('×', _c('#ambientClose'))]),
             ('영화 예고편', ["() => { const a = document.querySelector('.c34-3d'); a.classList.remove('is-ytlock'); a.click(); }"], 1, [('×', _c('#vmCloseX'))])],
    'map': [('⚙ 설정', [GEAR, "() => document.querySelector('.usn-cap').usnGear.settings()"], 1, [('바깥', 'out-top'), ('Esc', 'esc')]),
            ('언어', [GEAR, _c('.usn-cap [data-k=lang]')], 1, [('Esc', 'esc')]),
            ('단어집', [GEAR, _c('.usn-cap [data-k=voc]')], 1, [('단추', _c('.usn-cap [data-k=voc]'))]),
            ('단어장', ['() => USANNOTE_WORDBOOK.open()'], 1, [('×', _c('.uwb-dlg [data-usn-close]'))]),
            ('전체화면 › 단어장(겹친 창)', [_c('.usn-wbtn[data-k=full]'), '() => USANNOTE_WORDBOOK.open()'], 2, []),   # 2027-01-01: 전체화면 단추는 서명 왼쪽 .usn-wz 로 옮겼다(S01)
            ('추천 영화 › 예고편(겹친 창)', [_c('.usn-films-b'), "() => document.querySelector('#usnFilms').shadowRoot.querySelector('button[data-film]').click()"], 2, [])],
    'zen': [('학습 시트', [_c('#zen .z-bar button:last-child')], 1, [('×', _c('#zen-study .z-x')), ('Esc', 'esc'), ('단추', _c('#zen .z-bar button:last-child'))]),
            ('연표 시트', [_c('#zen .z-bar button:nth-of-type(1)')], 1, [('×', _c('#zen-tl .z-x')), ('Esc', 'esc')]),
            ('더보기 시트', [_c('#zen .z-top button:last-child')], 1, [('×', _c('#zen-more .z-x')), ('Esc', 'esc')]),
            ('더보기 › 전체 설정(겹친 창)', [_c('#zen .z-top button:last-child'), "() => [...document.querySelectorAll('#zen .usn-ends button')].pop().click()"], 2, []),
            ('단어장', ['() => USANNOTE_WORDBOOK.open()'], 1, [('×', _c('.uwb-dlg [data-usn-close]'))]),
            ('전체화면 › 단어장(겹친 창)', [_c('.usn-wbtn[data-k=full]'), '() => USANNOTE_WORDBOOK.open()'], 2, []),
            ('추천 영화 › 예고편(겹친 창)', [_c('.usn-films-b'), "() => document.querySelector('#usnFilms').shadowRoot.querySelector('button[data-film]').click()"], 2, [])],
    'work': [('단어장', [GEAR, _c('#uwb [data-u=book]')], 1, [('×', _c('.uwb-dlg [data-usn-close]')), ('Esc', 'esc')]),
             ('⚙ 설정', [GEAR, _c('#uwb [data-u=set]')], 1, [('바깥', 'out'), ('Esc', 'esc')]),
             ('언어', [GEAR, _c('#uwb [data-u=lang]')], 1, [('바깥', 'out')])],
}
BACK_PAGE = 'history-map.html'                                   # --spec 이 S23 를 재는 대표 지도. 전편은 전체 검사가 본다
BACK_N = "n => { const B = window.USN_BACK; return B.list().length === n && B.open().length === n && ((history.state && history.state.usnDepth) || 0) === n; }"
BACK_SEE = "() => '떠 있는 창 [' + USN_BACK.open() + '] · 쌓인 칸 ' + ((history.state && history.state.usnDepth) || 0)"


async def back_spec(pw, args, R, base, pg):
    """S23. 390×844. 창을 열고 브라우저 back() → 같은 주소 그대로 그 창만 닫히는지, 다른 길로 닫아도 칸이 남지 않는지"""
    tag, root = '%s (%s)' % (pg['name'], pg['path']), base.rstrip('/') + '/'
    kind = pg['kind'] if pg['kind'] in BACK else 'work'
    cases0 = BACK['zen' if pg.get('zen') else kind]
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    bad, good = [], []
    try:
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
        await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usannote_ambient_tour_v1','1')}catch(e){}")
        p = await c.new_page()
        await p.goto(root + 'favicon.ico')                       # 앞 페이지. 마지막에 여기로 한 번에 돌아와야 한다
        before = p.url
        await p.goto(root + pg['url'], wait_until='load', timeout=180000)
        if not await p.evaluate('() => !!window.USN_BACK'):
            bad.append('공용 뒤로 가기(assets/shell/usn-back.js)를 붙이지 않음')
        else:
            await p.wait_for_function("!document.getElementById('usLoader') && !document.getElementById('usanSplash') && !document.documentElement.classList.contains('usl') && !!document.querySelector(':is(#hdrCapsule,.usn-cap,#uwb .uwb-box) .usn-gear-b')", timeout=LOAD_LIMIT * 1000)
            await p.wait_for_timeout(3000)
            url = p.url

            async def depth(n):
                try:
                    await p.wait_for_function(BACK_N, arg=n, timeout=12000)
                    return True
                except Exception:
                    return False

            async def show(steps):
                for q in steps:
                    if await p.evaluate(q) is not True:          # GEAR 는 이미 펼쳐져 있으면 true 를 준다
                        await p.wait_for_timeout(650)
            cases = cases0
            if kind == 'work' and await p.evaluate("() => !document.querySelector('#uwb [data-u=book]')"):
                cases = [x for x in cases if x[0] != '단어장']   # 단어장이 없는 편(폭풍 바다 쇼케이스)
                good.append('단어장 없는 편')
            if kind == 'map' and await p.evaluate("() => !document.querySelector('.usn-films-b') && !document.querySelector('script[src*=\"usn-films.js\"]')"):
                cases = [x for x in cases if not x[0].startswith('추천 영화')]   # 추천 영화를 싣지 않는 편은 영화 항목만 건너뛴다(사람이 승인). 영화 파일을 부르는데 단추가 없으면 그대로 검사해 실패한다
                good.append('추천 영화 없는 편')
            elif kind == 'map' and await p.evaluate("() => { const F = window.USN_FILMS; return !F || !F.set.some(k => F.films[k].yt); }"):
                cases = [('추천 영화', [_c('.usn-films-b')], 1, [('Esc', 'esc')]) if x[0].startswith('추천 영화') else x for x in cases]   # 공식 예고편이 없는 편은 목록만 뜬다
            for name, steps, n, ways in cases:
                await show(steps)
                if not await depth(n):
                    bad.append('%s: 열어도 칸이 쌓이지 않음(%s)' % (name, await p.evaluate(BACK_SEE)))
                    await p.evaluate('() => { while (USN_BACK.close()) { if (window.__n9 = (window.__n9 || 0) + 1, __n9 % 9 === 0) break; } }')
                    await depth(0)
                    continue
                for k in range(n - 1, -1, -1):
                    await p.evaluate('() => history.back()')
                    ok = await depth(k) if p.url == url else False
                    if p.url != url:
                        bad.append('%s: 뒤로 가기에 페이지를 떠남 → %s' % (name, p.url))
                        break
                    if not ok:
                        bad.append('%s: 뒤로 가기에 맨 위 창 하나만 닫히지 않음(%s)' % (name, await p.evaluate(BACK_SEE)))
                if p.url != url:
                    await p.goto(root + pg['url'], wait_until='load', timeout=180000)
                    await p.wait_for_timeout(6000)
                    continue
                await p.wait_for_timeout(750)
                for how, q in ways:
                    await show(steps)
                    await depth(n)
                    if q == 'esc':
                        await p.keyboard.press('Escape')
                    elif q in ('out', 'out-top'):                 # out-top: 지도의 설정 창은 화면 아래에서 올라와 (24, 420) 이 창 안이다. 창 위의 어두운 바탕을 누른다
                        await p.touchscreen.tap(24, 420 if q == 'out' else 90)
                    else:
                        await p.evaluate(q)
                    if not await depth(0):
                        bad.append('%s: %s 로 닫은 뒤 칸이 남음(%s)' % (name, how, await p.evaluate(BACK_SEE)))
                    if p.url != url:
                        bad.append('%s: %s 로 닫자 주소가 바뀜 → %s' % (name, how, p.url))
                        url = p.url
                good.append(name)
            try:
                await p.evaluate('() => history.back()')
            except Exception:                                    # 떠나는 중이라 대답을 못 받은 것. 아래에서 주소로 판단한다
                pass
            for _ in range(40):
                await p.wait_for_timeout(200)
                if p.url == before:
                    break
            else:
                bad.append('창을 모두 닫은 뒤 뒤로 가기 한 번에 앞 페이지로 가지 못함')
    finally:
        await b.close()
    R.add('규격', RED if bad else GRN, tag, 'S23 뒤로 가기 위반 %d건' % len(bad) if bad else 'S23 뒤로 가기 = 맨 위 창 하나만 닫기', ' · '.join(good), bad)


def back_static(R, root):
    """S23. 방문 기록은 usn-back.js 한 곳만 다룬다. 창이 있는 쪽은 모두 그 파일을 부른다"""
    bad = []
    own = re.compile(r"history\s*\.\s*(?:pushState|back|go|forward)\s*\(|addEventListener\(\s*['\"]popstate|onpopstate")
    pop = re.compile(r'role="dialog"|<dialog|shell/usn-(?:shell|head)\.js|usannote-3d/player\.js')
    for dp, dn, fn in os.walk(root):
        dn[:] = [x for x in dn if x not in ('.git', '_backup', 'scripts', 'vendor', 'node_modules', 'tools', 'qa_out')]
        for n in fn:
            rel = os.path.relpath(os.path.join(dp, n), root).replace(os.sep, '/')
            if not n.endswith(('.html', '.js')) or rel in ('assets/shell/usn-back.js', 'assets/map-ux-v2.js'):   # map-ux-v2.js 는 어느 쪽도 부르지 않는 옛 제안
                continue
            s = open(os.path.join(dp, n), encoding='utf-8', errors='replace').read()
            m = own.search(s)
            if m:
                bad.append('%s: 방문 기록을 직접 다룸(%s). usn-back.js 에 맡기세요' % (rel, m.group(0)))
            if n.endswith('.html') and pop.search(s) and 'shell/usn-back.js' not in s:
                bad.append('%s: 창이 있는데 usn-back.js 를 부르지 않음' % rel)
    R.add('규격', RED if bad else GRN, '사이트 전체', 'S23 뒤로 가기 코드 위반 %d건' % len(bad) if bad else 'S23 방문 기록은 usn-back.js 한 곳, 창이 있는 쪽은 모두 연결', '', bad)


# ────────────────────────────── 사용자 커스텀 S33~S36 ──────────────────────────────
# 🔒 자막 이동·크기와 팝업 글씨 크기는 사용자 커스텀 필수 기능이다. 이 검사를 빼거나 느슨하게 고치려면 사람의 승인이 필요하다(CLAUDE.md 3장)
CAP_LOCK = {'assets/shell/usn-caption.js': ("HOLD=400", "'usannote_capbox_v1'", "'less','home','more','grip'", 'KMIN=.7', 'KMAX=2', '꾹 눌러 옮기기'),
            'assets/heritage/usn-heritage.js': ("'less','home','more'", "'role','dialog'", 'data-usn-close', "'usannote_capbox_v1'"),
            'assets/shell/usn-next.js': ("'usannote_next_off_v1'", 'DAYS=7', 'data-usn-close'),
            'assets/shell/usn-shell.js': ("usn-caption.js?v=", "usn-heritage.js?v=", "usn-next.js?v=", 'USN_NEXT.off(!on)', 'function safe0('),
            'CLAUDE.md': ('### 🔒 사용자 커스텀 보호', '임의로 지우거나, 숨기거나, 범위를 줄이거나, 저장한 값을 초기화하지 않는다')}


def custom_static(R, root):
    """S33·S34·S36. 기능이 통째로 빠지거나 쪽에서 셸이 떨어져 나간 것, 자료가 원본과 어긋난 것을 브라우저 없이 본다"""
    lost = []
    for rel, need in CAP_LOCK.items():
        f = os.path.join(root, rel)
        s = open(f, encoding='utf-8', errors='replace').read() if os.path.isfile(f) else ''
        lost += ['%s: %s' % (rel, '파일 없음')] if not s else ['%s: "%s" 없음' % (rel, n) for n in need if n not in s]
    for f in sorted(glob.glob(os.path.join(root, '*-map.html')) + glob.glob(os.path.join(root, 'museum', '*.html')) + glob.glob(os.path.join(root, 'specials', '*-3d.html'))):
        if 'shell/usn-shell.js' not in open(f, encoding='utf-8', errors='replace').read():
            lost.append('%s: 공용 셸을 부르지 않아 자막 커스텀이 없음' % os.path.relpath(f, root))
    for rel in ('usn-heritage.js', 'usn-next.js', 'usn-caption.js'):          # S35: 공용 모듈은 재생을 건드리지 않는다
        for f in glob.glob(os.path.join(root, 'assets', '*', rel)):
            m = re.search(r'\.pause\(|\.seek\(|currentTime\s*=|new Event\(.resize', open(f, encoding='utf-8', errors='replace').read())
            if m:
                lost.append('%s: 재생을 건드리는 코드 %s' % (os.path.relpath(f, root), m[0]))
    R.add('규격', RED if lost else GRN, '사이트 전체', 'S33 🔒 사용자 커스텀 기능이 빠지거나 바뀜 %d건' % len(lost) if lost else 'S33 🔒 자막 이동·크기, 팝업 글씨 크기, 추천작 카드가 전편에 연결됨', '', lost)
    for no, tool, what in (('S34', 'build_heritage.py', '유물 자료'), ('S36', 'build_next.py', '추천작 목록')):
        f = os.path.join(root, 'scripts', tool)
        r = subprocess.run([sys.executable, f, '--check'], capture_output=True, text=True) if os.path.isfile(f) else None
        ok = bool(r) and r.returncode == 0
        R.add('규격', GRN if ok else RED, '사이트 전체', '%s %s%s' % (no, what, ' = 원본' if ok else ': 원본과 다르거나 없음'), '', [] if ok else [(r.stdout + r.stderr).strip()[-300:] if r else tool + ' 없음'])


CUSTOM_HOOK = """window.__paused=0;(()=>{const P=HTMLMediaElement.prototype,f=P.pause;P.pause=function(){if(window.__watch&&!this.paused)window.__paused++;return f.apply(this,arguments)};})();"""
PLAY_JS = """() => { try { if (window.USAN_DGATE && document.querySelector('#mapbox')) { const s = USAN_DGATE.state(), a = document.querySelector('#docentAudio'), v = a && !a.paused; return { t: v ? a.currentTime : s.pct, on: v || s.playing, k: (v ? 'a' : 'g') + s.scene }; }
  const s = window.USN_NEXT && USN_NEXT.state().at; if (s) { const p = window.__pt; window.__pt = s.t; return { t: s.t, on: s.on === undefined ? p !== undefined && s.t > p : s.on, k: 'w', end: s.d - s.t < .6 }; } } catch (e) {} return null; }"""
CUSTOM_BOX = """id => { const q = window.USN_CAP && USN_CAP.state().find(x => x.id === id); return q || null; }"""
TOOL_HIT = """id => { const b = document.querySelector('.usn-capt[data-box="' + id + '"]'); if (!b || b.classList.contains('off')) return ['단추가 보이지 않음']; const r = b.getBoundingClientRect(), out = [];
  if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push('화면 밖'); if (b.querySelectorAll('button').length !== 4) out.push('단추 4개가 아님');
  const see = e => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < .1) return false; } return true; };
  for (const e of document.querySelectorAll('button,a[href],input,[role="slider"],.usn-wm')) { if (b.contains(e) || e.closest('.mon-l,#globeOverlay,.globe-overlay,#labels,.lb,#usnPop,.usn-capt') || !e.getClientRects().length || !see(e)) continue; const q = e.getBoundingClientRect(); if (q.width * q.height > innerWidth * innerHeight * .4) continue;
    if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1.5) out.push('겹침: ' + (e.id || e.className || e.tagName)); }
  if (!document.querySelector('#mapbox')) for (const e of document.querySelectorAll('body *')) { if (e.closest('.uwb-chip,#labels,.lb,.lbl,#tags,#labs,svg,script,style,[aria-hidden=true]') || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !e.getClientRects().length || !see(e)) continue;   // 큰 연도나 제목 같은 글자도 덮지 않는다
    const g = document.createRange(); g.selectNodeContents(e); for (const q of g.getClientRects()) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) { out.push('글자와 겹침: ' + (e.id || e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 12) + '"'); break; } }
  return out; }"""


async def custom_spec(pw, args, R, base, pg):
    """S33~S36. 진짜 터치(CDP)로 꾹 눌러 옮기고, 크기를 바꾸고, 새로 열어 남아 있는지 보고, 유물 팝업을 열고 닫는다. 그동안 재생이 이어지는지 함께 잰다"""
    tag, is_map = '%s (%s)' % (pg['name'], pg['path']), pg['kind'] == 'map'
    s24, s25, s26, s29, note = [], [], [], [], []
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=args.chrome or None)
    try:
        c = await b.new_context(viewport=dict(width=390, height=844), locale='ko-KR', is_mobile=True, has_touch=True)
        await c.add_init_script(CUSTOM_HOOK + "try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.getItem('usan_museum_cc')||localStorage.setItem('usan_museum_cc','1')}catch(e){}")
        p = await c.new_page()
        cdp = await c.new_cdp_session(p)

        async def load():
            await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
            if not await p.evaluate('!!window.__qaStub'):
                await p.wait_for_function("!document.getElementById('usLoader') && !/(^| )(usl|us-boot)( |$)/.test(document.documentElement.className)", timeout=LOAD_LIMIT * 1000)
                try:
                    await p.wait_for_function("window.USN_CAP && window.USN_NEXT && window.USN_HERITAGE && USN_HERITAGE.state().ready", timeout=30000)
                except Exception:
                    pass
        await load()
        if not await p.evaluate('!!(window.USN_CAP && window.USN_HERITAGE && window.USN_NEXT)'):
            for no, t in (('S33', '자막 커스텀(USN_CAP)'), ('S34', '유물 팝업(USN_HERITAGE)'), ('S35', '조작 중 재생을 확인할 기능'), ('S36', '추천작 카드(USN_NEXT)')):
                R.add('규격', RED, tag, '%s %s 없음' % (no, t), '', ['공용 셸이 기능을 부르지 못함'])
            return

        async def wake():                                        # 빈 곳을 눌러 조작 막대를 부른다
            await p.evaluate("() => { const o = { bubbles: true, pointerId: 77, pointerType: 'mouse', clientX: 2, clientY: innerHeight * .4 }; document.body.dispatchEvent(new PointerEvent('pointermove', o)); dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 })); dispatchEvent(new PointerEvent('pointerup', o)); if (window.USAN_OV) USAN_OV.show(); }")
            await p.wait_for_timeout(700)

        async def touch(x, y, dx, dy, hold):
            """손가락은 화면의 응답을 기다리지 않는다. 느린 서버에서도 머문 시간이 늘어나지 않게 답을 기다리지 않고 보낸다"""
            sent, t = [], lambda k, *q: sent.append(asyncio.ensure_future(cdp.send('Input.dispatchTouchEvent', dict(type=k, touchPoints=[dict(x=q[0], y=q[1], id=1)] if q else []))))
            t('touchStart', x, y)
            await asyncio.sleep(hold / 1000)
            for i in range(1, 7):
                t('touchMove', x + dx * i / 6, y + dy * i / 6)
                await asyncio.sleep(.02)
            t('touchEnd')
            await asyncio.wait(sent, timeout=20)
            await p.wait_for_timeout(450)
        # 재생을 켜고, 조작하는 내내 시각을 적는다
        if is_map:
            await p.evaluate("() => { const g = window.USAN_DGATE; if (g && !g.state().playing) { const e = document.querySelector('#gvPlay'); if (e) e.click(); } }")
        else:
            await p.evaluate("() => { const o = window.USN_NEXT.state().at, e = document.querySelector('#play'); if (o && o.on === false && e) e.click(); }")
        await p.wait_for_timeout(1500)
        log = []

        async def beat():
            log.append(await p.evaluate(PLAY_JS))
        await p.evaluate('window.__watch = 1')
        box, want = None, ['cap'] if is_map else ['cap', 'desc']
        for _ in range(60):
            await beat()
            box = next((x for x in [await p.evaluate(CUSTOM_BOX, i) for i in want] if x and x['on']), None)
            if box:
                break
            await p.wait_for_timeout(300)
        if not box:
            still = await p.evaluate("() => !(window.USN_CAP.state().length)")
            (s24.append('움직일 상자가 없음') if still else note.append('자막·설명이 없는 편'))
        else:
            i = box['id']
            r = box['rect']
            if i == 'cap':
                gap = await p.evaluate("b => (document.querySelector('#mapbox') ? document.querySelector('#mapbox').getBoundingClientRect().bottom : innerHeight) - b", r['b'])
                if gap < (14 if is_map else 9):
                    s24.append('기본 자막이 바닥에 붙음(%dpx)' % gap)
            # 막대가 떠 있을 때만 단추
            await wake()
            hit = ['단추가 보이지 않음']
            for _ in range(8):
                hit = await p.evaluate(TOOL_HIT, i)
                if not hit:
                    break
                await p.wait_for_timeout(450)
                if '단추가 보이지 않음' in hit:
                    await wake()
            s24 += ['390×844 ' + x for x in hit]
            await p.evaluate("document.documentElement.classList.add('usn-lock')")
            await p.wait_for_timeout(450)
            if (await p.evaluate(CUSTOM_BOX, i) or {}).get('bar'):
                s24.append('화면을 잠갔는데 크기 단추가 남음')
            await p.evaluate("document.documentElement.classList.remove('usn-lock')")
            quiet = 'usn-quiet' if is_map else 'unh-idle'
            seen = await p.evaluate("""async k => { const t = performance.now(), r = document.documentElement.classList; let bad = 0, n = 0; while (performance.now() - t < 9000) { await new Promise(f => setTimeout(f, 250)); if (r.contains(k)) { n++; if (n > 2 && USN_CAP.state().some(x => x.bar)) bad++; if (n > 5) break; } } return [n, bad]; }""", quiet)
            if seen[1]:
                s24.append('조작 막대가 숨었는데 크기 단추가 남음')
            await beat()
            # 짧게 밀면 움직이지 않는다 → 꾹 누르면 따라온다
            async def rect():
                for _ in range(25):
                    q = await p.evaluate(CUSTOM_BOX, i)
                    if q and q['on']:
                        return q
                    await p.wait_for_timeout(200)
                    if i == 'desc':
                        await wake()
                return None
            q = await rect()
            if q:
                r = q['rect']
                x, y = (r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2
                await touch(x, y, 0, -60, 30)
                await beat()
                if await p.evaluate("i => USN_CAP.moved(i)", i):
                    s24.append('짧게 밀었는데 상자가 움직임')
                q = await rect()
                r = q['rect'] if q else r
                x, y = (r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2
                await touch(x, y, 0, -220, 520)
                await beat()
                q = await rect()
                up = r['t'] - q['rect']['t'] if q else 0
                if not (q and q['moved'] and up > 90):
                    s24.append('꾹 눌러 끌어도 옮겨지지 않음(%.0fpx)' % up)
                await wake()
                k = await p.evaluate("""async i => { const f = k => { const b = document.querySelector('.usn-capt[data-box="' + i + '"] [data-k="' + k + '"]'); if (b) b.click(); return new Promise(r => setTimeout(r, 120)); }, out = [USN_CAP.size(i)]; await f('more'); await f('more'); out.push(USN_CAP.size(i)); await f('less'); out.push(USN_CAP.size(i)); return out; }""", i)
                await beat()
                if not (k[1] > k[0] and k[2] < k[1]):
                    s24.append('− · + 로 크기가 바뀌지 않음 %s' % k)
                mine = await p.evaluate("i => [USN_CAP.size(i), USN_CAP.moved(i)]", i)
                paused = await p.evaluate('window.__paused')
                if paused:
                    s26.append('자막을 옮기고 키우는 동안 pause() %d회' % paused)
                # 새로 열어도 그대로
                live, log2 = log, []
                await load()
                await p.wait_for_timeout(1200)
                again = await p.evaluate("i => [USN_CAP.size(i), USN_CAP.moved(i)]", i)
                if again != mine:
                    s24.append('새로 열면 자리·크기가 사라짐 %s → %s' % (mine, again))
                for _ in range(90):                               # 여는 제목이 떠 있는 동안에는 설명 창이 아직 없다
                    await wake()
                    if await p.evaluate("""i => { const t = document.querySelector('.usn-capt[data-box="' + i + '"]'), b = t && !t.classList.contains('off') && t.querySelector('[data-k="home"]'); if (b) b.click(); return !!b; }""", i):
                        break
                    await p.wait_for_timeout(300)
                await p.wait_for_timeout(300)
                back = await p.evaluate("i => [USN_CAP.size(i), USN_CAP.moved(i)]", i)
                if back != [1, False]:
                    s24.append('↺ 한 번에 처음으로 돌아가지 않음 %s' % back)
        # 다른 두 화면에서도 단추가 겹치지 않고 화면 안에 있는지
        for w, h in ((844, 390), (1440, 900)):
            await p.set_viewport_size(dict(width=w, height=h))
            await p.wait_for_timeout(1500)
            for _ in range(8):
                await wake()
                on = [x['id'] for x in await p.evaluate('USN_CAP.state()') if x['on']]
                bad = [y for x in on for y in await p.evaluate(TOOL_HIT, x)]
                if on and not bad:
                    break
                await p.wait_for_timeout(500)
            s24 += ['%d×%d %s' % (w, h, x) for x in (bad if on else [])]
        await p.set_viewport_size(dict(width=390, height=844))
        await p.wait_for_timeout(900)
        # 유물 팝업
        ids = await p.evaluate("fetch('%s/assets/heritage/heritage.json').then(r => r.json()).then(j => Object.entries(j.items).filter(([k, e]) => (e.w || []).includes('%s')).map(x => x[0]))" % (base.rstrip('/'), os.path.basename(pg['path'])[:-5]))
        key = (ids or ['giza-pyramids'])[0]
        await p.evaluate('window.__watch = 1; window.__paused = 0')
        await p.evaluate(PLAY_JS)
        await p.wait_for_timeout(700)
        a0 = await p.evaluate(PLAY_JS)                           # 바로 앞 값보다 늘었으면 재생 중이다
        url = p.url
        await p.touchscreen.tap(195, 330)                        # 크롬은 누른 적 없는 쪽이 쌓은 칸을 건너뛴다
        await p.wait_for_timeout(400)
        spot = next((f for f in await p.evaluate('USN_HERITAGE.state().found') if 0 < f['x'] < 390 and 0 < f['y'] < 844), None)
        if spot:
            await p.touchscreen.tap(spot['x'], spot['y'])
            await p.wait_for_timeout(500)
            if not await p.evaluate('USN_HERITAGE.isOpen()'):
                again = next((f for f in await p.evaluate('USN_HERITAGE.state().found') if f['id'] == spot['id']), None)
                if again and abs(again['x'] - spot['x']) + abs(again['y'] - spot['y']) < 4:
                    s25.append('자막의 "%s"을(를) 눌러도 팝업이 뜨지 않음' % spot['text'])
        if not await p.evaluate('USN_HERITAGE.isOpen()'):
            await p.evaluate("k => USN_HERITAGE.open(k)", key)
        await p.wait_for_timeout(1000)
        her = await p.evaluate("""async () => { const b = document.querySelector('.usn-her'); if (!b) return null; const q = k => b.querySelector('[data-k=' + k + ']'), t = b.querySelector('.usn-her-d'), fs = () => parseFloat(getComputedStyle(t).fontSize), i = b.querySelector('img'), r = b.getBoundingClientRect(); const out = { f: [fs()], own: i && new URL(i.src).origin === location.origin, img: i ? i.naturalWidth : 0, text: t.textContent.length, role: b.getAttribute('role'), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
          for (const k of ['more', 'less', 'less', 'home']) { if (!q(k)) return { miss: k }; q(k).click(); await new Promise(f => setTimeout(f, 60)); out.f.push(fs()); } return out; }""")
        if not her:
            s25.append('유물 팝업이 뜨지 않음')
        elif her.get('miss'):
            s25.append('팝업 안 글씨 크기 단추 %s 가 없음' % her['miss'])
        else:
            f = her['f']
            if not (f[1] > f[0] and f[3] < f[0] and abs(f[4] - f[0]) < .1):
                s25.append('팝업 − ↺ + 로 글씨 크기가 바뀌지 않음 %s' % f)
            s25 += [m for ok, m in ((her['img'] > 0 and her['own'], '도해가 없거나 바깥 주소'), (her['text'] > 4, '설명이 비어 있음'), (her['role'] == 'dialog', 'role 이 dialog 가 아님'), (her['in'], '팝업이 화면 밖으로 나감')) if not ok]
        await p.evaluate('history.back()')
        await p.wait_for_timeout(1300)
        if await p.evaluate('USN_HERITAGE.isOpen()') or p.url != url:
            s25.append('뒤로 가기가 팝업만 닫지 않음')
        n = await p.evaluate('window.__paused')
        if n:
            s26.append('유물 팝업을 여닫는 동안 pause() %d회' % n)
        a1 = await p.evaluate(PLAY_JS)
        for x, y in list(zip(log, log[1:])) + [(a0, a1)]:
            if x and y and x['k'] == y['k'] and x['on']:
                if y['t'] < x['t'] - .01:
                    s26.append('재생 시각이 뒤로 감 %.2f → %.2f' % (x['t'], y['t']))
                elif not y['on'] and y['t'] < (99.4 if y['k'][0] == 'g' else 1e9) and y['k'][0] != 'w':
                    s26.append('조작하는 동안 재생이 멈춤(%.1f)' % y['t'])
        if a0 and a1 and a0['k'] == a1['k'] and a0['on'] and not a1.get('end') and a1['t'] <= a0['t']:   # 그사이 작품이 끝까지 간 것은 멈춘 것이 아니다
            s26.append('팝업을 여닫는 동안 재생 시각이 흐르지 않음')
        # 추천작 카드
        await p.evaluate('USN_NEXT.show()')
        await p.wait_for_timeout(700)
        d = await p.evaluate("""async () => { const b = document.querySelector('.usn-nx'), m = (await (await fetch(new URL('/assets/theme-map.json', location.href))).json()).categories, w = USN_NEXT.state().pick; if (!b) return null; const x = Object.values(m).find(c => c.works.includes(w)), a = b.querySelector('a').getBoundingClientRect(), n = b.querySelector('[data-usn-close]').getBoundingClientRect(), u = location.href, off = b.querySelector('.usn-nx-off');
          const o = { col: b.style.getPropertyValue('--nx-c') === (x && x.color), same: Math.abs(a.width - n.width) < 2 && Math.abs(a.height - n.height) < 2, off: !!off, seven: 0, stay: 1 }; await new Promise(f => setTimeout(f, 2500)); o.stay = location.href === u && USN_NEXT.isOpen(); off && off.click(); o.seven = (+localStorage.getItem('usannote_next_off_v1') - Date.now()) / 864e5; o.shut = !USN_NEXT.isOpen() && USN_NEXT.off(); USN_NEXT.off(false); o.on = !USN_NEXT.off(); return o; }""")
        if not d:
            s29.append('카드가 뜨지 않음')
        else:
            s29 += [m for ok, m in ((d['col'], '카드 색이 권하는 작품의 장르 색과 다름'), (d['same'], '닫기와 보러 가기의 크기가 다름'), (d['off'], '[7일간 보지 않기] 없음'), (d['stay'], '누르지 않았는데 넘어가거나 사라짐'),
                                    (6.99 < d['seven'] < 7.01, '숨기는 기간이 7일이 아님(%.2f일)' % d['seven']), (d['shut'], '7일 숨기기를 눌러도 닫히지 않음'), (d['on'], '다시 켜지지 않음')) if not ok]
    finally:
        await b.close()
    for no, v, no_t, ok in (('S33', s24, '🔒 자막·설명 창 커스텀 위반', '🔒 자막·설명 창 이동·크기·저장·원복'), ('S34', s25, '🔒 유물 팝업 위반', '🔒 유물 팝업과 글씨 크기, 뒤로 가기'), ('S35', s26, '조작 중 재생이 끊김', '조작하는 동안 재생이 이어짐'), ('S36', s29, '추천작 카드 위반', '추천작 카드')):
        R.add('규격', RED if v else GRN, tag, '%s %s' % (no, '%s %d건' % (no_t, len(v)) if v else ok), ' · '.join(note), v)
# 3D 지구본 회전(S30)과 사진 저장·녹화(S31). 단추를 실제로 눌러 구도를 잡고, 저장된 파일의 화소에서 서명을 찾는다
CAM_TX = dict(zip(LANGS, ('3D 지구본 회전', '3D Globe', '3D地球儀', '3D地球儀', '3D地球仪')))
CAM_SET = """() => { const Z = window.USN_ZEN, m = document.querySelector(Z ? '#zen-more' : '.usn-cap'), s = m.querySelector('.usn-opts'); if (Z) Z.sheet('more'); else if (!m.classList.contains('is-open')) m.querySelector('.usn-gear-b').click();   /* S40: 같은 줄이 ⋯ 더보기 시트 안에 있다 */
  const wide = e => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), q = e.closest('button,.usn-row').getBoundingClientRect(); return a.width > 0 && (a.left < q.left - .5 || a.right > q.right + .5); };
  const b = [...s.querySelectorAll('b,small,span')].filter(e => e.textContent.trim() && e.getClientRects().length && wide(e)), r = (Z ? m : m.querySelector('.usn-gear-p')).getBoundingClientRect();
  return { sw: [...s.querySelectorAll('.usn-row:not([hidden]) .usn-sw')].map(e => e.getAttribute('aria-label')), shoot: [...s.querySelectorAll('.usn-shoot button')].filter(e => e.getClientRects().length).length, cut: b.map(e => e.textContent.trim().slice(0, 20)), out: r.width > 0 && (r.left < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) }; }"""
CAM_END = "() => { if (window.USN_ZEN) { USN_ZEN.sheet(''); USN_ZEN.wake(); return; } const g = document.querySelector('.usn-cap').usnGear; if (g) g.fold(); else document.querySelector('.usn-cap .usn-gear-b').dispatchEvent(new MouseEvent('click', { bubbles: true })); }"
CAM_JOY = """() => { const R = document.documentElement, W = innerWidth, H = innerHeight, j = document.querySelector('.usn-joy'); if (!j) return null;
  const seen = e => { if (!e.getClientRects().length) return false; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.visibility === 'hidden' || o < .06) return false; } return true; };
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, st = j.querySelector('.usn-stick'), hm = j.querySelector('.usn-home'), pz = j.querySelector('.usn-pinz'), hit = [];
  const lines = e => { const o = []; for (const n of [e, ...e.querySelectorAll('*')]) for (const t of n.childNodes) if (t.nodeType === 3 && t.data.trim() && seen(n)) { const r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) o.push({ l: q.left, t: q.top, r: q.right, b: q.bottom }); } return o; };
  const list = [['서명', '.usn-wm'], ['경계 출처', '.usn-src'], ['⚙', '.usn-cap .usn-gear-b'], ['🔍', '.usn-find-b'], ['머리글', '.top'], ['안내 글', '.usn-scene-note'], ['명언', '#speechBar.on'], ['범례', '#legend'], ['지점 단추', '#stagePick'], ['영화 단추', '.usn-films-b'], ['하단 바', '#dock'], ['연표 창', '#timelinePanel'], ['상단 접기', '.usn-tfold'], ['전체화면·회전 단추', '.usn-wctl'], ['연도 · 제목', '#zen .z-now'], ['재생 막대', '#zen .z-bar'], ['위 단추', '#zen .z-top button'], ['나침반', '#zen .z-compass']];
  for (const k of [st, hm, pz]) { const a = box(k); const t = (n, x) => { if (x.l < a.r - .5 && x.r > a.l + .5 && x.t < a.b - .5 && x.b > a.t + .5) hit.push(n); }; for (const [n, q] of list) for (const e of document.querySelectorAll(q)) if (seen(e)) t(n, box(e)); const c = document.querySelector('#gvCap'); if (c) lines(c).forEach(x => t('자막', x)); }
  const a = box(st), b = box(hm), z = box(pz), m = box(document.querySelector('#mapbox'));
  return { on: seen(st), size: Math.round(a.r - a.l), op: +getComputedStyle(st).opacity, hit: [...new Set(hit)], out: Math.min(a.l, b.l, z.l) < m.l || Math.max(a.r, b.r, z.r) > m.r + .5 || Math.min(a.t, b.t) < Math.max(0, m.t) || a.b > Math.min(H, m.b) + .5, cut: (q => q.right > b.r - 4 || q.width < 8)(hm.querySelector('span').getBoundingClientRect()), home: hm.textContent.trim(), at: [(a.l + a.r) / 2, (a.t + a.b) / 2] }; }"""
CAM_AT = "() => { const q = EXPLORATION_GLOBE.sg.proj(__qaLL[0], __qaLL[1]); return [q.x, q.y]; }"


def mark_in(im, mark, k, want):
    """저장된 그림에서 우산 안쪽이 작품 색 60% 인지: 우산 한가운데 = 바탕 40% + 색 60%. 바탕은 우산 바로 왼쪽과 오른쪽 위에서 읽는다"""
    B = (mark['b'] - mark['t']) * k
    x, y = mark['l'] * k, mark['t'] * k
    def px(u, v):
        q = im.crop([int(x + B * u / 64) - 1, int(y + B * v / 64) - 1, int(x + B * u / 64) + 2, int(y + B * v / 64) + 2]).resize((1, 1)).getpixel((0, 0))
        return q[:3]
    c, bg = px(32, 29), [sum(v) / 3 for v in zip(px(8, 30), px(56, 30), px(32, 10))]
    w = [int(want[i:i + 2], 16) for i in (1, 3, 5)]
    return max(abs(c[i] - (bg[i] * .4 + w[i] * .6)) for i in range(3))


async def cam_spec(pw, args, R, base, pg):
    """S30 · S31. 한국어는 세 모드를 모두 열고, 다른 언어는 글이 달라지는 영상 모드만 본다"""
    from PIL import Image
    tag, bad, cap, n = '%s (%s)' % (pg['name'], pg['path']), [], [], 0
    C = json.load(open(os.path.join(args.root, 'assets/theme-map.json'), encoding='utf-8'))['categories']
    want = C.get(genre_of(args.root, pg['path']), {}).get('color', '#000000')
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=args.chrome or None)
    try:
        for l, (mode, ko) in [('ko', m) for m in BAR_MODES] + [(x, BAR_MODES[0]) for x in LANGS[1:]]:
            c = await b.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','%s');localStorage.setItem('usannote_mv2_mode_v1','%s')}catch(e){}" % (l, mode))
            p = await c.new_page()
            await p.goto(base.rstrip('/') + '/' + pg['path'], wait_until='load', timeout=180000)
            if await p.evaluate('!!window.__qaStub') and not await p.evaluate("!!document.querySelector('.usn-joy')"):
                R.add('규격', RED, tag, 'S30 3D 지구본 회전 스위치가 없음', '공용 셸(assets/shell/usn-shell.js)의 3D 지구본 회전 스위치를 쓰세요.')
                R.add('규격', RED, tag, 'S31 사진 저장·녹화가 없음', '공용 셸의 사진 저장과 녹화를 쓰세요.')
                return
            await p.wait_for_function("window.EXPLORATION_GLOBE && EXPLORATION_GLOBE.v2 && document.querySelector('.usn-joy') && /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot')", timeout=180000)
            await p.wait_for_timeout(1500)
            where = '%s %s' % (ko, LANG_KO[l])
            await p.evaluate("() => { window.__qaHush = setInterval(() => { try { if (window.USAN_DGATE && USAN_DGATE.pause) USAN_DGATE.pause(); } catch (e) {} document.querySelectorAll('audio').forEach(a => a.pause()); }, 200); }")      # 재생이 이어지면 3D 컷신이 지도를 덮는 동안 조이스틱이 쉬므로, 재는 동안은 멈춰 둔다
            if (await p.evaluate(CAM_JOY))['on']:
                bad.append(where + ': 스위치를 끄지 않았는데(3D) 조이스틱이 보임')
            for w, h in BAR_VIEWS:
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(700)
                s = await p.evaluate(CAM_SET)
                at = '%d×%d %s' % (w, h, where)
                bad += ['%s: ⚙ 패널에 %s 스위치 없음' % (at, CAM_TX[l])] if CAM_TX[l] not in s['sw'] else []
                bad += ['%s: ⚙ 패널 글자 잘림 %s' % (at, ', '.join(s['cut']))] if s['cut'] else []
                bad += [at + ': ⚙ 패널이 화면을 벗어남'] if s['out'] else []
                cap += [at + ': ⚙ 패널에 녹화·사진 저장 단추 없음'] if s['shoot'] != 2 else []
                await p.wait_for_timeout(500)
                s['out'] = (await p.evaluate(CAM_SET))['out']     # 다 펼쳐진 뒤의 크기
                if (w, h) == BAR_VIEWS[0]:
                    await p.evaluate("t => document.querySelector('.usn-opts .usn-sw[aria-label=\"' + t + '\"]').click()", CAM_TX[l])
                await p.evaluate(CAM_END)
                await p.wait_for_timeout(450)
                await p.evaluate("() => { scrollTo(0, 0); document.documentElement.classList.remove('usn-quiet', 'ov-idle'); window.dispatchEvent(new Event('resize')); }")
                for t in range(12):
                    await p.wait_for_timeout(450)
                    await p.evaluate("() => document.documentElement.classList.remove('usn-quiet', 'ov-idle')")
                    await p.wait_for_timeout(50)
                    d = await p.evaluate(CAM_JOY)
                    why = [x for x in ('조이스틱이 보이지 않음' if not d['on'] else '', '지름 %dpx(48~72px)' % d['size'] if not 48 <= d['size'] <= 72 else '', '반투명이 아님(%.2f)' % d['op'] if d['op'] > .85 else '',
                                       '·'.join(d['hit']) + ' 와 겹침' if d['hit'] else '', '지도 밖으로 나감' if d['out'] else '', '글자 잘림' if d['cut'] or not d['home'] else '') if x]
                    if t and not why:
                        break
                n += 1
                bad += ['%s: %s' % (at, ', '.join(why))] if why else []
            await p.set_viewport_size(dict(width=390, height=844))
            await p.wait_for_timeout(800)
            if l == 'ko':
                # 조이스틱으로 잡은 구도가 장면을 넘기고 재생해도 그대로인지
                x, y = 0, 0
                for t in range(20):                               # 화면 크기를 바꾼 뒤 자리를 잡을 때까지. 마우스를 움직여 숨은 조작부를 깨운다
                    await p.mouse.move(40 + t % 2 * 9, 300)
                    await p.wait_for_timeout(300)
                    d = await p.evaluate(CAM_JOY)
                    x, y, was = *d['at'], [x, y]
                    if t > 2 and d['on'] and was == [x, y]:
                        break
                v0 = await p.evaluate('EXPLORATION_GLOBE.v2.pose()')
                await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 22, y - 12, steps=3); await p.wait_for_timeout(900); await p.mouse.up()
                await p.wait_for_timeout(500)
                v1 = await p.evaluate('EXPLORATION_GLOBE.v2.pose()')
                if not (v1[0] > v0[0] and v1[1] > v0[1]):
                    bad.append('%s: 조이스틱을 오른쪽 위로 밀어도 지도가 따라오지 않음(%s → %s)' % (where, [round(q, 2) for q in v0], [round(q, 2) for q in v1]))
                await p.evaluate('() => { const v = EXPLORATION_GLOBE.v2.pose(); window.__qaLL = [v[0] + 2, v[1] + 2]; }')
                a = await p.evaluate(CAM_AT)
                far, seen = 0, set()
                for e in (1, 2, 0):
                    await p.evaluate("e => document.querySelector('#steps .step[data-era=\"' + e + '\"]').click()", e)
                    for _ in range(7):
                        await p.wait_for_timeout(300)
                        q = await p.evaluate(CAM_AT)
                        far = max(far, abs(q[0] - a[0]), abs(q[1] - a[1]))
                    seen.add(await p.evaluate('ROME.cur()'))
                if far > 1:
                    bad.append('%s: 장면을 넘기자 고정한 구도가 %.1fpx 움직임' % (where, far))
                if len(seen) < 3:
                    bad.append('%s: 장면이 넘어가지 않아 구도를 확인하지 못함' % where)
                await p.evaluate("() => document.querySelector('.usn-home').click()")
                await p.wait_for_timeout(2500)
                v2 = await p.evaluate("() => ({ p: EXPLORATION_GLOBE.v2.pose(), z: USHELL.zt, on: USHELL.state().pin })")
                if not v2['on'] or v2['z'] != 1 or max(abs(v2['p'][i] - v1[i]) for i in range(3)) < .05:
                    bad.append('%s: ↺ 기본 구도가 구도를 되돌리지 않음' % where)
            if l == 'ko' and mode == 'watch':
                # 사진 저장과 녹화. 내려받기 대신 파일을 붙들어 화소를 본다
                await p.evaluate("() => { window.__qaGive = []; let m; Object.defineProperty(window, 'USN_MP4', { configurable: true, get: () => m, set: v => { m = v; m.give = (b, n) => __qaGive.push([b, n]); } }); }")
                await p.evaluate(CAM_SET)
                await p.evaluate("() => document.querySelector('.usn-shoot [data-c=\"photo\"]').click()")
                await p.wait_for_function('window.__qaGive.length > 0', timeout=90000)
                f = await p.evaluate("async () => { const b = __qaGive[0][0], r = new FileReader(); await new Promise(k => { r.onload = k; r.readAsDataURL(b); }); const s = USN_CAPTURE.state().last, m = document.querySelector('#mapbox').getBoundingClientRect(); return { u: r.result.split(',')[1], n: __qaGive[0][1], m: s.mark, k: s.k, w: m.width, l: m.left, t: m.top }; }")
                im = Image.open(io.BytesIO(base64.b64decode(f['u']))).convert('RGB')
                if im.width < f['w'] * 2 or not f['n'].endswith('.png'):
                    cap.append('사진이 화면의 2배보다 작음: %d×%d' % im.size)
                m = dict(l=f['m']['l'] - f['l'], t=f['m']['t'] - f['t'], r=f['m']['r'] - f['l'], b=f['m']['b'] - f['t'])
                off = mark_in(im, m, f['k'], want)
                if off > 40 or m['r'] * f['k'] < im.width * .8 or m['b'] * f['k'] < im.height * .6:
                    cap.append('사진 오른쪽 아래에 작품 색 60%% 우산 서명이 없음(색 차이 %.0f)' % off)
                await p.evaluate(CAM_SET)
                await p.evaluate("() => document.querySelector('.usn-shoot [data-c=\"rec\"]').click()")
                await p.wait_for_function('USN_CAPTURE.state().on && USN_CAPTURE.state().frames > 3', timeout=60000)
                ui = await p.evaluate("() => ['.usn-joy', '.usn-cap', '.top', '#dock', '#zen .z-bar', '#zen .z-top button'].filter(q => { const e = document.querySelector(q); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .05 && !/opacity\\(0\\)/.test(getComputedStyle(e).filter); }).concat(document.querySelector('.usn-recbar.on') ? [] : ['정지 단추 없음'])")
                if ui:
                    cap.append('녹화 중 화면에 남은 조작부: ' + ', '.join(ui))
                await p.wait_for_timeout(2500)
                await p.evaluate("() => document.querySelector('.usn-recbar button').click()")
                await p.wait_for_function('window.__qaGive.length > 1', timeout=90000)
                f = await p.evaluate("""async () => { const [b, n] = __qaGive[1], v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(b); await new Promise((k, x) => { v.onloadeddata = k; v.onerror = () => x(new Error('영상을 열 수 없음')); }); const at = Math.max(0, (isFinite(v.duration) ? v.duration : 2) - .2); await new Promise(k => { v.onseeked = k; v.currentTime = at; }); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
                  const s = USN_CAPTURE.state().last, m = document.querySelector('#mapbox').getBoundingClientRect(); return { u: c.toDataURL('image/png').split(',')[1], n, size: b.size, m: s.mark, k: s.k, l: m.left, t: m.top, back: !document.documentElement.classList.contains('usn-rec') }; }""")
                im = Image.open(io.BytesIO(base64.b64decode(f['u']))).convert('RGB')
                off = mark_in(im, dict(l=f['m']['l'] - f['l'], t=f['m']['t'] - f['t'], b=f['m']['b'] - f['t']), f['k'], want)
                if off > 48:
                    cap.append('영상 오른쪽 아래에 작품 색 60%% 우산 서명이 없음(색 차이 %.0f)' % off)
                if not re.search(r'\.(mp4|webm)$', f['n']) or f['size'] < 10000 or not f['back']:
                    cap.append('녹화 저장이 끝나지 않음: %s %d바이트' % (f['n'], f['size']))
            await p.evaluate("t => USHELL.state().pin && document.querySelector('.usn-opts .usn-sw[aria-label=\"' + t + '\"]').click()", CAM_TX[l])
            await p.wait_for_timeout(500)
            if (await p.evaluate(CAM_JOY))['on']:
                bad.append(where + ': 스위치를 다시 켰는데(3D) 조이스틱이 남음')
            await c.close()
    finally:
        await b.close()
    R.add('규격', RED if bad else GRN, tag, 'S30 3D 지구본 회전이 규격과 다름 %d곳' % len(bad) if bad else 'S30 3D 지구본 회전 정상', '조이스틱 자리 %d번, 장면 전환 3모드 확인' % n, bad)
    R.add('규격', RED if cap else GRN, tag, 'S31 사진 저장·녹화가 규격과 다름 %d곳' % len(cap) if cap else 'S31 사진 저장·녹화에 서명 있음', '390×844 에서 사진 1장과 짧은 영상 1개를 실제로 저장해 화소를 확인', cap)


async def run_browser(R, args, base, pages):
    from playwright.async_api import async_playwright
    store, sem = {}, asyncio.Semaphore(args.workers)
    done = [0]
    async with async_playwright() as pw:
        async def job(pg, v):
            async with sem:
                last, T = None, None
                for k in range(2):
                    T = Report()                                 # 끝까지 간 시도의 결과만 남긴다
                    st = {}
                    try:
                        await asyncio.wait_for(one_view(pw, args, T, base, pg, v, st), 480)
                        last = None
                        break
                    except Exception as e:
                        last = (type(e).__name__, str(e)[:300])
                if last:
                    vl = '390×844' if v[0] == 'mobile' else '1440×900'
                    slow = 'Timeout' in last[0]
                    R.add('실행', YEL if slow else RED, '%s (%s)' % (pg['name'], pg['path']),
                          '%s 검사를 끝내지 못함(2회)' % vl, ('검사 서버가 느려 시간 안에 끝나지 않았습니다. 정상이라는 뜻이 아닙니다. ' if slow else '') + ': '.join(last))
                else:
                    R.rows += T.rows; R.sheet += T.sheet; R.img.update(T.img)
                    for k, x in st.items():
                        store.setdefault(k, {}).update(x)
                done[0] += 1
                print('  [%d/%d] %s %s' % (done[0], len(pages) * len(VIEWS), pg['path'], v[0]), flush=True)
        async def mspec(pg):
            async with sem:
                T = Report()
                try:
                    await asyncio.wait_for(map_spec(pw, args, T, base, pg), 1500)
                    R.rows += T.rows
                except Exception as e:
                    R.add('규격', YEL, '%s (%s)' % (pg['name'], pg['path']), '지도 규격 M01~M04 를 확인하지 못함', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                print('  지도 규격 %s' % pg['path'], flush=True)

        async def vspec(pg):
            async with sem:
                T = Report()
                try:
                    await asyncio.wait_for(voice_spec(pw, args, T, base, pg), 900)
                except Exception as e:
                    T = Report()
                    T.add('규격', YEL, '%s (%s)' % (pg['name'], pg['path']), '명언·장면 전환 규격 S20·S21·A04 를 확인하지 못함', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  명언·전환 %s' % pg['path'], flush=True)

        async def bspec(pg):
            async with sem:
                T = Report()
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for((zen_spec if pg.get('zen') else bar_spec)(pw, args, T, base, pg), 1700 if pg.get('zen') else 900)
                        break
                    except Exception as e:                       # 확인하지 못한 것도 막는다: 푸시 전 차단 검사
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'S40 새 지도 화면을 확인하지 못함(2회)' if pg.get('zen') else 'S09 하단 재생 바를 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  하단 바 %s' % pg['path'], flush=True)

        async def fspec(pg):
            async with sem:
                T = Report()
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(frame_spec(pw, args, T, base, pg), 900)
                        break
                    except Exception as e:                       # 확인하지 못한 것도 막는다
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'S15 화면 틀을 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  화면 틀 %s' % pg['path'], flush=True)
        async def nspec(pg, rels):
            async with sem:
                T = Report()
                try:
                    await asyncio.wait_for(note_spec(pw, args, T, base, pg, rels), 1500)
                except Exception as e:
                    T.add('규격', YEL, '%s (%s)' % (pg['name'], pg['path']), 'S22 장면 안내 글을 확인하지 못함', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  장면 안내 글 %s' % ' · '.join(rels), flush=True)

        async def twice(pg, fn, no, what, limit):
            async with sem:
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(fn(pw, args, T, base, pg), limit)
                        break
                    except Exception as e:                       # 확인하지 못한 것도 막는다
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), '%s %s 확인하지 못함(2회)' % (no, what), '정상이라는 뜻이 아닙니다.', ['%s: %s' % (type(e).__name__, str(e)[:300])])
                R.rows += T.rows
                print('  %s %s' % (what.rstrip('을를'), pg['path']), flush=True)

        async def cspec(pg):
            async with sem:
                T = Report()
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(cam_spec(pw, args, T, base, pg), 1500)
                        break
                    except Exception as e:                       # 확인하지 못한 것도 막는다
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'S30 3D 지구본 회전을 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다.', ['%s: %s' % (type(e).__name__, str(e)[:300])])
                R.rows += T.rows
                print('  카메라 고정 · 저장 %s' % pg['path'], flush=True)

        async def kspec(pg):
            async with sem:
                T = Report()
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(black_spec(pw, args, T, base, pg), 1500)
                        break
                    except Exception as e:                       # 확인하지 못한 것도 막는다
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'V02 연속 프레임을 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다.', ['%s: %s' % (type(e).__name__, str(e)[:300])])
                R.rows += T.rows; R.img.update(T.img)
                print('  연속 프레임 %s' % pg['path'], flush=True)

        async def clay(pg):
            async with sem:
                try:
                    r = await asyncio.wait_for(W03.scan_page(pw, base, pg['path'], args.chrome, scenes=4, wait=LOAD_LIMIT, limit=240), 480)
                except Exception as e:
                    r = dict(verdict='확인 불가', score=None, parts={}, why=['%s: %s' % (type(e).__name__, str(e)[:200])], shot=None)
                if r:
                    r['shot'] = R.image(r['shot'], 860) if r.get('shot') else None
                    store.setdefault(pg['path'], {})['W03'] = r
                    print('  ' + W03.line(pg['path'], r), flush=True)

        async def wspec(pg):
            async with sem:
                T = Report()
                try:
                    await asyncio.wait_for(work_spec(pw, args, T, base, pg), 480)
                    R.rows += T.rows
                except Exception as e:
                    R.add('규격', YEL, '%s (%s)' % (pg['name'], pg['path']), '상단 압축 규격 S11 를 확인하지 못함', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))

        async def bkspec(pg):
            async with sem:
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(back_spec(pw, args, T, base, pg), 600)
                        break
                    except Exception as e:
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'S23 뒤로 가기를 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  뒤로 가기 %s' % pg['path'], flush=True)

        async def home():
            async with sem:
                T = Report()
                try:
                    await asyncio.wait_for(home_spec(pw, args, T, base), 480)
                    R.rows += T.rows; R.img.update(T.img)
                except Exception as e:
                    R.add('규격', YEL, '메인 (index.html)', '홈 규격 H01~H07 · H09 · H10 를 확인하지 못함', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
        async def cuspec(pg):
            async with sem:
                T = Report()
                for k in range(2):
                    T = Report()
                    try:
                        await asyncio.wait_for(custom_spec(pw, args, T, base, pg), 900)
                        if k or not any(x['sev'] == RED for x in T.rows):   # 느린 서버의 헛걸음을 거른다. 두 번 다 어기면 위반이다
                            break
                    except Exception as e:                       # 확인하지 못한 것도 막는다: 사용자 커스텀 보호
                        T = Report()
                        T.add('규격', RED, '%s (%s)' % (pg['name'], pg['path']), 'S33 🔒 사용자 커스텀을 확인하지 못함(2회)', '정상이라는 뜻이 아닙니다. %s: %s' % (type(e).__name__, str(e)[:300]))
                R.rows += T.rows
                print('  사용자 커스텀 %s' % pg['path'], flush=True)

        await asyncio.gather(*([home()] if any(p['kind'] == 'main' for p in pages) else []), *[twice(p, play_spec, 'S37', '재생 단추를', 1700) for p in pages if p['kind'] == 'map'], *[twice(p, route_spec, 'M05', '그린 길을', 900) for p in pages if p['kind'] == 'map'], *[twice(p, view_spec, 'S38', '여러 화면을', 1500) for p in pages if not args.spec or p['kind'] == 'main' or p['path'] in (SPEC_WORK, BACK_PAGE, 'exploration-map.html')], *[bspec(p) for p in pages if p['kind'] == 'map'], *[fspec(p) for p in pages if p['kind'] == 'map'], *[cspec(p) for p in pages if p['kind'] == 'map'], *[kspec(p) for p in pages if os.path.basename(p['path'])[:-5] in BLACKOUT], *[nspec(p, x) for p in pages if p['kind'] == 'map' for x in [note_pages(os.path.abspath(args.root), p['path'])] if x], *([] if args.spec else [vspec(p) for p in pages if p['kind'] == 'map']), *([] if args.spec else [job(p, v) for p in pages for v in VIEWS] + [mspec(p) for p in pages if p['kind'] == 'map'] + [clay(p) for p in pages if p['kind'] != 'main']), *[wspec(p) for p in pages if p['kind'] not in ('main', 'map')], *[cuspec(p) for p in pages if p['kind'] == 'map' or p['kind'] != 'main' and (not args.spec or p['path'] == SPEC_WORK)], *[bkspec(p) for p in pages if not args.spec or p['kind'] == 'main' or p['path'] in (SPEC_WORK, BACK_PAGE)])
        if args.spec:
            return {}
    for pg in pages:
        judge_page(R, pg, store.get(pg['path'], {}))
    return store


# ────────────────────────────── 자막 ──────────────────────────────
STR = r'(?:"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\')'
FIVE = re.compile(r'\[\s*' + r'\s*,\s*'.join([STR] * 5) + r'\s*\]')
OBJ = re.compile(r'["\']?ko["\']?\s*:\s*' + STR + r'\s*,\s*["\']?en["\']?\s*:\s*' + STR + r'\s*,\s*["\']?ja["\']?\s*:\s*' + STR +
                 r'\s*,\s*["\']?zh-?tw["\']?\s*:\s*' + STR + r'\s*,\s*["\']?zh-?cn["\']?\s*:\s*' + STR, re.I)
HANGUL, KANA, HAN = re.compile(r'[가-힣]'), re.compile(r'[ぁ-ゖァ-ヺ]'), re.compile(r'[一-鿿]')


def unq(s):
    if s is None:
        return ''
    try:
        s = re.sub(r"\\'", "'", s)
        return json.loads('"' + re.sub(r'\\x([0-9a-fA-F]{2})', r'\\u00\1', re.sub(r'(?<!\\)"', r'\\"', s)) + '"') if '\\' in s else s
    except ValueError:
        return s


def strip_tags(s):
    return re.sub(r'<[^>]+>', '', s or '').strip()


def rec5(vals):
    return {l: strip_tags(v) for l, v in zip(LANGS, vals)}


def records_static(root, pg):
    """페이지에 박힌 5개국어 묶음 + 단어장 JSON"""
    recs = []
    p = os.path.join(root, pg['path'])
    s = open(p, encoding='utf-8').read()
    code = '\n'.join(x for x in re.findall(r'<script\b[^>]*>(.*?)</script>', s, flags=re.S | re.I))
    for rx in (FIVE, OBJ):
        for m in rx.finditer(code):
            g = m.groups()
            v = [unq(g[i] if g[i] is not None else g[i + 1]) for i in range(0, 10, 2)]
            if HANGUL.search(v[0]) and not all(HANGUL.search(x) for x in v[1:]):     # 한국어 낱말 다섯 개짜리 목록은 번역 묶음이 아니다
                recs.append(('본문 "%s"' % v[0][:18], rec5(v)))
    slug = os.path.basename(pg['path'])[:-5]
    for f in sorted(glob.glob(os.path.join(root, 'assets', 'wordbook', slug + '*.json'))):
        for it in json.load(open(f, encoding='utf-8')).get('items', []):
            L = it.get('l') or []
            if len(L) != 5:
                recs.append(('단어장 %s' % it.get('id'), rec5(([x.get('t', '') for x in L] + [''] * 5)[:5]))); continue
            for k in ('t', 'y', 's'):
                if any(x.get(k) for x in L):
                    recs.append(('단어장 %s %s' % (it['id'], k), rec5([x.get(k) or '' for x in L])))
            n = [len(x.get('d') or []) for x in L]
            for j in range(max(n) if n else 0):
                flat = [(lambda d: ' '.join(d) if isinstance(d, list) else d)((x.get('d') or [])[j]) if j < len(x.get('d') or []) else '' for x in L]
                recs.append(('단어장 %s 설명 %d' % (it['id'], j + 1), rec5(flat)))
    return recs


def film_json(f):
    """3D 영상 지도의 자료. 로마 영상은 자료가 페이지 안에 있다"""
    raw = open(f, encoding='utf-8').read()
    if not f.endswith('.html'):
        return json.loads(raw)
    k = raw.find('"hook":{"dur"')
    k = max(raw.rfind('{"version"', 0, k), raw.rfind('{"lang"', 0, k)) if k > 0 else -1
    return json.JSONDecoder().raw_decode(raw[k:])[0] if k >= 0 else None


def film_records(root, slug):
    """지도 3D 영상(*-timeline.json + assets/i18n/3d/*.json)의 자막"""
    f = os.path.join(root, slug + ('-empire-3d.html' if slug == 'roman' else '-timeline.json'))
    t = os.path.join(root, 'assets', 'i18n', '3d', slug + '.json')
    if not (os.path.exists(f) and os.path.exists(t)):
        return []
    d, tr = film_json(f), json.load(open(t, encoding='utf-8')).get('langs', {})
    if not d:
        return []
    recs, seen = [], set()

    def walk(o):
        if isinstance(o, dict):
            if isinstance(o.get('ko'), str):
                put(o['ko'], o.get('en'))
            else:
                for k, v in o.items():
                    if k in ('captions', 'title', 'text', 'name', 'label', 'range', 'sub') and isinstance(v, (str, list)):
                        for x in ([v] if isinstance(v, str) else v):
                            put(x, None) if isinstance(x, str) else walk(x)
                    else:
                        walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    def put(ko, en):
        if ko in seen or not HANGUL.search(ko):
            return
        seen.add(ko)
        g = lambda l: tr.get(l, {}).get(ko)
        recs.append(('3D 자막 "%s"' % ko[:18], {'ko': ko, 'en': g('en') or en or '', 'ja': g('ja') or '', 'zh-TW': g('zh-TW') or '', 'zh-CN': g('zh-CN') or ''}))
    walk({k: d.get(k) for k in ('hook', 'scenes', 'end')})
    return recs


def parallel_records(root, fs, keys, label):
    """언어마다 파일이 따로 있는 자료(대항해시대 영상, 별의 먼지)를 같은 자리끼리 묶는다"""
    if not all(os.path.exists(os.path.join(root, f)) for f in fs):
        return []
    D = [json.load(open(os.path.join(root, f), encoding='utf-8')) for f in fs]
    recs = []

    def walk(ns, path):
        a = ns[0]
        if isinstance(a, dict):
            for k in a:
                walk([n.get(k) if isinstance(n, dict) else None for n in ns], path + [k])
        elif isinstance(a, list):
            for i in range(len(a)):
                walk([n[i] if isinstance(n, list) and i < len(n) else None for n in ns], path + [str(i)])
        elif isinstance(a, str) and HANGUL.search(a):
            recs.append((label + ' ' + '.'.join(path[:6]), rec5([n if isinstance(n, str) else '' for n in ns])))
    walk([{k: d.get(k) for k in keys if k in d} for d in D], [])
    return recs


def parse_srt(path):
    out = []
    for blk in re.split(r'\n\s*\n', open(path, encoding='utf-8-sig').read().replace('\r', '').strip()):
        m = re.search(r'(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)\s*\n?(.*)', blk, flags=re.S)
        if m:
            v = list(map(int, m.groups()[:8]))
            sec = lambda a: a[0] * 3600 + a[1] * 60 + a[2] + a[3] / 1000
            out.append((sec(v[:4]), sec(v[4:]), m.group(9).strip()))
        else:
            out.append((None, None, blk[:60]))
    return out


UNIT = {'천만': 1e7, '백만': 1e6, '천억': 1e11, '千万': 1e7, '千萬': 1e7, '百万': 1e6, '百萬': 1e6, '千億': 1e11, '千亿': 1e11, '만': 1e4, '억': 1e8, '조': 1e12, '万': 1e4, '萬': 1e4, '億': 1e8, '亿': 1e8, '兆': 1e12, '천': 1e3, '千': 1e3, '백': 100, '百': 100,
        'thousand': 1e3, 'million': 1e6, 'billion': 1e9, 'trillion': 1e12}
NUM = r'\d[\d,]*(?:\.\d+)?'
# '8조법' '1479 조약' '3. 만을' 은 숫자 단위가 아니다. 조는 화폐 앞에서만, 만·억은 띄어 쓰지 않은 것만 센다
KUNIT = r'(?:천만|백만|천억|千[万萬億亿]|百[万萬]|만(?![가-힣]*(?:수라|주))|억|조(?=\s?(?:원|달러|엔|유로|개))|万|萬|億|亿|兆|천(?!문|체|주|안|국|연|천)|千(?!禧|米|克|瓦|公)|백(?=\s*(?:여\s*)?(?:명|척|년))|百(?=\s*(?:人|名|隻|艘|年)))'
COMPOUND = re.compile(r'(?<![\d.,])(?:' + NUM + KUNIT + r'\s*)+(?:여\s*)?(?:(?<=[만万萬])\d[\d,]*(?![\d,.]|\s*(?:천|千|백|百))|(?<=\s)\d[\d,]*(?![\d,.年년월日月]|\s*(?:천|千|백|百)))?|(?<![\d.,])' + NUM + r'(?:\s+(?:thousand|million|billion|trillion)\b)?')


def numbers(s):
    """글 속의 수. '30만 5천' 과 '305,000' 과 '305 thousand' 를 같은 수로 본다."""
    out = set()
    for m in COMPOUND.finditer(s.replace('，', ',')):
        tot = 0
        for a, u in re.findall(r'(' + NUM + r')\s*(' + '|'.join(UNIT) + r')?', m.group(0)):
            try:
                tot += float(a.rstrip(',').replace(',', '')) * UNIT.get(u, 1)
            except ValueError:
                pass
        out.add(round(tot, 3))
    return out


BIGYEAR = re.compile(r'(?:억|조|億|亿|兆|billion|trillion)\s?(?:년|광년|年|光年|歲|岁|歳|years?|light)', re.I)


def text_rules(recs, zh, cosmic=False, skip=()):
    """{규칙: [(심각도, 설명)]}"""
    out = defaultdict(list)
    simp, trad = set(zh['simplified_only']), set(zh['traditional_only'])
    short = lambda s: s.replace('\n', ' ')[:46]
    paren = lambda s: re.sub(r'\([^)]*\)|（[^）]*）|『[^』]*』|「[^」]*」|《[^》]*》|“[^”]*”|"[^"]*"', '', s)
    for key, t in recs:
        ko = t.get('ko', '')
        if not ko or (len(ko) <= 6 and not t.get('en') and all(t.get(l) for l in LANGS[2:])):    # '기원전 ' 처럼 앞에 붙는 조각
            continue
        # 여러 줄이면 원문 인용 줄(번역문이 아닌 한문)은 언어 판정에서 뺀다
        ko_lines = set(x.strip() for x in ko.split('\n') if HAN.search(x) and not HANGUL.search(x))
        out['한국어 조사'] += [(v, '%s · "%s": %s' % (key, w, short(ko))) for v, w in particles(ko)]
        for l in LANGS[1:]:
            if l not in t:
                continue
            s = t[l]
            if not s:
                if len(ko) > 1:
                    out['빈칸'].append((RED, '%s · %s 없음 (한국어: %s)' % (key, LANG_KO[l], short(ko))))
                continue
            body = '\n'.join(x for x in s.split('\n') if x.strip() not in ko_lines)
            core = paren(body)
            for w in skip:                                       # 승인된 예외(인명)
                core = core.replace(w, '')
            if HANGUL.search(core):
                out['언어 섞임'].append((RED, '%s · %s에 한글: %s' % (key, LANG_KO[l], short(body))))
            elif l == 'en' and (HAN.search(core) or KANA.search(core)):
                out['언어 섞임'].append((YEL, '%s · 영어에 한자·가나: %s' % (key, short(body))))
            elif l in ('zh-TW', 'zh-CN') and KANA.search(core):
                out['언어 섞임'].append((RED, '%s · %s에 가나: %s' % (key, LANG_KO[l], short(body))))
            elif l == 'zh-TW' and set(core) & simp:
                out['언어 섞임'].append((YEL, '%s · 번체에 간체 글자 %s: %s' % (key, ''.join(sorted(set(core) & simp)), short(body))))
            elif l == 'zh-CN' and set(core) & trad:
                out['언어 섞임'].append((YEL, '%s · 간체에 번체 글자 %s: %s' % (key, ''.join(sorted(set(core) & trad)), short(body))))
            elif l == 'ja' and not KANA.search(core) and re.search('[這这們们嗎吗您]', core):
                out['언어 섞임'].append((YEL, '%s · 일본어 자리에 중국어: %s' % (key, short(body))))
            elif l != 'en' and len(core) > 16 and not HAN.search(core) and not KANA.search(core) and len(re.findall(r'[A-Za-z]{3,}', core)) >= 4:
                out['언어 섞임'].append((RED, '%s · %s 번역 없이 영어 그대로: %s' % (key, LANG_KO[l], short(body))))
        ab = {}
        full, t = t, {l: '\n'.join(x for x in (v or '').split('\n') if x.strip() not in ko_lines) for l, v in t.items()}      # 원문 인용 줄은 고치지 않는다
        for l in LANGS:
            x = t.get(l) or ''
            # 모든 편: 영문 축약(5M · 20k · 4.6B · 13.8 Gyr)은 쓰지 않는다
            m = re.search(r'(?<![\w.,\d])\d[\d,.]*(?:(?:K|k|M|B|bn|mn)\b(?!/)|\s?(?:[GMB]yr|Gya|Mya)\b)', x)
            if cosmic or BIGYEAR.search(x):                      # 우주·천문·지질 규모: 풀 숫자만
                m = m or re.search(NUM + r'(?:만(?!수라)|억|万|萬|億|亿|兆|조(?=\s?(?:원|달러|엔|년|개|km|K|도))|경(?=\s?(?:년|개|km|K|톤)))|\d\s?[×x]\s?10[⁰¹²³⁴-⁹]+|(?<!\d)10[⁴-⁹][⁰-⁹]*', x)
                m = m or (l == 'en' and re.search(r'(?i)\b(?:\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|half a)[\s-](?:million|billion|trillion)\b', x))
                m = m or (l in ('ja', 'zh-TW', 'zh-CN') and re.search(r'(?<![千百数數])[一二兩两三四五六七八九十][一二三四五六七八九十百千]*(?:多|餘|余)?[萬万億亿](?!里|歲|岁|国|國|物|一|能|神)', x))
            if m and not re.search(r'해저 2만 리|海底\s*(?:2|二|兩|两)[万萬]', t[l]):
                ab[l] = m.group(0)
        if ab:
            l = next(iter(ab))
            out['숫자 줄임'].append((YEL, '%s · %s: %s' % (key, ', '.join('%s "%s"' % (LANG_KO[k], v) for k, v in ab.items()), short(t[l]))))
        for l in LANGS:
            s = t.get(l) or ''
            m = re.search(r'(?<![\d,.])\d{5,}(?![\d,]*[年년])(?!\.\d)', s)
            if m and int(m.group(0)) % 10 == 0:
                out['천 단위 쉼표'].append((YEL, '%s · %s "%s"' % (key, LANG_KO[l], m.group(0))))
            m = re.search(r'\b(?:approx|govt|dept|yrs?|hrs?|mins?|sq\.? ?km|km2|km\^2)\b\.?', s) if l == 'en' else None
            if m:
                out['약어'].append((YEL, '%s · 영어 약어 "%s": %s' % (key, m.group(0), short(s))))
        # 언어끼리 큰 수가 서로 다른지(연도·인원). 말로 푼 작은 수는 비교하지 않는다
        t = full
        N = {l: numbers(t.get(l) or '') for l in LANGS if t.get(l)}
        big = {l: {x for x in v if x >= 1000 and x != 10000} for l, v in N.items()}
        for l in LANGS[1:]:
            if l not in N:
                continue
            a, b = big['ko'] - N[l], big[l] - N['ko']
            near = lambda x, Y: any(abs(x - y) <= max(x, y) * .002 for y in Y)
            a, b = {x for x in a if not near(x, N[l])}, {x for x in b if not near(x, N['ko'])}
            if a and b:
                f = lambda z: ', '.join('{:,.10g}'.format(x) for x in sorted(z)[:3])
                out['숫자 불일치'].append((YEL, '%s · 한국어 %s ↔ %s %s' % (key, f(a), LANG_KO[l], f(b))))
    return {k: v for k, v in out.items() if v}


@functools.lru_cache(None)
def particle_data():
    return json.load(open(os.path.join(TL_DIR, 'timeline_checks.json'), encoding='utf-8'))['particles']


def particles(s):
    """T08: 받침과 어긋난 조사 [(심각도, 낱말)]. '있는'처럼 어미와 모양이 같은 는·은·이·가 는 수와 단위 뒤에서만 본다"""
    C, out = particle_data(), []
    wrong = lambda z, p: {'를': z > 0, '와': z > 0, '는': z > 0, '가': z > 0, '을': z == 0, '과': z == 0, '은': z == 0, '이': z == 0, '로': z not in (0, 8), '으로': z in (0, 8)}[p]
    jong = lambda w: (ord(w[-1]) - 0xAC00) % 28
    for m in re.finditer(r'(\d[\d,]*\s*(?:여\s*)?)(%s)(으로|[를와는가을과은이로])(?![가-힣])' % C['units'], s):
        if wrong(jong(m.group(2)), m.group(3)):
            out.append((RED, m.group(0)))
    for m in re.finditer(r'(?<![가-힣\d])([가-힣]+?)(으로|[를와을과로])(?![가-힣])', s):
        if wrong(jong(m.group(1)), m.group(2)) and not re.fullmatch(C['skip'], m.group(0)):
            out.append((YEL, m.group(0)))
    return out


def time_rules(name, cues, dur):
    bad = []
    for i, (n, s, e) in enumerate(cues):
        if s is None:
            bad.append((RED, '%s %s: 타임코드를 읽을 수 없음' % (name, n))); continue
        if e is not None and e <= s:
            bad.append((RED, '%s %s: 끝(%.2f)이 시작(%.2f)보다 빠름' % (name, n, e, s)))
        if i and cues[i - 1][1] is not None:
            p = cues[i - 1]
            if s <= p[1]:
                bad.append((RED, '%s %s: 시작 %.2f초가 앞 자막 시작 %.2f초보다 늦지 않음' % (name, n, s, p[1])))
            elif p[2] is not None and p[2] - s > .02:
                bad.append((RED, '%s %s: 앞 자막과 %.2f초 겹침 (%.2f < %.2f)' % (name, n, p[2] - s, s, p[2])))
        if dur and s > dur + .05:
            bad.append((RED, '%s %s: 작품 길이 %.1f초를 넘어 시작(%.1f)' % (name, n, dur, s)))
    return bad


def check_subs(R, root, pages, store):
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    film = {'roman-empire-map': 'roman', 'bible-map': 'bible', 'crusades-map': 'crusades', 'history-map': 'korea', 'money-power-map': 'moneypower', 'world-civ-map': 'worldciv', 'ww1-map': 'ww1', 'ww2-map': 'ww2'}
    total = 0
    for pg in pages:
        if pg['kind'] == 'main':
            continue
        tag, slug = '%s (%s)' % (pg['name'], pg['path']), os.path.basename(pg['path'])[:-5]
        data = store.get(pg['path'], {}).get('data') or {}
        recs = [(k, t) for k, t in data.get('rec', [])]
        recs += records_static(root, pg)
        extra = []
        if slug in film:
            extra = film_records(root, film[slug])
        if slug == 'exploration-map':
            extra = parallel_records(root, ['discovery-timeline-v2%s.json' % x for x in ('', '.en', '.ja', '.zh-tw', '.zh-cn')], ('hook', 'scenes', 'end'), '3D 자막')
        ft = '%s 영상판 (%s-3d.html)' % (pg['name'], {'exploration-map': 'discovery', 'roman-empire-map': 'roman-empire'}.get(slug, film.get(slug, '')))
        # SRT
        cues, sdir = [], os.path.join(root, os.path.dirname(pg['path']), slug[:-3] if slug.endswith('-3d') else slug)
        srt = {l: os.path.join(sdir, l + '.srt') for l in LANGS}
        have = {l: parse_srt(f) for l, f in srt.items() if os.path.exists(f)}
        tb = []
        if have:
            for l in LANGS:
                if l not in have:
                    tb.append((RED, 'SRT %s 파일 없음' % LANG_KO[l]))
            recs += parallel_records(root, [os.path.relpath(os.path.join(sdir, 'i18n-%s.json' % l), root) for l in LANGS], ('title', 'subtitle', 'hook', 'clock', 'subs', 'scenes', 'end'), '장면 글')
            n = {l: len(v) for l, v in have.items()}
            if len(set(n.values())) > 1:
                for l, v in have.items():                        # 줄을 나누는 자리가 언어마다 달라 한 줄씩 짝지을 수 없다
                    recs += [('SRT %s %d번' % (LANG_KO[l], i + 1), {'ko': 'SRT', l: x[2]}) for i, x in enumerate(v) if l != 'ko']
                last = {l: max(x[1] or 0 for x in v) for l, v in have.items()}
                if max(last.values()) - min(last.values()) > 6:
                    tb.append((YEL, 'SRT 마지막 자막이 끝나는 시각이 언어마다 다름: ' + ', '.join('%s %.0f초' % (LANG_KO[l], x) for l, x in last.items())))
            else:
                for i in range(next(iter(n.values()))):
                    recs.append(('SRT %d번' % (i + 1), {l: have[l][i][2] for l in have}))
            for l, v in have.items():
                for i, (a, b, x) in enumerate(v):
                    if not x:
                        tb.append((RED, 'SRT %s %d번: 글이 비어 있음' % (LANG_KO[l], i + 1)))
                tb += time_rules('SRT ' + LANG_KO[l], [('%d번' % (i + 1), a, b) for i, (a, b, _) in enumerate(v)], None)
        ncue = sum(len(v) for v in have.values())
        for c in data.get('cues', []):
            tb += time_rules(c['n'], [tuple(x) for x in c['c']], c['d'])
            ncue += len(c['c'])
        shot = store.get(pg['path'], {}).get('mobile', {}).get('shot')
        for who, rr in ((tag, recs), (ft, extra)):
            if who == ft and not rr:
                continue
            uniq, seen = [], set()                               # 같은 글이 본문·단어장에 겹치면 한 번만
            for k, t in rr:
                h = json.dumps(t, ensure_ascii=False, sort_keys=True)
                if h not in seen:
                    seen.add(h); uniq.append((k, t))
            total += len(uniq)
            res = text_rules(uniq, zh, slug in COSMIC, [e[2] for e in EXEMPT if e[0] != 'E02' and e[1] == slug])
            for rule, v in res.items():
                v = list(dict.fromkeys(v))
                R.add('자막', min((s for s, _ in v), key=RANK.get), who, '%s %d건' % (rule, len(v)), {
                    '숫자 줄임': '우주·천문·지질 규모는 풀 숫자(13,800,000,000)로, 그 밖은 자연스러운 표기로 쓰되 K·M·B 축약은 쓰지 않습니다.', '숫자 불일치': '1,000 이상인 수를 한국어와 비교했습니다.'}.get(rule, ''),
                    [m for _, m in sorted(v, key=lambda z: RANK[z[0]])], shot=shot if who == tag else None)
            if not uniq:
                R.add('자막', YEL, who, '5개국어 글을 찾지 못함', '글 저장 형식이 바뀌었을 수 있습니다. scripts/usan_qa.py 의 records_static 을 확인하세요.', shot=shot)
            elif not res:
                R.add('자막', GRN, who, '5개국어 %d묶음 빈칸·섞임·숫자 이상 0' % len(uniq), '', shot=shot if who == tag else None)
        if tb:
            R.add('자막', min((s for s, _ in tb), key=RANK.get), tag, '타임코드 문제 %d건' % len(tb), '', [m for _, m in tb], shot=shot)
        elif ncue:
            R.add('자막', GRN, tag, '타임코드 %d개 겹침 0' % ncue, '', shot=shot)
    return dict(records=total)


# ────────────────────────────── 음성 ──────────────────────────────
def measure(f):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-nostats', '-i', f, '-af',
                        'silencedetect=noise=%ddB:d=%s,ebur128=peak=true' % (SILENCE_DB, SILENCE_SEC), '-f', 'null', '-'],
                       capture_output=True, text=True, errors='replace').stderr
    num = lambda x: float('-inf') if x == '-inf' else float(x)
    I, T = re.findall(r'\bI:\s+(-?[\d.]+|-inf|nan) LUFS', p), re.findall(r'\bPeak:\s+(-?[\d.]+|-inf) dBFS', p)
    D = re.search(r'Duration: (\d+):(\d+):([\d.]+)', p)
    tm = re.findall(r'\btime=(\d+):(\d+):([\d.]+)', p)
    sec = lambda a: int(a[0]) * 3600 + int(a[1]) * 60 + float(a[2])
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', p)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', p)]
    dur = sec(D.groups()) if D else 0
    return dict(dur=dur, dec=sec(tm[-1]) if tm else dur, I=num(I[-1]) if I and I[-1] != 'nan' else None, TP=num(T[-1]) if T else None,
                sil=[(max(0, a), en[i] if i < len(en) else dur) for i, a in enumerate(st)], err=len(re.findall(r'Error|Invalid data|Header missing', p)))


# A03 지도 해설 자막 ↔ 실제 목소리.
#   episodes/<편>/episode.json 의 audio.cues.ko[장면] = [[시작, 끝, 한, 영, 일, 번, 간], …]  녹음이 말한 문장과 그 시각
#   audio.cues.md5[장면] = 그 표를 만든 MP3 의 md5 앞 8자. 녹음만 바꾸고 표를 그대로 두면 여기서 걸린다
SYNC_YEL, SYNC_RED = 0.5, 1.0                                    # 초
SYNC_LV = (-40, -34, -30, -26, -22, -18)                         # 배경음이 깔린 녹음도 있어 여러 기준으로 쉼을 찾는다


def speech_starts(f):
    """기준(dB)마다 [말이 다시 시작한 시각들]"""
    out = []
    for n in SYNC_LV:
        p = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-nostats', '-i', f, '-af', 'highpass=f=150,silencedetect=noise=%ddB:d=0.08' % n, '-f', 'null', '-'],
                           capture_output=True, text=True, errors='replace').stderr
        out.append([float(x) for x in re.findall(r'silence_end: ([\d.]+)', p)])
    return out


def ko_len(t):
    """소리 내어 읽을 때의 글자 수(숫자는 한국어로 읽은 길이)"""
    n = 0
    for m in re.findall(r'[가-힣]|\d[\d,]*', re.sub(r'<[^>]+>', '', t)):
        if not m[0].isdigit():
            n += 1; continue
        v, k = int(m.replace(',', '') or 0), 0
        while v:
            g = str(v % 10000)
            k += sum(1 if i == 0 else 1 + (c != '1') for i, c in enumerate(reversed(g)) if c != '0')
            v //= 10000
            k += bool(v)
        n += max(1, k)
    return n


def cue_drift(rows, ons, dur):
    """[(문장 번호 또는 0=장면 전체, 밀린 초, 설명)], 잴 수 있었는지. 밀린 초가 +면 자막이 목소리보다 늦다"""
    bad = []
    if rows[-1][1] > dur + .3 or any(b[0] < a[0] for a, b in zip(rows, rows[1:])):
        bad.append((0, max(.5, rows[-1][1] - dur), '시각표가 녹음 길이 %.1f초를 넘거나 순서가 뒤바뀜' % dur))
    S = [(k + 1, r[0]) for k, (a, r) in enumerate(zip(rows, rows[1:]), 1) if r[0] - a[1] >= .12 or re.search(r'[.?!…]$', a[2])]
    if len(S) < 2:
        return bad, False
    D = [k / 20 for k in range(-80, 81)]
    hit = lambda O, t: max((math.exp(-((o - t) / .12) ** 2) for o in O if abs(o - t) < .5), default=0)
    T = dict.fromkeys(D, 0.)
    for O in ons:
        if len(O) >= 3:
            raw = {d: sum(hit(O, s + d) for _, s in S) / len(S) for d in D}
            m = sum(raw.values()) / len(D)
            for d in D:
                T[d] += raw[d] - m
    b = max(D, key=lambda d: T[d])
    if T[b] < .6:                                                 # 배경음 때문에 쉼이 안 들리는 녹음
        return bad, False
    if abs(b) >= SYNC_YEL and T[b] - T[0.0] >= .4:
        return bad + [(0, -b, '장면 전체')], True
    if T[b] >= 3:                                                 # 쉼이 또렷한 녹음은 문장마다 잰다
        for k, s in S:
            near = sorted(min((o - s for o in O), key=abs) for O in ons if len(O) >= 3)
            x = near[len(near) // 2]
            if abs(x) >= SYNC_YEL and min(map(abs, near)) >= SYNC_YEL:
                bad.append((k, -x, '“%s”' % rows[k - 1][2][:18]))
    return bad, True


def film_voice_static(R, root):
    """A05: 3D 영상의 대본(<작품>-timeline-v2*.json)에 적힌 문장 시각(say)이 녹음과 맞는지. voice 는 그 시각을 잰 MP3 와 md5 앞 8자"""
    bad, n, base, ons = [], 0, {}, {}
    for f in sorted(glob.glob(os.path.join(root, '*-timeline-v2*.json')), key=lambda f: (os.path.basename(f).count('.'), f)):   # 한국어(.json)가 먼저
        nm = os.path.basename(f)
        D = json.load(open(f, encoding='utf-8'))
        v = D.get('voice') or {}
        mp3 = os.path.join(root, v.get('file') or '-')
        if not os.path.isfile(mp3):
            bad.append('%s: 시각을 잰 녹음(voice)이 없음' % nm)
            continue
        if hashlib.md5(open(mp3, 'rb').read()).hexdigest()[:8] != v.get('md5'):
            bad.append('%s: 녹음(%s)이 바뀌었는데 시각표는 옛 녹음의 것' % (nm, v['file']))
            continue
        t, rows, miss = (D.get('hook') or {}).get('dur', 0), [], 0
        for i, s in enumerate(D['scenes'], 1):
            for j, b in enumerate(s['beats'], 1):
                say, cap = b.get('say') or [], b.get('captions') or []
                if len(say) != len(cap) or any(y <= x for x, y in say) or (say and not 0 <= say[0][0] - b.get('at', -9) <= 1) or (say and say[-1][1] > s['dur']):
                    bad.append('%s: %d장 %d번째 사건의 시각(say·at)이 없거나 자막 %d개와 맞지 않음' % (nm, i, j, len(cap)))
                    miss += 1
                    continue
                rows += [(t + x, t + y, '%d장 %d번째 사건 %s' % (i, j, c if isinstance(c, str) else '')) for (x, y), c in zip(say, cap)]
            t += s['dur']
        if miss or len(rows) < 2:
            continue
        n += len(rows)
        key = (os.path.basename(f).split('-timeline')[0], v['file'])
        if key in base:                                           # 같은 녹음을 쓰는 언어는 첫 파일과 시각이 같으면 된다
            if [r[:2] for r in rows] != base[key]:
                bad.append('%s: 같은 녹음(%s)을 쓰는 다른 언어와 시각이 다름' % (nm, v['file']))
            continue
        base[key] = [r[:2] for r in rows]
        B, sure = cue_drift(rows, speech_starts(mp3), measure(mp3)['dur'])
        bad += ['%s: %s 자막이 목소리보다 %.1f초 %s · %s' % (nm, rows[k - 1][2].split(' 사건')[0] + ' 사건' if k else '영상', abs(x), '늦음' if x > 0 else '빠름', why) for k, x, why in B]
        if not sure:
            bad.append('%s: 녹음에서 쉬는 곳을 찾지 못해 시각을 재지 못함' % nm)
    if os.path.exists(os.path.join(root, 'discovery-3d.html')) and '.say[' not in open(os.path.join(root, 'discovery-3d.html'), encoding='utf-8').read():
        bad.append('discovery-3d.html: 자막이 대본의 문장 시각(say)을 쓰지 않음')
    if n or bad:
        R.add('규격', RED if bad else GRN, '사이트 전체', 'A05 3D 영상의 자막 시각이 녹음과 다름 %d곳' % len(bad) if bad else 'A05 3D 영상의 자막 %d개가 녹음이 말하는 시각에 뜸' % n, '', bad)


def check_sync_voice(R, root, pages):
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    for pg in pages:
        if pg['kind'] != 'map':
            continue
        m = re.search(r'data-episode="([^"?]+)', open(os.path.join(root, pg['path']), encoding='utf-8').read())
        if not m or not os.path.exists(os.path.join(root, m.group(1))):
            continue
        ep = json.load(open(os.path.join(root, m.group(1)), encoding='utf-8'))
        au, tag = ep.get('audio') or {}, '%s (%s)' % (pg['name'], pg['path'])
        tpl = (au.get('narration') or {}).get('*')
        if not isinstance(tpl, str):
            continue
        cues, md5 = (au.get('cues') or {}).get('ko') or [], (au.get('cues') or {}).get('md5') or []
        bad, guess, dim, ok, recs = [], [], [], 0, []
        def one(i):
            f = os.path.normpath(os.path.join(root, os.path.dirname(m.group(1)), tpl.replace('{nn}', '%02d' % (i + 1)).replace('{n}', str(i + 1))))
            if not os.path.exists(f) or not os.path.getsize(f):
                return None
            rows = cues[i] if i < len(cues) else None
            return f, measure(f)['dur'], rows, speech_starts(f) if rows else None
        with ThreadPoolExecutor(max(2, os.cpu_count() or 2)) as ex:
            got = list(ex.map(one, range(len(ep['scenes']))))
        for i, g in enumerate(got):
            if not g:
                continue
            f, dur, rows, ons = g
            if rows:
                recs += [('%d장면 %d번째 해설 자막' % (i + 1, k + 1), dict(zip(LANGS, r[2:]))) for k, r in enumerate(rows)]
                if i >= len(md5) or md5[i] != hashlib.md5(open(f, 'rb').read()).hexdigest()[:8]:
                    bad.append((RED, '%d장면: 녹음(%s)이 바뀌었는데 시각표는 옛 녹음의 것' % (i + 1, os.path.basename(f))))
                B, sure = cue_drift(rows, ons, dur)
                bad += [(RED if abs(x) >= SYNC_RED else YEL, '%d장면%s: 자막이 목소리보다 %.1f초 %s · %s' % (i + 1, ' %d번째 문장' % k if k else '', abs(x), '늦음' if x > 0 else '빠름', why)) for k, x, why in B]
                ok += not B
                if not sure:
                    dim.append(str(i + 1))
                continue
            # 시각표가 없으면 화면은 문장 수로 시간을 똑같이 나눈다. 글자 수로 어림한 말의 위치와 견준다
            s = ep['scenes'][i]
            cut = lambda t: [x for x in re.findall(r'[^.!?。]+[.!?。]?', re.sub(r'(\d)\.(?=\d)', r'\1', re.sub(r'<[^>]+>', '', t or ''))) if x.strip()]
            L = [ko_len(x) for t in [s.get('lede')] + list(s.get('points') or []) + [s.get('exam')] for x in cut(t)]
            tot, acc, x = sum(L) or 1, 0, 0
            for k, n in enumerate(L):
                x = max(x, abs(k / len(L) - acc / tot) * dur); acc += n
            if x >= SYNC_YEL:
                guess.append((RED if x >= SYNC_RED else YEL, '%d장면: 최대 약 %.1f초(글자 수로 어림)%s' % (i + 1, x, ' · 녹음이 화면 글과 다른 대본으로 보임(초당 %.1f자)' % (tot / dur) if not 4 <= tot / dur <= 8 else '')))
        W = text_rules(recs, zh)
        bad += [(sev, '%s: %s' % (rule, msg)) for rule, L in W.items() for sev, msg in L]
        note = '배경음 때문에 쉼이 들리지 않아 목소리와 견주지 못한 장면: %s' % ', '.join(dim) if dim else ''
        if guess:
            R.add('음성', min((a for a, _ in guess), key=RANK.get), tag, 'A03 시각표가 없어 자막이 녹음과 따로 넘어감 %d장면' % len(guess), '문장 수로 시간을 똑같이 나눈다. episode.json 의 audio.cues 에 녹음이 말한 문장과 시각을 넣으면 맞는다.', [t for _, t in guess])
        if bad:
            R.add('음성', min((a for a, _ in bad), key=RANK.get), tag, 'A03 자막과 목소리가 어긋남 %d건' % len(bad), note, [t for _, t in bad])
        elif ok:
            R.add('음성', GRN, tag, 'A03 자막과 목소리 어긋남 0 (%d장면, 문장 %d개)' % (ok, len(recs)), note)


def is_slot(rel, root):
    """완성본을 기다리는 0바이트 자리표시(설계상). 언어 폴더 전체가 비었거나, 파일 이름이 언어인 칸.
    같은 언어 폴더에 완성본이 섞여 있으면 빠뜨린 파일이므로 자리표시가 아니다."""
    L = r'(?i:ko|en|ja|zh-tw|zh-cn)'
    if re.search(r'^audio/narration/|/' + L + r'\.mp3$', rel):
        return True
    return bool(re.search('/' + L + r'/[^/]+\.mp3$', rel)) and not any(os.path.getsize(f) for f in glob.glob(os.path.join(root, os.path.dirname(rel), '*.mp3')))


def check_audio(R, root, pages, store, base, scope, only):
    if not shutil.which('ffmpeg'):
        R.add('음성', RED, '사이트 전체', 'ffmpeg 가 없어 음성을 검사하지 못함'); return {}
    fs = sorted(os.path.relpath(f, root) for f in glob.glob(os.path.join(root, '**', '*.mp3'), recursive=True) if '/_backup/' not in f)
    kinds = {p['kind'] for p in pages}
    owner = {}                                                   # 파일 → 편
    for pg in pages:
        for a in ((store.get(pg['path'], {}).get('data') or {}).get('audio') or []):
            if a['u']:
                owner[urllib.parse.unquote(urllib.parse.urlparse(a['u']).path.lstrip('/'))] = (pg, a)
    group = lambda f: '%s (%s)' % (owner[f][0]['name'], owner[f][0]['path']) if f in owner else os.path.dirname(f) + '/'
    if scope != 'all' or only:
        fs = [f for f in fs if f in owner or ('museum' in kinds or 'special' in kinds) and f.startswith(('museum/', 'specials/'))]
    zero = [f for f in fs if os.path.getsize(os.path.join(root, f)) == 0]
    slots = [f for f in zero if is_slot(f, root)]
    if set(zero) - set(slots):
        R.add('음성', RED, '사이트 전체', '0바이트 MP3 %d개' % (len(zero) - len(slots)), '재생해도 소리가 나지 않습니다.', sorted(set(zero) - set(slots)))
    if slots:
        by = Counter(re.sub(r'(?i)/(?:ko|en|ja|zh-tw|zh-cn)(?:/[^/]+|\.mp3)$', '', f) if '/narration/' not in f else 'audio/narration' for f in slots)
        R.add('음성', YEL, '사이트 전체', '음성 준비 중 자리표시 %d개' % len(slots), '고장이 아니라 완성 MP3를 기다리는 빈 파일입니다. 화면에는 "준비 중"으로 나옵니다.', ['%s: %d개' % x for x in sorted(by.items())])
    gone = [f for f in owner if not os.path.exists(os.path.join(root, f))]
    if gone:
        R.add('음성', RED, '사이트 전체', '장면이 부르는 MP3 %d개가 없음' % len(gone), '', sorted(gone))
    real = [f for f in fs if f not in zero]
    with ThreadPoolExecutor(max(2, os.cpu_count() or 2)) as ex:
        M = dict(zip(real, ex.map(lambda f: measure(os.path.join(root, f)), real)))
    G = defaultdict(list)
    for f in real:
        G[group(f)].append(f)
    for g, L in sorted(G.items()):
        bad = []
        for f in L:
            m, n = M[f], os.path.basename(f)
            if m['dur'] <= 0 or m['I'] is None:
                bad.append((RED, '%s: 소리 파일로 읽히지 않음' % n)); continue
            if m['I'] < -60 or sum(b - a for a, b in m['sil']) > m['dur'] * .9:
                bad.append((RED, '%s: 전체가 무음' % n)); continue
            if abs(m['I'] - LUFS) > LUFS_TOL:
                bad.append((YEL, '%s: %.1f LUFS (기준 %.0f ±%.0f)' % (n, m['I'], LUFS, LUFS_TOL)))
            if m['TP'] is not None and m['TP'] > TP_MAX + TP_TOL:
                bad.append((RED if m['TP'] > 0 else YEL, '%s: 최대 피크 %.1f dBTP (기준 %.1f 이하)' % (n, m['TP'], TP_MAX)))
            for a, b in m['sil']:
                where = '앞' if a < .3 else '끝' if b > m['dur'] - .3 else '중간'
                if where == '끝' and b - a < 3:                   # 마무리 여운
                    continue
                bad.append((YEL, '%s: %s 무음 %.1f초 (%.1f초부터)' % (n, where, b - a, a)))
            if abs(m['dec'] - m['dur']) > 1:
                bad.append((RED, '%s: 표시 길이 %.1f초인데 실제 소리는 %.1f초' % (n, m['dur'], m['dec'])))
        # 장면 길이: 인용 자막 시각이 MP3 안에 있는지 + 글자 수 대비 낭독 길이
        own = [(f, owner[f][1]) for f in L if f in owner and M[f]['dur'] > 0]
        for f, a in own:
            if a['q'] and a['q'][1] > M[f]['dur'] + .1:
                bad.append((RED, '%s: 인용 자막이 %.1f초에 끝나는데 MP3는 %.1f초' % (os.path.basename(f), a['q'][1], M[f]['dur'])))
        rate = sorted(M[f]['dur'] / a['chars'] for f, a in own if a['chars'] > 40)
        if len(rate) >= 5:
            mid = rate[len(rate) // 2]
            for f, a in own:
                if a['chars'] > 40 and abs(M[f]['dur'] / a['chars'] / mid - 1) > RATE_TOL:
                    bad.append((YEL, '%s: 장면 글 %d자에 %.1f초, 같은 편 평균 속도라면 약 %.0f초' % (os.path.basename(f), a['chars'], M[f]['dur'], a['chars'] * mid)))
        I = [M[f]['I'] for f in L if M[f]['I'] is not None]
        P = [M[f]['TP'] for f in L if M[f]['TP'] is not None]
        info = '%d개 · 평균 %.1f LUFS · 최대 피크 %.1f dBTP · 합계 %d분 %d초' % (len(L), sum(I) / max(1, len(I)), max(P or [0]), *divmod(int(sum(M[f]['dur'] for f in L)), 60))
        if bad:
            R.add('음성', min((s for s, _ in bad), key=RANK.get), g, '음성 확인 필요 %d건' % len(bad), info, [x for _, x in sorted(bad, key=lambda z: RANK[z[0]])])
        else:
            R.add('음성', GRN, g, 'MP3 %d개 정상' % len(L), info)
    # A02 낭독 제작 규격. 기준과 재는 코드는 scripts/build_narration.py 한 곳에 있다
    nar = [m for m in (re.fullmatch(r'specials/([\w-]+)/audio/([\w-]+)/narration\.mp3', f.replace(os.sep, '/')) for f in real) if m]
    if nar:
        sys.dont_write_bytecode = True
        import build_narration
        low = {l.lower(): l for l in LANGS}
        for m in nar:
            bad = build_narration.audit(root, m.group(1), low.get(m.group(2), m.group(2)))
            R.add('음성', RED if bad else GRN, m.group(0), 'A02 낭독 규격 위반 %d건' % len(bad) if bad else 'A02 낭독 규격 통과', '', bad)
    check_sync_voice(R, root, pages)
    # 통합본 영상 길이와 낭독 MP3
    if scope != 'works' and not only:
        for f in sorted(glob.glob(os.path.join(root, '*-3d.html'))):
            s = open(f, encoding='utf-8').read()
            m = re.search(r'__U3D_PAGE\s*=\s*\{[^}]*"audio"\s*:\s*"([^"]+\.mp3)"', s)
            if not m or m.group(1) not in M:
                continue
            d = [float(x) for x in re.findall(r'"hook":\{"dur":([\d.]+)|\{"id":"[\w-]+","dur":([\d.]+)|"end":\{"dur":([\d.]+)', s) for x in x if x]
            n = os.path.basename(f)
            if d:
                ok = abs(sum(d) - M[m.group(1)]['dur']) <= FILM_TOL
                R.add('음성', GRN if ok else YEL, n, '영상 %.1f초 · 낭독 %.1f초%s' % (sum(d), M[m.group(1)]['dur'], '' if ok else ' 길이가 다름'), m.group(1))
    return dict(files=len(fs), measured=len(real), placeholders=len(slots), zero=len(zero) - len(slots),
                loudness={f: dict(lufs=m['I'], tp=m['TP'], sec=round(m['dur'], 2)) for f, m in M.items() if m['I'] not in (None, float('-inf'))})


# ────────────────────────────── 연표·지도 자료 (T03~T09) ──────────────────────────────
# 지도 편(episodes/<편>/episode.json)과 짝인 3D 영상 지도(*-timeline*.json)의 원본 자료를 브라우저 없이 본다.
# 기준값·낱말·확정된 사실은 scripts/qa_rules/timeline_checks.json 에만 있다. 새로 확정된 오류는 그 파일의 checks 에 한 줄만 더한다.
TL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa_rules')
TL_NEED = {'fact_year': ('re', 'year'), 'place': ('re', 'll', 'km'), 'future': ('re', 'before'), 'text': ('re', 'lang'), 'number': ('re', 'unit', 'value')}
TL_RULE = {'fact_year': 'T06', 'place': 'T07', 'future': 'T03', 'text': 'T04', 'number': 'T05'}
TL_NAME = {'T03': '뒤의 해를 미리 적음', 'T04': '5개국어·숫자 표기', 'T05': '자막과 녹음이 다름', 'T06': '연도 확인 필요', 'T07': '좌표 확인 필요', 'T08': '한국어 조사가 받침과 어긋남', 'T09': '편마다 다른 자리·함락과 멸망'}
BC = r'(?:기원전|紀元前|公元前|西元前|(?<![一-鿿])前(?=\s?\d)|B\.?C\.?E?\b)'
AD = r'(?:기원후|서기|公元[后後]?(?!前)|西元後?(?!前)|西暦|紀元後?(?!前)|A\.?D\.?(?![A-Za-z])|C\.?E\.?\b)'
ERA_YEAR = re.compile(r'(?:(?P<p>%s|%s)\s*(?:c\.\s*|약\s*|約\s*|约\s*)?)?(?<![\d,.$₩€£])(?P<n>\d{1,4})(?!\d|,\d|\.\d)(?P<c>\s*(?:세기|世紀|世纪|C\b|(?:st|nd|rd|th)(?:[ -][Cc]entur(?:y|ies))?))?(?P<y>\s*[년年])?(?:\s*(?P<s>%s|%s))?' % (BC, AD, BC, AD))
MONTH = r'(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b\.?'
TO = re.compile(r'^\s*(?:무렵|경|頃|前後)?\s*[~〜～–—-]\s*(?:c\.\s*|약\s*)?$')
ALSO = re.compile(r'^\s*[·,・、→]\s*$')
AFTER_DUR = r'(?!\s*(?:동안|간(?![가-힣])|만에|뒤|후|전(?![쟁투])|넘|이상|가까|을 |의 (?:세월|역사)|여 ?년|짜리|이나))'
SAID_YEAR = re.compile(r'(?:(?P<p>%s|%s)\s*)?(?<![\d,.$₩€£])(?P<n>\d{1,4})년%s|(?P<p2>%s)\s*(?P<n2>\d{1,4})(?![\d,]|\s*세기)|(?<![\d,.$₩€£])(?<![A-Za-z] )(?P<n3>1\d{3}|20[0-3]\d)(?=\s*(?:[~–—)·:]|$)|\s+[가-힣A-Z‘“])(?!\s*(?:명|척|대|문|km|m|톤|개|여|만|억|원|달러))' % (BC, AD, AFTER_DUR, BC))
ysay = lambda y: '기원전 %d년' % -y if y < 0 else '%d년' % y


def undate(s):
    """월·일을 지운다: '1095.11.18~28' → '1095', '27 November 1095' → '1095'"""
    s = re.sub(r'<[^>]+>', '', s or '')
    s = re.sub(r'\d{1,2}\s*[~〜–—-]\s*(?=\d{1,2}\s*[월月日일])', '', s)
    s = re.sub(r'(?:음력\s*)?\d{1,2}\s*[월月](?:\s*\d{1,2}\s*[일日])?|\d{1,2}\s*[일日]', '', s)
    s = re.sub(r'\b\d{1,2}(?:\s*[–-]\s*\d{1,2})?\s+(?=' + MONTH + ')', '', s)
    s = re.sub(MONTH + r'\s*\d{1,2}(?!\d)(?:\s*[~–-]\s*(?:' + MONTH + r'\s*)?\d{1,2}(?!\d))?,?|' + MONTH + r'(?:\s*[~–-]\s*' + MONTH + ')?', '', s)
    return re.sub(r'(?<!\d)(\d{3,4})(?:\.\d{1,2}){1,2}(?!\d)(?:\s*[~〜–—-]\s*\d{1,2}(?:\.\d{1,2})?(?![\d년年.]))?', r'\1', s)


def year_spans(s):
    """연도 칸의 글 → [(시작, 끝, 원문, 문제)]. 기원전은 음수, 문제는 ''·'ad'(뒤쪽 서기 표기 누락)·'inv'(시작 > 종료)"""
    s = re.sub(r'[(（](?![^)）]*\d{3})[^)）]*[)）]', '', undate(s))      # '(장수왕 15년)' 같은 재위 햇수
    T, out, i, prev, at, pv = [], [], 0, None, 0, 0
    for m in ERA_YEAR.finditer(s):
        e = m['p'] or m['s']
        T.append(dict(a=m.start(), b=m.end(), era=('BC' if re.match(BC, e + '1' if e == '前' else e) else 'AD') if e else None, n=int(m['n']), c=bool(m['c']), w=len(m['n']), sure=bool(e or m['c'] or m['y'] or len(m['n']) >= 3)))
    val = lambda t, e: ((-t['n'] * 100, -(t['n'] - 1) * 100 - 1) if e == 'BC' else ((t['n'] - 1) * 100 + 1, t['n'] * 100)) if t['c'] else (-t['n'] if e == 'BC' else t['n'],) * 2
    while i < len(T):
        a = T[i]
        b = T[i + 1] if i + 1 < len(T) and TO.match(s[a['b']:T[i + 1]['a']]) else None
        if not a['sure'] and not (b and b['sure']):
            i += 1; continue
        why = ''
        if not b:
            e = a['era'] or ('BC' if prev == 'BC' and ALSO.match(s[at:a['a']]) and a['n'] < pv else None)      # 'BC 264 · 241'
            x, y = val(a, e)
            out.append((x, y, s[a['a']:a['b']].strip(), '')); prev, at, pv = e, a['b'], a['n']; i += 1; continue
        if b['c'] and not a['c'] and a['n'] <= 30:                # '11~14세기'
            a['c'] = True
        if not b['era'] and a['era'] != 'BC' and not b['c'] and a['w'] >= 3 and b['w'] < a['w']:      # '1592–98'
            b['n'] = int(str(a['n'])[:a['w'] - b['w']] + str(b['n']).zfill(b['w']))
        ea, eb = a['era'], b['era']
        if ea == 'BC' and not eb:
            eb = 'BC' if val(b, 'BC')[1] >= val(a, 'BC')[0] else 'AD'
            why = 'ad' if eb == 'AD' else ''
        elif eb == 'BC' and not ea:
            ea = 'BC'
        x, y = val(a, ea)[0], val(b, eb)[1]
        out.append((x, y, s[a['a']:b['b']].strip(), why or ('inv' if x > y else ''))); prev, at, pv = eb, b['b'], b['n']; i += 2
    return out


def said_years(s):
    """본문에서 말한 연도 → [(연도, 기원전·서기를 적었나, 원문)]. '49년 뒤' '약 200년' 같은 길이와 '(Lybyer 1915)' 같은 책 연도는 뺀다"""
    s, out = undate(s), []
    for m in SAID_YEAR.finditer(s):
        e, n = m['p'] or m['p2'], int(m['n'] or m['n2'] or m['n3'])
        if re.search(r'(?:약|지난|무려|거의|총|모두)\s*$|재위 [^,·]*$', s[:m.start()]) or not e and n < 100:
            continue
        out.append((-n if e and re.match(BC, e + ('1' if e == '前' else '')) else n, bool(e), m.group(0).strip(), m.end()))
    return [(y, e, r, bool(re.match(r'[^.。]{0,14}이전', s[z:]))) for y, e, r, z in out]


HNUM = {c: i for i, c in enumerate('영일이삼사오육칠팔구')}
NATIVE = {'한': 1, '두': 2, '세': 3, '네': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10, '스무': 20, '스물': 20, '서른': 30, '마흔': 40, '쉰': 50}


def read_korean(s):
    """받아쓰기의 한글 수를 숫자로: '천사백구십이 년' → '1492 년', '열세 척' → '13 척'"""
    def sino(m):
        big = tot = cur = 0
        for c in m.group(1):
            if c in HNUM:
                cur = HNUM[c]
            elif c in '십백천':
                tot += (cur or 1) * {'십': 10, '백': 100, '천': 1000}[c]; cur = 0
            else:
                big += (tot + cur or 1) * {'만': 10 ** 4, '억': 10 ** 8}[c]; tot = cur = 0
        return str(big + tot + cur)
    unit = r'(?=\s*(?:년|월|일(?![가-힣])|일(?=에|이|부터|까지|의|은|,)|명|척|문|대(?![가-힣])))'
    s = re.sub(r'유월', '6월', re.sub(r'시월', '10월', s))
    s = re.sub(r'(?<![가-힣\d])([일이삼사오육칠팔구십백천만억]*[십백천만억][일이삼사오육칠팔구십백천만억]*|[일이삼사오육칠팔구](?=\s*[월일년]))' + unit, sino, s)
    ten, one = '열|스물|서른|마흔|쉰', '한|두|세|네|다섯|여섯|일곱|여덟|아홉'
    return re.sub(r'(?<![가-힣])(?:(%s)\s?)?(%s|열|스무|서른|마흔|쉰)(?=\s?(?:명|척|대(?![가-힣])))' % (ten, one), lambda m: str(NATIVE.get(m[1], 0) + NATIVE[m[2]]), s)


def key_numbers(s):
    """날짜와 인원처럼 틀리면 안 되는 수 → {(단위, 값)}"""
    s, out = read_korean(strip_tags(s)), set()
    for m in re.finditer(r'((?:' + NUM + r'\s?(?:천만|백만|만|억|천|백)?\s?)+)(?:여\s?)?(년|월|일|명|척|문)(?!간)', s):
        v = sum(float(a.replace(',', '')) * UNIT.get(u, 1) for a, u in re.findall(r'(' + NUM + r')\s?(천만|백만|만|억|천|백)?', m[1]))
        out.add((m[2], round(v, 3)))
    return out


def tl_hit(c, text=None, ll=None, year=None):
    """규칙 한 줄이 이 글(또는 좌표)에 걸리는지. 걸리면 까닭을 돌려준다"""
    k = c['type']
    if k == 'place':
        d = geo_km(ll, c['ll'])
        return '확정 좌표 [%s, %s]에서 %d km' % (*c['ll'], round(d)) if d > c['km'] else ''
    text = strip_tags(text)
    if k == 'text':
        return '"%s" → %s' % (re.search(c['re'], text)[0], c.get('use', '쓰지 않음')) if re.search(c['re'], text) and re.search(c.get('near', ''), text) else ''
    if k == 'future':
        t = re.sub(r'(?:지금|오늘날|현재|뒷날|훗날)[^,.()]{0,12}', '', text)
        return '%s 이후의 말 "%s"' % (ysay(c['before']), re.search(c['re'], t)[0]) if year is not None and year < c['before'] and re.search(c['re'], t) else ''
    for part in re.split(r'(?<=[가-힣)])[.?!]\s|→|;|\n| — ', text):
        if not re.search(c['re'], part):
            continue
        if k == 'fact_year':
            Y = said_years(re.sub(r'(?:기원전 |BC )?\d{3,4}년?\s*[~〜–—]\s*\d{3,4}년?', '', part))      # 생몰년과 기간은 사건의 해가 아니다
            Y = {-y if c['year'] < 0 < y and not e else y for y, e, _, _ in Y}
            if Y and c['year'] not in Y:
                return '%s 이어야 하는데 %s' % (ysay(c['year']), '·'.join(ysay(y) for y in sorted(Y)))
        else:
            V = {v for u, v in key_numbers(part) if u == c['unit']}
            if V and c['value'] not in V:
                return '{:,.10g}{} 이어야 하는데 {}'.format(c['value'], c['unit'], '·'.join('{:,.10g}'.format(v) for v in sorted(V)))
    return ''


def tl_load(folder=TL_DIR):
    """규칙 자료를 읽고 스스로 점검한다: 형식, 정규식, 겹친 번호, bad 는 걸리고 ok 는 안 걸리는지"""
    bad, seen, good = [], set(), []
    try:
        TL = json.load(open(os.path.join(folder, 'timeline_checks.json'), encoding='utf-8'))
    except (OSError, ValueError) as e:
        return None, ['timeline_checks.json 을 읽을 수 없음: %s' % e]
    for n, c in enumerate(TL.get('checks', []), 1):
        w = '%d번째 줄 %s' % (n, c.get('id', '(번호 없음)'))
        try:
            lack = [k for k in ('id', 'type', 'bad', 'ok', 'src') + TL_NEED.get(c.get('type'), ()) if k not in c]
            if c.get('type') not in TL_NEED or lack or c['id'] in seen:
                bad.append('%s: %s' % (w, '번호가 겹침' if not lack and c.get('type') in TL_NEED else '모르는 type %s' % c.get('type') if c.get('type') not in TL_NEED else '빠진 칸 ' + ', '.join(lack))); continue
            seen.add(c['id'])
            a = {k: dict(ll=c[k]) if c['type'] == 'place' else dict(text=c[k], year=c.get('before', 0) - 1) for k in ('bad', 'ok')}
            if not tl_hit(c, **a['bad']) or tl_hit(c, **a['ok']):
                bad.append('%s: %s' % (w, 'bad 예를 잡지 못함' if not tl_hit(c, **a['bad']) else 'ok 예가 걸림')); continue
            good.append(c)
        except (re.error, TypeError, ValueError, KeyError) as e:
            bad.append('%s: %s %s' % (w, type(e).__name__, e))
    TL['checks'] = good
    return TL, bad


def geo_km(p, q):
    dx = ((p[0] - q[0] + 180) % 360 - 180) * math.cos(math.radians((p[1] + q[1]) / 2))
    return 111.2 * math.hypot(dx, p[1] - q[1])


def land_test(root):
    """저장소에 있는 가장 자세한 세계 육지 윤곽으로 (육지인가, 해안까지 km)를 재는 함수. 압축 풀기는 assets/core-v3.js 의 decodeGeom 과 같다"""
    import numpy as np
    best = ''
    for f in glob.glob(os.path.join(root, 'episodes', '*', 'episode.json')):
        g = json.load(open(f, encoding='utf-8')).get('geo') or {}
        if isinstance(g.get('land'), str) and not g.get('scale') and len(g['land']) > len(best):
            best = g['land']
    key = {c: i for i, c in enumerate('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_')}
    rings = []
    for part in re.split('[;|]', best):
        v = sh = 0; n = []
        for ch in part:
            d = key.get(ch)
            if d is None:
                continue
            v |= (d & 31) << sh; sh += 5
            if not d & 32:
                n.append((v >> 1) ^ -(v & 1)); v = sh = 0
        if len(n) >= 6:
            rings.append(np.cumsum(np.array(n[:len(n) // 2 * 2]).reshape(-1, 2), axis=0) * .01)
    if not rings:
        return None
    A, B = np.concatenate(rings), np.concatenate([np.roll(r, -1, 0) for r in rings])

    def at(ll):
        x, y = (ll[0] + 180) % 360 - 180, ll[1]
        c = (A[:, 1] > y) != (B[:, 1] > y)
        inside = np.count_nonzero(c & (x < (B[:, 0] - A[:, 0]) * (y - A[:, 1]) / np.where(c, B[:, 1] - A[:, 1], 1) + A[:, 0])) % 2 == 1
        k = np.array([math.cos(math.radians(y)), 1]); a, v, p = A * k, (B - A) * k, np.array([x, y]) * k
        t = np.clip(((p - a) * v).sum(1) / np.maximum((v * v).sum(1), 1e-12), 0, 1)
        return inside, float(np.sqrt((((a + v * t[:, None]) - p) ** 2).sum(1).min()) * 111.2)
    return at


def coast_gap(ep):
    """M06. 영토 테두리 가운데 해안선과 따로 노는 길이(km): {'sea': {영토: 바다로 나간 길이}, 'slit': {영토: 해안 바로 안쪽을 나란히 달리는 길이}}
    육지와 꼭짓점이 같은 변, 다른 영토와 함께 쓰는 변(국경)은 빼고 잰다"""
    import numpy as np
    g = ep.get('geo') or {}; scale = g.get('scale') or .01
    key = {c: i for i, c in enumerate('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_')}

    def rings(x):
        for part in re.split('[;|]', x if isinstance(x, str) else ''):
            v = sh = 0; n = []
            for ch in part:
                d = key.get(ch)
                if d is not None:
                    v |= (d & 31) << sh; sh += 5
                    if not d & 32:
                        n.append((v >> 1) ^ -(v & 1)); v = sh = 0
            if len(n) >= 6:
                yield [tuple(q) for q in np.cumsum(np.array(n[:len(n) // 2 * 2]).reshape(-1, 2), axis=0).tolist()]

    def edges(x):
        return {(a, b) if a < b else (b, a) for r in rings(x) for a, b in zip(r, r[1:] + r[:1]) if a != b}
    land = edges(g.get('land'))
    used = {k for S in ep.get('scenes') or [] for k in (S.get('regions') or {})}
    regs = {k: edges(v) for k, v in (g.get('regions') or {}).items() if k in used}
    out = dict(sea={}, slit={})
    if not land or not regs:
        return out
    L = np.array(sorted(land), float) * scale                    # [변, 양끝, 경도·위도]
    band, cell = defaultdict(list), defaultdict(list)
    for i, ((x0, y0), (x1, y1)) in enumerate(L.tolist()):
        for b in range(math.floor(min(y0, y1) * 4), math.floor(max(y0, y1) * 4) + 1):
            band[b].append(i)
        n = max(1, math.ceil(max(abs(x1 - x0), abs(y1 - y0)) * 4))
        for c in {(math.floor((x0 + (x1 - x0) * t / n) * 2), math.floor((y0 + (y1 - y0) * t / n) * 2)) for t in range(n + 1)}:
            cell[c].append(i)
    many = Counter(e for v in regs.values() for e in v)
    for k, E in regs.items():
        P, T, W = [], [], []
        for e in E:
            if e in land or many[e] > 1:
                continue
            (x0, y0), (x1, y1) = [(a * scale, b * scale) for a, b in e]
            c = math.cos(math.radians((y0 + y1) / 2)); l = math.hypot((x1 - x0) * c, y1 - y0) * 111.2; n = max(1, int(l / 4))
            for t in range(n):
                P.append((x0 + (x1 - x0) * (t + .5) / n, y0 + (y1 - y0) * (t + .5) / n)); T.append((x1 - x0, y1 - y0)); W.append(l / n)
        by = defaultdict(list)
        for i, (x, y) in enumerate(P):
            by[(math.floor(x * 2), math.floor(y * 2))].append(i)
        sea = slit = 0.
        for (cx, cy), I in by.items():
            p, t, w = np.array([P[i] for i in I]), np.array([T[i] for i in I]), np.array([W[i] for i in I]); k_ = np.array([math.cos(math.radians(cy / 2 + .25)), 1])
            J = sorted({j for a in (-1, 0, 1) for b in (-1, 0, 1) for j in cell.get((cx + a, cy + b), ())})
            far = np.full(len(I), 99.); par = np.zeros(len(I))
            if J:
                a, d = L[J, 0] * k_, (L[J, 1] - L[J, 0]) * k_; q = p * k_
                u = np.clip(((q[:, None] - a) * d).sum(2) / np.maximum((d * d).sum(1), 1e-12), 0, 1)
                D = np.hypot(*np.moveaxis(a + u[..., None] * d - q[:, None], 2, 0)); m = D.argmin(1)
                far = D[np.arange(len(I)), m] * 111.2; f = t * k_
                par = np.abs((f * d[m]).sum(1)) / np.maximum(np.hypot(*f.T) * np.hypot(*d[m].T), 1e-12)
            inside = np.zeros(len(I), bool)
            for i, (x, y) in enumerate(p):
                B = L[band.get(math.floor(y * 4), [])]
                if len(B):
                    c = (B[:, 0, 1] > y) != (B[:, 1, 1] > y); B = B[c]
                    inside[i] = np.count_nonzero(x < (B[:, 1, 0] - B[:, 0, 0]) * (y - B[:, 0, 1]) / (B[:, 1, 1] - B[:, 0, 1]) + B[:, 0, 0]) % 2 == 1
            sea += float(w[~inside & (far > 1.5)].sum()); slit += float(w[inside & (far > 1.5) & (far < 5) & (par > .94)].sum())
        if sea > 1:
            out['sea'][k] = round(sea)
        if slit > 1:
            out['slit'][k] = round(slit)
    return out


SEA_KM, SLIT_KM = 20, 300          # M06: 한 편에서 바다로 나간 영토 테두리 · 해안 안쪽을 나란히 달리는 테두리의 허용 길이(km)


def lift_bad(js):
    """M06. 해안선과 국경을 지표면에서 띄우는 높이(core-v3.js 의 LFT): 서로 다르거나 높으면 시차 때문에 두 줄로 보인다"""
    m = re.search(r'var LFT=CL\?(\{.*?\}):(\{.*?\});', js)
    if not m:
        return ['core-v3.js 에서 선 높이 LFT 를 찾지 못함']
    bad = []
    for name, t in (('가까운 카메라', m.group(1)), ('그 밖의 지도', m.group(2))):
        v = {k: float(x) for k, x in re.findall(r'(\w+):([\d.]+)', t)}
        if not {'coast', 'bord'} <= set(v) or max(v['coast'], v['bord']) > 1.0003 or abs(v['coast'] - v['bord']) > .00005:
            bad.append('%s: 해안선 %s · 국경 %s (둘이 같고 1.0003 이하라야 한다)' % (name, v.get('coast'), v.get('bord')))
    return bad


def coast_static(R, root, pages):
    """M06. 지도의 이중 해안선. 브라우저 없이 자료와 선 높이만 본다"""
    maps = [p for p in pages if p['kind'] == 'map']
    if not maps:
        return
    f = os.path.join(root, 'assets', 'core-v3.js')
    bad = lift_bad(open(f, encoding='utf-8').read()) if os.path.exists(f) else []
    if bad:
        R.add('규격', RED, '사이트 전체', 'M06 해안선과 국경의 높이가 다름', '선이 영토 면과 어긋나 이중선으로 보입니다.', bad)
    for pg in maps:
        slug = os.path.basename(pg['path'])[:-9]; f = os.path.join(root, 'episodes', slug, 'episode.json')
        if not os.path.exists(f):
            continue
        G = coast_gap(json.load(open(f, encoding='utf-8'))); tag = '%s (%s)' % (pg['name'], pg['path'])
        sea, slit = (sum(G[k].values()) for k in ('sea', 'slit'))
        top = lambda k: ['%s %s km' % (n, format(v, ',')) for n, v in sorted(G[k].items(), key=lambda q: -q[1])[:8]]
        if sea > SEA_KM:
            R.add('규격', RED, tag, 'M06 이중 해안선: 영토 테두리 %s km 가 바다로 나감' % format(sea, ','), 'python3 scripts/align_coast.py %s 로 해안선에 맞춥니다.' % slug, top('sea'))
        elif slit > SLIT_KM:
            R.add('규격', YEL, tag, 'M06 해안 바로 안쪽(1.5~5 km)을 나란히 달리는 영토 테두리 %s km' % format(slit, ','), '실제 국경이면 그대로 두고, 아니면 scripts/align_coast.py 로 맞춥니다.', top('slit'))
        else:
            R.add('규격', GRN, tag, 'M06 이중 해안선 0', '바다로 나간 테두리 %d km · 해안 안쪽을 나란히 달리는 테두리 %d km' % (sea, slit))


def ko_of(v):
    if isinstance(v, dict):
        return ko_of(v.get('ko') or v.get('text') or '')
    return ' '.join(filter(None, map(ko_of, v))) if isinstance(v, list) else v if isinstance(v, str) else ''


def ep_records(ep):
    """지도 원본(episode.json)의 5개국어 묶음"""
    recs, tr = [], ep.get('i18n') or {}

    def pair(ns, path):
        a = ns[0]
        if isinstance(a, str):
            if HANGUL.search(a) and any(x is not None for x in ns[1:]):
                recs.append((' '.join(path), rec5([x if isinstance(x, str) else '' for x in ns])))
        elif isinstance(a, dict):
            for k in a:
                v = [n.get(k) if isinstance(n, dict) else None for n in ns]
                if k == 'legend' and isinstance(v[0], list):
                    v[0] = [x[1] if isinstance(x, list) and len(x) > 1 else x for x in v[0]]
                if any(x is not None for x in v[1:]):
                    pair(v, path + [k])
        elif isinstance(a, list):
            for i in range(len(a)):
                pair([n[i] if isinstance(n, list) and i < len(n) else None for n in ns], path[:-1] + ['%s%d' % (path[-1], i + 1)])
    for i, s in enumerate(ep.get('scenes') or []):
        sub = [(tr.get(l, {}).get('scenes') or []) for l in LANGS[1:]]
        pair([s] + [x[i] if i < len(x) else {} for x in sub], ['%d장면' % (i + 1)])
    for k in ('flow', 'gloss'):
        pair([ep.get(k)] + [tr.get(l, {}).get(k) for l in LANGS[1:]], [k])

    def five(o, path):
        if isinstance(o, dict):
            if all(isinstance(o.get(l), str) for l in LANGS) and HANGUL.search(o['ko']):
                recs.append((path, {l: strip_tags(o[l]) for l in LANGS})); return
            for k, v in o.items():
                five(v, path)
        elif isinstance(o, list):
            v = o[2:] if len(o) == 7 and not isinstance(o[0], str) else o
            if len(v) == 5 and all(isinstance(x, str) for x in v) and HANGUL.search(v[0]) and not all(HANGUL.search(x) for x in v[1:]):
                recs.append((path, rec5(v))); return
            for x in o:
                five(x, path)
    for k, w in (('reveal', '재생 글'), ('eraBar', '시대 띠'), ('figures', '인물'), ('audio', '해설 자막')):
        r = ep.get(k)
        if k == 'reveal' and isinstance(r, dict) and isinstance(r.get('scenes'), list):
            for i, s in enumerate(r['scenes']):
                five(s, '%d장면 재생 글' % (i + 1))
        else:
            five(r, w)
    return recs


def tl_cards(ep, film):
    """연도가 붙은 글을 같은 꼴로: dict(w 자리, kind, y (시작, 끝), labels [5개국어 또는 {'ko'}], body [(칸, 글)], tail [(칸, 글)], name, ll)"""
    out, tr = [], (ep or {}).get('i18n') or {}
    for i, s in enumerate((ep or {}).get('scenes') or []):
        T = {l: (tr.get(l, {}).get('scenes') or [{}] * 99)[i] if i < len(tr.get(l, {}).get('scenes') or [{}] * 99) else {} for l in LANGS[1:]}
        lab = [dict([('ko', s[k])] + [(l, T[l][k]) for l in T if isinstance(T[l].get(k), str) and T[l][k]]) for k in ('year', 'stepYear', 'tagYear') if isinstance(s.get(k), str)]
        pins = []
        for j, p in enumerate(s.get('pins') or []):
            P = {l: (T[l].get('pins') or [])[j] if isinstance(T[l].get('pins'), list) and j < len(T[l]['pins']) else {} for l in T}
            pl = [dict([('ko', p[k])] + [(l, P[l][k]) for l in P if isinstance(P[l].get(k), str) and P[l][k]]) for k in ('year', 'yearTxt') if isinstance(p.get(k), str)]
            sp = [x for d in pl for x in year_spans(d['ko'])]
            pins.append(dict(w='%d장면 핀 %d %s' % (i + 1, j + 1, p.get('short') or p.get('name', '')), kind='pin', y=(min(x[0] for x in sp), max(x[1] for x in sp)) if sp else None, labels=pl, name=p.get('name', ''), ll=p.get('ll'),
                             body=[(k, p.get(k) or '') for k in ('name', 'exam')], tail=[('link', p.get('link') or '')], sea=' '.join(str(p.get(k) or '') for k in ('name', 'place'))))
        sp = [x for d in lab for x in year_spans(d['ko'])]
        ends = [x[1] for x in sp] + [p['y'][1] for p in pins if p['y']] + ([s['endYear']] if s.get('endYear') else [])
        txt = [(k, s.get(k) or '') for k in ('title', 'chip', 'step', 'headline', 'lede', 'exam')] + [(k, ' '.join(x) if isinstance(x, list) else x) for k in ('points', 'facts') for x in s.get(k) or []]
        out.append(dict(w='%d장면' % (i + 1), kind='scene', y=(min(x[0] for x in sp), max(ends)) if sp else None, labels=lab, body=txt, tail=[], name=s.get('title', ''), ll=None))
        out += pins
    R = ((ep or {}).get('reveal') or {}).get('scenes')
    for i, s in enumerate(R if isinstance(R, list) else []):
        for st in s.get('steps') or [] if isinstance(s, dict) else []:
            sp = year_spans(st[1][0])
            out.append(dict(w='%d장면 재생 %s' % (i + 1, st[1][0]), kind='step', grp='s%d' % i, y=(sp[0][0], sp[-1][1]) if sp else None, labels=[dict(zip(LANGS, st[1]))], body=[('글', st[2][0])], tail=[], name='', ll=None))
    F = []
    for s in (film or {}).get('scenes') or []:
        g = s.get('range')
        rng = {'ko': ko_of(g), **({'en': g['en']} if isinstance(g, dict) and g.get('en') else {})}
        F.append(dict(w='영상 %s 기간' % s.get('id'), kind='range', y=None, labels=[rng], body=[], tail=[], name='', ll=None))
        for b in s.get('beats') or []:
            if isinstance(b.get('year'), (int, float)):
                n = ko_of(b.get('label'))
                F.append(dict(w='영상 %s %s %s' % (s.get('id'), b.get('year'), n), kind='beat', grp=s.get('id'), rng=rng['ko'], y=(b['year'],) * 2, labels=[], body=[('자막', ' '.join(filter(None, [ko_of(b.get('name'))] + [ko_of(c) + '.' for c in b.get('captions') or [] if ko_of(c)])))],
                              tail=[], name=ko_of(b.get('name')), place=n, ll=b.get('pin'), sea=' '.join([n, ko_of(b.get('name')), ko_of(b.get('captions'))])))
    return out, F


def geo_points(o, out, key=''):
    """자료 속의 모든 [경도, 위도]"""
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in ('geo', 'map2d', 'i18n', 'css', 't', 'engines', 'sink', 'arc', 'cam', 'projection'):
                geo_points(v, out, k if k in ('ll', 'pin', 'at', 'path', 'paths', 'coords', 'from', 'to', 'landmarks') or key not in ('lanes', 'labpos') else key)
    elif isinstance(o, list):
        if len(o) == 2 and all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in o):
            if key in ('ll', 'pin', 'at', 'path', 'paths', 'coords', 'from', 'to', 'landmarks', 'lanes', 'labpos'):
                out.append((key, o))
        else:
            for v in o:
                geo_points(v, out, key)
    return out


def tl_rules(ep, film, cards, recs, TL, zh, land, only='', skip=(), film_text=True):
    """한 편의 T03·T04·T06·T07. 돌려주는 값은 {규칙: [(심각도, 설명)]}"""
    out, W, L = defaultdict(list), TL['words'], TL['limits']
    add = lambda r, sev, *a: out[r].append((sev, ' · '.join(str(x) for x in a if x)))
    cut = lambda s: strip_tags(s).replace('\n', ' ')[:60]
    C = [c for c in TL['checks'] if c.get('only', '') in only]
    sev_of = lambda c: YEL if c.get('sev') == 'yellow' else RED
    last = {}
    for c in cards:
        for d in c['labels']:                                     # T06 연도 칸
            S = {l: year_spans(t) for l, t in d.items()}
            for l, v in S.items():
                for a, b, raw, why in v:
                    if why == 'inv':
                        add('T06', RED, c['w'], '%s 시작이 종료보다 늦음 "%s"' % (LANG_KO[l], raw))
                    elif why == 'ad':
                        add('T06', YEL, c['w'], '%s 뒤쪽 해에 서기 표기가 없어 거꾸로 읽힘 "%s"' % (LANG_KO[l], raw))
            base = sorted(x[:2] for x in S['ko'])
            for l, v in S.items():
                o = sorted(x[:2] for x in v)
                if base and o != base and not set(o) - set(base):
                    add('T06', YEL, c['w'], '%s에 빠진 연도가 있음 "%s" ↔ "%s"' % (LANG_KO[l], d['ko'], d[l]))
                elif base and o != base:
                    flip = bool(o) and sorted(abs(y) for x in o for y in x) == sorted(abs(y) for x in base for y in x)
                    add('T06', RED if flip else YEL, c['w'], '%s 연도가 한국어와 다름%s "%s" ↔ "%s"' % (LANG_KO[l], '(기원전·서기)' if flip else '', d['ko'], d[l]))
        Y = c['y']
        if c['kind'] == 'pin' and len(c['labels']) == 2:
            a, b = (year_spans(d['ko']) for d in c['labels'])
            if a and b and not any(x[0] <= z[1] and z[0] <= x[1] for x in a for z in b):
                add('T06', YEL, c['w'], '짧은 연도와 자세한 연도가 다름 "%s" ↔ "%s"' % (c['labels'][0]['ko'], c['labels'][1]['ko']))
        if c.get('grp') and Y:                                    # 같은 장면 안의 차례
            if c['grp'] in last and Y[1] < last[c['grp']]:
                add('T06', YEL, c['w'], '바로 앞 글(%s)보다 이른 해' % ysay(last[c['grp']]))
            last[c['grp']] = Y[0]
        if c['kind'] == 'beat':
            g = year_spans(c['rng'])
            if g and not any(a <= Y[0] <= b for a, b, *_ in g):
                add('T06', YEL, c['w'], '장면 기간 "%s" 밖의 해' % c['rng'])
            ty = said_years(c['body'][0][1])
            if ty and not any(abs(t[0]) == abs(Y[0]) for t in ty):
                add('T06', YEL, c['w'], '연도 숫자와 자막의 해가 다름', cut(c['body'][0][1]))
        for k, t in c['body'] + c['tail']:
            ty = said_years(t)
            if Y and Y[1] < 0 and ty and not any(x[1] for x in ty) and ty[0][0] <= -Y[0]:
                add('T06', YEL, c['w'], '기원전 표기 없는 해 "%s"' % ty[0][2], cut(t))
        for k, t in c['body']:                                    # T03 그 카드가 가리키는 때보다 뒤
            late = []
            for y, e, raw, before in said_years(t):
                if not Y or before:
                    continue
                if y > 0 and not e and Y[0] < 0:                  # 한 번 기원전을 적은 뒤 생략한 해
                    if Y[1] >= 0 and y <= Y[1]:
                        continue
                    y = -y if Y[1] < 0 or y <= -Y[0] else y
                if y > Y[1] and y not in late:
                    late.append(y)
            if late:
                add('T03', YEL, c['w'], '%s까지의 카드에 %s' % (ysay(Y[1]), '·'.join(map(ysay, late))), cut(t))
            if c['kind'] in ('step', 'beat') and re.search(W['result'], t):
                add('T03', YEL, c['w'], '결과를 미리 말함 "%s"' % re.search(W['result'], t)[0], cut(t))
            for r in C:
                if r['type'] == 'future' and Y and tl_hit(r, text=t, year=Y[1]):
                    add('T03', sev_of(r), c['w'], r['id'], tl_hit(r, text=t, year=Y[1]))
        for r in C:                                               # 확정된 사실: 이름이 붙은 핀과 장면
            if r['type'] == 'fact_year' and Y and c['kind'] in ('pin', 'beat') and re.search(r['re'], c['name']) and not Y[0] <= r['year'] <= Y[1]:
                add('T06', sev_of(r), c['w'], r['id'], '%s 이어야 하는데 %s' % (ysay(r['year']), ysay(Y[0])))
            if r['type'] == 'place' and c['ll'] and re.search(r['re'], c.get('place') or c['name']) and tl_hit(r, ll=c['ll']):
                add('T07', sev_of(r), c['w'], r['id'], '[%s, %s]' % tuple(c['ll']), tl_hit(r, ll=c['ll']))
    said = set()                                                  # 확정된 사실: 모든 한국어 글

    def walk(o):
        if isinstance(o, str):
            if HANGUL.search(o):
                said.add(o)
        elif isinstance(o, dict):
            for k, v in o.items():
                if k not in ('geo', 'map2d', 'css', 'i18n'):
                    walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(ep); walk(film)
    for r in C:
        if r['type'] in ('fact_year', 'number'):
            for t in sorted(said):
                h = tl_hit(r, text=t)
                if h:
                    add(TL_RULE[r['type']], sev_of(r), r['id'], h, cut(t))
    # T04 · T06 언어 사이
    for k, t in recs:
        ko = t.get('ko', '')
        has = {l: bool(re.search(BC, t[l])) for l in LANGS if re.search(r'\d', t.get(l) or '')}
        if len(set(has.values())) > 1:
            add('T06', YEL, k, '기원전 표기가 언어마다 다름: 있음 %s / 없음 %s' % tuple(', '.join(LANG_KO[l] for l in has if has[l] == w) for w in (True, False)), cut(ko))
        for r in C:
            h = r['type'] == 'text' and t.get(r['lang']) and tl_hit(r, text=t[r['lang']])
            if h:
                add('T04', sev_of(r), r['id'], k, LANG_KO[r['lang']], h)
    for rule, v in text_rules([x for x in recs if film_text or not x[0].startswith('3D')], zh, skip=skip).items():
        if rule in ('빈칸', '언어 섞임', '숫자 줄임'):              # 약어와 언어 사이 숫자는 자막 검사가 본다
            out['T04'] += [(s, '%s: %s' % (rule, m)) for s, m in dict.fromkeys(v)]
        if rule == '한국어 조사':
            out['T08'] += dict.fromkeys(v)
    # T07 좌표
    pts = geo_points(ep, []) + geo_points(film, [])
    for k, v in ((ep or {}).get('labels') or {}).items():
        if isinstance(v, list) and len(v) > 2 and all(isinstance(x, (int, float)) for x in v[1:3]):
            pts.append(('이름표 ' + k, v[1:3]))
    own = {tuple(c['ll']): c['w'] for c in cards if c['ll']}
    for k, p in sorted({(own.get(tuple(p), k), tuple(p)) for k, p in pts}):
        if abs(p[1]) > 90 or abs(p[0]) > L['wrap_lon']:
            ok = abs(p[0]) <= 90 and abs(p[1]) <= 180
            add('T07', RED, k, '[%s, %s] 범위 밖' % p + (' · 경도와 위도가 뒤바뀐 듯' if ok and abs(p[1]) > 90 else ''))
    P = [c for c in cards if c['ll'] and abs(c['ll'][1]) <= 90]
    gap = lambda p, q: math.hypot((p[0] - q[0] + 180) % 360 - 180, p[1] - q[1])
    for c in P:
        p, rest = c['ll'], [x['ll'] for x in P if x['ll'] != c['ll']]
        if len(rest) >= 3 and abs(p[0]) <= 90 and min(gap(p, q) for q in rest) > L['swap_far_deg'] and min(gap(p[::-1], q) for q in rest) < L['swap_near_deg']:
            add('T07', RED, c['w'], '[%s, %s] 경도와 위도가 뒤바뀐 듯' % tuple(p)); continue
        if not land or c['kind'] == 'beat' and not c['place']:    # 이름 없는 전체 보기 화면
            continue
        inside, km = land(p)
        wet = re.search(W['sea'], c.get('sea', ''))
        if not inside and km > L['sea_km'] and (not wet or re.search(W['land'], c['name'])):
            add('T07', YEL, c['w'], '[%s, %s] 해안에서 %d km 떨어진 바다' % (*p, round(km)), '바다에서 일어난 일이라는 말이 없음')
        elif inside and km > L['inland_km'] and re.search('해전|앞바다|해협', c['name']):
            add('T07', YEL, c['w'], '[%s, %s] 해안에서 %d km 안쪽 육지' % (*p, round(km)), '바다에서 일어난 일')
    return out, sum(1 for _, p in pts if abs(p[0]) > 180)


def tl_across(cards, films, TL):
    """편과 편 사이: 같은 사건의 다른 연도(T06), 같은 지명의 먼 좌표(T07)"""
    ev, pl, out = defaultdict(dict), defaultdict(dict), defaultdict(list)
    E = '(?:' + TL['words']['event'] + ')'
    name = re.compile(r'(?:제?\d+차 )?[가-힣]{2,}(?: [가-힣]{1,6})? ?' + E + r'(?![가-힣])')
    for slug, cs in cards.items():
        for c in cs:
            if c['y'] and c['kind'] in ('pin', 'beat'):
                for m in name.finditer(c['name']):
                    ev[m.group(0).replace(' ', '')]['%s %s' % (slug, c['w'])] = c['y']
            for k, t in c['body']:
                for m in re.finditer(r'((?:기원전 |BC )?\d{3,4})년(?: \d+월)?(?: \d+일)? (' + name.pattern + ')', strip_tags(t)):
                    y = int(re.sub(r'\D', '', m[1])) * (-1 if re.match(BC, m[1]) else 1)
                    ev[m[2].replace(' ', '')]['%s %s' % (slug, c['w'])] = (y, y)
            if c.get('place') and c['ll']:
                pl[c['place']]['%s %s' % (slug, c['w'])] = c['ll']
    for f, d in films.items():
        th = d.get('theme') or {}
        for src in (d.get('cities'), th.get('cities'), th.get('hubs')):
            for x in (src.values() if isinstance(src, dict) else src or []):
                for z in x if isinstance(x, list) else [x]:
                    if isinstance(z, dict) and z.get('at') and ko_of(z.get('name')):
                        pl[ko_of(z['name'])]['%s 도시' % f] = z['at']
    for n, v in ev.items():
        if max(a for a, _ in v.values()) > min(b for _, b in v.values()):
            out['T06'].append((YEL, '같은 사건 "%s"의 해가 다름: %s' % (n, ' / '.join('%s %s' % (k, ysay(a)) for k, (a, b) in v.items()))))
    for n, v in pl.items():
        if n in TL['same_name'] or re.search(TL['words']['sea'], n):
            continue
        d, a, b = max(((geo_km(v[a], v[b]), a, b) for a in v for b in v), key=lambda z: z[0])
        if d > TL['limits']['same_place_km'] and not re.search('해전|환초|급강하|두 함대', a + b) and not any(c['type'] == 'place' and re.search(c['re'], n) for c in TL['checks']):
            out['T07'].append((YEL, '같은 지명 "%s"의 자리가 %d km 떨어짐: %s %s / %s %s' % (n, round(d), a, v[a], b, v[b])))
    return out


def voice_check(root, key, ep):
    """T05 받아쓰기(scripts/qa_rules/transcripts/<편>.json)가 있는 편만: 길이, 문장 수, 날짜·인원.
    {"scenes": [{"no": 3, "duration": 41.2, "caption": ["자막 수정안 문장", …], "heard": ["받아쓰기 문장", …]}]}
    caption 을 비우면 episode.json 의 audio.cues.ko 를 자막으로 본다. 파일이 없으면 None"""
    f = os.path.join(root, 'scripts', 'qa_rules', 'transcripts', key + '.json')
    if not os.path.exists(f):
        return None
    bad, au = [], (ep or {}).get('audio') or {}
    tpl, cues = (au.get('narration') or {}).get('*'), (au.get('cues') or {}).get('ko') or []
    for s in json.load(open(f, encoding='utf-8')).get('scenes', []):
        n, w = s['no'], '%d장면' % s['no']
        mp3 = os.path.normpath(os.path.join(root, 'episodes', key, tpl.replace('{nn}', '%02d' % n).replace('{n}', str(n)))) if tpl else ''
        if not os.path.isfile(mp3) or not os.path.getsize(mp3):
            bad.append((YEL, '%s: 녹음 파일이 없어 길이를 견주지 못함' % w))
        elif s.get('duration'):
            p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout.strip()
            d = abs(float(p or 0) - s['duration'])
            if d >= SYNC_YEL:
                bad.append((RED if d >= SYNC_RED else YEL, '%s: 받아쓴 녹음 %.1f초 ↔ 지금 녹음 %.1f초' % (w, s['duration'], float(p or 0))))
        cap, heard = s.get('caption') or [r[2] for r in (cues[n - 1] if n <= len(cues) else [])], s.get('heard') or []
        if not cap or not heard:
            bad.append((YEL, '%s: %s 글이 없어 견주지 못함' % (w, '자막' if not cap else '받아쓰기'))); continue
        if len(cap) != len(heard):
            bad.append((YEL, '%s: 문장 수가 다름 자막 %d ↔ 녹음 %d' % (w, len(cap), len(heard))))
        a, b = key_numbers('\n'.join(cap)), key_numbers('\n'.join(heard))
        if a != b:
            say = lambda z: ', '.join('{:,.10g}{}'.format(v, u) for u, v in sorted(z)) or '없음'
            bad.append((RED, '%s: 날짜·인원이 다름 자막에만 %s ↔ 녹음에만 %s' % (w, say(a - b), say(b - a))))
    return bad


def timeline_events(root):
    """공개 페이지에 압축해 넣은 연표(지구 타임머신의 772개 사건). [{id, y, lon, lat, m, t}]"""
    p = os.path.join(root, 'museum', 'earth-time-machine-3d.html')
    m = os.path.exists(p) and re.search(r'id="d-hist"[^>]*>([^<]+)<', open(p, encoding='utf-8').read())
    if not m:
        return []
    rec = lambda v: dict(zip(LANGS, v if isinstance(v, list) else [''] * 5))
    return [dict(id='v%d' % i, y=e[0], lon=e[1], lat=e[2], m=rec(e[4]), t={l: '%s\n%s' % (a, b) for l, a, b in zip(LANGS, e[5], e[6])})
            for i, e in enumerate(json.loads(gzip.decompress(base64.b64decode(m.group(1))))['ev'])]


def timeline_file(path):
    """저장소 밖에 따로 둔 연표 JSON. --events 로 검사한다"""
    low = {'zh-TW': 'zh-tw', 'zh-CN': 'zh-cn'}
    g = lambda d: {l: (lambda v: '\n'.join(v) if isinstance(v, list) else v)((d or {}).get(low.get(l, l)) or '') for l in LANGS}
    return [dict(id='%s:%s' % (e['l'], e['id']), y=e['hist_year'], lon=e['x'], lat=e['y'], m=g(e.get('m')), t=g(e['t'])) for e in json.load(open(path, encoding='utf-8'))['events']]


def event_rules(ev, TL):
    """T09·T08. 여러 편의 사건을 모은 연표: {번호: [(심각도, 설명)]}"""
    out, S, F = {'T09': [], 'T08': []}, TL['same_event'], TL['fall_vs_end']
    sev_of = lambda c: YEL if c.get('sev') == 'yellow' else RED
    at = lambda e: '%s [%s, %s]' % (e['id'], e['lon'], e['lat'])
    far = lambda L: max(((geo_km((a['lon'], a['lat']), (b['lon'], b['lat'])), a, b) for i, a in enumerate(L) for b in L[i + 1:]), key=lambda x: x[0], default=(0, 0, 0))
    place, skip = defaultdict(list), set(S['homonyms']) | {x['place'] for x in S['ok']}
    for e in ev:
        e['ko'] = '%s\n%s' % (e['m']['ko'] or '', e['t']['ko'])
        if e['m']['ko'] and e['m']['ko'] not in skip and not re.search(S['wide'], e['m']['ko']):
            place[e['m']['ko']].append(e)
    for n, L in sorted(place.items()):
        d, a, b = far(L)
        if d > S['place_km']:
            out['T09'].append((YEL, '같은 지명 %s: %s ↔ %s %.0f km' % (n, at(a), at(b), d)))
    for p in S['pairs']:
        d, a, b = far([e for e in ev if e['y'] == p['year'] and re.search(p.get('place', ''), e['m']['ko'] or '') and all(re.search(w, e['ko']) for w in p['words'])])
        if d > p['km']:
            out['T09'].append((p['sev'], '같은 사건 %s(%s): %s ↔ %s %.0f km (허용 %d km)' % (p['id'], ysay(p['year']), at(a), at(b), d, p['km'])))
    for e in ev:
        for r in TL['checks']:                                   # 지명 칸은 오늘날 위치를 적기도 해서 제목과 설명만 본다
            if r.get('only', 'events') != 'events':
                continue
            if r['type'] == 'place' and re.search(r['re'], e['m']['ko'] or '') and tl_hit(r, ll=(e['lon'], e['lat'])):
                out['T09'].append((sev_of(r), '%s: %s %s' % (at(e), e['m']['ko'], tl_hit(r, ll=(e['lon'], e['lat'])))))
            if r['type'] == 'fact_year' and tl_hit(r, text=e['t']['ko']):
                out['T09'].append((sev_of(r), '%s: %s %s' % (e['id'], r['re'], tl_hit(r, text=e['t']['ko']))))
            if r['type'] == 'future' and tl_hit(r, text=e['t']['ko'], year=e['y']):
                out['T09'].append((sev_of(r), '%s %s: %s' % (e['id'], ysay(e['y']), tl_hit(r, text=e['t']['ko'], year=e['y']))))
            if r['type'] == 'text' and tl_hit(r, text=e['t'].get(r['lang']) or ''):
                out['T09'].append((sev_of(r), '%s %s: %s' % (e['id'], LANG_KO[r['lang']], tl_hit(r, text=e['t'][r['lang']]))))
        for x in F['states']:
            if x['end'] == e['y'] or abs(e['y'] - x['end']) > 80 or not re.search(x['state'], e['ko']):
                continue
            for s in re.split(r'(?<=[.!?])\s+|\n', e['t']['ko']):
                if re.search(F['end_words'], s) and not re.search('[가-힣]+ (?:왕조|왕국)', re.sub(x['state'], '', s)):
                    out['T09'].append((x['sev'], '%s %s: %s 멸망은 %s. %s "%s"' % (e['id'], ysay(e['y']), x['state'], ysay(x['end']), x.get('note', ''), s[:50])))
        out['T08'] += [(v, '%s: "%s"' % (e['id'], w)) for v, w in particles(e['ko'])]
    return {k: list(dict.fromkeys(v)) for k, v in out.items()}


def check_events(R, ev, TL, page):
    if not ev:
        return R.add('연표', YEL, page, 'T09 연표를 읽지 못함', '저장 형식이 바뀌었을 수 있습니다. timeline_events 를 확인하세요.')
    for k, v in event_rules(ev, TL).items():
        v.sort(key=lambda z: RANK[z[0]])
        R.add('연표', v[0][0] if v else GRN, page, '%s %s %d건' % (k, TL_NAME[k], len(v)) if v else '%s 사건 %d개 이상 0' % (k, len(ev)), '', [m for _, m in v])


def check_timeline(R, root, pages, film_text=True, folder=TL_DIR):
    """T03~T07. 지도 편마다 규칙별로 한 줄, 편 사이 비교는 '사이트 전체' 에"""
    TL, bad = tl_load(folder)
    if bad:
        R.add('연표', RED, '사이트 전체', 'T06 규칙 자료 timeline_checks.json 오류 %d건' % len(bad), '이 줄들은 검사에 쓰이지 않았습니다. 고친 뒤 다시 실행하세요.', bad)
    if not TL:
        return
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    land, allc, films, none, maps = land_test(root), {}, {}, [], [p for p in pages if p['kind'] == 'map']
    for pg in maps:
        slug = os.path.basename(pg['path'])[:-5]
        key = slug[:-4]
        ep = os.path.join(root, 'episodes', key, 'episode.json')
        ep = json.load(open(ep, encoding='utf-8')) if os.path.exists(ep) else None
        fk = {'roman-empire': 'roman', 'exploration': 'discovery'}.get(key, FILM.get(key, key))
        ff = next((f for f in (os.path.join(root, fk + x) for x in ('-timeline-v2.json', '-timeline.json', '-empire-3d.html')) if os.path.exists(f)), None)
        film = film_json(ff) if ff else None
        tag = '%s (%s)' % (pg['name'], pg['path'])
        if not ep and not film:
            R.add('연표', YEL, tag, 'T06 연표 자료를 찾지 못해 검사하지 못함', 'episodes/%s/episode.json 이나 3D 영상 자료가 없습니다.' % key); continue
        recs = ep_records(ep) if ep else []
        if film:
            recs += parallel_records(root, ['discovery-timeline-v2%s.json' % x for x in ('', '.en', '.ja', '.zh-tw', '.zh-cn')], ('hook', 'scenes', 'end'), '3D 자막') if fk == 'discovery' else film_records(root, fk)
        a, b = tl_cards(ep, film)
        allc[key] = a + b
        if film:
            films[key] = film
        out, wrap = tl_rules(ep, film, a + b, recs, TL, zh, land, slug, [e[2] for e in EXEMPT if e[0] != 'E02' and e[1] == slug], film_text)
        v = voice_check(root, key, ep)
        if v is None:
            if '*' in (((ep or {}).get('audio') or {}).get('narration') or {}):
                none.append(key)
        else:
            out['T05'] += v
        for rule in sorted(out):
            v = sorted(dict.fromkeys(out[rule]), key=lambda z: RANK[z[0]])
            if v:
                R.add('연표', v[0][0], tag, '%s %s %d건' % (rule, TL_NAME[rule], len(v)), '', [m for _, m in v])
        if not any(out.values()):
            R.add('연표', GRN, tag, 'T06 연표 자료 이상 0', '')
        R.rows[-1]['detail'] = '카드 %d장 · 5개국어 %d묶음%s%s' % (len(a + b), len(recs), ' · 날짜변경선을 넘겨 적은 경도 %d곳(정상)' % wrap if wrap else '', '' if land else ' · 육지 윤곽이 없어 바다·육지는 보지 못함')
    tm = next((p for p in pages if p['path'].endswith('earth-time-machine-3d.html')), None)
    if tm:
        check_events(R, timeline_events(root), TL, '%s (%s)' % (tm['name'], tm['path']))
    for rule, v in tl_across(allc, films, TL).items():
        R.add('연표', YEL, '사이트 전체', '%s 편마다 다른 값 %d건' % (rule, len(v)), '', [m for _, m in v])
    if none:
        R.add('연표', YEL, '사이트 전체', 'T05 받아쓰기가 없어 녹음과 견주지 못함 %d편' % len(none), '정상이라는 뜻이 아닙니다. scripts/qa_rules/transcripts/<편>.json 을 넣으면 검사합니다.', [', '.join(none)])


# ────────────────────────────── 리포트 ──────────────────────────────
def write_report(R, out, meta):
    os.makedirs(os.path.join(out, 'captures'), exist_ok=True)
    R.rows.sort(key=lambda r: (RANK[r['sev']], CATS.index(r['cat']), r['page']))
    for r in R.rows:
        r['id'] = spec_id(r)
        if r['id']:
            r['title'] = '[%s] %s' % (r['id'], r['title'][4:] if r['title'].startswith(r['id'] + ' ') else r['title'])
    cnt = Counter(r['sev'] for r in R.rows)
    meta['counts'] = {k: cnt.get(k, 0) for k in (RED, YEL, GRN)}
    mat = defaultdict(dict)
    for r in R.rows:
        c = mat[r['page']]
        if r['cat'] not in c or RANK[r['sev']] < RANK[c[r['cat']]]:
            c[r['cat']] = r['sev']
    order = meta['page_order'] + sorted(set(mat) - set(meta['page_order']))
    for s in R.sheet:
        with open(os.path.join(out, 'captures', '%s_%s.jpg' % (s['path'].replace('/', '_')[:-5], s['view'].replace('×', 'x'))), 'wb') as f:
            f.write(R.img[s['img']])
    json.dump(dict(meta=meta, matrix={p: mat[p] for p in order if p in mat},
                   findings=[{k: r[k] for k in ('id', 'sev', 'cat', 'page', 'title', 'detail', 'items', 'more')} for r in R.rows]),
              open(os.path.join(out, 'qa_summary.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    R.sheet.sort(key=lambda s: (meta['page_order'].index('%s (%s)' % (s['page'], s['path'])), s['view'] != '390×844'))
    js = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    h = TEMPLATE.replace('/*DATA*/', 'const META=%s,ROWS=%s,MAT=%s,SHEET=%s,CATS=%s,IMG=%s;' % (
        js(meta), js(R.rows), js([[p, mat[p]] for p in order if p in mat]), js(R.sheet), js(CATS),
        js({k: 'data:image/jpeg;base64,' + base64.b64encode(v).decode() for k, v in R.img.items()})))
    open(os.path.join(out, 'qa_report.html'), 'w', encoding='utf-8').write(h)
    # Job Summary
    dot = {RED: '🔴', YEL: '🟡', GRN: '🟢'}
    esc = lambda s: html.escape(str(s), quote=False).replace('|', '\\|').replace('\n', ' ')
    md = ['## 우산노트 자동 QA', '', '**🔴 심각 %d · 🟡 개선 %d · 🟢 정상 %d**  ' % (cnt[RED], cnt[YEL], cnt[GRN]),
          '%s · %s · 범위 %s · %d분 %d초' % (meta['time'], meta['base'], meta['scope_ko'], *divmod(meta['seconds'], 60)), '',
          '캡처가 붙은 전체 표: 이 화면 아래 **Artifacts → qa_report.html** 을 누르면 브라우저에서 바로 열립니다.', '',
          '| 편 | ' + ' | '.join(CATS) + ' |', '|---|' + ':-:|' * len(CATS)]
    md += ['| %s | %s |' % (esc(p), ' | '.join(dot.get(mat[p].get(c), '') for c in CATS)) for p in order if p in mat]
    for sev, name in ((RED, '🔴 심각'), (YEL, '🟡 개선')):
        L = [r for r in R.rows if r['sev'] == sev]
        if not L:
            continue
        md += ['', '### %s %d건' % (name, len(L)), '', '| 항목 | 편 | 내용 | 예 |', '|---|---|---|---|']
        md += ['| %s | %s | %s | %s |' % (r['cat'], esc(r['page']), esc(r['title']), esc((r['items'] or [r['detail']])[0])[:160]) for r in L[:120]]
    open(os.path.join(out, 'qa_summary.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    return cnt


TEMPLATE = r"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>우산노트 자동 QA</title>
<style>
:root{--bg:#f5f3ee;--card:#fff;--ink:#17243a;--sub:#5d6778;--line:#dcd8ce;--red:#c62f2a;--yellow:#a86a00;--green:#2c7a4b;--redb:#fbe9e7;--yellowb:#fbf0d9;--greenb:#e4f2e9}
@media(prefers-color-scheme:dark){:root{--bg:#0c1524;--card:#132036;--ink:#eee9dd;--sub:#a3afc0;--line:#263650;--red:#ff8078;--yellow:#f0bb55;--green:#74cd97;--redb:#3b1c22;--yellowb:#352a16;--greenb:#16301f}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:1180px;margin:0 auto;padding:24px 16px 80px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 10px}.sub{color:var(--sub);font-size:13.5px;margin:0}
.bar{position:sticky;top:0;z-index:5;background:var(--bg);padding:12px 0;display:flex;flex-wrap:wrap;gap:8px}
button,input,select{font:inherit;color:inherit}.f{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:8px 13px;min-height:42px;cursor:pointer;font-weight:600}
.f[aria-pressed=true]{outline:2px solid currentColor;outline-offset:-2px}.f.red{color:var(--red)}.f.yellow{color:var(--yellow)}.f.green{color:var(--green)}
input,select{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:8px 11px;min-height:42px}input{flex:1 1 170px;min-width:0}
:focus-visible{outline:2px solid #3d7bd9;outline-offset:2px}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--card)}table{border-collapse:collapse;width:100%}
th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}tr:last-child td{border-bottom:0}th{font-size:12.5px;color:var(--sub);white-space:nowrap}
#mat td:not(:first-child),#mat th:not(:first-child){text-align:center}#mat td:first-child{min-width:190px}@media(max-width:720px){#mat th,#mat td{padding:7px 1px}#mat td:first-child,#mat th:first-child{padding-left:10px;min-width:104px;font-size:13px}#mat th{font-size:11px}#mat .d{padding:2px;font-size:12px}#mat small{display:none}}#mat small,.pg small{display:block;color:var(--sub);font-size:12px}
.d{border:0;background:none;padding:2px 6px;cursor:pointer;font-size:15px}
.sev{display:inline-block;border-radius:6px;padding:2px 8px;font-size:12.5px;font-weight:700;white-space:nowrap}.sev.red{background:var(--redb);color:var(--red)}.sev.yellow{background:var(--yellowb);color:var(--yellow)}.sev.green{background:var(--greenb);color:var(--green)}
#rows b{font-weight:650}#rows .det{color:var(--sub);font-size:13.5px}#rows ul{margin:6px 0 0;padding-left:17px;font-size:13.5px}details summary{cursor:pointer;color:var(--sub);font-size:13.5px;padding:4px 0}
.th{border:1px solid var(--line);border-radius:6px;padding:0;background:none;cursor:zoom-in;display:block;overflow:hidden;width:96px;height:96px}.th img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
#sheet{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}#sheet figure{margin:0}#sheet .th{width:100%;height:200px}#sheet figcaption{font-size:12.5px;color:var(--sub);margin-top:4px}
#big{border:0;padding:0;background:#000;max-width:96vw;max-height:96vh}#big::backdrop{background:rgba(0,0,0,.8)}#big img{display:block;max-width:96vw;max-height:92vh}#empty{padding:24px;color:var(--sub)}
@media(max-width:720px){#rows thead{display:none}#rows tr{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px;border-bottom:1px solid var(--line)}#rows td{border:0;padding:0}#rows td.tx{grid-column:1/-1}#rows td.pic{grid-column:2;grid-row:1/3}#rows .th{width:72px;height:72px}}
</style></head><body><main>
<h1>우산노트 자동 QA</h1><p class="sub" id="meta"></p>
<div class="bar" role="group" aria-label="거르기"><button class="f red" data-s="red" aria-pressed="true"></button><button class="f yellow" data-s="yellow" aria-pressed="true"></button><button class="f green" data-s="green" aria-pressed="false"></button>
<select id="cat" aria-label="항목"><option value="">모든 항목</option></select><input id="q" type="search" placeholder="편 이름·내용 찾기" aria-label="찾기"></div>
<div class="scroll"><table id="rows"><thead><tr><th>등급</th><th>항목</th><th>편</th><th>내용</th><th>캡처</th></tr></thead><tbody></tbody></table><div id="empty" hidden>조건에 맞는 결과가 없습니다.</div></div>
<h2>편별 한눈에</h2><div class="scroll"><table id="mat"><thead></thead><tbody></tbody></table></div>
<h2>캡처 시트</h2><div id="sheet"></div>
<h2>읽는 법</h2><p class="sub">🔴 심각: 열리지 않음·오류·겹침처럼 바로 고칠 것. 🟡 개선: 규칙과 다르거나 사람이 확인할 것. 화면은 GPU 없는 서버(소프트웨어 렌더러)에서 찍으므로 실제 휴대폰의 속도·발열·터치감과 특정 GPU에서만 생기는 타일 깜빡임은 여기서 나오지 않을 수 있습니다. 점토 점수는 재질 설정과 무늬 없는 면의 비율로 낸 참고값입니다.</p>
<dialog id="big"><img alt=""></dialog>
</main><script>
/*DATA*/
const $=s=>document.querySelector(s),N={red:'심각',yellow:'개선',green:'정상'},D={red:'🔴',yellow:'🟡',green:'🟢'},on=new Set(['red','yellow']);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const page=p=>{const m=/^(.*) \((.+)\)$/.exec(p),d=el('span','pg');if(m){d.append(m[1],el('small','',m[2]))}else d.textContent=p;return d};
const thumb=(k,a)=>{const b=el('button','th'),i=el('img');i.src=IMG[k];i.alt=a;i.loading='lazy';b.append(i);b.setAttribute('aria-label',a+' 크게 보기');b.onclick=()=>{$('#big img').src=IMG[k];$('#big').showModal()};return b};
$('#big').onclick=()=>$('#big').close();
$('#meta').textContent=`${META.time} · ${META.base} · 범위 ${META.scope_ko} · ${META.pages}편 × 2화면 · 주소 ${META.links.checked??0}개 · MP3 ${META.audio.files??0}개 · 자막 ${(META.subs.records??0).toLocaleString()}묶음`;
CATS.forEach(c=>$('#cat').append(new Option(c,c)));
function draw(){const q=$('#q').value.trim().toLowerCase(),c=$('#cat').value,tb=$('#rows tbody');tb.textContent='';let n=0;
 for(const r of ROWS){if(!on.has(r.sev)||c&&r.cat!==c||q&&!(r.page+r.title+r.detail+r.items.join()).toLowerCase().includes(q))continue;n++;
  const tr=el('tr'),a=el('td'),b=el('td','',r.cat),p=el('td'),t=el('td','tx'),s=el('td','pic');a.append(el('span','sev '+r.sev,D[r.sev]+' '+N[r.sev]));p.append(page(r.page));t.append(el('b','',r.title));
  if(r.detail)t.append(el('div','det',r.detail));
  if(r.items.length){const u=el('ul');r.items.forEach(x=>u.append(el('li','',x)));if(r.more)u.append(el('li','','그 밖에 '+r.more+'건'));if(r.items.length>3){const d=el('details');d.append(el('summary','','자세히 '+(r.items.length+r.more)+'건'),u);t.append(d)}else t.append(u)}
  if(r.shot)s.append(thumb(r.shot,r.page));tr.append(a,b,p,t,s);tb.append(tr)}
 $('#empty').hidden=n>0}
document.querySelectorAll('.f').forEach(b=>{const s=b.dataset.s;b.textContent=`${D[s]} ${N[s]} ${META.counts[s]}`;b.onclick=()=>{on.has(s)?on.delete(s):on.add(s);b.setAttribute('aria-pressed',on.has(s));draw()}});
$('#q').oninput=$('#cat').onchange=draw;draw();
{const h=el('tr');h.append(el('th','','편'));CATS.forEach(c=>h.append(el('th','',c)));$('#mat thead').append(h);
 for(const[p,m]of MAT){const tr=el('tr'),a=el('td');a.append(page(p));tr.append(a);CATS.forEach(c=>{const d=el('td');if(m[c]){const b=el('button','d',D[m[c]]);b.setAttribute('aria-label',c+' '+N[m[c]]);b.onclick=()=>{on.add(m[c]);document.querySelector(`.f[data-s=${m[c]}]`).setAttribute('aria-pressed','true');$('#q').value=p;$('#cat').value=c;draw();scrollTo({top:0})};d.append(b)}tr.append(d)});$('#mat tbody').append(tr)}}
SHEET.forEach(s=>{const f=el('figure');f.append(thumb(s.img,s.page+' '+s.view),el('figcaption','',s.page+' · '+s.view));$('#sheet').append(f)});
</script></body></html>
"""


# ────────────────────────────── 실행 ──────────────────────────────
class Quiet(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def do_GET(self):
        """MP3 를 중간부터 재생하려면 Range 요청에 206 으로 답해야 한다(실제 서버와 같다)"""
        m, f = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range') or ''), self.translate_path(self.path)
        if not m or not os.path.isfile(f):
            return super().do_GET()
        n = os.path.getsize(f)
        a, b = int(m[1]), min(int(m[2] or n - 1), n - 1)
        if a > b:
            self.send_error(416); return
        self.send_response(206)
        for k, v in (('Content-Type', self.guess_type(f)), ('Content-Range', 'bytes %d-%d/%d' % (a, b, n)), ('Accept-Ranges', 'bytes'), ('Content-Length', str(b - a + 1))):
            self.send_header(k, v)
        self.end_headers()
        with open(f, 'rb') as h:
            h.seek(a)
            try:
                self.wfile.write(h.read(b - a + 1))
            except OSError:
                pass


def serve(root):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d' % srv.server_port


def run(args):
    t0 = time.time()
    root = os.path.abspath(args.root)
    pages = discover(root, args.scope, args.only)
    if not pages:
        sys.exit('검사할 페이지가 없습니다: --scope %s --only %s' % (args.scope, args.only))
    if args.shard:                                               # 1/9 … 9/9: 브라우저 검사만 나눠서
        i, n = map(int, args.shard.split('/'))
        pages = pages[i - 1::n]
    srv = None
    base = args.base.rstrip('/')
    if args.local:
        srv, base = serve(root)
    R = Report()
    print('대상 %d편 · %s' % (len(pages), base), flush=True)
    if args.shard:
        store = asyncio.run(run_browser(R, args, base, pages)) if pages else {}
        if i == 1 and args.scope == 'all':
            asyncio.run(corner_spec(args, R, base, root))
            asyncio.run(sound_spec(args, R, base, root))
            asyncio.run(fpv_spec(args, R, base, root))
            asyncio.run(tone_spec(args, R, base, root))
            asyncio.run(leak_spec(args, R, base, root))
        os.makedirs(args.out, exist_ok=True)
        json.dump(dict(rows=R.rows, sheet=R.sheet, store={k: dict(data=v.get('data'), clay=v.get('clay'), mobile=dict(shot=v.get('mobile', {}).get('shot'))) for k, v in store.items()},
                       img={k: base64.b64encode(v).decode() for k, v in R.img.items()}),
                  open(os.path.join(args.out, 'part_%d.json' % i), 'w', encoding='utf-8'), ensure_ascii=False)
        if srv:
            srv.shutdown()
        return R, Counter(x['sev'] for x in R.rows)
    if args.timeline or args.spec:
        check_timeline(R, root, pages)
        coast_static(R, root, pages)
        route_static(R, root, pages)
    if args.timeline:
        if srv:
            srv.shutdown()
        for x in sorted(R.rows, key=lambda x: (x['page'], x['title'])):
            print('%s %s · %s%s%s' % ({RED: '🔴', YEL: '🟡', GRN: '🟢'}[x['sev']], x['title'], x['page'], '\n   (' + x['detail'] + ')' if x['detail'] else '', ''.join('\n      ' + i for i in x['items']) + ('\n      … %d건 더' % x['more'] if x['more'] else '')))
        cnt = Counter(x['sev'] for x in R.rows)
        print('연표 검사 T03~T09 · 해안선 M06: 🔴 %d · 🟡 %d · 🟢 %d · %.1f초' % (cnt[RED], cnt[YEL], cnt[GRN], time.time() - t0))
        if cnt[RED]:
            sys.exit(1)
        return R, cnt
    if args.spec:
        asyncio.run(run_browser(R, args, base, [p for p in pages if p['kind'] in ('main', 'map') or p['path'] == SPEC_WORK]))
        old_mark_static(R, root)
        note_static(R, root)
        loader_spec(root, R)
        color_spec(root, R)
        axis_static(R, root)
        pwa_static(R, root)
        sign_static(R, root)
        back_static(R, root)
        ask_static(R, root)
        touch_static(R, root)
        film_clock_static(R, root)
        film_voice_static(R, root)
        custom_static(R, root)
        zen_static(R, root)
        films_static(R, root)
        tone_static(R, root)
        corner_static(R, root)
        engine_static(R, root)
        asyncio.run(corner_spec(args, R, base, root))
        asyncio.run(sound_spec(args, R, base, root))
        asyncio.run(fpv_spec(args, R, base, root))
        asyncio.run(tone_spec(args, R, base, root))
        asyncio.run(leak_spec(args, R, base, root))
        miss, extra = check_sync(root)
        if srv:
            srv.shutdown()
        for x in sorted(R.rows, key=lambda x: x['title']):
            print('%s %s%s%s' % ({RED: '🔴', YEL: '🟡', GRN: '🟢'}[x['sev']], x['title'], ' · ' + x['page'] if re.match(r'[SV]\d\d |T0[3-7] ', x['title']) else '', ''.join('\n      ' + i for i in x['items'][:12])))
        print('CLAUDE.md 8장과 번호 일치' if not miss and not extra else '🔴 CLAUDE.md 에 없는 번호 %s · 검사기에 없는 번호 %s' % (miss, extra))
        if any(x['sev'] == RED for x in R.rows) or miss or extra:
            sys.exit(1)
        return R, Counter(x['sev'] for x in R.rows)
    links = {}
    if not args.only:
        print('① 링크', flush=True)
        links = check_links(R, base, root, pages, args.scope, args.local)
    print('② 브라우저', flush=True)
    if args.merge:
        store = {}
        for f in sorted(glob.glob(os.path.join(args.merge, '**', 'part_*.json'), recursive=True)):
            d = json.load(open(f, encoding='utf-8'))
            R.rows += d['rows']; R.sheet += d['sheet']; store.update(d['store'])
            R.img.update({k: base64.b64decode(v) for k, v in d['img'].items()})
        for pg in pages:
            if pg['path'] not in store and not any(x['page'].endswith('(%s)' % pg['path']) for x in R.rows):
                R.add('실행', RED, '%s (%s)' % (pg['name'], pg['path']), '브라우저 검사 결과가 없음', '이 편을 맡은 작업이 중간에 끝났습니다. 다시 실행해 보세요.')
    else:
        store = asyncio.run(run_browser(R, args, base, pages))
    if args.scope == 'all' and not args.only:
        old_mark_static(R, root)
        note_static(R, root)
        loader_spec(root, R)
        color_spec(root, R)
        axis_static(R, root)
        pwa_static(R, root)
        sign_static(R, root)
        back_static(R, root)
        ask_static(R, root)
        touch_static(R, root)
        film_clock_static(R, root)
        film_voice_static(R, root)
        custom_static(R, root)
        zen_static(R, root)
        films_static(R, root)
        tone_static(R, root)
        corner_static(R, root)
        engine_static(R, root)
    if not args.merge and (not args.only or args.scope == 'all'):
        asyncio.run(corner_spec(args, R, base, root))
        asyncio.run(sound_spec(args, R, base, root))
        asyncio.run(fpv_spec(args, R, base, root))
        asyncio.run(tone_spec(args, R, base, root))
        asyncio.run(leak_spec(args, R, base, root))
    route_static(R, root, pages)
    print('③ 자막', flush=True)
    subs = check_subs(R, root, pages, store)
    coast_static(R, root, pages)
    check_timeline(R, root, pages, film_text=False)               # 영상 자막의 5개국어는 바로 위 check_subs 가 이미 봤다
    R.add('규격', GRN, '사이트 전체', '사람이 승인한 검사 예외 %d건' % len(EXEMPT), 'CLAUDE.md 8장', ['%s %s %s: %s' % e for e in EXEMPT])
    print('④ 음성', flush=True)
    audio = check_audio(R, root, pages, store, base, args.scope, args.only)
    if srv:
        srv.shutdown()
    meta = dict(version=VERSION, time=datetime.now(KST).strftime('%Y-%m-%d %H:%M KST'), base='저장소 파일(배포 전 로컬)' if args.local else base,
                scope=args.scope, scope_ko={'all': '전체', 'maps': '지도만', 'works': '명작관·스페셜만'}[args.scope] + (' · ' + args.only if args.only else ''),
                pages=len(pages), links=links, subs=subs, audio={k: v for k, v in audio.items() if k != 'loudness'}, loudness=audio.get('loudness', {}),
                clay={p['path']: (store.get(p['path'], {}).get('clay') or {}).get('score') for p in pages},
                page_order=['%s (%s)' % (p['name'], p['path']) for p in pages], seconds=int(time.time() - (args.started or t0)))
    cnt = write_report(R, args.out, meta)
    print('🔴 %d · 🟡 %d · 🟢 %d · %d초 → %s/qa_report.html' % (cnt[RED], cnt[YEL], cnt[GRN], meta['seconds'], args.out), flush=True)
    return R, cnt


def selftest(args):
    """버그를 일부러 심은 작은 사이트를 만들어 검사기가 모두 잡는지 본다. 하나라도 놓치면 실패."""
    from PIL import Image
    d = tempfile.mkdtemp(prefix='usanqa_')
    w = lambda p, s, m='w': (os.makedirs(os.path.dirname(os.path.join(d, p)), exist_ok=True), open(os.path.join(d, p), m, **({} if 'b' in m else {'encoding': 'utf-8'})).write(s))
    head = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s — 우산노트</title><style>body{margin:0;background:#445;color:#fff}</style></head><body>'
    w('CLAUDE.md', '\n'.join('| %s | x |' % k for k in SPEC if k != 'H05') + '\n| H99 | x |\n')
    w('favicon.ico', b'', 'wb')                                   # 크롬이 스스로 찾는 파일. 없으면 정상 페이지에 404 가 찍힌다
    w('assets/usannote-loader.js', 'var tail = 0, K = { ringR: [[16.4, 64]] };')
    w('assets/usannote-logo-live.js', 'var G = 88; var WET = 1, HOP = .17; var TICK = [.56, .84, 1.12]; this.flap = function () {};')
    w('assets/shell/usn-shell.css', '\nhtml.usn .usn-wm.usn-wm{ position:absolute; bottom:var(--usn-wb); border:0; background:transparent; transition:none; translate:none; }')
    li = lambda n: '<li data-bm="%s"><a href="%s.html"><h3>%s</h3></a></li>' % (n, n, n)
    w('index.html', head % '메인' + '''<div id="brandLocal">우산노트</div><button id="langPill"><style>#langPill::after{content:"";width:0;height:0;border:4px solid transparent;border-top:5px solid #000}</style>언어</button>
<style>.badround{border-radius:13px}</style><select id="oldsel"><option>가</option></select><div class="card acc" data-bm="k1"><button aria-label="공유하기">↗</button></div>
<div id="sci3"><ul>''' + li('dup1') + li('b') + '</ul></div><span id="sci3N">7편</span><div id="mus3"><ul>' + li('dup1') + '</ul></div><span id="mus3N">1편</span><span id="mw3N">1</span>' + '''
<nav id="axis" style="position:relative;width:300px;height:30px"><a data-bm="bad-map"><b class="ax-name" style="display:block;width:30px;overflow:hidden;white-space:nowrap">아주 긴 작품 이름</b><i style="position:absolute;left:100px;width:40px;height:5px;background:#123456"></i></a><span>500</span></nav><div id="trackPanel"><button id="trackNow" data-trk="all" style="height:30px;padding:0">통합</button><div id="trackMenu"><button class="trk-opt" data-trk="all" style="height:20px;padding:0"><span class="trk-dot"></span>통합</button></div></div>
<button data-sub="wars" data-mark-theme="world" style="display:none">w</button><button id="hdrAmb">a</button><button id="ambientCtlBtn">c</button><div style="position:fixed;left:0;top:700px;width:200px;height:60px;overflow:auto"><div id="ambSt" style="padding-top:40px"><button class="amb-chip">바늘+숫자</button><button class="amb-chip">바늘만</button><button class="amb-chip">숫자만</button><button class="amb-chip">숨김</button></div></div>''' + '<p>화면 흔들림 CLS −97%</p><a href="gone.html">x</a><img src="img/none.webp"><div style="width:700px;height:20px">넓음</div></body></html>')
    scene = "{title:'장면',lede:'가나다라마바사아자차카타파하',quote:{t0:1,t1:99}}"
    w('bad-map.html', head % '나쁜 지도' + '''<!-- assets/shell/usn-zen.js --><script data-episode="episodes/badmap/episode.json"></script><span style="position:fixed;right:4px;top:400px">장면을 이해하기 위한 모식 재현</span><button class="usn-gear-b" style="position:fixed;right:0;top:396px;width:44px;height:30px">⚙</button><div class="usn-cap"><button data-k="rot" aria-label="가로·세로 전환">↻</button></div><div class="usn-quad" style="position:fixed;right:10px;bottom:90px;width:80px;height:80px">2×2</div><i data-usn-fpv style="position:fixed;left:0;bottom:200px;width:60px;height:20px;pointer-events:none">FPV</i><button aria-label="탐험 모드" onclick="document.getElementById('gvPlay').remove()">탐험</button><button id="gvPlay" aria-label="재생" style="height:20px;padding:0">재생</button>
<svg class="oldwm" width="30" height="30" viewBox="0 0 64 64"><path fill="#F4C95D" d="M14 38c0-10 8-18 18-18s18 8 18 18z"/></svg><svg id="oldsign" width="30" height="30" viewBox="0 0 34 36"><path style="fill:#EDBE4F" d="M3 24C3 15.5 9 10.5 17 10.5S31 15.5 31 24z"/></svg>
<div id="box" style="position:fixed;inset:60px 0 0;background:#aab"></div><div id="mapbox" style="position:fixed;left:0;top:300px;width:200px;height:90px;border-radius:18px 18px 0 0;pointer-events:none"></div><div id="descHead" style="position:absolute;left:0;top:500px;width:300px"><b>설명</b><button id="descMinus" style="margin-left:150px">−</button><button id="descReset">↺</button><button id="descPlus">+</button></div><div style="position:fixed;right:20px;bottom:30px"><p id="cap" style="width:200px;margin:0">자막</p><span class="usn-wm" style="position:absolute;border:2px solid #E5B94C;background:#0E1E36"><i class="usn-umb usan-bare"><svg width="24" height="21" viewBox="0 2 64 56"><path fill="#56779B" d="M8 30h48z"/></svg></i><b>usannote.com</b></span></div><script>
setInterval(function(){var m=document.getElementById('mapbox');m.style.height=m.style.height==='90px'?'130px':'90px'},300);
try{speechSynthesis.speak(new SpeechSynthesisUtterance('x'))}catch(e){}
var n=0;setInterval(function(){n++;document.getElementById('box').style.background=n%8===0?'#000':(n%2?'#aab':'#aac')},130);
window.ROME={SCENES:[''' + scene + '''],scene:function(i,l){return l==='ko'?this.SCENES[0]:l==='en'?{title:'Scene',lede:'한국어 그대로'}:l==='ja'?{title:'',lede:'シーンです'}:{title:'场景',lede:'这个场景说明'}}};
window.USANNOTE_HYBRID_CONFIG={audio:{base:'audio/bad/',prefix:'s-',pad:2,ext:'.mp3'}};window.__qaStub=1;window.__playBad=''' + json.dumps(PLAY.BAD) + ''';window.__viewBad=''' + json.dumps(VIEW.BAD) + ''';setInterval(function(){window.__SEALOG&&__SEALOG.push({k:'fleet1/0',d:-1},{k:'army2',n:5,sea:2})},200);window.USAN_MON={items:[],build:20,state:function(){return{list:[{id:'badtower',on:true,p:.4,far:20,w:63,h:60,ship:false}]}}};setTimeout(function(){throw new Error('심은 오류')},50);console.error('심은 콘솔 오류')</script></body></html>''')
    w('museum/bad-3d.html', head % '나쁜 작품' + '<canvas id="c" width="300" height="300"></canvas><script>var a=[["배 800만 척","8 million ships","船8,000,000隻です","船8,000,000艘","船8,000,000艘"],["군사 83만 명","830,000 men","兵 820,000 人","軍隊830,000人","军队830,000人"]];</script></body></html>')
    w('museum/clay-3d.html', head % '점토 작품' + '''<canvas id="g" width="1440" height="900" style="width:100vw;height:100vh"></canvas><script>
var g=document.getElementById('g').getContext('webgl',{preserveDrawingBuffer:true}),p=g.createProgram();[[35633,'attribute vec2 a;varying vec3 vN;void main(){vN=vec3(a,.5);gl_Position=vec4(a,0.,1.);}'],[35632,'precision mediump float;varying vec3 vN;void main(){gl_FragColor=vec4(vec3(.95,.75,.6)*(.8+.1*dot(vN,vec3(.3,.4,.8))),1.);}']].forEach(function(x){var s=g.createShader(x[0]);g.shaderSource(s,x[1]);g.compileShader(s);g.attachShader(p,s)});
g.linkProgram(p);g.useProgram(p);var v=[],i;for(i=0;i<40;i++)v.push(-1,-1,3,-1,-1,3);g.bindBuffer(34962,g.createBuffer());g.bufferData(34962,new Float32Array(v),35044);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,5126,false,0,0);g.drawArrays(4,0,120)</script></body></html>''')
    # C01: 지도는 세계사에 적고 표에는 전쟁(burgundy), 스페셜은 색 값이 틀림, 점토 작품은 어디에도 없음, 작품은 다른 색 영상을 부름
    CLIP['burgundy'][2].append('bad-map'); CLIP['teal'][2].append('bad-3d')
    w('assets/theme-map.json', json.dumps(dict(categories=dict(world=dict(clip='navy', color='#56779B', band='#132336', topic='world', works=['bad-map']), sci=dict(clip='teal', color='#5C8468', band='#102428', topic='science', works=['bad-3d'])))))
    w('museum/badloader.html', head % '번진 로딩' + '<!-- usannote-loader.js --><style>svg{fill:none;stroke:currentColor;stroke-width:1.8}@keyframes usl-s{to{opacity:.5}}#usLoader{color:#a8f}.usl-s svg{animation:usl-s 9s}</style><div id="usLoader"><div class="usl-s"><svg width="9" height="9"></svg></div><div class="usl-z"><svg viewBox="-.5 -.5 1 1" width="12" style="fill:currentColor"><path d="M-.2 0h.4v.3h-.4z"/></svg></div></div></body></html>')   # H11
    w('assets/S32.css', '.modal:active{background:#ff0}')
    w('assets/usannote-ask.js', 'module.exports = {AIS: [], LANGS: []};')   # S29: 주소도 링크 속성도 없는 가짜. 나쁜 쪽들은 부르지도 않는다
    w('sw.js', "var MEDIA = /\\.(mp4)$/i; self.addEventListener('install', function () {});")      # P01: mp3 를 빼먹은 서비스 워커. manifest.json 과 사이트맵은 일부러 두지 않는다
    w('favicon.ico', b'', 'wb')                                 # 일반 크롬은 스스로 찾는다. 없으면 정상 페이지에 404 가 찍힌다
    w('favicon.ico', '')   # 크롬이 스스로 찾는 파일. 없으면 정상 페이지가 가끔 404 로 잡힌다
    w('specials/bad-3d.html', head % '나쁜 스페셜' + '<meta name="usan-theme" content="world"><div role="dialog" hidden></div><script>addEventListener("popstate",function(){})</script><!-- usannote_intro_gold.mp4 --><button id="play" aria-label="재생">재생</button><div id="uwb"><div class="uwb-box usn-morph is-open" style="position:fixed;top:40px;right:60px;width:160px;height:90px"><button class="usn-gear-b" style="position:absolute;top:0;right:0;width:52px;height:52px" onclick="this.n=!this.n;this.firstChild.style.rotate=this.n?&quot;90deg&quot;:&quot;0deg&quot;"><svg style="transition:rotate .42s"></svg></button><i class="usn-gear-plate" style="display:block;width:160px;height:90px"></i></div></div><div id="filters" style="position:fixed;top:180px">시대</div><small style="position:fixed;right:8px;bottom:8px">usannote.com</small></body></html>')
    for l in LANGS:
        w('specials/bad/%s.srt' % l, '1\n00:00:01,000 --> 00:00:04,000\n%s\n\n2\n00:00:03,000 --> 00:00:05,000\n%s\n' % (({'ko': '첫 줄', 'en': 'Line'}.get(l, '一行目です' if l == 'ja' else '第一行'),) * 2))
    ff = lambda f, *a: (os.makedirs(os.path.dirname(os.path.join(d, f)), exist_ok=True), subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a, os.path.join(d, f)], check=True))
    ff('audio/bad/s-01.mp3', '-f', 'lavfi', '-i', 'sine=440:duration=6', '-af', "volume=8,volume=0:enable='between(t,2,5)'")
    ff('audio/bad/mute.mp3', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '4')
    w('audio/bad/zero.mp3', b'', 'wb')
    ff('specials/bad/audio/en/narration.mp3', '-f', 'lavfi', '-i', 'sine=440:duration=6', '-ar', '44100')
    w('specials/bad/en.srt', '1\n00:00:01,000 --> 00:00:04,000\nLine\n')
    w('specials/bad/media.json', '{"audioOffset":{"en":2.4}}')
    # A03: 네 장면. 1 맞음 · 2 시각표가 1.2초 늦음 · 3 녹음만 바뀜 · 4 시각표 없음
    burst = [(0, 1.4), (2.1, 3.0), (3.9, 6.2), (6.8, 7.5), (8.3, 10.1), (10.6, 11.4)]
    for i in range(4):
        ff('audio/badmap/scene-%02d.mp3' % (i + 1), '-f', 'lavfi', '-i', 'sine=%d:duration=11.5' % (300 + 40 * i), '-af', "volume='if(%s,1,0)':eval=frame" % '+'.join('between(t,%s,%s)' % b for b in burst))
    row = [[a, b, '이 문장은 %s 번째 말입니다.' % n, 'This is line %s.' % e, 'これは%sの文です。' % j, '這是%s句話。' % c, '这是%s句话。' % c] for (a, b), n, e, j, c in zip(burst, '첫 두 세 네 다섯 여섯'.split(), 'one two three four five six'.split(), '一つ目 二つ目 三つ目 四つ目 五つ目 六つ目'.split(), '第一 第二 第三 第四 第五 第六'.split())]
    hsh = [hashlib.md5(open(os.path.join(d, 'audio/badmap/scene-%02d.mp3' % (i + 1)), 'rb').read()).hexdigest()[:8] for i in range(4)]
    w('episodes/badmap/episode.json', json.dumps(dict(audio=dict(narration={'*': '../../audio/badmap/scene-{nn}.mp3'}, cues=dict(ko=[row, [[r[0] + 1.2, r[1] + 1.2] + r[2:] for r in row][:5], row], md5=[hsh[0], hsh[1], '00000000'])),
                                                   scenes=[dict(lede='짧다. 이 문장은 앞 문장보다 훨씬 길어서 읽는 데 시간이 오래 걸린다.', points=['끝.'], exam='')] * 3 + [dict(lede='짧다. 이 문장은 앞 문장보다 훨씬 길어서 읽는 데 시간이 오래 걸린다.', points=['끝.'], exam='', pins=[dict(id='m1', ll=[10, 50], name='이음새')], arrows=[dict(ll=[[6, 50], [9.9, 50]], color='gold'), dict(ll=[[10.1, 50], [14, 50]], color='gold')])], slug='bad-map'), ensure_ascii=False))   # M05: 핀 앞뒤에서 끊긴 길
    COSMIC.add('bad-3d')
    w('badfilm-3d.html', head % '나쁜 시계' + '<script>window.__U3D={};function tick(now){ clockT+=1; }</script><button id="u3dPlay" style="position:fixed;left:100px;top:300px;width:60px;height:60px" onclick="var a=new Audio(\'audio/badmap/scene-01.mp3\');a.muted=true;a.play();document.getElementById(\'u3dSound\').setAttribute(\'aria-pressed\',\'true\')">▶</button><button id="u3dSound" aria-pressed="false">소리</button></body></html>')      # A04: 나레이션을 따르지 않는 영상 · A06: 그림만 켜지고 무음
    film = lambda d, h, n=2: json.dumps(dict(voice=dict(file='audio/badmap/scene-01.mp3', md5=h), hook=dict(dur=0), scenes=[dict(dur=99, beats=[dict(at=round(r[0] + d - .3, 2), say=[[round(r[0] + d, 2), round(r[1] + d, 2)]], captions=['가'] * (n if k == 1 else 1)) for k, r in enumerate(row[:5])])]))
    for x, t in (('', film(1.2, hsh[0], 1)), ('.en', film(0, '00000000', 1)), ('.ja', film(0, hsh[0], 1)), ('.zh-tw', film(0, hsh[0]))):    # A05: 1.2초 밀림 · 바뀐 녹음 · 같은 녹음인데 다른 시각 · 시각이 모자람
        w('badfilm-timeline-v2%s.json' % x, t)
    # T03~T07: 일부러 어긴 연표 원본. 육지는 경도 0~40 · 위도 20~60 네모 하나
    A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
    def enc(v):
        v, o = v * 2 if v >= 0 else -v * 2 - 1, ''
        while v > 31:
            o += A64[v & 31 | 32]; v >>= 5
        return o + A64[v]
    five = lambda ko, en, ja, tw, cn: dict(zip(LANGS, (ko, en, ja, tw, cn)))
    pin = lambda name, year, ll, exam='', txt=None, place='': dict(name=name, short=name, year=year, yearTxt=txt or year, ll=ll, exam=exam, link='', place=place)
    w('episodes/bad/episode.json', json.dumps(dict(
        geo=dict(land=''.join(map(enc, (0, 2000, 4000, 0, 0, 4000, -4000, 0)))), audio=dict(narration={'*': '../../audio/badmap/scene-{nn}.mp3'}),
        scenes=[dict(year='BC 300~BC 400', tagYear='기원전 211 — 330년', title='시험 장면', lede='로마가 이탈리아에서 일어섰다', exam='병사 이야기', pins=[
            pin('거꾸로 도시', '100', [25, 130]), pin('하틴 전투', '1178', [10, 30], '1178년 하틴 전투가 벌어졌다.'), pin('내륙 도시', '1200', [-30, 40]), pin('먼 해전', '1200', [20, 40]),
            pin('미래 도시', '1400', [12, 41], '1400년에 세웠고 1453년 이스탄불이 되었다.'), pin('기원전 도시', 'BC 300', [13, 42], '이 도시는 290년에 무너졌다.'), pin('가나 조약', '1500', [14, 43]), pin('정상 도시', '1500~1510', [15, 44], '1500년에 세워 1510년에 커졌다.')]),
                dict(year='1700', title='다음', pins=[pin('가나 조약', '1520', [14, 43])])],
        reveal=dict(scenes=[dict(steps=[[0, ['1700년', '1700', '1700年', '1700年', '1700年'], ['첫 글이다.', 'First.', '最初の文です。', '第一句話。', '第一句话。']], [50, ['1650년', '1650', '1650年', '1650年', '1650年'], ['둘째 글이다.', 'Second.', '二つ目の文です。', '第二句話。', '第二句话。']]])]),
        i18n={l: dict(scenes=[dict(tagYear=t, lede=x, exam=e)]) for l, t, x, e in (('en', '211–330 BC', '', '20k soldiers'), ('ja', '紀元前211〜紀元後330年', 'ローマの始まり', '兵士の話'), ('zh-TW', '西元前211—西元330年', '罗马的开始这里', '士兵的故事'), ('zh-CN', '公元前211—公元330年', '罗马的开始', '士兵的故事'))}), ensure_ascii=False))
    w('bad-timeline.json', json.dumps(dict(scenes=[dict(id='s', range=dict(ko='1600 — 1650년', en='1600 – 1650'), beats=[dict(year=1610, label=dict(ko='가'), name=dict(ko='정상'), captions=[dict(ko='1610년에 시작했다')], pin=[10, 30]), dict(year=1605, label=dict(ko='나'), name=dict(ko='순서'), captions=[dict(ko='1606년에 결국 패배했다')], pin=[11, 31]), dict(year=1700, label=dict(ko='가'), name=dict(ko='밖'), captions=[], pin=[30, 50])])]), ensure_ascii=False))
    w('scripts/qa_rules/transcripts/bad.json', json.dumps(dict(scenes=[dict(no=1, duration=14.0, caption=['1492년 10월 12일에 90명이 닿았다.', '끝이다.'], heard=['천사백구십이 년 시월 십일일에 아흔 명이 닿았다.'.replace('아흔', '구십')])])))
    w('tl/timeline_checks.json', json.dumps(dict(words={}, limits={}, checks=[dict(id='X1', type='fact_year', re='가', year=1, bad='가', ok='가', src='x'), dict(id='X2', type='모름'), dict(id='X3', type='place', re='가'), dict(id='X4', type='text', lang='ko', re='(', bad='(', ok='', src='x')])))
    sp = lambda t: [x[:2] + (x[3],) for x in year_spans(t)]
    tl = [sp('BC 4~AD 30') == [(-4, 30, '')], sp('기원전 336~334년') == [(-336, -334, '')], sp('211 BC – AD 330') == [(-211, 330, '')], sp('1592–98') == [(1592, 1598, '')], sp('September 17 – October 6, 1939') == [(1939, 1939, '')], sp('BC 264 · 241') == [(-264, -264, ''), (-241, -241, '')],
          sp('11~14세기') == [(1001, 1400, '')], sp('기원전 108~1세기') == [(-108, -1, '')], sp('475년 (장수왕 63년)') == [(475, 475, '')], sp('1945年9月2日 午前9時頃') == [(1945, 1945, '')], sp('1095.11.18~28') == [(1095, 1095, '')], sp('1700~1600') == [(1700, 1600, 'inv')], sp('기원전 211 — 330년') == [(-211, 330, 'ad')],
          said_years('약 200년을 싸웠고 49년 뒤 끝났다(Lybyer 1915)') == [], [x[0] for x in said_years('기원전 509년과 1453년 함락')] == [-509, 1453],
          key_numbers('천사백구십이 년 시월 십이일, 천이백오십만 명과 열세 척') == {('년', 1492), ('월', 10), ('일', 12), ('명', 12500000), ('척', 13)}, key_numbers('1492년 10월 12일, 1,250만 명과 13척') == {('년', 1492), ('월', 10), ('일', 12), ('명', 12500000), ('척', 13)},
          tl_hit(dict(type='fact_year', re='귀주대첩', year=1019), text='귀주대첩을 이끈 고려 문신 · 948~1031') == '',
          len(tl_load(os.path.join(d, 'tl'))[1]) == 4, tl_load()[1] == []]
    w('assets/films/usn-films.js', "var FILMS = {\n  good: { y: 2000, yt: 'abcdefghijk', ch: '공식 채널',\n    t: {} },\n  lost: { y: 1992,\n    t: {} }\n};\nvar SETS = {\n  one: ['good', 'lost', 'gone']\n};\nvar u = 'https://www.youtube.com/results?search_query=';\n")   # S26
    w('discovery-3d.html', head % '나쁜 영상' + '<p>⚙ 도 서명도 없는 영상 쪽</p></body></html>')   # S12·S13
    w('crusades-3d.html', head % '나쁜 십자군 영상' + "<script>var BRAND=text('usannote.com',{size:28,mark:'M32 19.15'});</script></body></html>")   # S12
    w('assets/relics/index.html', head % '나쁜 유물관' + '<style>#wm{position:fixed;left:212px;bottom:12px;color:#f4c95d}</style><a id="wm">usannote.com</a><div class="usn-wm" style="position:fixed;right:9px;bottom:9px;color:#f3e3b8;opacity:.86"><svg width="9" height="9"></svg><b>usannote.com</b></div></body></html>')   # S25 · S27
    og = Image.new('RGB', (1200, 630), '#071224')
    og.paste(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa_rules', 'old_mark_og.png')).crop((0, 0, 191, 22)), (70, 545))
    os.makedirs(os.path.join(d, 'assets/og'), exist_ok=True)
    og.save(os.path.join(d, 'assets/og/old.jpg'), quality=80)
    st = b'BT /F0 9 Tf 20 12 Td (USANNOTE | footer) Tj ET'
    w('old.pdf', b'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F0 5 0 R>>>>/Contents 4 0 R>>endobj\n4 0 obj<</Length ' + str(len(st)).encode() + b'>>stream\n' + st + b'\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n', 'wb')
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    one = lambda s, **k: bool(text_rules([('k', {'ko': s, 'en': s})], zh, **k).get('숫자 줄임'))
    t01 = [one('별동대 30만 5천 명') is False, one('Casualties passed 5 million') is False, one('인구 5M') is True, one('20k 병력') is True, one('13.8 Gyr') is True,
           one('38만 년 전', cosmic=True) is True, one('138억 년 전') is True, one('3×10⁸ m', cosmic=True) is True, one('13,800,000,000년', cosmic=True) is False]
    V = lambda i, y, lon, lat, m, t: dict(id=i, y=y, lon=lon, lat=lat, m=dict.fromkeys(LANGS, m), t=dict.fromkeys(LANGS, t))
    TL0 = tl_load()[0]
    tb = {k: ' '.join(m for _, m in v) for k, v in event_rules([
        V('a', 1258, 44.4, 33.3, '바그다드', '몽골군이 바그다드를 함락했다.'), V('b', 1258, 46.4, 33.3, '이라크 바그다드', '도시가 함락됐다.'), V('c', 166, 107.7, 16.7, '일남', '사절이 왔다.'), V('d', 166, 107.1, 16.7, '일남', '금이 닿았다.'),
        V('e', 900, 29, 41, '보스포루스', '이스탄불에 상인이 모였다.'), V('f', 1276, 120.2, 30.3, '임안', '임안이 함락되고 남송이 멸망했다.'), V('h', 215, 117.3, 31.9, '합비', '결사대 800명로 흔들었다.'), V('i', 1346, 35.4, 45, '카파', '흑사병이 번졌다.'), V('j', -332, 34.945, 33.25, '티레', '성벽이 뚫렸다.')], TL0).items()}
    fine = event_rules([V('a', 1258, 44.4, 33.3, '바그다드', '몽골군이 바그다드를 함락했다.'), V('b', 1258, 44.5, 33.3, '바그다드', '도시가 함락됐다.'), V('c', -335, 23.3, 38.3, '테베', '가을에 헐렸다.'), V('d', -1274, 32.6, 25.7, '테베', '항로와 마을이 있는 도시.'),
                        V('e', 900, 29, 41, '콘스탄티노폴리스', '지금의 이스탄불이다.'), V('f', 1279, 113, 22, '애산', '남송이 멸망했다.'), V('g', 1276, 120.2, 30.3, '임안', '남송의 수도 임안이 함락됐다.'), V('h', -338, 22.8, 38.5, '카이로네이아', '카이로네이아에서 기병 2,000명으로 이겼다.'), V('i', 1346, 35.4, 45, '카파', '역병이 번졌다.'), V('j', -332, 35.196, 33.269, '티레', '성벽이 뚫렸다.')], TL0)
    t89 = {'T09 자리·이름·멸망': all(x in tb['T09'] for x in ('baghdad-1258', '일남', '이스탄불', '남송 멸망은', '흑사병', '티레 확정 좌표')), 'T08 조사': '800명로' in tb['T08'] and '한국어 조사' in text_rules([('k', {'ko': '군사 800명로'})], zh), 'T08·T09 오탐': not any(fine.values())}
    name = text_rules([('k', {'ko': '이적', 'zh-CN': '唐朝李勣'})], zh), text_rules([('k', {'ko': '이적', 'zh-CN': '唐朝李勣'})], zh, skip=['李勣'])
    w('scripts/usan_qa.py', 'LOAD_LIMIT = 180\n'); EQA.update_lock(d)           # GUARD: 잠근 뒤 사유 없이 느슨하게
    w('scripts/usan_qa.py', 'LOAD_LIMIT = 900\n')
    a2 = argparse.Namespace(**{**vars(args), 'root': d, 'local': True, 'shard': '', 'merge': '', 'spec': False, 'timeline': False, 'scope': 'all', 'only': '', 'out': os.path.join(d, 'out')})
    R, _ = run(a2)
    txt = '\n'.join('%s|%s|%s|%s|%s' % (r['cat'], r['sev'], r['page'], r['title'], ' / '.join(r['items'])) for r in R.rows)
    want = {'GUARD': r'엔진\|red\|사이트 전체\|GUARD 기준 삭제·완화 1건.*LOAD_LIMIT: 180 → 900 \(relaxed\)', 'S38': r'규격\|red\|나쁜 지도.*\[S38\].*가로 넘침: 쪽 너비 900px.*겹침.*시야 왜곡: 그림판 800×300', 'S37': r'규격\|red\|나쁜 지도.*\[S37\].*되감김 5\.0% → 0\.0%.*지난 자막이 다시.*아이콘이 실제와 다름', 'M05': r'규격\|red\|나쁜 지도.*\[M05\] 이어지는 길이 끊김 1곳.*길 1 → 2', 'S32': r'\[S32\].*bad-map\.html: 누름 강조색을 끄지 않음.*S32\.css:1 누르는 동안 칠함 background:#ff0', 'S29': r'\[S29\].*bad-map\.html: 단추를 부르지 않음.*noopener noreferrer.*단위 검사 실패',
            '404 링크': r'링크\|red.*404', '깨진 그림': r'깨진 그림', 'pageerror': r'pageerror 1', '콘솔 에러': r'심은 콘솔 오류', '가로 넘침': r'넘침\|red.*메인.*넘침', '깜빡임': r'깜빡임\|red\|나쁜 지도',
            '재생 단추 없음': r'나쁜 작품.*재생 단추 없음', '탐험 모드 재생 단추 없음': r'탐험 모드에 재생 단추가 없음', '홈 한 줄 없음': r'메인.*가로 한 줄 단추 없음', 'S01': r'나쁜 지도.*\[S01\] 위쪽 캡슐에 화면 전환 단추가 남아 있음', 'S08 지도': r'나쁜 지도.*\[S08\] ⚙ 패널에 없는 옵션 · 화면 위에 따로 떠 있는 보조 단추.*usn-quad', 'S08 작품': r'나쁜 작품.*\[S08\] ⚙ 패널에 없는 옵션', '4×2 없음': r'나쁜 작품.*4×2 박스 없음', '접힌 ⚙ 없음': r'나쁜 작품.*접힌 ⚙ 없음', 'S11 없음': r'나쁜 작품.*\[S11\].*네모 ⚙ 없음', 'S11 위반': r'나쁜 스페셜.*\[S11\].*52×52.*펼쳐져 있음.*#filters 이 제목 줄에서 88px.*움직임이 다름.*접히지 않음', 'S11 거꾸로 도는 ⚙': r'나쁜 스페셜.*\[S11\].*⚙ 회전이 다름: 열 때 반시계', 'S11 두 번 누르기': r'나쁜 스페셜.*\[S11\].*⚙ 를 두 번 눌러도 접히지 않음', 'S18 홈': r'메인.*\[S18\].*⚙ 가 없음', 'S12 셸': r'\[S12\].*usn-shell\.js: 서명', 'S18 작품': r'나쁜 스페셜.*\[S18\].*위 40 · 오른쪽 60', 'S14 장르 색': r'나쁜 지도.*\[S14\].*⚙ 테두리가 장르 색', 'S11 도는 ⚙ 동작 줄이기': r'나쁜 스페셜.*\[S11\].*동작 줄이기에서도 ⚙ 가 돌아감',
            'H01': r'\[H01\] 한글 우산노트 워드마크 5곳', 'H02': r'\[H02\].*겹치는 작품 1편', 'H03': r'\[H03\] 편수 불일치', 'H04 화면': r'나쁜 지도.*\[H04\]', 'H04 코드': r'사이트 전체\|\[H04\].*코드 2곳', 'H04 상자': r'나쁜 지도.*\[H04\] 투명 우산에 테두리·배경이 붙음.*usn-wm: 배경.*테두리', 'H04 고정': r'나쁜 지도.*\[H04\] 서명 고정 위반.*fixed 12px', 'H04 단일 기준': r'\[H04\] 우산 단일 기준 위반.*다시 접는.*position:fixed.*로딩 화면의 우산이 공용 우산과 다름', 'H04 옛 서명': r'나쁜 지도.*\[H04\].*oldsign', 'H05': r'\[H05\] 언어 칸에 ▾',
            'H09 화면': r'메인.*\[H09\].*한국어: 막대 bad-map: 색 #123456 ≠ #56779B.*한국어: 이름 잘림 "아주 긴 작품 이름" \d+px.*한국어: 눈금 500', 'H09 범위': r'메인.*\[H09\].*한국어: 범위 단추 높이 30px < 40px.*한국어: 범위 단추에 색 점이나 ▾ 가 없음.*한국어: 범위 항목 "통합" 높이 20px.*한국어: 범위 목록: 바깥 누르기 뒤에도 닫히지 않음', 'H09 자료': r'사이트 전체\|\[H09\].*bad-map: 기간을 찾지 못함',
            'H11': r'\[H11\] 로딩 화면 번짐.*badloader\.html: 0·1 에 쪽의 스타일이 번짐: 테두리 1\.8px.*badloader\.html: svg 를 바로 움직임.*usl-s',
            'H10': r'메인.*\[H10\].*badround 13px.*\.card\.acc 0px ≠ 12px',
            'H06': r'\[H06\] 목록 카드에 공유 버튼 1개', 'H07': r'\[H07\].*잘림 20건', 'H08': r'\[H08\] 로딩 화면이 승인한 확정본과 다름.*usannote-loader\.js: 잠근 내용이 바뀜.*usannote-loader\.js: 우산 바깥의 둥근 띠.*usanSplash: 잠근 내용이 바뀜', 'S39': r'\[S39\] 지도 FPV 안내 위반.*bad-map\.html: (?:▶ 를 누르기 전부터 보임|확인하지 못함)', 'C01 색 이름': r'\[C01\].*BLOCK.*bad-map: theme-map navy ≠ 인트로·아웃트로 usannote_ burgundy', 'C01 색 값': r'\[C01\].*sci: color #5C8468 ≠ teal', 'C01 영상': r'\[C01\].*usannote_intro_gold\.mp4 ≠ teal', 'C01 탭': r'\[C01\].*홈 탭 wars: navy ≠ burgundy', 'C01 meta': r'\[C01\].*bad-3d: meta usan-theme world ≠ teal', 'C01 빠진 작품': r'\[C01\].*clay-3d: 매핑표', 'S03': r'\[S03\].*oldsel', 'S04': r'\[S04\]', 'T01 영어': r'8 million', '워터마크 없음': r'나쁜 작품.*워터마크 안 보임', '개발 수치': r'UX\|red\|메인.*CLS',
            'S40': r'사이트 전체\|\[S40\] 새 지도 화면의 연결 위반.*bad-map\.html: 승인하지 않은 편에.*exploration-map\.html: 파일 없음.*zenHideMs 가 3000 이 아님', 'S33': r'나쁜 지도.*\[S33\] 자막 커스텀\(USN_CAP\) 없음', 'S33 잠금': r'사이트 전체\|\[S33\] 🔒 사용자 커스텀 기능이 빠지거나 바뀜.*usn-caption\.js: 파일 없음', 'S34': r'나쁜 지도.*\[S34\] 유물 팝업\(USN_HERITAGE\) 없음', 'S34 자료': r'\[S34\] 유물 자료: 원본과 다르거나 없음', 'S35': r'나쁜 지도.*\[S35\]', 'S36': r'나쁜 지도.*\[S36\] 추천작 카드\(USN_NEXT\) 없음',
            'S27': r'\[S27\] 바로 재생되지 않는 추천 영화 3건.*lost: 재생할 영상 ID 가 없음.*검색 결과로 나가는 링크.*없는 이름 gone', 'S23 화면': r'메인.*\[S23\].*붙이지 않음', 'S23 직접': r'\[S23\].*specials/bad-3d\.html: 방문 기록을 직접', 'S23 빠짐': r'\[S23\].*specials/bad-3d\.html: 창이 있는데', 'S09': r'규격\|red\|나쁜 지도.*\[S09\] ▶ 재생 단추나 접기 단추가 보이지 않음.*높이 \d+px', 'S10': r'규격\|red\|나쁜 지도.*\[S10\] 상단 바 1열 고정 위반', 'S12': r'사이트 전체.*\[S12\].*화면 서명 채움 없음', 'S12 십자군': r'사이트 전체.*\[S12\].*crusades-3d\.html: 그림 안 서명 채움 없음', 'S25': r'사이트 전체.*\[S25\].*crusades-3d\.html: 그림 안 서명이 움직이는', 'S25 화면': r'나쁜 지도.*\[S19\].*글씨가 연회색', 'S25 화면': r'나쁜 지도.*\[S19\].*글씨가 연회색', 'S25 화면': r'\[S25\] 화면의 서명 글씨가.*relics/index\.html 390×844: 글씨 색 rgb\(243, 227, 184\)', 'S28 화면': r'\[S28\].*화면\).*relics/index\.html 1440×900: 글자 "usannote\.com" #wm', 'S28 코드': r'\[S28\].*파일\).*relics/index\.html:\d+ 왼쪽 아래 자리 #wm', 'S28 따로 그림': r'\[S28\].*crusades-3d\.html:\d+ 서명을 따로 그림', 'S28 PDF': r'\[S28\].*old\.pdf: 왼쪽 아래 글자 표시 · 1쪽|\[S28\] 확인하지 못한 출력물.*old\.pdf', 'S28 공유 그림': r'\[S28\].*assets/og/old\.jpg: 왼쪽 아래에 옛 글자 표시', 'S13': r'\[S13\].*빠짐 6건', 'S15': r'나쁜 지도.*\[S15\] 장면을 넘길 때 화면이 출렁임.*지도 높이 90~130px', 'S16': r'나쁜 지도.*\[S16\].*#mapbox: 위 18px·18px ↔ 아래 0px·0px', 'S17': r'나쁜 지도.*\[S17\].*왼쪽 끝에 없음', 'S18': r'나쁜 지도.*\[S18\]', 'S19': r'나쁜 지도.*\[S19\].*position 이 absolute.*테두리',
            'S30': r'규격\|red\|나쁜 지도.*\[S30\] 3D 지구본 회전 스위치가 없음', 'S31': r'규격\|red\|나쁜 지도.*\[S31\] 사진 저장·녹화가 없음', 'S22 자리': r'규격\|red\|나쁜 지도.*\[S22\] 장면 안내 글 자리가 어긋남.*세로 5\d% 자리.*왼쪽 끝에서.*⚙ 와 겹침', 'S22 문구': r'사이트 전체\|\[S22\] 따로 적은 장면 안내 글 1곳.*bad-map\.html', 'P01': r'\[P01\].*manifest\.json 을 읽을 수 없음.*sw\.js: \.mp3 를', 'P02': r'\[P02\].*sitemap\.xml: 파일 없음', 'P03': r'\[P03\].*없는 파일 gone\.html', 'P04': r'\[P04\].*원본을 읽어 자료를 만들 수 없음', 'S24': r'나쁜 스페셜.*\[S24\].*🔍 없음', 'S26': r'메인.*\[S26\].*× 없음', 'S24 지도': r'나쁜 지도.*\[S24\].*🔍 없음', 'M01': r'나쁜 지도.*\[M01\] 육지 위에 배', 'M02': r'\[M02\] 바다 위에 병사', 'M03': r'\[M03\].*badtower 제자리에서 20px', 'M04': r'\[M04\].*설정값 20초',
            '자막 빈칸': r'빈칸.*일본어 없음', '한글 섞임': r'영어에 한글', '간체 섞임': r'번체에 간체', '숫자 줄임': r'83만', '숫자 불일치': r'830,000 ↔ 일본어 820,000', '타임코드 겹침': r'앞 자막과 1\.00초 겹침',
            '0바이트': r'0바이트 MP3 1개', '전체 무음': r'mute\.mp3: 전체가 무음', '중간 무음': r's-01\.mp3: 중간 무음', '라우드니스': r's-01\.mp3: -?[\d.]+ LUFS', '장면 길이': r'인용 자막이 99',
            'A02 형식': r'\[A02\].*형식이 다름', 'A02 시각': r'\[A02\].*목소리가 없음 1곳', 'A02 audioOffset': r'\[A02\].*audioOffset 2\.4 ≠ 0',
            'A05 밀림': r'\[A05\].*badfilm-timeline-v2\.json: [^<]*1\.2초 늦음', 'A05 녹음 교체': r'\[A05\].*v2\.en\.json: 녹음\(audio/badmap/scene-01\.mp3\)이 바뀌었는데', 'A05 다른 시각': r'\[A05\].*v2\.ja\.json: 같은 녹음', 'A05 시각 없음': r'\[A05\].*v2\.zh-tw\.json: 1장 2번째 사건의 시각',
            'A06 무음': r'\[A06\].*badfilm-3d\.html: ▶ 1탭: 소리가 나지 않음\(그림은 켜짐\)', 'A04 영상': r'\[A04\].*badfilm-3d\.html: 영상의 시계가', 'A03 밀림': r'나쁜 지도.*\[A03\] 자막과 목소리가 어긋남 2건.*2장면: 자막이 목소리보다 1\.2초 늦음', 'A03 녹음 교체': r'\[A03\].*3장면: 녹음\(scene-03\.mp3\)이 바뀌었는데', 'T03 미래 연도': r'나쁜 지도.*\[T03\].*미래 도시 · 1400년까지의 카드에 1453년', 'T03 미래의 말': r'\[T03\].*G010 · 1453년 이후의 말 "이스탄불"', 'T03 결과': r'\[T03\].*결과를 미리 말함 "결국 패배"',
            'T04 빈칸': r'\[T04\].*빈칸: 1장면 lede · 영어 없음', 'T04 간체 섞임': r'\[T04\].*언어 섞임: 1장면 lede · 번체에 간체', 'T04 축약': r'\[T04\].*숫자 줄임: 1장면 exam · 영어 "20k"', 'T05 날짜': r'\[T05\].*자막에만 12일 ↔ 녹음에만 11일', 'T05 문장 수': r'\[T05\].*자막 2 ↔ 녹음 1', 'T05 길이': r'\[T05\].*14\.0초 ↔ 지금 녹음 11\.',
            'T06 시작>종료': r'연표\|red\|나쁜 지도.*\[T06\].*시작이 종료보다 늦음 "BC 300~BC 400"', 'T06 서기 누락': r'\[T06\].*서기 표기가 없어 거꾸로 읽힘 "기원전 211 — 330년"', 'T06 언어 사이': r'\[T06\].*영어 연도가 한국어와 다름\(기원전·서기\)', 'T06 기원전 누락': r'\[T06\].*기원전 도시 · 기원전 표기 없는 해 "290년"', 'T06 확정 연도': r'\[T06\].*하틴 전투 · G001 · 1187년 이어야 하는데 1178년', 'T06 차례': r'\[T06\].*재생 1650년 · 바로 앞 글\(1700년\)보다 이른 해',
            'T06 기간 밖': r'\[T06\].*영상 s 1700 가 · 장면 기간 "1600 — 1650년" 밖의 해', 'T06 자막과 숫자': r'\[T06\].*연도 숫자와 자막의 해가 다름', 'T06 같은 사건': r'\[T06\] 편마다.*같은 사건 "가나조약"의 해가 다름', 'T07 범위': r'연표\|red\|나쁜 지도.*\[T07\].*\[25, 130\] 범위 밖 · 경도와 위도가 뒤바뀐 듯', 'T07 바다': r'\[T07\].*내륙 도시 · \[-30, 40\] 해안에서 \d+ km 떨어진 바다', 'T07 육지': r'\[T07\].*먼 해전 · \[20, 40\] 해안에서 \d+ km 안쪽 육지', 'T07 같은 지명': r'\[T07\] 편마다.*같은 지명 "가"의 자리가',
            'A03 시각표 없음': r'\[A03\] 시각표가 없어.* 1장면.*4장면: 최대 약', 'W03': r'red\|점토 작품.*\[W03\].*BLOCK'}
    miss = [k for k, rx in want.items() if not re.search(rx, txt)]
    miss += [k for k, v in t89.items() if not v]
    if not all(t01):
        miss.append('T01 규모별 숫자 규칙 %s' % t01)
    ok_q, ok_c = dict(sc=1, on=True, late=.1, box=[8, 58, 342, 106], cover=0, out=False, btn=['ux-q-star', 'ux-q-off']), dict(to=2, st=[0, 1], fade=600, jump=0, remount=[])
    if any(voice_judge([ok_q], [ok_c])) or not voice_judge([dict(ok_q, cap=False)], [ok_c])[2] or not all(voice_judge([dict(ok_q, late=.6, box=[7, 337, 383, 442], cover=26.3)], [dict(ok_c, st=[0, 4, 0], fade=0)])):
        miss.append('S20·S21·A04 판정')
    if len(zen_judge(ZEN_BAD)) != 11:
        miss.append('S40 판정 %s' % zen_judge(ZEN_BAD))
    cell = lambda n, *r: dict(n=n, r=list(r), i=[(r[0] + r[2]) / 2 - 8, (r[1] + r[3]) / 2 - 8, (r[0] + r[2]) / 2 + 8, (r[1] + r[3]) / 2 + 8], hit=4, mid=True)
    r5 = lambda y=10, **k: dict(dict(W=390, head=[0, 0, 390, 68], plate=[12, y, 378, y + 48], brand=[], cells=[cell(n, 13 + 72.8 * i, y + 1, 85.8 + 72.8 * i, y + 47) for i, n in enumerate(('단어장', '멍 때리기', '언어', '⚙', '×'))]), **k)
    old22 = r5(plate=[286, 12, 378, 68], cells=[cell('단어장', 287, 13, 313.5, 39.5), cell('멍 때리기', 287, 40.5, 313.5, 67), cell('언어', 314.5, 40.5, 341, 67), cell('⚙', 312, 12, 342, 42), cell('×', 342, 13, 377, 67)])
    if row_bad(r5()) or len(row_bad(old22)) < 5 or '1.0px' not in ' '.join(row_bad(r5(21))) or '이름' not in ' '.join(row_bad(r5(brand=[['이름', [79, 16, 186, 39]]]))):
        miss.append('S26 한 줄 판정')
    snd = lambda t, icon=True, sync=True, voice=True, muted=False: dict(icon=icon, sync=sync, voice=voice, els=[dict(paused=False, muted=muted, vol=1, t=t)])
    off = dict(snd(0), icon=False)
    if sound_judge(off, [('x', snd(1), snd(2))]) or not all(len(sound_judge(*z)) == 1 for z in ((snd(0), [('x', snd(1), snd(2))]), (off, [('x', snd(1), snd(1))]), (off, [('x', snd(1), snd(2, icon=False))]), (off, [('x', snd(1), snd(2, sync=False))]), (off, [('x', snd(1, voice=False), snd(2, voice=False))]))):
        miss.append('A06 판정')
    fp = lambda a, z, **k: dict(dict(before=0, text='FPV OFF', log=[[t, 1 if a <= t < z else 0] for t in range(0, 8000, 100)]), **k)
    if fpv_judge(fp(200, 4400)) or not all(len(fpv_judge(x)) == 1 for x in (fp(200, 9000), fp(200, 1500), fp(2000, 6000), fp(200, 7500), fp(200, 4400, before=1), fp(200, 4400, text='1인칭'))):
        miss.append('S39 판정')
    tm = lambda h, t: 'rgb(%s)' % ','.join(str(round(x * t + y * (1 - t))) for x, y in zip(tone_rgb(h), (20, 12, 16)))
    tn = lambda segs=('#46858C', '#56779B', '#5C8468', '#84709A'), on=.85, off=.22, **k: dict(dict(cat='#A3625A', base='rgb(20,12,16)', seg=list(segs), champ='#D2AB63', bar=True, part=[[tm(h, off), tm(h, on)] for h in segs], knob='rgb(210,171,99)', play='rgb(210,171,99)'), **k)
    if tone_judge(tn(), '#A3625A') or not all(tone_judge(x, '#A3625A') for x in (tn(('#46858C', '#56779B', '#A3625A', '#84709A')), tn(('#E06D53', '#56779B', '#5C8468', '#84709A')), tn(on=1), tn(off=.5), tn(knob='rgb(255,212,59)'), tn(pop='rgb(18,36,64)'), tn(bar=False))):
        miss.append('S41 판정')
    lit = lambda *v: luma_judge([(i, x) for i, x in enumerate(v)])
    if [len(lit(120, 121, 3, 122, 121)), len(lit(60, 61, 30, 60, 61)), len(lit(60, 61, 130, 60, 61)), len(lit(90, 90, 30, 30, 30)), len(lit(60, 66, 73, 80, 74, 66, 60))] != [1, 1, 1, 1, 0]:
        miss.append('V02 검은 프레임·휘도 급변 판정')
    if any(luma_judge(list(enumerate(z))) != EQA.luma_judge(list(enumerate(z))) for z in ([120, 121, 3, 122, 121], [60, 61, 30, 60, 61], [60, 61, 130, 60, 61], [90, 90, 30, 30, 30], [60, 66, 73, 80, 74, 66, 60])):
        miss.append('V02 화면 검사와 영상 파일 검사의 판정이 다름')
    log = io.StringIO()
    with contextlib.redirect_stdout(log):
        if EQA.self_test():
            miss.append('엔진 QA ' + log.getvalue()[-400:])
    miss += ['엔진 QA 실브라우저 ' + x for x in EQA.browser_self_test(args.chrome)]
    g = EQA.verify_lock(os.path.abspath(args.root))
    if g['verdict'] == EQA.BLOCK:
        miss.append(g['title'] + ' ' + ' / '.join(g['items'][:6]))
    fold = lambda box, sign: dict(fold=dict(box=box), sign=dict(box=sign, v=True))
    if [corner(fold([342, 740, 44, 44], [63, 794, 315, 40]), 390, 844), corner(fold([465, 345, 44, 44], [517, 340, 315, 40]), 844, 390),      # 묶음 바로 위 · 바로 왼쪽
            corner(fold([342, 700, 44, 44], [63, 794, 315, 40]), 390, 844), corner(fold([672, 345, 44, 44], [517, 340, 315, 40]), 844, 390)] != [True, True, False, False]:   # 떨어져 있음 · 묶음의 단추를 덮음
        miss.append('S09 접기 단추 자리 판정')
    if not all(tl):
        miss.append('T03~T07 읽기 규칙 %s' % tl)
    if re.search(r'나쁜 지도.*\[T0[3-7]\].*(?:정상 도시|영상 s 1610)', txt):
        miss.append('T03~T07 정상 카드 오탐')
    if not name[0] or name[1]:
        miss.append('승인된 예외 처리')
    if check_sync(d) != (['E01', 'E02', 'H05'], ['H99']):
        miss.append('규격 번호 동기화 검사')
    for bad in check_sync(os.path.abspath(args.root)):
        if bad:
            miss.append('CLAUDE.md 8장과 SPEC 번호가 다름 ' + ','.join(bad))
    clean = [r for r in R.rows if r['page'].startswith('나쁜 스페셜') and r['cat'] in ('깜빡임', '실행', '넘침') and r['sev'] != GRN]
    # 장면 전환(밝기가 돌아오지 않음)을 깜빡임으로 잘못 잡지 않는지
    g = lambda v: Image.new('RGB', (96, 192), (v,) * 3)
    if analyse_frames([g(150), g(150), g(40), g(40), g(40)], [0, .1, .2, .3, .4]):
        miss.append('장면 전환 오탐')
    # M06: 육지 네모를 0.14도 부풀린 영토는 잡고, 해안에 꼭 맞는 영토와 해안에서 시작하는 국경은 지나친다. 높이가 다른 선도 잡는다
    def sq(x0, y0, x1, y1):
        n = lambda v: (v << 1) if v >= 0 else (-v << 1) - 1
        def one(v):
            o = ''
            while True:
                c = v & 31; v >>= 5; o += '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'[c | (32 if v else 0)]
                if not v:
                    return o
        return ''.join(one(n(v)) for v in (x0, y0, x1 - x0, 0, 0, y1 - y0, x0 - x1, 0))
    fake = lambda r: coast_gap(dict(geo=dict(land=sq(0, 4000, 1000, 5000), regions=dict(a=r)), scenes=[dict(regions=dict(a='x'))]))
    if fake(sq(-14, 3986, 1014, 5014))['sea'].get('a', 0) < 3000 or fake(sq(3, 4003, 997, 4997))['slit'].get('a', 0) < 3000:
        miss.append('M06 이중 해안선')
    if any(fake(sq(0, 4000, 1000, 5000)).values()) or any(fake(sq(300, 4300, 700, 4700)).values()):
        miss.append('M06 정상 영토 오탐')
    lf = 'var LFT=CL?{coast:1.00010,bord:1.00011,arc:1.0}:{coast:%s,bord:%s,arc:1.0032};'
    if not lift_bad(lf % ('1.0016', '1.0012')) or lift_bad(lf % ('1.0001', '1.0001')):
        miss.append('M06 선 높이')
    miss += ['W03 ' + x for x in W03.selftest()] + [x for x, ok in (('S37 판정', PLAY.selftest()), ('M05 판정', ROUTE.selftest()), ('S38 판정', VIEW.selftest())) if not ok]
    if clean:
        miss.append('정상 페이지 오탐 %d' % len(clean))
    shutil.rmtree(d, ignore_errors=True)
    if miss:
        print(txt)
        sys.exit('자가 점검 실패: ' + ', '.join(miss))
    print('자가 점검 통과: 심어 둔 버그 %d종 모두 검출, 오탐 0, CLAUDE.md 규격 %d개와 번호 일치' % (len(want), len(SPEC)))


def main():
    if any(x.split('=')[0] in ('--tier', '--guard-verify', '--guard-update', '--schema-dump', '--manifest', '--manifest-out') for x in sys.argv[1:]):
        sys.exit(EQA.main(sys.argv[1:]))                         # 엔진 QA: quick · standard · full · master · nightly 와 기준 잠금
    a = argparse.ArgumentParser(description='우산노트 전편 자동 QA')
    a.add_argument('--base', default=LIVE)
    a.add_argument('--local', action='store_true', help='저장소 파일을 로컬 서버로 검사')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--scope', choices=['all', 'maps', 'works'], default='all')
    a.add_argument('--only', default='')
    a.add_argument('--out', default='qa_out')
    a.add_argument('--workers', type=int, default=2)
    a.add_argument('--started', type=float, default=0, help='나눠 돌릴 때 전체가 시작된 시각(초)')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--shard', default='', help='i/n: 페이지를 n묶음으로 나눠 i번째 묶음의 브라우저 검사만 하고 part_i.json 으로 저장')
    a.add_argument('--merge', default='', help='part_*.json 이 있는 폴더: 브라우저 검사 대신 읽어 와 리포트 하나로 합침')
    a.add_argument('--fail-on-red', action='store_true', help='심각 항목이 있으면 종료 코드 1')
    a.add_argument('--selftest', '--self-test', action='store_true')
    a.add_argument('--spec', action='store_true', help='홈·로딩 확정 규격 H01~H10, 작품 색 C01, 지도 9편 재생 바 S09·S10 과 화면 틀 S15~S19, 카메라 고정 S30 과 사진·녹화 S31, 대표 작품의 S11·S16·S18·S19, 홈과 지도의 ⚙(S11·S14), 대항해시대 3D 의 S12·S13, 홈·대표 지도·대표 작품의 뒤로 가기 S23, AI로 더 묻기 S29, 지도와 대표 작품의 사용자 커스텀 S33~S36, 누를 때 번쩍임 S32, 설치·사이트맵·링크 P01~P03 만 빠르게(푸시 전). 위반이 있으면 종료 코드 1')
    a.add_argument('--events', default='', help='저장소 밖의 사건 연표 JSON 하나만 T08·T09 로 검사(브라우저 없이)')
    a.add_argument('--timeline', action='store_true', help='연표·지도 원본 자료 T03~T07 만 브라우저 없이 빠르게. 심각한 위반이 있으면 종료 코드 1')
    args = a.parse_args()
    if args.events:
        R = Report()
        check_events(R, timeline_file(args.events), tl_load()[0], os.path.basename(args.events))
        for r in R.rows:
            print('%s %s%s' % ({RED: '🔴', YEL: '🟡', GRN: '🟢'}[r['sev']], r['title'], ''.join('\n      ' + i for i in r['items'])))
        sys.exit(any(r['sev'] == RED for r in R.rows))
    if args.selftest:
        return selftest(args)
    _, cnt = run(args)
    if args.fail_on_red and cnt[RED]:
        sys.exit(1)


if __name__ == '__main__':
    main()
