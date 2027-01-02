#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""우산노트 엔진 QA (scripts/usan_engine_qa.py)

CLAUDE.md 8장의 F01~F10 · G01~G15 · V02(출고 전 전 프레임)와 기준 잠금 GUARD 를 본다. usan_qa.py 가 함께 쓴다.
  F01~F10   성능·안정성: FPS, 멈칫, 반복 진입 메모리, WebGL 손실 복구, 로딩, 비활성 탭, GPU 부하, 30분 재생, 자원 해제, 오류 0
            작품에는 아무 코드도 더하지 않는다. 검사할 때만 scripts/qa_hook.js 를 먼저 넣어 WebGL 호출을 직접 센다
            (지도와 영상 지도는 Three.js 가 아니라서 renderer.info 만으로는 잴 수 없다)
  G01~G15   3D 물리: 작품이 내보낸 훅 JSON(--hooks)을 판정한다. 규격 scripts/qa_rules/engine/g_hooks.schema.json, 작성 예시는 그 옆 samples/
  GUARD     usan_qa.py · CLAUDE.md 8장 · 이 파일의 기준값을 scripts/qa_rules.lock.json 과 대조한다. 사유 없이 지우거나 바꾸면 BLOCK
  V02       영상 파일의 모든 프레임(60fps)과 12fps 표본을 함께 본다. 산출물은 SHA-256 으로 묶고 대조한다
등급: BLOCK 🔴 / WARN 🟠 / REVIEW 🟡 / PASS 🟢. 재지 못한 것은 SKIP ⚪ 이고 통과율에 넣지 않는다(통과가 아니다).

  python3 scripts/usan_engine_qa.py --self-test
  python3 scripts/usan_engine_qa.py --guard-verify
  python3 scripts/usan_engine_qa.py --guard-update --reason "사람이 승인한 사유"
  python3 scripts/usan_engine_qa.py --tier quick    --local --only ww1-map        코드 수정 직후
  python3 scripts/usan_engine_qa.py --tier standard --local --only ww1-map        기능 개발 완료
  python3 scripts/usan_engine_qa.py --tier full     --local                       배포 전
  python3 scripts/usan_engine_qa.py --tier master   --media out.mp4 --manifest-out QA_MANIFEST.json   영상 출고 전
  python3 scripts/usan_engine_qa.py --tier nightly  --local --checks F03,F04,F06,F09 --only ww1-map   야간
"""
import argparse, ast, glob, hashlib, http.server, json, math, os, re, shutil, statistics
import subprocess, sys, tempfile, threading, time
from collections import Counter
from datetime import datetime, timedelta, timezone

VERSION = '1.0'
KST = timezone(timedelta(hours=9))
LIVE = 'https://usannote.com'

BLOCK, WARN, REVIEW, PASS, SKIP = 'BLOCK', 'WARN', 'REVIEW', 'PASS', 'SKIP'
ICON = {BLOCK: '🔴', WARN: '🟠', REVIEW: '🟡', PASS: '🟢', SKIP: '⚪'}
RANK = {BLOCK: 0, REVIEW: 1, WARN: 2, PASS: 3}

HERE = os.path.dirname(os.path.abspath(__file__))
HOOK_JS = os.path.join(HERE, 'qa_hook.js')


def now_kst():
    return datetime.now(KST).strftime('%Y-%m-%d %H:%M:%S KST')


# ════════════════════════════════════════════════════════════════════════════
# 0. 기준값 (성능·물리·등급) — 바꿀 때는 사유를 남긴다
# ════════════════════════════════════════════════════════════════════════════
PERF = {
    'f01': {'fps': {'desktop': 60.0, 'mobile': 30.0}, 'software_scale': 0.5, 'pass_ratio': 0.95,
            'warn_ratio': 0.75},
    'f02': {'stutter_ms': 100.0, 'warn_per_30s': 2, 'block_per_30s': 6},
    'f03': {'repeats_default': 5, 'repeats_max': 10,
            'heap': {'warn_pct': 5.0, 'block_pct': 15.0},
            'renderer': {'warn_delta': 1, 'block_delta': 3}},
    'f04': {'restore_wait_ms': 1500, 'errors_max': 0, 'redraw_wait_s': 60},
    'f05': {'sec': {'desktop': 8.0, 'mobile': 12.0}, 'software_scale': 2.0, 'warn_ratio': 1.0,
            'block_ratio': 1.5},
    'f06': {'window_s': 3.0, 'frames_max': 2},
    'f07': {'map': {'calls': 1500, 'triangles': 1500000, 'textures': 140},
            'scene': {'calls': 2500, 'triangles': 3000000, 'textures': 220},
            'warn_ratio': 1.0, 'block_ratio': 2.0},
    'f08': {'seconds': 1800, 'errors_max': 0},
    'f09': {'warn_delta': 0, 'block_delta': 2},
    'f10': {'errors_max': 0},
}

# V02: usan_qa.py 의 luma_judge 와 같은 기준(검은 프레임 <8, DROP 0.60, RECOVER 0.85)
V02 = {'black_luma': 8.0, 'drop': 0.60, 'recover': 0.85, 'sample_fps': 12, 'master_fps': 60,
       'scan_w': 32, 'scan_h': 18}

# G01~G15 3D 물리 기준. 전략 지도(mode=map)와 전장 씬(mode=scene)을 나눈다.
#  지도는 가독성을 위해 모형 크기·위치를 과장하므로 접지·겹침 허용을 크게 두고,
#  방향·부유·그림자·LOD·애니메이션 동기화(G04·G05·G06·G09·G10·G12·G15)는 검사하지 않는다(SKIP).
PHYS = {
    'scene': {
        'g01_abs': 0.05, 'g01_ratio': 0.05, 'g02_abs': 0.05, 'g02_ratio': 0.08,
        'g03_warn': 0.35, 'g03_block': 0.65,
        'g04_enabled': True, 'g04_warn_deg': 25.0, 'g04_block_deg': 45.0, 'g04_min_speed': 0.5,
        'g05_enabled': True, 'g05_warn': [0.6, 1.6], 'g05_block': [0.35, 2.5],
        'g06_enabled': True, 'g06_tol_deg': 20.0, 'g06_block_deg': 60.0,
        'g09_enabled': True,
        'g10_enabled': True, 'g10_warn': 2.0, 'g10_block': 3.0,
        'g11_age_factor': 1.1,
        'g12_enabled': True, 'g12_buoy_ratio': 0.15, 'g12_warn_deg': 25.0, 'g12_block_deg': 45.0,
        'g13_gap_factor': 3.0, 'g13_dup_eps': 1e-6,
        'g14_coord_limit': 1e5, 'g14_rot_limit': 3600.0,
        'g15_enabled': True, 'g15_warn': 0.5, 'g15_block': 0.8, 'g15_tol_deg': 10.0, 'g15_min_units': 4,
    },
    'map': {
        'g01_abs': 0.5, 'g01_ratio': 0.5, 'g02_abs': 0.5, 'g02_ratio': 0.5,
        'g03_warn': 0.75, 'g03_block': 0.95,
        'g04_enabled': False, 'g04_warn_deg': 25.0, 'g04_block_deg': 45.0, 'g04_min_speed': 0.5,
        'g05_enabled': False, 'g05_warn': [0.6, 1.6], 'g05_block': [0.35, 2.5],
        'g06_enabled': False, 'g06_tol_deg': 20.0, 'g06_block_deg': 60.0,
        'g09_enabled': False,
        'g10_enabled': False, 'g10_warn': 2.0, 'g10_block': 3.0,
        'g11_age_factor': 1.1,
        'g12_enabled': False, 'g12_buoy_ratio': 0.5, 'g12_warn_deg': 25.0, 'g12_block_deg': 45.0,
        'g13_gap_factor': 4.0, 'g13_dup_eps': 1e-6,
        'g14_coord_limit': 1e5, 'g14_rot_limit': 3600.0,
        'g15_enabled': False, 'g15_warn': 0.5, 'g15_block': 0.8, 'g15_tol_deg': 10.0, 'g15_min_units': 4,
    },
}

G_IDS = ['G%02d' % i for i in range(1, 16)]
F_IDS = ['F%02d' % i for i in range(1, 11)]
BROWSER_CHECKS = set(F_IDS)
OTHER_CHECKS = ['GUARD', 'SYNTAX', 'SCHEMA', 'V02', 'MANIFEST']

TIER_CHECKS = {
    'quick': ['GUARD', 'SYNTAX', 'SCHEMA', 'F10'],
    'standard': ['GUARD', 'SYNTAX', 'SCHEMA', 'F10', 'F01', 'F02', 'F05', 'F07'] + G_IDS,
    'full': ['GUARD', 'SYNTAX', 'SCHEMA', 'F10', 'F01', 'F02', 'F05', 'F07'] + G_IDS,
    'master': ['GUARD', 'SYNTAX', 'SCHEMA', 'V02', 'MANIFEST', 'F10', 'F01', 'F02', 'F07', 'G14'],
    'nightly': ['GUARD', 'SYNTAX', 'SCHEMA', 'F10', 'F01', 'F02', 'F05', 'F07'] + G_IDS +
               ['F03', 'F04', 'F06', 'F08', 'F09'],
}

TIER_INFO = {
    'quick': ('코드 수정 직후', '문법·잠금·기본 진입: GUARD·SYNTAX·SCHEMA·F10 (1작품)',
              {'works': 'only', 'views': ['desktop'], 'sample_s': 6.0}),
    'standard': ('기능 개발 완료', '해당 작품 성능·물리·회귀: F01·F02·F05·F07·F10·G01~G15 (1작품·PC)',
                 {'works': 'only', 'views': ['desktop'], 'sample_s': 10.0}),
    'full': ('배포 전', '전체 작품 × 두 화면(390×844·1440×900) 성능·물리·G01~G15',
             {'works': 'all', 'views': ['mobile', 'desktop'], 'sample_s': 10.0}),
    'master': ('영상 출고 전', 'V02 전 프레임(60fps) 검사 · SHA-256 산출물 대조 · F01·F02·F07·F10·G14',
               {'works': 'only', 'views': ['desktop'], 'sample_s': 6.0}),
    'nightly': ('매일 야간', '상시 + F03(반복 진입 누수)·F04(컨텍스트 손실)·F06(비활성 탭)·F08(30분)·F09(자원 해제)',
                {'works': 'all', 'views': ['desktop'], 'sample_s': 10.0, 'repeats': 5, 'f08_s': 1800}),
}

VIEWS = {'mobile': (390, 844), 'desktop': (1440, 900)}

CHECK_DESC = {
    'GUARD': 'QA 기준 잠금 해시 검증(삭제·완화 시 BLOCK)',
    'SYNTAX': 'python·JSON 문법 검사',
    'SCHEMA': 'G 훅 JSON schema 검증',
    'V02': '출고 전 전 프레임 밝기 검사(60fps 전수 ↔ 12fps 표본)',
    'MANIFEST': '산출물 SHA-256 매니페스트 생성·대조',
    'F01': 'FPS 평균(PC 60·모바일 30 목표)',
    'F02': '100ms 이상 프레임 지연(스터터) 탐지',
    'F03': '반복 진입·종료(기본 5, 최대 10) 후 메모리·Three 자원 추세',
    'F04': 'WEBGL_lose_context 강제 손실 후 복구·예외 0',
    'F05': '최초 로딩 시간(기기·네트워크 기준)',
    'F06': '비활성 탭에서 렌더링 최소화',
    'F07': 'GPU 부하: Draw Call·삼각형·텍스처 수',
    'F08': '장시간 안정성(30분) 오류 0',
    'F09': '미사용 Geometry·Material·Texture 자원 해제',
    'F10': 'pageerror·unhandledrejection 0',
    'G01': '지면 접촉(공중에 뜸)',
    'G02': '지형 관통(지면 아래)',
    'G03': '객체 충돌(bbox 과도한 겹침)',
    'G04': '이동 방향(속도 ↔ heading 각도)',
    'G05': '애니메이션 동기화(이동 속도 ↔ 발걸음)',
    'G06': '그림자 누락·방향 오류',
    'G07': '텍스처 검은색·분홍색·미로딩',
    'G08': 'Z-fighting(지형·국경선 깜빡임)',
    'G09': '카메라 관통(지구·건물·병사 내부)',
    'G10': 'LOD 전환 갑작스러운 모델 변화',
    'G11': '파티클 수명(폭발·연기·물보라 누적)',
    'G12': '수면 상호작용(군함 부유·항적 방향)',
    'G13': '경로 연결(화살표·이동 경로 끊김)',
    'G14': '좌표 이상(NaN·Infinity·비정상 위치·회전)',
    'G15': '애니메이션 반복(병사 동작 지나친 동기화)',
}


# ════════════════════════════════════════════════════════════════════════════
# 1. 결과 모음 (usan_qa.py Report 와 같은 모양 + 4등급·SKIP 분모 제외)
# ════════════════════════════════════════════════════════════════════════════
class Report:
    def __init__(self):
        self.rows = []

    def add(self, check, verdict, title, work='', detail='', items=None, ref=False):
        assert verdict in (BLOCK, WARN, REVIEW, PASS, SKIP), verdict
        row = dict(check=check, id=check, verdict=verdict, title='%s %s' % (check, title),
                   work=work or '', detail=str(detail or ''), items=[str(x) for x in (items or [])][:40], ref=ref)
        self.rows.append(row)
        return row

    def counts(self):
        c = Counter(r['verdict'] for r in self.rows)
        return {k: c.get(k, 0) for k in (BLOCK, WARN, REVIEW, PASS, SKIP)}

    def scored(self):
        return [r for r in self.rows if r['verdict'] != SKIP and not r['ref']]

    def pass_rate(self):
        sc = self.scored()
        if not sc:
            return None
        return round(100.0 * sum(1 for r in sc if r['verdict'] == PASS) / len(sc), 1)

    def overall(self):
        sc = self.scored()
        if not sc:
            return SKIP
        return min((r['verdict'] for r in sc), key=lambda v: RANK[v])

    def exit_code(self, fail_on='block'):
        if fail_on == 'none':
            return 0
        c = self.counts()
        if c[BLOCK]:
            return 1
        c = Counter(r['verdict'] for r in self.scored())          # 참고는 어느 기준으로도 실패가 아니다
        if fail_on == 'review' and c[REVIEW]:
            return 1
        if fail_on == 'warn' and (c[REVIEW] or c[WARN]):
            return 1
        return 0

    def summary_dict(self, meta=None):
        return {'meta': meta or {}, 'counts': self.counts(), 'scored': len(self.scored()),
                'pass_rate': self.pass_rate(), 'overall': self.overall(), 'rows': self.rows}


def _num(v):
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return None
    f = float(v)
    return f if math.isfinite(f) else None


def _vec3(v):
    if not isinstance(v, (list, tuple)) or len(v) != 3:
        return None
    out = [_num(x) for x in v]
    return out if all(x is not None for x in out) else None


def _angle_diff(a, b):
    return abs((a - b + 180.0) % 360.0 - 180.0)


def _jsonable(v):
    if isinstance(v, dict):
        return {str(k): _jsonable(x) for k, x in sorted(v.items(), key=lambda kv: str(kv[0]))}
    if isinstance(v, set):
        return {'__set__': [_jsonable(x) for x in sorted(v, key=repr)]}
    if isinstance(v, (list, tuple)):
        return [_jsonable(x) for x in v]
    if isinstance(v, float) and not math.isfinite(v):
        return repr(v)
    return v


def _canon(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def sha256_text(s):
    return hashlib.sha256(s.encode('utf-8')).hexdigest()


def sha16(obj):
    return sha256_text(_canon(obj))[:16]


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for blk in iter(lambda: f.read(1 << 20), b''):
            h.update(blk)
    return h.hexdigest()


# ════════════════════════════════════════════════════════════════════════════
# 2. GUARD — AI 의 QA 기준 임의 완화 방지 (qa_rules.lock.json)
# ════════════════════════════════════════════════════════════════════════════
# 잠글 기준값 이름(usan_qa.py 최상위 상수)과 '값이 커지면 완화되는지' 방향(+1 커지면 완화, -1 작아지면 완화)
THRESHOLD_KEYS = ['LUFS', 'LUFS_TOL', 'TP_MAX', 'TP_TOL', 'SILENCE_DB', 'SILENCE_SEC', 'FILM_TOL', 'RATE_TOL',
                  'LOAD_LIMIT', 'DROP', 'RECOVER', 'BLACK_FPS', 'BLACK_VIEWS', 'BLACKOUT', 'LOADER_LOCK',
                  'COSMIC', 'NO_PLAY', 'NO_BOX', 'SPEC_WORK', 'EXPLORER',
                  'ZEN']          # ZEN: 기존 화면 규격 대신 S40 으로 보는 지도. 한 편 늘 때마다 검사 7종에서 빠지므로 예외와 같이 잠근다
RELAX_DIR = {'LUFS_TOL': +1, 'TP_MAX': +1, 'TP_TOL': +1, 'SILENCE_DB': +1, 'SILENCE_SEC': -1,
             'FILM_TOL': +1, 'RATE_TOL': +1, 'LOAD_LIMIT': +1, 'BLACK_FPS': -1, 'DROP': +1, 'RECOVER': +1}
LOCK_VERSION = 1
ENGINE_KEYS = ('PERF', 'PHYS', 'V02', 'TIER_CHECKS')      # 이 파일에서 잠그는 기준


def _lit(node):
    """값으로 읽히지 않는 식(목록 + 목록)은 적힌 글 그대로 잠근다."""
    if isinstance(node, ast.Dict):
        return {ast.literal_eval(k): _lit(v) for k, v in zip(node.keys, node.values)}
    try:
        return ast.literal_eval(node)
    except ValueError:
        return ast.unparse(node)


def _flat(name, v):
    if isinstance(v, dict):
        return {k: x for kk, vv in v.items() for k, x in _flat('%s.%s' % (name, kk), vv).items()}
    return {name: v}


def _qa_blocks(source):
    """usan_qa.py 소스를 import 없이 ast 로 읽어 규칙 블록만 뽑는다."""
    tree = ast.parse(source)
    consts = {}
    for node in tree.body:
        if not isinstance(node, ast.Assign) or len(node.targets) != 1:
            continue
        tgt = node.targets[0]
        if isinstance(tgt, ast.Name):
            try:
                consts[tgt.id] = ast.literal_eval(node.value)
            except Exception:
                consts.setdefault('__unparsed__', []).append(tgt.id)
        elif isinstance(tgt, (ast.Tuple, ast.List)) and isinstance(node.value, (ast.Tuple, ast.List)):
            if len(tgt.elts) == len(node.value.elts):
                for te, ve in zip(tgt.elts, node.value.elts):
                    if isinstance(te, ast.Name):
                        try:
                            consts[te.id] = ast.literal_eval(ve)
                        except Exception:
                            consts.setdefault('__unparsed__', []).append(te.id)
    spec = consts.get('SPEC') if isinstance(consts.get('SPEC'), dict) else {}
    exempt = consts.get('EXEMPT') if isinstance(consts.get('EXEMPT'), list) else []
    thresholds = {k: _jsonable(consts[k]) for k in THRESHOLD_KEYS if k in consts}
    return spec, exempt, thresholds


def _claude_blocks(text):
    m = re.search(r'^##\s*8\.', text, flags=re.M)
    if not m:
        return None
    seg = text[m.start():]
    heads = list(re.finditer(r'^##\s', seg, flags=re.M))
    if len(heads) > 1:
        seg = seg[:heads[1].start()]
    specs = {}
    for line in seg.splitlines():
        mm = re.match(r'^\|\s*([A-Z]\d\d)\s*\|\s*(.+?)\s*\|\s*$', line)
        if mm:
            specs[mm.group(1)] = mm.group(2)
    rules = [ln.strip() for ln in seg.splitlines() if ln.startswith('- ')]
    return {'specs': specs, 'rules': rules}


def build_snapshot(root):
    """(blocks, files, notes) — 루트의 scripts/usan_qa.py · CLAUDE.md 에서 규칙 블록을 뽑는다."""
    qa_path = os.path.join(root, 'scripts', 'usan_qa.py')
    cl_path = os.path.join(root, 'CLAUDE.md')
    blocks, files, notes = {}, {}, []
    if os.path.isfile(qa_path):
        src = open(qa_path, encoding='utf-8').read()
        files['scripts/usan_qa.py'] = sha256_file(qa_path)
        try:
            spec, exempt, thresholds = _qa_blocks(src)
        except SyntaxError as e:
            notes.append('scripts/usan_qa.py 문법 오류: %s' % e)
            spec, exempt, thresholds = {}, [], {}
        blocks['qa.consts'] = {'kind': 'consts', 'payload': thresholds}
        blocks['qa.spec'] = {'kind': 'items',
                             'payload': {k: sha16(_jsonable(list(v)) if isinstance(v, (list, tuple)) else v)
                                         for k, v in sorted(spec.items())}}
        blocks['qa.exempt'] = {'kind': 'exempt', 'payload': sorted((_jsonable(list(e)) for e in exempt),
                                                                  key=_canon)}
    else:
        notes.append('scripts/usan_qa.py 없음')
    eq_path = os.path.join(root, 'scripts', 'usan_engine_qa.py')
    if os.path.isfile(eq_path):
        got = {}
        for node in ast.parse(open(eq_path, encoding='utf-8').read()).body:
            if isinstance(node, ast.Assign) and getattr(node.targets[0], 'id', '') in ENGINE_KEYS:
                got.update(_flat(node.targets[0].id, _jsonable(_lit(node.value))))
        blocks['engine.consts'] = {'kind': 'consts', 'payload': got}
    if os.path.isfile(cl_path):
        files['CLAUDE.md'] = sha256_file(cl_path)
        cl = _claude_blocks(open(cl_path, encoding='utf-8').read())
        if cl is None:
            notes.append('CLAUDE.md 에 8장 없음')
        else:
            blocks['claude.spec'] = {'kind': 'items',
                                     'payload': {k: sha16(t) for k, t in sorted(cl['specs'].items())}}
            blocks['claude.rules'] = {'kind': 'list', 'payload': {'hashes': [sha16(r) for r in cl['rules']],
                                                                  'previews': [r[:80] for r in cl['rules']]}}
    else:
        notes.append('CLAUDE.md 없음')
    for name, b in blocks.items():
        b['sha'] = sha256_text(_canon(b['payload']))
    return blocks, files, notes


def _blocks_sha(blocks):
    return sha256_text(_canon({k: v['sha'] for k, v in sorted(blocks.items())}))


def _lock_integrity(lock):
    """잠금 파일 스스로가 손상·편집됐는지 (블록 해시 + 블록 묶음 해시 + 기록 체인)."""
    bad = []
    blocks = lock.get('blocks')
    if not isinstance(blocks, dict) or not blocks:
        return ['blocks 없음']
    for name, b in blocks.items():
        if not isinstance(b, dict) or 'payload' not in b or 'sha' not in b:
            bad.append('%s 블록 형식 오류' % name)
            continue
        if sha256_text(_canon(b['payload'])) != b['sha']:
            bad.append('%s 블록 payload ≠ 저장된 sha (손상·편집)' % name)
    if not bad and _blocks_sha(blocks) != lock.get('blocks_sha'):
        bad.append('blocks_sha 불일치 (블록 목록 편집)')
    hist = lock.get('history')
    if not isinstance(hist, list) or not hist:
        bad.append('history 없음 (잠금 기록 삭제)')
    else:
        for i, e in enumerate(hist):
            if not isinstance(e, dict) or 'new' not in e:
                bad.append('history[%d] 형식 오류' % i)
                continue
            if i == 0:
                if e.get('prev') not in (None, ''):
                    bad.append('history[0].prev 가 비어 있지 않음')
            elif e['prev'] != hist[i - 1].get('new'):
                bad.append('history[%d] 체인 끊김' % i)
        if hist and hist[-1].get('new') != lock.get('blocks_sha'):
            bad.append('마지막 history.new ≠ blocks_sha (잠금 재기록 흔적)')
    return bad


def _lock_file(root, lock_path=None):
    return lock_path or os.path.join(root, 'scripts', 'qa_rules.lock.json')


def load_lock(lock_path):
    with open(lock_path, encoding='utf-8') as f:
        return json.load(f)


def diff_blocks(old, new):
    """규칙 블록 변화 목록. level: block(삭제·완화·변경) / warn(추가·강화)."""
    ch = []

    def add(level, kind, block, ident, text):
        ch.append({'level': level, 'kind': kind, 'block': block, 'id': ident, 'text': text})

    names = sorted(set(old) | set(new))
    for name in names:
        a, b = old.get(name), new.get(name)
        if a is None:
            add('warn', 'added', name, '', '규칙 블록 새로 생김')
            continue
        if b is None:
            add('block', 'removed', name, '', '규칙 블록 통째로 삭제')
            continue
        kind = b.get('kind') or a.get('kind')
        pa, pb = a.get('payload'), b.get('payload')
        if pa == pb:
            continue
        if kind == 'consts':
            pa = pa if isinstance(pa, dict) else {}
            pb = pb if isinstance(pb, dict) else {}
            for k in sorted(set(pa) | set(pb)):
                if k not in pb:
                    add('block', 'removed', name, k, '기준값 %s 삭제 (이전 %r)' % (k, pa[k]))
                elif k not in pa:
                    add('warn', 'added', name, k, '기준값 %s 추가 (%r)' % (k, pb[k]))
                elif pa[k] != pb[k]:
                    lvl, note = 'block', 'changed'
                    x, y = _num(pa[k]), _num(pb[k])
                    if x is not None and y is not None and k in RELAX_DIR:
                        d = y - x
                        if d * RELAX_DIR[k] > 0:
                            note = 'relaxed'
                        elif d * RELAX_DIR[k] < 0:
                            note = 'tightened'
                    add(lvl, note, name, k, '기준값 %s: %r → %r (%s)' % (k, pa[k], pb[k], note))
        elif kind == 'items':
            pa = pa if isinstance(pa, dict) else {}
            pb = pb if isinstance(pb, dict) else {}
            for k in sorted(set(pa) | set(pb)):
                if k not in pb:
                    add('block', 'removed', name, k, '규칙 %s 삭제' % k)
                elif k not in pa:
                    add('warn', 'added', name, k, '규칙 %s 추가' % k)
                elif pa[k] != pb[k]:
                    add('block', 'changed', name, k, '규칙 %s 문구·정규식 변경' % k)
        elif kind == 'exempt':
            sa = {_canon(x): x for x in (pa or [])}
            sb = {_canon(x): x for x in (pb or [])}
            for h in sorted(set(sa) - set(sb)):
                add('warn', 'exempt_removed', name, '', '검사 예외 삭제(더 엄격해짐): %s' % (_canon(sa[h])[:90]))
            for h in sorted(set(sb) - set(sa)):
                add('block', 'exempt_added', name, '', '검사 예외 추가(완화): %s' % (_canon(sb[h])[:90]))
        elif kind == 'list':
            pa = pa if isinstance(pa, dict) else {}
            pb = pb if isinstance(pb, dict) else {}
            ha, hb = list(pa.get('hashes') or []), list(pb.get('hashes') or [])
            pre = list(pb.get('previews') or pa.get('previews') or [])
            for h in ha:
                if h not in hb:
                    i = ha.index(h)
                    add('block', 'removed', name, '', '규칙 문장 삭제: %s' % (pre[i][:70] if i < len(pre) else h))
            for h in hb:
                if h not in ha:
                    i = hb.index(h)
                    add('warn', 'added', name, '', '규칙 문장 추가: %s' % (pre[i][:70] if i < len(pre) else h))
        else:
            add('block', 'changed', name, '', '규칙 블록 변경')
    return ch


def verify_lock(root, lock_path=None, reason=None):
    """GUARD 판정. 최신 스냅샷 ↔ 잠금 비교. 승인 사유 없이 삭제·완화되면 BLOCK."""
    lock_path = _lock_file(root, lock_path)
    blocks, files, notes = build_snapshot(root)
    if not blocks:
        return {'verdict': REVIEW, 'title': 'GUARD 저장소 규칙 파일을 찾지 못함', 'items': notes,
                'detail': '--root 아래 scripts/usan_qa.py·CLAUDE.md 가 없습니다. 잠그지 못한 것을 통과라 하지 않습니다.',
                'changes': []}
    if not os.path.isfile(lock_path):
        return {'verdict': WARN, 'title': 'GUARD 잠금 파일 없음(qa_rules.lock.json)',
                'detail': '%s 가 없습니다. --guard-update 로 잠금을 만드세요.' % lock_path, 'items': notes,
                'changes': []}
    try:
        lock = load_lock(lock_path)
    except Exception as e:
        return {'verdict': BLOCK, 'title': 'GUARD 잠금 파일을 읽을 수 없음(손상)', 'detail': str(e)[:200],
                'items': [], 'changes': []}
    bad = _lock_integrity(lock)
    if bad:
        return {'verdict': BLOCK, 'title': 'GUARD 잠금 파일 자체가 손상·편집됨', 'detail': '잠금 파일을 고치면 기준이 무력해집니다. git 으로 되돌리고 사유와 함께 다시 잠그세요.', 'items': bad, 'changes': []}
    changes = diff_blocks(lock.get('blocks') or {}, blocks)
    hard = [c for c in changes if c['level'] == 'block']
    soft = [c for c in changes if c['level'] == 'warn']
    items = ['[%s] %s: %s' % (c['level'].upper(), c['block'], c['text']) for c in changes]
    note_file = ['규칙 블록 밖 파일 변경(통과): ' + ', '.join(k for k in files if lock.get('files', {}).get(k) != files[k])] if lock.get('files') and any(lock['files'].get(k) != v for k, v in files.items()) else []
    if not changes:
        return {'verdict': PASS, 'title': 'GUARD QA 기준 잠금 통과(블록 %d개 일치)' % len(blocks),
                'detail': ' · '.join(note_file + notes), 'items': note_file, 'changes': []}
    n_hard, n_soft = len(hard), len(soft)
    if hard and not (reason and str(reason).strip()):
        return {'verdict': BLOCK, 'title': 'GUARD 기준 삭제·완화 %d건(사유 없음) — 차단' % n_hard,
                'detail': 'AI 가 검사를 통과하려고 기준을 고쳤다면 되돌리세요. 사람이 승인한 변경이면 --reason "사유" 와 함께 --guard-update.',
                'items': items, 'changes': changes}
    if hard and reason:
        return {'verdict': REVIEW, 'title': 'GUARD 기준 변경 %d건 — 사유 제시됨(잠금 갱신 대기)' % n_hard,
                'detail': '사유: %s · --guard-update --reason "%s" 로 잠금을 갱신하고 기록을 남기세요.' % (reason, reason),
                'items': items, 'changes': changes}
    return {'verdict': WARN, 'title': 'GUARD 기준 추가·강화 %d건 — 잠금 갱신 필요' % n_soft,
            'detail': '삭제·완화는 없습니다. --guard-update --reason "사유" 로 잠금을 갱신하세요.', 'items': items,
            'changes': changes}


def update_lock(root, lock_path=None, reason=None, force=False):
    """잠금 생성/갱신. 기존 잠금이 있으면 사유 필수. history 는 덧붙이기만 한다."""
    lock_path = _lock_file(root, lock_path)
    blocks, files, notes = build_snapshot(root)
    if not blocks:
        return {'verdict': REVIEW, 'title': 'GUARD 잠금 대상 규칙 파일 없음', 'detail': ' · '.join(notes), 'items': notes}
    new_sha = _blocks_sha(blocks)
    now = now_kst()
    old = None
    history = []
    changes = []
    if os.path.isfile(lock_path):
        try:
            old = load_lock(lock_path)
        except Exception as e:
            return {'verdict': BLOCK, 'title': 'GUARD 기존 잠금 파일 손상', 'detail': str(e)[:200], 'items': []}
        bad = _lock_integrity(old)
        if bad and not force:
            return {'verdict': BLOCK, 'title': 'GUARD 기존 잠금 파일이 손상·편집됨 — 갱신 거부', 'detail': 'git 으로 되돌린 뒤 다시 잠그세요.', 'items': bad}
        reason = (reason or '').strip()
        if not reason:
            return {'verdict': BLOCK, 'title': 'GUARD 잠금 갱신에는 --reason 사유가 필요', 'detail': '규칙 변경 사유를 사람이 남겨야 합니다.', 'items': []}
        history = list(old.get('history') or [])
        changes = diff_blocks(old.get('blocks') or {}, blocks)
        prev = old.get('blocks_sha')
        action = 'update'
    else:
        reason = (reason or '').strip() or 'init'
        prev = None
        action = 'init'
    entry = {'at': now, 'action': action, 'reason': reason, 'prev': prev, 'new': new_sha,
             'changes': [{'kind': c['kind'], 'block': c['block'], 'id': c['id'], 'text': c['text']} for c in changes][:60]}
    history.append(entry)
    lock = {'version': LOCK_VERSION, 'algo': 'sha256', 'updated_at': now, 'blocks_sha': new_sha,
            'blocks': blocks, 'files': files, 'history': history}
    os.makedirs(os.path.dirname(os.path.abspath(lock_path)), exist_ok=True)
    with open(lock_path, 'w', encoding='utf-8') as f:
        json.dump(lock, f, ensure_ascii=False, indent=1, sort_keys=True)
    n_block = sum(1 for c in changes if c['level'] == 'block')
    title = ('GUARD 잠금 %s 완료(블록 %d개%s)' % ('생성' if action == 'init' else '갱신', len(blocks),
                                              '' if action == 'init' else ', 변경 %d건 중 차단급 %d건' % (len(changes), n_block)))
    return {'verdict': PASS if n_block == 0 else REVIEW, 'title': title,
            'detail': '사유: %s · 기록 %d회 · %s' % (reason, len(history), lock_path),
            'items': ['[%s] %s' % (c['level'].upper(), c['text']) for c in changes][:40], 'changes': changes}


# ════════════════════════════════════════════════════════════════════════════
# 3. F01~F10 성능·안정성 — 판정 함수(순수) + 브라우저 탐침
# ════════════════════════════════════════════════════════════════════════════
def judge_f01(sample, device='desktop', software=False):
    cfg = PERF['f01']
    fps = _num((sample or {}).get('fps'))
    if fps is None:
        return SKIP, 'FPS 측정값 없음', '표본에 fps 없음', []
    target = cfg['fps'].get(device, cfg['fps']['desktop']) * (cfg['software_scale'] if software else 1.0)
    ratio = fps / target if target > 0 else 0.0
    title = 'FPS %.1f / 목표 %.0f (%.0f%%)' % (fps, target, ratio * 100)
    detail = '%d프레임/%.1f초 · p95 %.1fms · max %.1fms%s' % (
        int(_num(sample.get('frames')) or 0), float(_num(sample.get('seconds')) or 0),
        float(_num(sample.get('p95')) or 0), float(_num(sample.get('max_ms')) or 0),
        ' · 소프트웨어 렌더 기준' if software else '')
    if ratio >= cfg['pass_ratio']:
        return PASS, title, detail, []
    if ratio >= cfg['warn_ratio']:
        return WARN, title, detail, ['목표의 %.0f%% — %.0f 이상을 권장' % (ratio * 100, target)]
    return BLOCK, title, detail, ['목표의 %.0f%% — %.0f 미만은 차단' % (ratio * 100, target * cfg['warn_ratio'])]


def judge_f02(sample, software=False):
    cfg = PERF['f02']
    st = _num((sample or {}).get('stutter100'))
    if st is None:
        return SKIP, '스터터 측정값 없음', '표본에 stutter100 없음', []
    sec = _num((sample or {}).get('seconds')) or 30.0
    scale = max(sec, 1.0) / 30.0
    warn_lim = max(1.0, cfg['warn_per_30s'] * scale)
    block_lim = max(2.0, cfg['block_per_30s'] * scale)
    title = '100ms+ 프레임 지연 %d개 / %.1f초' % (int(st), sec)
    detail = '기준: 30초에 경고 %d개·차단 %d개(이번 %.1f초 환산 경고 %.1f·차단 %.1f) · p95 %.1fms · max %.1fms' % (
        cfg['warn_per_30s'], cfg['block_per_30s'], sec, warn_lim, block_lim,
        float(_num((sample or {}).get('p95')) or 0), float(_num((sample or {}).get('max_ms')) or 0))
    if st <= 0:
        return PASS, title, detail, []
    if st <= warn_lim:
        return WARN, title, detail, ['%.0fms 이상 멈칫 %d회' % (cfg['stutter_ms'], int(st))]
    verdict = BLOCK if st > block_lim else WARN
    return verdict, title, detail, ['%.0fms 이상 멈칫 %d회 (허용 경고 %.1f·차단 %.1f)' % (cfg['stutter_ms'], int(st), warn_lim, block_lim)]


def judge_f03(cycles):
    """cycles: 반복 진입·종료 각 회차의 '종료 직후' 지표 [{heap_mb, geometries, textures, programs}, ...]"""
    cfg = PERF['f03']
    cycles = [c for c in (cycles or []) if isinstance(c, dict)]
    if len(cycles) < 2:
        return SKIP, '반복 회차 부족(%d회)' % len(cycles), '메모리 추세는 2회 이상 필요', []
    det, items, have = [], [], False
    worst = PASS
    n = len(cycles)

    def bump(v):
        nonlocal worst
        order = {PASS: 0, WARN: 1, BLOCK: 2}
        if order[v] > order[worst]:
            worst = v

    # heap %
    hv = [_num(c.get('heap_mb')) for c in cycles]
    if all(v is not None for v in hv) and hv[0] > 0:
        have = True
        base, last = hv[0], hv[-1]
        growth = (last - base) / base * 100.0
        steps = sum(1 for i in range(1, n) if hv[i] > hv[i - 1] + max(0.3, 0.01 * base))
        det.append('heap %.1f→%.1fMB(%+.1f%%, 연속증가 %d/%d)' % (base, last, growth, steps, n - 1))
        if growth > cfg['heap']['block_pct'] and steps >= max(1, (n - 1) // 2):
            bump(BLOCK)
            items.append('heap 이 %d회 중 %d회 연속 증가 %+.1f%% (차단 %.0f%%)' % (n, steps, growth, cfg['heap']['block_pct']))
        elif growth > cfg['heap']['warn_pct'] or (steps == n - 1 and growth > 0):
            bump(WARN)
            items.append('heap 증가 %+.1f%% (경고 %.0f%%)' % (growth, cfg['heap']['warn_pct']))
    # three.js renderer.info.memory
    for key, label in (('geometries', 'geometries'), ('textures', 'textures'), ('programs', 'programs')):
        vv = [_num(c.get(key)) for c in cycles]
        if not all(v is not None for v in vv):
            continue
        have = True
        base, last = vv[0], vv[-1]
        delta = last - base
        steps = sum(1 for i in range(1, n) if vv[i] > vv[i - 1])
        det.append('%s %.0f→%.0f(%+.0f, 연속증가 %d/%d)' % (label, base, last, delta, steps, n - 1))
        if delta >= cfg['renderer']['block_delta'] and steps >= max(1, (n - 1) // 2):
            bump(BLOCK)
            items.append('%s 누적 +%.0f (차단 +%d)' % (label, delta, cfg['renderer']['block_delta']))
        elif delta >= cfg['renderer']['warn_delta']:
            bump(WARN)
            items.append('%s 누적 +%.0f (경고 +%d)' % (label, delta, cfg['renderer']['warn_delta']))
    if not have:
        return SKIP, '메모리 지표 없음', 'performance.memory·renderer.info.memory 둘 다 없음', []
    title = '반복 %d회 메모리 추세 %s' % (n, {PASS: '이상 0', WARN: '증가 주의', BLOCK: '누수 의심'}[worst])
    return worst, title, ' · '.join(det), items


def judge_f09(exits, baseline):
    """종료 직후 자원이 기준(처음 로드)보다 늘었는지 — 미사용 Geometry·Texture·Program 해제."""
    cfg = PERF['f09']
    exits = [c for c in (exits or []) if isinstance(c, dict)]
    base = baseline if isinstance(baseline, dict) else {}
    if not exits:
        return SKIP, '종료 지표 없음', '훅(exit) 자료 없음', []
    deltas, det = {}, []
    for k in ('geometries', 'textures', 'programs'):
        b = _num(base.get(k))
        v = _num(exits[-1].get(k))
        if b is None or v is None:
            continue
        deltas[k] = v - b
        det.append('%s 기준 %.0f → 종료 후 %.0f (%+d)' % (k, b, v, v - b))
    if not deltas:
        return SKIP, 'renderer.info.memory 없음', 'Three.js renderer.info.memory(geometries·textures·programs) 없음', []
    mx = max(deltas.values())
    items = ['%s 잔여 +%d' % (k, d) for k, d in detas_sorted(deltas) if d > cfg['warn_delta']]
    if mx <= cfg['warn_delta']:
        return PASS, '종료 후 자원 해제 정상', ' · '.join(det), []
    if mx <= cfg['block_delta']:
        return WARN, '종료 후 자원 잔여 +%d' % mx, ' · '.join(det), items
    return BLOCK, '종료 후 자원 잔여 +%d (해제 누락)' % mx, ' · '.join(det), items


def detas_sorted(deltas):
    return sorted(deltas.items(), key=lambda kv: -kv[1])


def judge_f04(effect):
    """effect: {supported, why?, lost_now?, lost_after?, errors?}"""
    effect = effect or {}
    if not effect.get('supported'):
        return SKIP, 'WebGL 컨텍스트 손실 시험 불가', str(effect.get('why') or 'WEBGL_lose_context 확장 없음'), []
    lost_after = effect.get('lost_after')
    if lost_after is None:
        return SKIP, '컨텍스트 복구 결과 없음', 'restore 뒤 상태를 읽지 못함', []
    errs = int(_num(effect.get('errors')) or 0)
    if effect.get('drawn') is False:
        return BLOCK, 'WebGL 손실 뒤 장면을 다시 그리지 않음', '%d초 기다림 · 예외 %d' % (PERF['f04']['redraw_wait_s'], errs), \
            ['컨텍스트는 돌아왔지만 그린 장이 0장: 방문자에게는 멈춘 화면이나 빈 화면']
    if lost_after is False and errs <= PERF['f04']['errors_max']:
        return PASS, 'WEBGL_lose_context 강제 손실 후 복구 정상(예외 %d)' % errs, '%s · 예외 %d' % (effect.get('how') or 'isContextLost() false', errs), []
    return BLOCK, 'WebGL 컨텍스트 손실 후 복구 실패', 'isContextLost()=%s · 예외 %d' % (lost_after, errs), \
        ['컨텍스트 손실 뒤 복구되지 않음' if lost_after else '예외 %d건' % errs]


def judge_f05(sample, device='desktop', software=False):
    cfg = PERF['f05']
    s = sample or {}
    nav = s.get('nav') if isinstance(s.get('nav'), dict) else {}
    ms = max(_num(s.get('ready_ms')) or 0.0, _num(nav.get('load_ms')) or 0.0)
    if ms <= 0:
        return SKIP, '최초 로딩 시간 없음', 'ready_ms·navigation loadEventEnd 없음', []
    sec = ms / 1000.0
    limit = cfg['sec'].get(device, cfg['sec']['desktop']) * (cfg['software_scale'] if software else 1.0)
    ratio = sec / limit
    title = '최초 로딩 %.1f초 / 기준 %.0f초 (%.0f%%)' % (sec, limit, ratio * 100)
    detail = 'ready %.0fms · DOMContentLoaded %.0fms · load %.0fms%s' % (
        float(_num(s.get('ready_ms')) or 0), float(_num(nav.get('dcl_ms')) or 0), float(_num(nav.get('load_ms')) or 0),
        ' · 소프트웨어 렌더 기준' if software else '')
    if ratio <= cfg['warn_ratio']:
        return PASS, title, detail, []
    if ratio <= cfg['block_ratio']:
        return WARN, title, detail, ['기준의 %.0f%%' % (ratio * 100)]
    return BLOCK, title, detail, ['기준의 %.0f%% (차단 %.0f%%)' % (ratio * 100, cfg['block_ratio'] * 100)]


def judge_f06(res):
    cfg = PERF['f06']
    res = res or {}
    if res.get('skip'):
        return SKIP, '비활성 탭 렌더 측정 불가', str(res.get('skip')), []
    fr = _num(res.get('frames_rendered'))
    if fr is None:
        return SKIP, '비활성 탭 렌더 측정 불가', 'frames_rendered 없음', []
    ws = _num(res.get('window_s')) or cfg['window_s']
    title = '비활성 탭 렌더 %d프레임 / %.1f초' % (int(fr), ws)
    detail = 'renderer.info.render.frame 증가분 · 허용 %d프레임' % cfg['frames_max']
    if fr <= cfg['frames_max']:
        return PASS, title, detail, []
    if fr <= cfg['frames_max'] * 5:
        return WARN, title, detail, ['숨김 동안 %d프레임 렌더(권장 %d 이하)' % (int(fr), cfg['frames_max'])]
    return BLOCK, title, detail, ['숨김 동안에도 %d프레임 렌더 — 루프를 멈추세요' % int(fr)]


def judge_f07(three, mode='scene'):
    cfg = PERF['f07']
    if not isinstance(three, dict) or three.get('error'):
        return SKIP, 'renderer.info 없음(훅 필요)', 'Three.js renderer.info 를 읽지 못함', []
    budgets = cfg.get(mode) or cfg['scene']
    ratios, det, items = {}, [], []
    for k, label in (('calls', 'Draw Call'), ('triangles', '삼각형'), ('textures', '텍스처')):
        v = _num(three.get(k))
        if v is None:
            continue
        b = float(budgets[k])
        ratios[k] = v / b
        det.append('%s %.0f/%.0f (%.0f%%)' % (label, v, b, v / b * 100))
    if not ratios:
        return SKIP, 'GPU 부하 지표 없음', 'calls·triangles·textures 없음', []
    mx = max(ratios.values())
    worst = max(ratios, key=ratios.get)
    name = {'calls': 'Draw Call', 'triangles': '삼각형', 'textures': '텍스처'}[worst]
    title = 'GPU 부하 최대 %.0f%% (%s)' % (mx * 100, name)
    detail = ' · '.join(det) + ' · 기준 %s' % mode
    if mx <= cfg['warn_ratio']:
        return PASS, title, detail, []
    items = ['%s 기준의 %.0f%%' % (name, mx * 100)]
    if mx <= cfg['block_ratio']:
        return WARN, title, detail, items
    return BLOCK, title, detail, items


def judge_f08(errors, rejections, seconds, required=None):
    cfg = PERF['f08']
    required = required if required is not None else cfg['seconds']
    if (seconds or 0) < required - 1:
        return SKIP, '장시간 검사 시간 부족(%.0f/%.0f초)' % (seconds or 0, required), '30분 연속 재생이 필요합니다', []
    n = len(errors or []) + len(rejections or [])
    title = '장시간 %.0f초 오류 %d건' % (seconds, n)
    if n == 0:
        return PASS, title, 'pageerror·unhandledrejection 0건', []
    return BLOCK, title, '오류 %d건 (허용 %d)' % (n, cfg['errors_max']), (list(errors or []) + list(rejections or []))[:10]


def judge_f10(errors, rejections):
    errs, rejs = list(errors or []), list(rejections or [])
    n = len(errs) + len(rejs)
    if n == 0:
        return PASS, 'pageerror·unhandledrejection 0건', '수집된 예외 없음', []
    return BLOCK, 'JavaScript 오류 %d건' % n, 'pageerror %d · unhandledrejection %d' % (len(errs), len(rejs)), \
        ['%s: %s' % ('error' if i < len(errs) else 'rejection', x) for i, x in enumerate((errs + rejs)[:10])]


SPEED = ('F01', 'F02', 'F05')          # 그래픽카드의 속도에 달린 검사
SOFT_GPU = re.compile(r'swiftshader|llvmpipe|softpipe|software|basic render|lavapipe', re.I)
GPU_JS = r"""() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return ''; const e = g.getExtension('WEBGL_debug_renderer_info');
  const n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return n; }"""


def is_software(name):
    """장치 이름을 모르면 소프트웨어로 본다(재지 못한 것을 합격이나 불합격으로 적지 않게)."""
    return not name or bool(SOFT_GPU.search(name))


def speed_ref(res):
    """그래픽카드 없는 서버에서 잰 속도는 참고(🟡)일 뿐 합격도 불합격도 아니다(2027-01-02 사람이 정함)."""
    v, t, d, it = (list(res) + ['', []])[:4]
    return res if v == SKIP else (REVIEW, '참고(그래픽카드 없는 서버) · ' + t, d, [])


# ── 브라우저 탐침 JS (/*EQA:...*/ 표시는 자동 시험 FakePage 가 찾는 표식) ──
READY_JS = r"""() => { try { const h = window.__USAN_QA_HOOK; if (h && typeof h.ready === 'function' && h.ready()) return true; } catch (e) {}
  return document.readyState === 'complete' && !document.documentElement.classList.contains('us-boot') && !document.getElementById('usLoader'); }"""

PERF_INSTALL_JS = r"""/*EQA:INSTALL*/ () => {
  const S = window.__EQA = window.__EQA || { t: [], err: [], rej: [], raf: 0, last: 0 };
  if (!S.bound) {
    S.bound = true;
    window.addEventListener('error', e => { try { S.err.push(String((e && e.message) || (e && e.error) || e)); } catch (_) {} });
    window.addEventListener('unhandledrejection', e => { try { S.rej.push(String(e && e.reason !== undefined ? e.reason : e)); } catch (_) {} });
  }
  if (!S.raf) {
    S.last = 0;
    const tick = t => { if (S.last) S.t.push(t - S.last); S.last = t; S.raf = requestAnimationFrame(tick); };
    S.raf = requestAnimationFrame(tick);
  }
  S.mark = performance.now(); S.lastMark = S.mark;
  return true;
}"""

PERF_SAMPLE_JS = r"""/*EQA:SAMPLE*/ () => {
  const S = window.__EQA || { t: [], err: [], rej: [] };
  const now = performance.now();
  const start = S.lastMark || S.mark || now;
  const seconds = Math.max(0.001, (now - start) / 1000);
  const t = S.t || []; S.t = []; S.lastMark = now;
  const sorted = t.slice().sort((a, b) => a - b);
  const q = p => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))] : null;
  const out = { frames: t.length, seconds: seconds, fps: t.length / seconds,
    p50: q(.5), p95: q(.95), p99: q(.99), max_ms: sorted.length ? sorted[sorted.length - 1] : null,
    stutter100: sorted.filter(x => x >= 100).length, over50: sorted.filter(x => x >= 50).length,
    heap_mb: (performance.memory && performance.memory.usedJSHeapSize) ? performance.memory.usedJSHeapSize / 1048576 : null,
    err: (S.err || []).slice(), rej: (S.rej || []).slice(), hook: !!window.__USAN_QA_HOOK };
  try {
    const h = window.__USAN_QA_HOOK || {};
    let r = (typeof h.three === 'function') ? h.three() : null;
    if (!r) { for (const k of ['__USAN_RENDERER', '__usanRenderer', '__EQA_THREE']) { const c = window[k]; if (c && c.info) { r = c; break; } } }
    if (r && r.info) {
      const m = r.info.memory || {};
      out.three = { geometries: m.geometries, textures: m.textures,
        programs: (r.info.programs && r.info.programs.length !== undefined) ? r.info.programs.length : (m.programs !== undefined ? m.programs : null),
        calls: r.info.render ? r.info.render.calls : null, triangles: r.info.render ? r.info.render.triangles : null,
        frame: r.info.render ? r.info.render.frame : null };
    }
  } catch (e) { out.three = { error: String(e) }; }
  try { const n = performance.getEntriesByType('navigation')[0]; if (n) out.nav = { dcl_ms: n.domContentLoadedEventEnd, load_ms: n.loadEventEnd, response_ms: n.responseEnd }; } catch (e) {}
  return out;
}"""

HOOK_SNAPSHOT_JS = r"""/*EQA:SNAPSHOT*/ () => {
  const out = { err: ((window.__EQA || {}).err || []).length ? 0 : 0 };
  const h = window.__USAN_QA_HOOK || {};
  out.hook = !!window.__USAN_QA_HOOK;
  out.has_exit = typeof h.exit === 'function';
  if (typeof h.scenes === 'number') out.scenes = h.scenes;
  out.heap_mb = (performance.memory && performance.memory.usedJSHeapSize) ? performance.memory.usedJSHeapSize / 1048576 : null;
  try {
    let r = (typeof h.three === 'function') ? h.three() : null;
    if (!r) { for (const k of ['__USAN_RENDERER', '__usanRenderer', '__EQA_THREE']) { const c = window[k]; if (c && c.info) { r = c; break; } } }
    if (r && r.info) {
      const m = r.info.memory || {};
      out.geometries = m.geometries; out.textures = m.textures;
      out.programs = (r.info.programs && r.info.programs.length !== undefined) ? r.info.programs.length : (m.programs !== undefined ? m.programs : null);
      out.calls = r.info.render ? r.info.render.calls : null; out.triangles = r.info.render ? r.info.render.triangles : null;
      out.frame = r.info.render ? r.info.render.frame : null;
    }
  } catch (e) { out.error = String(e); }
  return out;
}"""

HOOK_EXIT_JS = r"""/*EQA:EXIT*/ () => { const h = window.__USAN_QA_HOOK || {}; if (typeof h.exit !== 'function') return false; h.exit(); return true; }"""
HOOK_ENTER_JS = r"""/*EQA:ENTER*/ () => { const h = window.__USAN_QA_HOOK || {}; if (typeof h.enter !== 'function') return false; h.enter(); return true; }"""

GL_LOSE_JS = r"""/*EQA:LOSE*/ () => {
  const h = window.__USAN_QA_HOOK || {};
  let cv = null;
  try { cv = (typeof h.canvas === 'function') ? h.canvas() : null; } catch (e) {}
  if (!cv) cv = document.querySelector('canvas');
  if (!cv) return { supported: false, why: 'canvas 없음' };
  const gl = cv.getContext('webgl2') || cv.getContext('webgl');
  if (!gl) return { supported: false, why: 'WebGL 컨텍스트 없음' };
  const ext = gl.getExtension('WEBGL_lose_context');
  if (!ext) return { supported: false, why: 'WEBGL_lose_context 확장 없음' };
  window.__EQA_GL = gl; window.__EQA_EXT = ext;
  try { ext.loseContext(); } catch (e) { return { supported: false, why: String(e) }; }
  return { supported: true, lost_now: gl.isContextLost() };
}"""
GL_RESTORE_JS = r"""/*EQA:RESTORE*/ () => { try { if (!window.__EQA_EXT) return '확장 없음'; window.__EQA_EXT.restoreContext(); return 'ok'; } catch (e) { return String(e); } }"""
GL_STATUS_JS = r"""/*EQA:GL*/ () => ({ lost: window.__EQA_GL ? window.__EQA_GL.isContextLost() : null, origin: performance.timeOrigin,
  ready: (() => { try { return !!window.__USAN_QA_HOOK.ready(); } catch (e) { return true; } })(),
  ...(window.__usanQaCount ? { frames: window.__usanQaCount.frame } : {}),
  errors: (((window.__EQA || {}).err || []).length) + (((window.__EQA || {}).rej || []).length) })"""

HIDDEN_JS = r"""/*EQA:HIDDEN*/ async ms => {
  const h = window.__USAN_QA_HOOK || {};
  let r = null;
  try { r = (typeof h.three === 'function') ? h.three() : null; } catch (e) {}
  if (!r && window.__USAN_RENDERER && window.__USAN_RENDERER.info) r = window.__USAN_RENDERER;
  if (!r || !r.info || !r.info.render) return { skip: 'renderer.info 없음(훅 필요)' };
  const f0 = r.info.render.frame;
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise(ok => setTimeout(ok, ms));
  const f1 = r.info.render.frame;
  try { delete document.visibilityState; delete document.hidden; } catch (e) {}
  document.dispatchEvent(new Event('visibilitychange'));
  return { frames_rendered: f1 - f0, window_s: ms / 1000 };
}"""


def _wait_recovery(page, mark):
    """복구를 기다린다. 그 자리에서 되살리든 페이지를 다시 열든, 장면을 다시 그리기 시작해야 복구다."""
    st, end = {}, time.time() + PERF['f04']['redraw_wait_s']
    while True:
        try:
            st = page.evaluate(GL_STATUS_JS) or {}
        except Exception:                                         # 다시 여는 중
            st = {}
        if 'frames' not in st and st.get('lost') is not None:     # 그린 장 수를 모르는 페이지
            return {'lost_after': st['lost'], 'errors': st.get('errors')}
        again = st.get('origin') is not None and st.get('origin') != mark.get('origin')
        if st.get('ready') and (st.get('frames') or 0) > (0 if again or st['frames'] < (mark.get('frames') or 0) else mark.get('frames') or 0):
            return {'lost_after': False, 'errors': st.get('errors'), 'drawn': True, 'how': '페이지를 다시 엶' if again else '그 자리에서 되살림'}
        if time.time() > end:
            return {'lost_after': bool(st.get('lost')), 'errors': st.get('errors'), 'drawn': False}
        page.wait_for_timeout(1000)


def _snap(page):
    """쓰레기 수집을 먼저 하고 잰다. 그러지 않으면 아직 치우지 않은 메모리를 누수로 읽는다."""
    try:
        c = page.context.new_cdp_session(page)
        c.send('HeapProfiler.collectGarbage')
        c.detach()
    except Exception:
        pass
    return page.evaluate(HOOK_SNAPSHOT_JS) or {}


def _three(c):
    return '·'.join('%d' % (_num(c.get(k)) or 0) for k in ('geometries', 'textures', 'programs'))


def _tour(page, n, wait, seen=None):
    for i in list(range(1, n)) + [0]:
        page.evaluate("i => window.__USAN_QA_HOOK.go(i)", i)
        page.wait_for_timeout(wait)
        if seen is not None:
            seen.add(page.evaluate("() => window.__USAN_QA_HOOK.where()"))
    page.wait_for_timeout(wait)
    return _snap(page)


def probe_page(page, url, work, view, plan, b_ids, page_errors=None, timeout_ms=180000, software=True):
    """Playwright Page(또는 같은 함수를 가진 가짜 Page)를 탐침해 검사 행 목록을 돌려준다."""
    rows = []
    tag = '%s (%s) %s' % (work.get('name', ''), work.get('path', ''), view)
    errs = page_errors if page_errors is not None else []
    mode = work.get('mode', 'scene')

    def put(check, res):
        v = list(res)
        while len(v) < 4:
            v.append([] if len(v) == 3 else '')
        ref = software and check in SPEED and v[0] != SKIP
        if ref:
            v = list(speed_ref(v))
        rows.append(dict(check=check, verdict=v[0], title=v[1], work=tag, detail=v[2], items=v[3] or [], ref=ref))

    t0 = time.time()
    try:
        page.goto(url, wait_until='load', timeout=timeout_ms)
    except Exception as e:
        for c in b_ids:
            rows.append(dict(check=c, verdict=REVIEW, title='페이지 열기 실패', work=tag, detail=str(e)[:200], items=[]))
        return rows
    try:
        page.wait_for_function(READY_JS, timeout=min(timeout_ms, 60000))
    except Exception:
        pass
    ready_ms = (time.time() - t0) * 1000.0
    page.evaluate(PERF_INSTALL_JS)
    page.wait_for_timeout(int(max(0.05, plan.get('sample_s', 6.0)) * 1000))
    sample = page.evaluate(PERF_SAMPLE_JS) or {}
    sample['ready_ms'] = ready_ms
    s_err = list(sample.get('err') or []) + list(errs)
    s_rej = list(sample.get('rej') or [])

    if 'F01' in b_ids:
        put('F01', judge_f01(sample, view, software))
    if 'F02' in b_ids:
        put('F02', judge_f02(sample, software))
    if 'F05' in b_ids:
        put('F05', judge_f05(sample, view, software))
    if 'F07' in b_ids:
        put('F07', judge_f07(sample.get('three'), mode))

    # ── 야간(nightly) 전용 ──
    if 'F06' in b_ids:
        try:
            res = page.evaluate(HIDDEN_JS, int(PERF['f06']['window_s'] * 1000)) or {}
            put('F06', judge_f06(res))
        except Exception as e:
            put('F06', (SKIP, '비활성 탭 시험 실패', str(e)[:160], []))
    if 'F03' in b_ids or 'F09' in b_ids:
        try:
            snap = _snap(page)
        except Exception as e:
            snap = {'error': str(e)}
        n, wait = int(_num(snap.get('scenes')) or 0), int(plan.get('settle_ms', 1500))
        why = '' if snap.get('hook') and snap.get('has_exit') else 'window.__USAN_QA_HOOK.exit/enter 없음'
        if snap.get('scenes') == 0:
            why = '장면을 바꿀 길(장면 목록·재생 막대·이전/다음)이 없는 작품'
        if why:
            for c in ('F03', 'F09'):
                if c in b_ids:
                    put(c, (SKIP, '반복 진입·자원 해제를 잴 수 없음', why, []))
        else:
            baseline, exits, seen = dict(snap), [], set()
            if n:                                                 # 한 번 다녀와서, 처음 가는 장면을 읽어 들인 몫은 뺀다
                for js in (HOOK_EXIT_JS, HOOK_ENTER_JS):
                    page.evaluate(js); page.wait_for_timeout(wait)
            if 'F03' in b_ids or not n:
                for _ in range(max(1, min(int(plan.get('repeats', PERF['f03']['repeats_default'])), PERF['f03']['repeats_max']))):
                    page.evaluate(HOOK_EXIT_JS)
                    page.wait_for_timeout(wait if n else 600)
                    exits.append(_snap(page))
                    page.evaluate(HOOK_ENTER_JS)
                    page.wait_for_timeout(wait if n else 1200)
            if 'F03' in b_ids:
                put('F03', judge_f03(exits))
            if 'F09' in b_ids and not n:
                put('F09', judge_f09(exits, baseline))
            elif 'F09' in b_ids:                                  # 모든 장면을 돌고 첫 장면으로. 한 바퀴 더 돌 때마다 계속 늘면 해제 누락
                laps = [_tour(page, n, wait, seen), _tour(page, n, wait)]
                same = lambda k: judge_f09(laps[k:k + 1], laps[k - 1])[0] in (PASS, SKIP)
                if not same(1):                                   # 늦게 읽어 들이는 편: 두 바퀴 이어서 그대로면 멈춘 것. 12바퀴까지 늘면 누수
                    laps.append(_tour(page, n, wait))
                    while len(laps) < 12 and not (same(len(laps) - 1) and same(len(laps) - 2)):
                        laps.append(_tour(page, n, wait))
                v, t, d, it = judge_f09(laps[-1:], laps[-2])
                if len(seen) < 2:
                    v, t, it = SKIP, '장면이 바뀌지 않아 잴 수 없음', []
                put('F09', (v, t, '%d장면(실제로 바뀐 화면 %d개) %d바퀴 · %s · 처음 열었을 때 %s → 첫 바퀴 뒤 %s (버퍼·텍스처·프로그램)' % (n, len(seen), len(laps), d, _three(baseline), _three(laps[0])), it))
    if 'F04' in b_ids:
        try:
            n_err = len(errs)
            if {'F03', 'F06', 'F09'} & set(b_ids):                # 앞 시험이 재생을 멈춰 놓았으면 새로 그릴 것이 없다. 새로 연 상태에서 잰다
                page.goto(url, wait_until='load', timeout=timeout_ms)
                try:
                    page.wait_for_function(READY_JS, timeout=min(timeout_ms, 60000))
                except Exception:
                    pass
                page.wait_for_timeout(int(plan.get('settle_ms', 1500)))
            mark = page.evaluate(GL_STATUS_JS) or {}
            eff = page.evaluate(GL_LOSE_JS) or {}
            if eff.get('supported'):
                page.wait_for_timeout(300)
                try:
                    mark['frames'] = (page.evaluate(GL_STATUS_JS) or {}).get('frames', mark.get('frames'))
                    page.evaluate(GL_RESTORE_JS)
                except Exception:                                 # 손실되자마자 스스로 다시 여는 편
                    pass
                page.wait_for_timeout(PERF['f04']['restore_wait_ms'])
                eff.update(_wait_recovery(page, mark))
                eff['errors'] = int(_num(eff.get('errors')) or 0) + len(errs) - n_err
            put('F04', judge_f04(eff))
        except Exception as e:
            put('F04', (SKIP, '컨텍스트 손실 시험 실패', str(e)[:160], []))
        for _ in range(20):                                       # 다시 여는 방식으로 복구한 편은 기록 장치가 사라졌다
            try:
                page.evaluate(PERF_INSTALL_JS)
                break
            except Exception:
                page.wait_for_timeout(1000)
    if 'F08' in b_ids:
        want = float(plan.get('f08_s', PERF['f08']['seconds']))
        start = time.time()
        final = sample
        while time.time() - start < want:
            chunk = min(30.0, want - (time.time() - start))
            if chunk <= 0.2:
                break
            page.wait_for_timeout(int(chunk * 1000))
            final = page.evaluate(PERF_SAMPLE_JS) or final
        elapsed = time.time() - start + float(_num(sample.get('seconds')) or 0)
        put('F08', judge_f08(final.get('err') or [], final.get('rej') or [], elapsed, PERF['f08']['seconds']))
        s_err = list(final.get('err') or []) + list(errs)
        s_rej = list(final.get('rej') or [])
    if 'F10' in b_ids:
        put('F10', judge_f10(s_err, s_rej))
    return rows


def discover_works(root, only=''):
    out = []

    def add(kind, rel):
        p = os.path.join(root, rel)
        try:
            s = open(p, encoding='utf-8').read(20000)
            m = re.search(r'<title>([^<]+)</title>', s)
            name = (m.group(1).strip().split(' — ')[0].split(' | ')[0])[:40] if m else os.path.basename(rel)
        except OSError:
            name = os.path.basename(rel)
        out.append(dict(kind=kind, path=rel.replace(os.sep, '/'), url=rel.replace(os.sep, '/'), name=name,
                        mode='map' if kind == 'map' else 'scene'))

    for f in sorted(glob.glob(os.path.join(root, '*-map.html'))):
        add('map', os.path.relpath(f, root))
    for f in sorted(glob.glob(os.path.join(root, '*-3d.html'))):
        add('film', os.path.relpath(f, root))
    for f in sorted(glob.glob(os.path.join(root, 'specials', '*-3d.html'))):
        add('special', os.path.relpath(f, root))
    for f in sorted(glob.glob(os.path.join(root, 'museum', '*.html'))):
        add('museum', os.path.relpath(f, root))
    if only:
        out = [w for w in out if only in w['path'] or only in w['name']]
    return out


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve_local(root):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), lambda *a, **k: _Quiet(*a, directory=root, **k))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d' % srv.server_address[1]


def _skip_browser(R, b_ids, why, n_works=0):
    for c in b_ids:
        R.add(c, SKIP, '브라우저 검사 건너뜀', detail='%s · 대상 %d작품' % (why, n_works))


def run_browser_checks(R, args, plan, b_ids, root):
    if args.no_browser:
        _skip_browser(R, b_ids, '--no-browser')
        return
    works = discover_works(root, args.work or args.only)
    if not works:
        _skip_browser(R, b_ids, '대상 작품 없음(*-map.html·specials/*-3d.html·museum/*.html 없음)')
        return
    if plan['works'] == 'only' and len(works) > 1 and not (args.work or args.only):
        works = works[:1]
    srv, base = (None, args.base.rstrip('/'))
    if args.local:
        srv, base = serve_local(root)
    pw_cm = None
    try:
        try:
            from playwright.sync_api import sync_playwright
        except Exception as e:
            _skip_browser(R, b_ids, 'playwright 없음: %s' % str(e)[:120], len(works))
            return
        try:
            pw_cm = sync_playwright()
            pw = pw_cm.__enter__()
            browser = pw.chromium.launch(headless=True, executable_path=args.chrome or None,
                                         args=['--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info'] +
                                         (['--enable-gpu'] if args.hw_gpu else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']))
            pg = browser.new_page()
            gpu = pg.evaluate(GPU_JS)
            pg.close()
            software = is_software(gpu)
            if args.hw_gpu and software:
                print('⚠️ --hw-gpu 이지만 실제 그래픽카드가 잡히지 않음(%s). 속도는 참고로만 적는다' % (gpu or '장치 이름 없음'), file=sys.stderr)
        except Exception as e:
            first = str(e).strip().splitlines()[0] if str(e).strip() else type(e).__name__
            _skip_browser(R, b_ids, 'Chromium 실행 불가: %s' % first[:160], len(works))
            try:
                if pw_cm:
                    pw_cm.__exit__(None, None, None)
            except Exception:
                pass
            return
        try:
            for work in works:
                for view in plan['views']:
                    w, h = VIEWS[view]
                    ctx = browser.new_context(viewport={'width': w, 'height': h}, locale='ko-KR',
                                              is_mobile=(view == 'mobile'), has_touch=(view == 'mobile'))
                    ctx.add_init_script(path=HOOK_JS)
                    ctx.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}")      # 첫 방문 안내 창이 장면을 가리지 않게
                    page = ctx.new_page()
                    perrs = []
                    try:
                        page.on('pageerror', lambda e: perrs.append(str(e)[:240]))
                    except Exception:
                        pass
                    try:
                        url = base + '/' + work['url']
                        for r in probe_page(page, url, work, view, plan, b_ids, perrs,
                                            timeout_ms=int(args.timeout * 1000), software=software):
                            R.add(r['check'], r['verdict'], r['title'], work=r['work'], detail=r['detail'], items=r['items'], ref=r.get('ref', False))
                    except Exception as e:
                        for c in b_ids:
                            R.add(c, REVIEW, '탐침 오류', work='%s %s' % (work['path'], view), detail='%s: %s' % (type(e).__name__, str(e)[:200]))
                    finally:
                        try:
                            ctx.close()
                        except Exception:
                            pass
        finally:
            try:
                browser.close()
            except Exception:
                pass
            try:
                if pw_cm:
                    pw_cm.__exit__(None, None, None)
            except Exception:
                pass
    finally:
        if srv:
            srv.shutdown()


# ════════════════════════════════════════════════════════════════════════════
# 4. G01~G15 3D 물리 훅 — JSON schema + 검증기
# ════════════════════════════════════════════════════════════════════════════
V3 = {'type': 'array', 'items': {'type': 'number'}, 'minItems': 3, 'maxItems': 3}
UNIT_SCHEMA = {
    'type': 'object', 'required': ['id', 'kind', 'pos'],
    'properties': {
        'id': {'type': 'string'}, 'kind': {'enum': ['soldier', 'cavalry', 'tank', 'vehicle', 'ship',
                                                     'building', 'aircraft', 'other']},
        'pos': V3, 'rot': V3, 'velocity': V3,
        'bbox': {'type': 'object', 'required': ['min', 'max'], 'properties': {'min': V3, 'max': V3}},
        'height': {'type': 'number', 'minimum': 0}, 'ground_y': {'type': 'number'},
        'heading_deg': {'type': 'number'}, 'anim_speed': {'type': 'number'}, 'stride_speed': {'type': 'number'},
        'speed': {'type': 'number'}, 'anim_phase_deg': {'type': 'number'},
        'material': {'enum': ['ok', 'black', 'pink', 'unloaded', 'missing']},
        'shadow_present': {'type': 'boolean'}, 'shadow_azimuth_deg': {'type': 'number'},
        'sun_azimuth_deg': {'type': 'number'},
        'sea_level': {'type': 'number'}, 'wake_deg': {'type': 'number'}, 'wake_vec': V3,
        'solid': {'type': 'boolean'}, 'ignore_overlap': {'type': 'boolean'}, 'lod': {'type': 'integer'},
        'mounted_on': {'type': 'string'},
    },
}
G_HOOK_SCHEMA = {
    '$schema': 'https://json-schema.org/draft/2020-12/schema',
    'title': 'usan_engine_qa G-hook v1 (G01~G15 3D 물리 체크 훅)',
    'type': 'object', 'required': ['version', 'work', 'mode', 'units'],
    'properties': {
        'version': {'type': 'integer', 'minimum': 1},
        'work': {'type': 'string'}, 'sampled_at': {'type': 'string'},
        'mode': {'enum': ['map', 'scene']},
        'units': {'type': 'array', 'items': UNIT_SCHEMA},
        'camera': {'type': 'object', 'properties': {'pos': V3, 'inside_solid': {'type': 'boolean'}}},
        'sun_azimuth_deg': {'type': 'number'},
        'particles': {'type': 'array', 'items': {
            'type': 'object', 'required': ['age_s', 'max_age_s'],
            'properties': {'id': {'type': 'string'}, 'age_s': {'type': 'number'}, 'max_age_s': {'type': 'number'},
                           'count': {'type': 'number'}, 'prev_count': {'type': 'number'}}}},
        'zfight': {'type': 'array', 'items': {
            'type': 'object', 'required': ['flips'],
            'properties': {'where': {'type': 'string'}, 'flips': {'type': 'integer'}}}},
        'lod_events': {'type': 'array', 'items': {
            'type': 'object', 'required': ['screen_change_ratio'],
            'properties': {'unit': {'type': 'string'}, 'from': {}, 'to': {},
                           'screen_change_ratio': {'type': 'number'}}}},
        'paths': {'type': 'array', 'items': {
            'type': 'object', 'required': ['id', 'points'],
            'properties': {'id': {'type': 'string'}, 'points': {'type': 'array', 'minItems': 2, 'items': V3}}}},
    },
}

NUM_VEC_KEYS = {'pos', 'velocity', 'rot', 'min', 'max', 'wake_vec'}
NUM_ONE_KEYS = {'version', 'height', 'ground_y', 'heading_deg', 'sea_level', 'wake_deg', 'anim_speed', 'stride_speed',
                'speed', 'anim_phase_deg', 'shadow_azimuth_deg', 'sun_azimuth_deg', 'age_s', 'max_age_s', 'count',
                'prev_count', 'screen_change_ratio'}


def _type_ok(v, t):
    if t == 'object':
        return isinstance(v, dict)
    if t == 'array':
        return isinstance(v, list)
    if t == 'string':
        return isinstance(v, str)
    if t == 'boolean':
        return isinstance(v, bool)
    if t == 'integer':
        return isinstance(v, int) and not isinstance(v, bool)
    if t == 'number':
        return isinstance(v, (int, float)) and not isinstance(v, bool)
    return True


def schema_errors(obj, schema, path='$'):
    """의존성 없는 작은 JSON schema 검사기(type·required·properties·items·enum·min/max·minItems/maxItems)."""
    errs = []
    if 'enum' in schema and obj not in schema['enum']:
        errs.append('%s: %r 가 허용값 %s 에 없음' % (path, obj if not isinstance(obj, float) else round(obj, 3), schema['enum']))
        return errs
    t = schema.get('type')
    if t and not _type_ok(obj, t):
        errs.append('%s: %s 자리인데 %s' % (path, t, 'null' if obj is None else type(obj).__name__))
        return errs
    if isinstance(obj, dict):
        for k in schema.get('required', []):
            if k not in obj:
                errs.append('%s: 필수 항목 %s 없음' % (path, k))
        for k, sub in (schema.get('properties') or {}).items():
            if k in obj:
                errs.extend(schema_errors(obj[k], sub, '%s.%s' % (path, k)))
    if isinstance(obj, list):
        if 'minItems' in schema and len(obj) < schema['minItems']:
            errs.append('%s: 항목 %d개 미만' % (path, schema['minItems']))
        if 'maxItems' in schema and len(obj) > schema['maxItems']:
            errs.append('%s: 항목 %d개 초과' % (path, schema['maxItems']))
        if 'items' in schema:
            for i, it in enumerate(obj):
                errs.extend(schema_errors(it, schema['items'], '%s[%d]' % (path, i)))
    if isinstance(obj, (int, float)) and not isinstance(obj, bool):
        if 'minimum' in schema and obj < schema['minimum']:
            errs.append('%s: %s < 최소 %s' % (path, obj, schema['minimum']))
        if 'maximum' in schema and obj > schema['maximum']:
            errs.append('%s: %s > 최대 %s' % (path, obj, schema['maximum']))
    return errs


def _units(payload):
    us = payload.get('units') if isinstance(payload, dict) else None
    return [u for u in us if isinstance(u, dict)] if isinstance(us, list) else []


def _bbox(u):
    bb = u.get('bbox')
    if not isinstance(bb, dict):
        return None
    mn, mx = _vec3(bb.get('min')), _vec3(bb.get('max'))
    if mn is None or mx is None or any(mn[i] > mx[i] for i in range(3)):
        return None
    return mn, mx


def _nonfinite_scan(v, path='$', key=None, out=None):
    if out is None:
        out = []
    if isinstance(v, dict):
        for k, x in v.items():
            _nonfinite_scan(x, '%s.%s' % (path, k), k, out)
    elif isinstance(v, list):
        vec = key in NUM_VEC_KEYS
        for i, x in enumerate(v):
            if vec:
                if x is None or isinstance(x, (str, bool)) or (isinstance(x, (int, float)) and not math.isfinite(x)):
                    out.append('%s[%d]: %r (NaN·Infinity·null)' % (path, i, x))
                elif isinstance(x, (dict, list)):
                    _nonfinite_scan(x, '%s[%d]' % (path, i), None, out)
            else:
                _nonfinite_scan(x, '%s[%d]' % (path, i), key, out)
    elif key in NUM_ONE_KEYS or key in NUM_VEC_KEYS:
        if v is None:
            out.append('%s: null (NaN·누락)' % path)
        elif isinstance(v, str) and v.strip().lower() in ('nan', 'inf', '-inf', 'infinity', '-infinity'):
            out.append('%s: %s' % (path, v))
        elif isinstance(v, (int, float)) and not isinstance(v, bool) and not math.isfinite(v):
            out.append('%s: %s' % (path, v))
    return out


def _g14_bounds(payload, cfg):
    bad = []
    lim, rlim = cfg['g14_coord_limit'], cfg['g14_rot_limit']
    for i, u in enumerate(_units(payload)):
        uid = u.get('id', '#%d' % i)
        pos = u.get('pos')
        if isinstance(pos, list):
            for x in pos:
                if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) > lim:
                    bad.append('%s: pos 범위 초과(%s > %.0f)' % (uid, x, lim))
                    break
        for k in ('heading_deg',):
            x = u.get(k)
            if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) > rlim:
                bad.append('%s: %s 비정상 회전값(%s)' % (uid, k, x))
        rot = u.get('rot')
        if isinstance(rot, list):
            for x in rot:
                if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) > rlim:
                    bad.append('%s: rot 비정상 회전값(%s)' % (uid, x))
                    break
    cam = payload.get('camera') if isinstance(payload, dict) else None
    if isinstance(cam, dict) and isinstance(cam.get('pos'), list):
        for x in cam['pos']:
            if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) > lim:
                bad.append('camera.pos 범위 초과(%s)' % x)
                break
    return bad


def _hvec(deg):
    return math.cos(math.radians(deg)), math.sin(math.radians(deg))


def _vel_polar(v):
    if v is None:
        return None
    sx, sz = v[0], v[2]
    sp = math.hypot(sx, sz)
    if sp <= 0:
        return math.degrees(math.atan2(sz, sx)), 0.0
    return math.degrees(math.atan2(sz, sx)), sp


def validate_hooks(payload, work_label=''):
    """G01~G15 검증. 각 검사는 자료가 없으면 SKIP (통과율 분모 제외)."""
    findings = []
    payload = payload if isinstance(payload, dict) else {}
    mode = payload.get('mode') if payload.get('mode') in PHYS else None

    def put(check, verdict, title, detail='', items=None):
        findings.append({'check': check, 'verdict': verdict, 'title': title, 'detail': detail,
                         'items': list(items or [])[:40]})

    def cfg_or_skip(check):
        if mode is None:
            put(check, SKIP, 'mode 없음(mode: map|scene 필요)', '전략 지도와 전장 씬 기준이 달라 mode 를 먼저 정한다')
            return None
        return PHYS[mode]

    us = _units(payload)
    if not us:
        for c in G_IDS:
            put(c, SKIP, 'units 없음', '3D 물리 훅 자료에 units 배열이 없음')
        return findings

    # ── G14 (모드와 무관하게 항상) ──
    cfg14 = PHYS[mode] if mode else PHYS['scene']
    nf = _nonfinite_scan(payload)
    if mode is None:
        put('G14', SKIP, 'mode 없음(mode: map|scene 필요)', '비정상 좌표 검사는 mode 와 무관하지만 기준 묶음 확인이 필요')
    else:
        bd = _g14_bounds(payload, cfg14)
        bad = nf + bd
        if bad:
            put('G14', BLOCK, 'NaN·Infinity·비정상 좌표·회전 %d건' % len(bad),
                'JSON.stringify(NaN) 은 null 이 된다 — 숫자 자리의 null 을 NaN 으로 본다', bad)
        else:
            put('G14', PASS, 'NaN·Infinity·비정상 좌표·회전 0건', '유닛 %d기 · 좌표 한계 ±%.0f · 회전 한계 ±%.0f' % (len(us), cfg14['g14_coord_limit'], cfg14['g14_rot_limit']))

    # ── G01 / G02 접지·관통 ──
    cfg = cfg_or_skip('G01')
    if cfg is not None:
        floats, sinks, n = [], [], 0
        for u in us:
            if u.get('kind') in ('aircraft', 'ship'):
                continue
            bb, gy = _bbox(u), _num(u.get('ground_y'))
            if bb is None or gy is None:
                continue
            mn, mx = bb
            h = max(mx[1] - mn[1], _num(u.get('height')) or 0.0, 1e-6)
            n += 1
            uid = u.get('id', '?')
            fgap = mn[1] - gy
            ftol = cfg['g01_abs'] + cfg['g01_ratio'] * h
            if fgap > ftol:
                floats.append('%s: 지면보다 %.3f 위 (허용 %.3f, 높이 %.2f의 %.0f%%)' % (uid, fgap, ftol, h, 100 * fgap / h))
            sgap = gy - mn[1]
            stol = cfg['g02_abs'] + cfg['g02_ratio'] * h
            if sgap > stol:
                sinks.append('%s: 지면 아래로 %.3f (허용 %.3f)' % (uid, sgap, stol))
        if n == 0:
            put('G01', SKIP, '접지 자료 없음', 'bbox(min·max)·ground_y 가 있는 지상 유닛 없음')
            put('G02', SKIP, '관통 자료 없음', 'bbox(min·max)·ground_y 가 있는 지상 유닛 없음')
        else:
            put('G01', BLOCK if floats else PASS,
                '공중에 뜬 유닛 %d기' % len(floats) if floats else '지면 접촉 이상 0 (%d기 확인)' % n,
                'mode=%s · 허용 %.2f + 높이의 %.0f%%' % (mode, cfg['g01_abs'], cfg['g01_ratio'] * 100), floats)
            put('G02', BLOCK if sinks else PASS,
                '지면 아래로 들어간 유닛 %d기' % len(sinks) if sinks else '지형 관통 0 (%d기 확인)' % n,
                'mode=%s · 허용 %.2f + 높이의 %.0f%%' % (mode, cfg['g02_abs'], cfg['g02_ratio'] * 100), sinks)

    # ── G03 bbox 겹침 ──
    cfg = cfg_or_skip('G03')
    if cfg is not None:
        cand = [(u, _bbox(u)) for u in us]
        cand = [(u, b) for u, b in cand if b is not None and not u.get('ignore_overlap') and u.get('kind') != 'aircraft']
        if len(cand) < 2:
            put('G03', SKIP, '겹침 자료 부족', 'bbox 가 있는 유닛이 2기 미만')
        else:
            block_p, warn_p, mx = [], [], 0.0
            for i in range(len(cand)):
                a, (amn, amx) = cand[i]
                for j in range(i + 1, len(cand)):
                    b, (bmn, bmx) = cand[j]
                    if a.get('mounted_on') == b.get('id') or b.get('mounted_on') == a.get('id'):
                        continue
                    ox = min(amx[0], bmx[0]) - max(amn[0], bmn[0])
                    oy = min(amx[1], bmx[1]) - max(amn[1], bmn[1])
                    oz = min(amx[2], bmx[2]) - max(amn[2], bmn[2])
                    if ox <= 0 or oy <= 0 or oz <= 0:
                        continue
                    va = (amx[0] - amn[0]) * (amx[1] - amn[1]) * (amx[2] - amn[2])
                    vb = (bmx[0] - bmn[0]) * (bmx[1] - bmn[1]) * (bmx[2] - bmn[2])
                    if va <= 0 or vb <= 0:
                        continue
                    r = (ox * oy * oz) / min(va, vb)
                    mx = max(mx, r)
                    txt = '%s ↔ %s: 겹침 %.0f%%' % (a.get('id', '?'), b.get('id', '?'), r * 100)
                    if r >= cfg['g03_block']:
                        block_p.append(txt)
                    elif r >= cfg['g03_warn']:
                        warn_p.append(txt)
            if block_p:
                put('G03', BLOCK, '과도한 겹침 %d쌍' % len(block_p), 'mode=%s · 차단 %.0f%% · 경고 %.0f%% · 최대 %.0f%%' % (mode, cfg['g03_block'] * 100, cfg['g03_warn'] * 100, mx * 100), block_p + warn_p)
            elif warn_p:
                put('G03', WARN, '겹침 주의 %d쌍' % len(warn_p), 'mode=%s · 경고 %.0f%% · 최대 %.0f%%' % (mode, cfg['g03_warn'] * 100, mx * 100), warn_p)
            else:
                put('G03', PASS, '과도한 겹침 0 (%d기 쌍 확인, 최대 %.0f%%)' % (len(cand), mx * 100), 'mode=%s' % mode)

    # ── G04 이동 방향 (속도 ↔ heading) ──
    cfg = cfg_or_skip('G04')
    if cfg is not None:
        if not cfg['g04_enabled']:
            put('G04', SKIP, '전략 지도는 모형 방향을 과장하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            warn, block, n = [], [], 0
            for u in us:
                if u.get('kind') not in ('ship', 'tank', 'vehicle'):
                    continue
                hd = _num(u.get('heading_deg'))
                pol = _vel_polar(_vec3(u.get('velocity')))
                if hd is None or pol is None:
                    continue
                ang, sp = pol
                if sp < cfg['g04_min_speed']:
                    continue
                n += 1
                d = _angle_diff(ang, hd)
                txt = '%s: 이동 %.0f° ↔ 차체 %.0f° (차이 %.0f°)' % (u.get('id', '?'), ang, hd, d)
                if d > cfg['g04_block_deg']:
                    block.append(txt)
                elif d > cfg['g04_warn_deg']:
                    warn.append(txt)
            if n == 0:
                put('G04', SKIP, '방향 자료 없음', 'heading_deg·velocity 가 있는 배·전차·차량 없음')
            elif block:
                put('G04', BLOCK, '옆·뒤로 미끄러지는 유닛 %d기' % len(block), '차단 %.0f° · 경고 %.0f°' % (cfg['g04_block_deg'], cfg['g04_warn_deg']), block + warn)
            elif warn:
                put('G04', WARN, '이동 방향 어긋남 %d기' % len(warn), '경고 %.0f°' % cfg['g04_warn_deg'], warn)
            else:
                put('G04', PASS, '이동 방향 이상 0 (%d기 확인)' % n, '속도 방향 ↔ heading 차 ≤ %.0f°' % cfg['g04_warn_deg'])

    # ── G05 애니메이션 동기화 ──
    cfg = cfg_or_skip('G05')
    if cfg is not None:
        if not cfg['g05_enabled']:
            put('G05', SKIP, '전략 지도는 모형 동작을 단순화하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            warn, block, n = [], [], 0
            for u in us:
                a, ref = _num(u.get('anim_speed')), _num(u.get('stride_speed'))
                pol = _vel_polar(_vec3(u.get('velocity')))
                spd = pol[1] if pol else _num(u.get('speed'))
                if a is None or ref is None or spd is None or a <= 0 or ref <= 0:
                    continue
                n += 1
                ratio = spd / (ref * a)
                txt = '%s: 속도 %.2f ↔ 기대 %.2f (%.2f×)' % (u.get('id', '?'), spd, ref * a, ratio)
                if ratio < cfg['g05_block'][0] or ratio > cfg['g05_block'][1]:
                    block.append(txt)
                elif ratio < cfg['g05_warn'][0] or ratio > cfg['g05_warn'][1]:
                    warn.append(txt)
            if n == 0:
                put('G05', SKIP, '보폭 자료 없음', 'anim_speed·stride_speed·속도가 있는 유닛 없음')
            elif block:
                put('G05', BLOCK, '발걸음-이동 불일치 %d기' % len(block), '허용 %s' % cfg['g05_warn'], block + warn)
            elif warn:
                put('G05', WARN, '발걸음-이동 어긋남 %d기' % len(warn), '허용 %s' % cfg['g05_warn'], warn)
            else:
                put('G05', PASS, '애니메이션 동기화 이상 0 (%d기 확인)' % n, '허용 배율 %s' % cfg['g05_warn'])

    # ── G06 그림자 ──
    cfg = cfg_or_skip('G06')
    if cfg is not None:
        if not cfg['g06_enabled']:
            put('G06', SKIP, '전략 지도는 그림자를 단순화하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            miss, wrong, n = [], [], 0
            sun_top = _num(payload.get('sun_azimuth_deg'))
            for u in us:
                present = u.get('shadow_present')
                sa = _num(u.get('shadow_azimuth_deg'))
                sun = _num(u.get('sun_azimuth_deg'))
                if sun is None:
                    sun = sun_top
                if present is None and sa is None:
                    continue
                n += 1
                if present is False:
                    miss.append('%s: 그림자 없음' % u.get('id', '?'))
                if sa is not None and sun is not None:
                    exp = (sun + 180.0) % 360.0
                    d = _angle_diff(sa, exp)
                    if d > cfg['g06_block_deg']:
                        wrong.append('%s: 그림자 %.0f° ↔ 기대 %.0f° (차이 %.0f°)' % (u.get('id', '?'), sa, exp, d))
                    elif d > cfg['g06_tol_deg']:
                        wrong.append('%s: 그림자 %.0f° ↔ 기대 %.0f° (차이 %.0f°, 허용 %.0f°)' % (u.get('id', '?'), sa, exp, d, cfg['g06_tol_deg']))
            if n == 0:
                put('G06', SKIP, '그림자 자료 없음', 'shadow_present·shadow_azimuth_deg 없음')
            elif miss:
                put('G06', BLOCK, '그림자 누락 %d기' % len(miss), '그림자 없음은 차단', miss + wrong)
            elif wrong:
                put('G06', WARN, '그림자 방향 의심 %d기' % len(wrong), '기대 방향 = 태양 방향 + 180° · 허용 %.0f°' % cfg['g06_tol_deg'], wrong)
            else:
                put('G06', PASS, '그림자 누락·방향 오류 0 (%d기 확인)' % n, '기대 방향 = 태양 방향 + 180°')

    # ── G07 텍스처 ──
    if cfg_or_skip('G07') is not None:
        bad, n = [], 0
        for u in us:
            m = u.get('material')
            if m is None:
                continue
            n += 1
            if m in ('black', 'pink', 'unloaded', 'missing'):
                bad.append('%s: material=%s' % (u.get('id', '?'), m))
        if n == 0:
            put('G07', SKIP, '재질 자료 없음', 'material 값이 있는 유닛 없음')
        elif bad:
            put('G07', BLOCK, '검은색·분홍색·미로딩 재질 %d기' % len(bad), 'material ∈ ok 외', bad)
        else:
            put('G07', PASS, '재질 이상 0 (%d기 확인)' % n, 'material 모두 ok')

    # ── G08 Z-fighting ──
    if cfg_or_skip('G08') is not None:
        zf = payload.get('zfight')
        if not isinstance(zf, list) or not zf:
            put('G08', SKIP, 'Z-fighting 자료 없음', 'zfight 이벤트 없음')
        else:
            bad = ['%s: flips %s' % (z.get('where', '?'), z.get('flips')) for z in zf if isinstance(z, dict) and int(_num(z.get('flips')) or 0) > 0]
            if bad:
                put('G08', BLOCK, 'Z-fighting 깜빡임 %d곳' % len(bad), '지형·국경선·영토의 깜빡임', bad)
            else:
                put('G08', PASS, 'Z-fighting 0 (%d곳 확인)' % len(zf), 'zfight flips 0')

    # ── G09 카메라 관통 ──
    cfg = cfg_or_skip('G09')
    if cfg is not None:
        if not cfg['g09_enabled']:
            put('G09', SKIP, '전략 지도 카메라는 관통 판정 대상이 아님', 'mode=map 기준 분리(설계)')
        else:
            cam = payload.get('camera') if isinstance(payload.get('camera'), dict) else None
            if cam is None or (_vec3(cam.get('pos')) is None and cam.get('inside_solid') is None):
                put('G09', SKIP, '카메라 자료 없음', 'camera.pos·camera.inside_solid 없음')
            else:
                bad, n = [], 0
                cp = _vec3(cam.get('pos'))
                if cam.get('inside_solid') is True:
                    bad.append('camera.inside_solid = true')
                    n += 1
                if cp is not None:
                    for u in us:
                        if not u.get('solid'):
                            continue
                        bb = _bbox(u)
                        if bb is None:
                            continue
                        n += 1
                        mn, mx = bb
                        if all(mn[i] < cp[i] < mx[i] for i in range(3)):
                            bad.append('%s: 카메라가 내부(%s,%s,%s)' % (u.get('id', '?'), cp[0], cp[1], cp[2]))
                if n == 0:
                    put('G09', SKIP, '카메라 관통 대상 없음', 'solid 유닛·inside_solid 없음')
                elif bad:
                    put('G09', BLOCK, '카메라 관통 %d건' % len(bad), '카메라가 고체(건물·병사) 내부에 있음', bad)
                else:
                    put('G09', PASS, '카메라 관통 0 (%d회 확인)' % n, '카메라가 solid bbox 밖')

    # ── G10 LOD ──
    cfg = cfg_or_skip('G10')
    if cfg is not None:
        if not cfg['g10_enabled']:
            put('G10', SKIP, '전략 지도 모형은 LOD 를 단순화하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            ev = payload.get('lod_events')
            if not isinstance(ev, list) or not ev:
                put('G10', SKIP, 'LOD 전환 자료 없음', 'lod_events 없음')
            else:
                warn, block = [], []
                for e in ev:
                    if not isinstance(e, dict):
                        continue
                    r = _num(e.get('screen_change_ratio'))
                    if r is None:
                        continue
                    txt = '%s: 화면 크기 %.1f× (%s → %s)' % (e.get('unit', '?'), r, e.get('from', '?'), e.get('to', '?'))
                    if r >= cfg['g10_block']:
                        block.append(txt)
                    elif r >= cfg['g10_warn']:
                        warn.append(txt)
                if block:
                    put('G10', BLOCK, '갑작스러운 LOD 변화 %d건' % len(block), '차단 %.1f× · 경고 %.1f×' % (cfg['g10_block'], cfg['g10_warn']), block + warn)
                elif warn:
                    put('G10', WARN, 'LOD 변화 큼 %d건' % len(warn), '경고 %.1f×' % cfg['g10_warn'], warn)
                else:
                    put('G10', PASS, 'LOD 전환 이상 0 (%d건 확인)' % len(ev), '최대 %.1f× 미만' % cfg['g10_warn'])

    # ── G11 파티클 수명 ──
    cfg = cfg_or_skip('G11')
    if cfg is not None:
        ps = payload.get('particles')
        if not isinstance(ps, list) or not ps:
            put('G11', SKIP, '파티클 자료 없음', 'particles 없음')
        else:
            bad, n = [], 0
            for p in ps:
                if not isinstance(p, dict):
                    continue
                age, mx = _num(p.get('age_s')), _num(p.get('max_age_s'))
                if age is None or mx is None:
                    continue
                n += 1
                pid = p.get('id', '?')
                if age > mx * cfg['g11_age_factor']:
                    bad.append('%s: 나이 %.1f초 > 수명 %.1f초' % (pid, age, mx))
                cnt, prev = _num(p.get('count')), _num(p.get('prev_count'))
                if cnt is not None and prev is not None and mx > 0 and age > mx and cnt > prev:
                    bad.append('%s: 수명 지났는데 개수 %0.f → %0.f 증가' % (pid, prev, cnt))
            if n == 0:
                put('G11', SKIP, '파티클 수명 자료 없음', 'age_s·max_age_s 없음')
            elif bad:
                put('G11', BLOCK, '수명 넘긴 파티클 %d건' % len(bad), '폭발·연기·물보라 무한 누적', bad)
            else:
                put('G11', PASS, '파티클 수명 이상 0 (%d개 확인)' % n, 'age ≤ max_age')

    # ── G12 수면 상호작용 ──
    cfg = cfg_or_skip('G12')
    if cfg is not None:
        if not cfg['g12_enabled']:
            put('G12', SKIP, '전략 지도는 배 모형 부유·항적을 과장하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            ships = [u for u in us if u.get('kind') == 'ship']
            n_buoy = n_wake = 0
            warn, block = [], []
            for u in ships:
                uid = u.get('id', '?')
                bb, sl = _bbox(u), _num(u.get('sea_level'))
                if bb is not None and sl is not None:
                    n_buoy += 1
                    mn, mx = bb
                    h = max(mx[1] - mn[1], 1e-6)
                    tol = cfg['g12_buoy_ratio'] * h
                    if mn[1] > sl + tol:
                        block.append('%s: 배 밑면 %.2f > 수면 %.2f (물 위로 뜸, 허용 %.2f)' % (uid, mn[1], sl, tol))
                    elif mx[1] < sl - tol:
                        block.append('%s: 배 윗면 %.2f < 수면 %.2f (물속에 잠김, 허용 %.2f)' % (uid, mx[1], sl, tol))
                wdeg = _num(u.get('wake_deg'))
                if wdeg is None:
                    wv = _vec3(u.get('wake_vec'))
                    if wv is not None:
                        wdeg = math.degrees(math.atan2(wv[2], wv[0]))
                pol = _vel_polar(_vec3(u.get('velocity')))
                if wdeg is not None and pol is not None and pol[1] >= cfg['g04_min_speed']:
                    n_wake += 1
                    exp = (pol[0] + 180.0) % 360.0
                    d = _angle_diff(wdeg, exp)
                    txt = '%s: 항적 %.0f° ↔ 기대 %.0f° (차이 %.0f°)' % (uid, wdeg, exp, d)
                    if d > cfg['g12_block_deg']:
                        block.append(txt)
                    elif d > cfg['g12_warn_deg']:
                        warn.append(txt)
            if n_buoy == 0 and n_wake == 0:
                put('G12', SKIP, '배 부유·항적 자료 없음', 'ship 유닛에 sea_level·wake_deg/velocity 없음')
            elif block:
                put('G12', BLOCK, '수면 상호작용 오류 %d건' % len(block), '부유 %d척·항적 %d척 확인 · 허용 %.0f%%·%.0f°' % (n_buoy, n_wake, cfg['g12_buoy_ratio'] * 100, cfg['g12_warn_deg']), block + warn)
            elif warn:
                put('G12', WARN, '항적 방향 의심 %d척' % len(warn), '허용 %.0f°' % cfg['g12_warn_deg'], warn)
            else:
                put('G12', PASS, '수면 상호작용 이상 0 (부유 %d척·항적 %d척)' % (n_buoy, n_wake), '물이 배 몸통을 지나고 항적은 진행 반대 방향')

    # ── G13 경로 연결 ──
    cfg = cfg_or_skip('G13')
    if cfg is not None:
        paths = payload.get('paths')
        if not isinstance(paths, list) or not paths:
            put('G13', SKIP, '경로 자료 없음', 'paths 없음')
        else:
            gaps, dups, n = [], [], 0
            for p in paths:
                if not isinstance(p, dict):
                    continue
                pts = [_vec3(x) for x in (p.get('points') or [])]
                pts = [x for x in pts if x is not None]
                if len(pts) < 2:
                    continue
                n += 1
                pid = p.get('id', '?')
                steps = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
                med = statistics.median(steps) if steps else 0.0
                lim = max(cfg['g13_gap_factor'] * med, 1e-3)
                for i, st in enumerate(steps):
                    if st < cfg['g13_dup_eps']:
                        dups.append('%s: %d→%d번 점이 겹침(길이 0)' % (pid, i, i + 1))
                    elif st > lim:
                        gaps.append('%s: %d→%d번 점 간격 %.2f (중간값 %.2f의 %.1f배)' % (pid, i, i + 1, st, med, st / med if med else 0))
            if n == 0:
                put('G13', SKIP, '경로 점 부족', '점이 2개 이상인 paths 없음')
            elif gaps:
                put('G13', BLOCK, '경로 끊김 %d곳' % len(gaps), '이웃 점 간격이 중간값의 %.0f배 초과' % cfg['g13_gap_factor'], gaps + dups)
            elif dups:
                put('G13', WARN, '경로 겹친 점 %d곳' % len(dups), '길이 0 구간', dups)
            else:
                put('G13', PASS, '경로 연결 이상 0 (%d개 경로)' % n, '모든 구간 간격이 중간값의 %.0f배 이내' % cfg['g13_gap_factor'])

    # ── G15 애니메이션 반복 ──
    cfg = cfg_or_skip('G15')
    if cfg is not None:
        if not cfg['g15_enabled']:
            put('G15', SKIP, '전략 지도는 병사 동작을 단순화하므로 제외', 'mode=map 기준 분리(설계)')
        else:
            ph = [(u.get('id', '?'), _num(u.get('anim_phase_deg'))) for u in us
                  if u.get('kind') in ('soldier', 'cavalry')]
            ph = [x for x in ph if x[1] is not None]
            if len(ph) < cfg['g15_min_units']:
                put('G15', SKIP, '병사 위상 자료 부족(%d기)' % len(ph), 'anim_phase_deg 가 있는 병사·기병 %d기 미만' % cfg['g15_min_units'])
            else:
                tol = cfg['g15_tol_deg']
                bins = Counter(int(((a % 360.0) + tol / 2.0) // tol) for _, a in ph)
                b0, cnt = bins.most_common(1)[0]
                frac = cnt / len(ph)
                txt = '같은 위상(±%.0f°) %d/%d기 = %.0f%%' % (tol, cnt, len(ph), frac * 100)
                if frac >= cfg['g15_block']:
                    put('G15', BLOCK, '병사 동작 지나친 동기화 %.0f%%' % (frac * 100), txt, [txt])
                elif frac >= cfg['g15_warn']:
                    put('G15', WARN, '병사 동작 동기화 %.0f%%' % (frac * 100), txt, [txt])
                else:
                    put('G15', PASS, '애니메이션 반복 이상 0 (최대 %.0f%%)' % (frac * 100), txt)

    order = {c: i for i, c in enumerate(G_IDS)}
    findings.sort(key=lambda f: order.get(f['check'], 99))
    return findings


# ════════════════════════════════════════════════════════════════════════════
# 5. V02 출고 전 전 프레임 검사 + SHA-256 매니페스트 + 5단계 실행 계획
# ════════════════════════════════════════════════════════════════════════════
def luma_judge(F):
    """usan_qa.py V02 의 luma_judge 와 같은 규칙. F: [(진행률 %, 밝기)] → 위반 목록."""
    vals = [x[1] for x in F]
    out, was = [], -9
    for i, v in enumerate(vals):
        n = len(out)
        near = vals[max(0, i - 3):i] + vals[i + 1:i + 4]
        a, z = vals[max(0, i - 2):i], vals[i + 1:i + 4]
        at = '%.2f%%: ' % F[i][0]
        if v < V02['black_luma']:
            out.append(at + '검은 프레임(밝기 %.1f, 앞뒤 %.0f)' % (v, max(near or [0])))
        elif a and z and v < max(a) * V02['drop'] and max(z) > max(a) * V02['recover']:
            out.append(at + '어두워졌다가 돌아옴 %.0f → %.0f → %.0f' % (max(a), v, max(z)))
        elif a and z and v > 20 and v * V02['drop'] > max(min(a), min(z)):
            out.append(at + '번쩍임 %.0f → %.0f → %.0f' % (min(a), v, min(z)))
        elif i and was != i - 1 and abs(v - vals[i - 1]) > .5 * max(v, vals[i - 1], 24):
            out.append(at + '한 장 만에 밝기가 %.0f → %.0f' % (vals[i - 1], v))
        if len(out) > n:
            was = i
    return out


def v02_judge_lumas(lumas):
    n = len(lumas)
    if n == 0:
        return []
    return luma_judge([(100.0 * i / n, v) for i, v in enumerate(lumas)])


def v02_coverage(src_fps, sample_fps=None):
    """평소 12fps 표본이 60fps 원본의 몇 %를 보는지."""
    sample_fps = sample_fps or V02['sample_fps']
    return min(1.0, float(sample_fps) / float(src_fps or V02['master_fps']))


def v02_sample_lumas(lumas, src_fps, sample_fps=None):
    """src_fps 원본에서 sample_fps 표본만 골라 본다(균등 간격)."""
    sample_fps = sample_fps or V02['sample_fps']
    if not lumas:
        return []
    step = max(1, int(round((src_fps or V02['master_fps']) / float(sample_fps))))
    return lumas[::step]


def v02_all(lumas, src_fps):
    """모든 프레임을 이어서 보고, 12fps 로 솎은 것도 시작 자리를 바꿔 가며 모두 본다.
    60fps 로만 보면 앞뒤 3장(0.05초)만 견주므로 몇 장에 걸쳐 어두워졌다 돌아오는 것을 놓친다."""
    step = max(1, int(round((src_fps or V02['master_fps']) / float(V02['sample_fps']))))
    out = v02_judge_lumas(lumas)
    n = len(lumas)
    for k in range(step if step > 1 else 0):
        out += luma_judge([(100.0 * i / n, lumas[i]) for i in range(k, n, step)])
    return sorted(set(out), key=lambda x: float(x.split('%')[0]))


def probe_video(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                        'stream=r_frame_rate,avg_frame_rate,width,height,nb_frames,duration', '-of', 'json', path],
                       capture_output=True, text=True, timeout=120)
    if r.returncode != 0:
        raise RuntimeError((r.stderr or 'ffprobe 실패')[:200])
    st = (json.loads(r.stdout or '{}').get('streams') or [{}])[0]
    fr = st.get('avg_frame_rate') or st.get('r_frame_rate') or '60/1'

    def parse(x):
        if '/' in x:
            a, b = x.split('/')
            return float(a) / float(b) if float(b) else 0.0
        return float(x)

    return {'fps': parse(fr) or 60.0, 'width': st.get('width'), 'height': st.get('height'),
            'duration': float(st.get('duration') or 0.0), 'nb_frames': int(st.get('nb_frames') or 0)}


def scan_video_lumas(path, width=None, height=None):
    """ffmpeg 로 모든 프레임을 작은 RGB 로 줄여 받아 프레임마다 밝기(0~255) 평균을 낸다."""
    width = width or V02['scan_w']
    height = height or V02['scan_h']
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-an', '-vf',
           'scale=%d:%d:flags=area,format=rgb24' % (width, height), '-f', 'rawvideo', '-']
    raw = subprocess.run(cmd, capture_output=True, timeout=1800).stdout
    n = width * height * 3
    frames = len(raw) // n
    lumas = []
    try:
        import numpy as np
        arr = np.frombuffer(raw[:frames * n], dtype=np.uint8).reshape(frames, height * width, 3).astype('float32')
        lum = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
        lumas = [float(x) for x in lum.mean(axis=1)]
    except Exception:
        for i in range(frames):
            fr = raw[i * n:(i + 1) * n]
            s = 0.0
            for j in range(0, n, 3):
                s += 0.299 * fr[j] + 0.587 * fr[j + 1] + 0.114 * fr[j + 2]
            lumas.append(s / (width * height))
    return lumas


def run_v02(R, args):
    media = list(args.media or [])
    if not media:
        R.add('V02', SKIP, '출고 전 미디어 없음(--media 미지정)', detail='--media 영상.mp4 로 60fps 전 프레임 검사를 합니다.')
        return
    for path in media:
        base = os.path.basename(path)
        if not os.path.isfile(path):
            R.add('V02', BLOCK, '%s 파일 없음' % base, detail=path)
            continue
        try:
            info = probe_video(path)
            lumas = scan_video_lumas(path)
        except Exception as e:
            R.add('V02', SKIP, '%s 검사 불가(%s)' % (base, type(e).__name__), detail=str(e)[:200])
            continue
        if not lumas:
            R.add('V02', SKIP, '%s 프레임을 읽지 못함' % base, detail='ffmpeg 결과 0장')
            continue
        bad_full = v02_all(lumas, info['fps'])
        if info['nb_frames'] and len(lumas) < info['nb_frames'] - 2:
            bad_full.insert(0, '영상이 중간에 끊김: %d장 중 %d장만 읽힘' % (info['nb_frames'], len(lumas)))
        sample = v02_sample_lumas(lumas, info['fps'])
        bad_sample = v02_judge_lumas(sample)
        cov = v02_coverage(info['fps'])
        detail = '%s · %.1f fps · %d장 전수 · 표본 %d장(%.0f%%) · 표본 위반 %d건 · %.1f초' % (
            base, info['fps'], len(lumas), len(sample), cov * 100, len(bad_sample), info.get('duration') or 0.0)
        if bad_full:
            R.add('V02', BLOCK, '전 프레임 검사 위반 %d건' % len(bad_full), detail=detail, items=bad_full[:20])
        else:
            R.add('V02', PASS, '전 프레임 검은 프레임·휘도 급변 0 (%d장)' % len(lumas), detail=detail)


def make_manifest(paths, base_dir, out_path=None, meta=None):
    base_dir = os.path.abspath(base_dir)
    files = []
    for p in paths:
        ap = os.path.abspath(p)
        rel = os.path.relpath(ap, base_dir).replace(os.sep, '/')
        if not os.path.isfile(ap):
            files.append({'path': rel, 'missing': True})
            continue
        files.append({'path': rel, 'size': os.path.getsize(ap), 'sha256': sha256_file(ap)})
    files.sort(key=lambda x: x['path'])
    man = {'version': 1, 'algo': 'sha256', 'created_at': now_kst(), 'meta': meta or {}, 'files': files}
    if out_path:
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(man, f, ensure_ascii=False, indent=1)
    return man


def verify_manifest(manifest_path, base_dir=None):
    """매니페스트의 모든 파일을 sha256 으로 대조한다. 반환: (verdict, title, detail, items)."""
    try:
        man = json.load(open(manifest_path, encoding='utf-8'))
    except Exception as e:
        return BLOCK, '매니페스트를 읽을 수 없음', str(e)[:200], []
    base_dir = os.path.abspath(base_dir or os.path.dirname(os.path.abspath(manifest_path)))
    files = man.get('files') or []
    if not files:
        return BLOCK, '매니페스트에 파일 0개', 'files 비어 있음', []
    miss, bad, n = [], [], 0
    for e in files:
        ap = os.path.join(base_dir, e.get('path', ''))
        if not os.path.isfile(ap):
            miss.append('%s: 파일 없음' % e.get('path'))
            continue
        n += 1
        sz = os.path.getsize(ap)
        h = sha256_file(ap)
        if e.get('sha256') != h:
            bad.append('%s: sha256 다름(기대 %s… → 실제 %s…, 크기 %s → %d)' % (
                e.get('path'), str(e.get('sha256'))[:12], h[:12], e.get('size'), sz))
        elif e.get('size') is not None and e['size'] != sz:
            bad.append('%s: 크기 다름(%s → %d)' % (e.get('path'), e.get('size'), sz))
    if miss or bad:
        return BLOCK, 'SHA-256 매니페스트 불일치 %d건(없음 %d·다름 %d)' % (len(miss) + len(bad), len(miss), len(bad)), \
            '기준 매니페스트: %s' % os.path.basename(manifest_path), miss + bad
    return PASS, 'SHA-256 매니페스트 일치(%d개 파일)' % n, '%s · %s' % (os.path.basename(manifest_path), man.get('created_at', '')), []


def run_manifest(R, args):
    if args.manifest_out:
        arts = list(args.artifact or []) or list(args.media or [])
        if not arts:
            R.add('MANIFEST', SKIP, '매니페스트로 묶을 산출물 없음(--artifact/--media 미지정)')
            return
        base = args.artifact_root or os.path.commonpath([os.path.abspath(p) for p in arts]) if len(arts) > 1 else \
            (args.artifact_root or os.path.dirname(os.path.abspath(arts[0])))
        man = make_manifest(arts, base, args.manifest_out, meta={'tier': args.tier})
        missing = [e['path'] for e in man['files'] if e.get('missing')]
        if missing:
            R.add('MANIFEST', BLOCK, '매니페스트 생성: 없는 산출물 %d개' % len(missing), detail=args.manifest_out, items=missing)
        else:
            R.add('MANIFEST', PASS, '매니페스트 생성 %d개 파일 → %s' % (len(man['files']), os.path.basename(args.manifest_out)),
                  detail='base=%s · algo=sha256' % base)
    elif args.manifest:
        v, t, d, it = verify_manifest(args.manifest, args.artifact_root)
        R.add('MANIFEST', v, t, detail=d, items=it)
    else:
        R.add('MANIFEST', SKIP, '매니페스트 작업 없음(--manifest 또는 --manifest-out 미지정)')


def resolve_plan(tier, repeats=None, f08_seconds=None, work=None, only=None, checks=None, sample_s=None, views=None):
    if tier not in TIER_CHECKS:
        raise ValueError('알 수 없는 tier: %s' % tier)
    label, desc, opt = TIER_INFO[tier]
    rep = PERF['f03']['repeats_default'] if repeats is None else int(repeats)
    if rep < 1:
        raise ValueError('--repeats 는 1 이상이어야 합니다')
    if rep > PERF['f03']['repeats_max']:
        raise ValueError('--repeats 최대 %d 회(요청 %d)' % (PERF['f03']['repeats_max'], rep))
    f08 = PERF['f08']['seconds'] if f08_seconds is None else float(f08_seconds)
    if f08 <= 0:
        raise ValueError('--f08-seconds 는 0 보다 커야 합니다')
    vv = list(views) if views else list(opt['views'])
    for v in vv:
        if v not in VIEWS:
            raise ValueError('알 수 없는 view: %s (mobile|desktop)' % v)
    use_checks = [c.strip() for c in checks if c.strip()] if checks else list(TIER_CHECKS[tier])
    unknown = [c for c in use_checks if c not in CHECK_DESC and not re.fullmatch(r'G\d\d', c)]
    if unknown:
        raise ValueError('알 수 없는 검사 id: %s' % ', '.join(unknown))
    works = 'only' if (opt['works'] == 'only' or work or only) else 'all'
    return {'tier': tier, 'label': label, 'desc': desc, 'checks': use_checks, 'views': vv, 'works': works,
            'sample_s': float(sample_s if sample_s is not None else opt['sample_s']), 'repeats': rep, 'f08_s': f08}


# ════════════════════════════════════════════════════════════════════════════
# 6. SYNTAX · 훅 파일 · tier 실행
# ════════════════════════════════════════════════════════════════════════════
def check_syntax(root, extra=()):
    bad, checked = [], []
    cands = [os.path.join(root, 'scripts', 'usan_qa.py'), os.path.abspath(__file__)] + list(extra)
    for f in cands:
        if os.path.isfile(f):
            checked.append(f)
            try:
                compile(open(f, encoding='utf-8').read(), f, 'exec')
            except SyntaxError as e:
                bad.append('%s:%s %s' % (os.path.basename(f), e.lineno, e.msg))
    rdir = os.path.join(root, 'scripts', 'qa_rules')
    for f in sorted(glob.glob(os.path.join(rdir, '*.json'))):
        checked.append(f)
        try:
            json.load(open(f, encoding='utf-8'))
        except Exception as e:
            bad.append('%s: JSON 오류 %s' % (os.path.basename(f), str(e)[:100]))
    cl = os.path.join(root, 'CLAUDE.md')
    if os.path.isfile(cl):                                        # 합치다 옛 줄이 남으면 잠금은 뒤의 것만 본다
        n = Counter(re.findall(r'^\|\s*([A-Z]\d\d)\s*\|', open(cl, encoding='utf-8').read(), flags=re.M))
        bad += ['CLAUDE.md: %s 규격이 %d줄' % (k, v) for k, v in sorted(n.items()) if v > 1]
    if len(checked) <= 1:
        return {'verdict': SKIP, 'title': '검사할 저장소 파일 없음(--root 확인)', 'detail': 'scripts/usan_qa.py·scripts/qa_rules/*.json 없음', 'items': []}
    if bad:
        return {'verdict': BLOCK, 'title': '문법·JSON 오류 %d건 (%d개 파일)' % (len(bad), len(checked)), 'detail': ', '.join(os.path.basename(f) for f in checked[:6]), 'items': bad}
    return {'verdict': PASS, 'title': '문법·JSON 정상 (%d개 파일)' % len(checked), 'detail': ', '.join(os.path.basename(f) for f in checked[:6]), 'items': []}


def run_hooks_file(R, hp, need_schema, g_ids):
    base = os.path.basename(hp)
    try:
        payload = json.load(open(hp, encoding='utf-8'))
    except Exception as e:
        R.add('SCHEMA', BLOCK, '훅 파일을 읽을 수 없음: %s (%s)' % (base, str(e)[:120]), work=hp)
        return
    if need_schema:
        errs = schema_errors(payload, G_HOOK_SCHEMA)
        if errs:
            R.add('SCHEMA', BLOCK, '훅 규격 위반 %d건 (%s)' % (len(errs), base), work=hp, detail='JSON schema g_hooks v1', items=errs[:20])
        else:
            R.add('SCHEMA', PASS, '훅 규격 통과 (%s, mode=%s, units %d)' % (base, payload.get('mode'), len(_units(payload))), work=hp)
    if g_ids:
        for f in validate_hooks(payload):
            if f['check'] in g_ids:
                R.add(f['check'], f['verdict'], f['title'], work=base, detail=f.get('detail', ''), items=f.get('items'))


def run_tier(args):
    t0 = time.time()
    R = Report()
    root = os.path.abspath(args.root)
    try:
        plan = resolve_plan(args.tier, repeats=args.repeats, f08_seconds=args.f08_seconds,
                            work=args.work, only=args.only,
                            checks=[c for c in args.checks.split(',')] if args.checks else None,
                            sample_s=args.sample_seconds, views=[v for v in args.views.split(',')] if args.views else None)
    except ValueError as e:
        print('인자 오류:', e, file=sys.stderr)
        return None, 2
    checks = plan['checks']
    lock_path = args.lock or _lock_file(root)
    if 'GUARD' in checks:
        g = verify_lock(root, lock_path, reason=args.reason)
        R.add('GUARD', g['verdict'], g['title'], detail=g.get('detail', ''), items=g.get('items'))
    if 'SYNTAX' in checks:
        s = check_syntax(root)
        R.add('SYNTAX', s['verdict'], s['title'], detail=s.get('detail', ''), items=s.get('items'))
    hooks = list(args.hooks or [])
    if args.hooks_dir:
        hooks += sorted(glob.glob(os.path.join(args.hooks_dir, '*.json')))
    g_ids = [c for c in checks if re.fullmatch(r'G\d\d', c)]
    need_schema = 'SCHEMA' in checks
    if need_schema or g_ids:
        if not hooks:
            if need_schema:
                R.add('SCHEMA', SKIP, '훅 자료 없음(--hooks 미지정)', detail='--hooks scripts/qa_rules/engine/samples/hooks.scene.sample.json 처럼 G 훅 JSON 을 준다.')
            if g_ids:
                # G 검사는 요청한 것만 SKIP 한 줄로 요약
                for c in g_ids:
                    R.add(c, SKIP, '훅 자료 없음(--hooks 미지정)', detail='3D 물리 훅 JSON 이 없어 검사하지 않음(통과율 분모 제외)')
        else:
            for hp in hooks:
                run_hooks_file(R, hp, need_schema, g_ids)
    if 'V02' in checks:
        run_v02(R, args)
    if 'MANIFEST' in checks:
        run_manifest(R, args)
    b_ids = [c for c in checks if c in BROWSER_CHECKS]
    if b_ids:
        run_browser_checks(R, args, plan, b_ids, root)

    cnt = R.counts()
    pr = R.pass_rate()
    meta = {'version': VERSION, 'time': now_kst(), 'tier': plan['tier'], 'tier_label': plan['label'],
            'tier_desc': plan['desc'], 'root': root, 'seconds': round(time.time() - t0, 1),
            'repeats': plan['repeats'], 'views': plan['views'], 'sample_s': plan['sample_s'],
            'python': sys.version.split()[0]}
    if not args.quiet:
        for r in R.rows:
            print('%s %s%s%s' % (ICON[r['verdict']], r['title'], (' · ' + r['work']) if r['work'] else '',
                                 (' (' + r['detail'] + ')') if r['detail'] and args.verbose else ''))
            if args.verbose and r['items']:
                for it in r['items'][:12]:
                    print('      ' + it)
        print('── %s(%s): PASS %d · WARN %d · REVIEW %d · BLOCK %d · SKIP %d · 통과율 %s (SKIP 제외 %d건) · %.1f초' % (
            plan['tier'], plan['label'], cnt[PASS], cnt[WARN], cnt[REVIEW], cnt[BLOCK], cnt[SKIP],
            ('%.1f%%' % pr) if pr is not None else '—', len(R.scored()), meta['seconds']))
    if args.json:
        with open(args.json, 'w', encoding='utf-8') as f:
            json.dump(R.summary_dict(meta), f, ensure_ascii=False, indent=1)
    return R, R.exit_code(args.fail_on)


# ════════════════════════════════════════════════════════════════════════════
# 7. 자가 시험 (--self-test) — 일부러 넣은 결함을 모두 잡는지
# ════════════════════════════════════════════════════════════════════════════
class FakePage:
    """Playwright Page 를 흉내 내는 가짜. evaluate() 의 /*EQA:...*/ 표식으로 응답을 고른다."""

    def __init__(self, sample=None, hook=None, gl=None, hidden=None, snapshots=None):
        self.sample = sample or {'frames': 300, 'seconds': 10.0, 'fps': 30.0, 'p95': 16.0, 'max_ms': 40.0,
                                 'stutter100': 0, 'heap_mb': 50.0, 'err': [], 'rej': [], 'hook': True,
                                 'three': {'geometries': 100, 'textures': 40, 'programs': 12, 'calls': 300,
                                           'triangles': 200000, 'frame': 100},
                                 'nav': {'dcl_ms': 800, 'load_ms': 1500}}
        self.hook = hook if hook is not None else {'hook': True, 'has_exit': True, 'heap_mb': 50.0,
                                                    'geometries': 100, 'textures': 40, 'programs': 12}
        self.shots = list(snapshots or [])
        self.gl = gl or {'supported': True, 'lost_now': True}
        self.gl_status = {'lost': False, 'errors': 0}
        self.hidden = hidden if hidden is not None else {'frames_rendered': 0, 'window_s': 3.0}
        self.events = {}
        self.calls = []

    def on(self, ev, fn):
        self.events.setdefault(ev, []).append(fn)

    def goto(self, url, wait_until=None, timeout=None):
        self.calls.append(('goto', url))

    def wait_for_function(self, js, timeout=None):
        return True

    def wait_for_timeout(self, ms):
        return None

    def evaluate(self, js, arg=None):
        self.calls.append(('evaluate', (js or '')[:40]))
        if 'EQA:INSTALL' in js:
            return True
        if 'EQA:SAMPLE' in js:
            s = dict(self.sample)
            s['frames'] = max(1, int(self.sample.get('frames', 1) / 3))
            s['seconds'] = 1.0
            s['fps'] = self.sample.get('fps', 30.0)
            return s
        if 'EQA:SNAPSHOT' in js:
            if self.shots:
                return self.shots.pop(0)
            return dict(self.hook)
        if 'EQA:EXIT' in js or 'EQA:ENTER' in js:
            return True
        if 'EQA:LOSE' in js:
            return dict(self.gl)
        if 'EQA:RESTORE' in js:
            return 'ok'
        if 'EQA:GL' in js:
            return dict(self.gl_status)
        if 'EQA:HIDDEN' in js:
            return dict(self.hidden)
        return None


# 작은 WebGL 쪽 하나. bad=true 면 장면마다 텍스처를 흘리고, 숨은 동안에도 그리고, 손실 뒤 멈춘다
BROWSER_TEST = """<!doctype html><meta charset=utf-8><title>t</title><canvas id=c width=300 height=200></canvas><input id=seek type=range min=0 max=6 step=.1 value=0>
<script>var bad=%s,c=document.getElementById('c'),gl,tx=[];
function init(){gl=c.getContext('webgl');var p=gl.createProgram();[[35633,'void main(){gl_Position=vec4(0.,0.,0.,1.);gl_PointSize=9.;}'],[35632,'void main(){gl_FragColor=vec4(1.);}']].forEach(function(x){var s=gl.createShader(x[0]);gl.shaderSource(s,x[1]);gl.compileShader(s);gl.attachShader(p,s)});gl.linkProgram(p);gl.useProgram(p)}
function scene(){if(!bad)tx.forEach(function(t){gl.deleteTexture(t)});tx=bad?tx:[];for(var i=0;i<4;i++){var t=gl.createTexture();gl.bindTexture(3553,t);tx.push(t)}}
init();scene();document.getElementById('seek').addEventListener('input',scene);
c.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null});
c.addEventListener('webglcontextrestored',function(){if(!bad)setTimeout(function(){init();tx=[];scene()},50)});
(function f(){requestAnimationFrame(f);if(gl&&(bad||!document.hidden))gl.drawArrays(0,0,1)})();
</script>"""


def browser_self_test(chrome=''):
    """F03·F04·F06·F09 를 실제 크롬에서: 망가뜨린 쪽은 모두 잡고 정상 쪽은 모두 통과하는지. 틀린 것의 목록을 돌려준다."""
    d = tempfile.mkdtemp(prefix='eqa_page_')
    ids, old, out = ['F03', 'F04', 'F06', 'F09'], PERF['f04']['redraw_wait_s'], []
    try:
        for n, b in (('good-map.html', 'false'), ('bad-map.html', 'true')):
            open(os.path.join(d, n), 'w', encoding='utf-8').write(BROWSER_TEST % b)
        PERF['f04']['redraw_wait_s'] = 4                          # 시험 쪽은 금방 그린다. 작품을 잴 때의 값은 그대로다
        for n, want in (('good-map', PASS), ('bad-map', BLOCK)):
            R = Report()
            plan = dict(resolve_plan('nightly', checks=ids, sample_s=.3, repeats=4), settle_ms=200)
            run_browser_checks(R, argparse.Namespace(no_browser=False, work='', only=n, base='', local=True, chrome=chrome, timeout=60, hw_gpu=False), plan, ids, d)
            got = {r['check']: r['verdict'] for r in R.rows}
            out += ['%s %s: %s (기대 %s) %s' % (n, c, got.get(c), want, [r['title'] for r in R.rows if r['check'] == c]) for c in ids if got.get(c) != want]
    finally:
        PERF['f04']['redraw_wait_s'] = old
        shutil.rmtree(d, ignore_errors=True)
    return out


def _mk_fake_repo(d):
    """GUARD 시험용 작은 저장소(usan_qa.py·CLAUDE.md)를 만든다."""
    os.makedirs(os.path.join(d, 'scripts'), exist_ok=True)
    qa = ("LUFS, LUFS_TOL, TP_MAX, TP_TOL = -14.0, 1.0, -1.5, 0.1\n"
          "DROP, RECOVER = 0.60, 0.85\n"
          "LOAD_LIMIT = 180\n"
          "BLACK_FPS = 12\n"
          "LOADER_LOCK = 'abc123'\n"
          "SPEC = {\n"
          "    'H01': ('홈 워드마크 0건', r'^H01'),\n"
          "    'F01': ('설치와 오프라인', r'^F01'),\n"
          "}\n"
          "EXEMPT = [\n"
          "    ('E01', 'history-map', '李勣', '구형 기기 글자'),\n"
          "]\n")
    open(os.path.join(d, 'scripts', 'usan_qa.py'), 'w', encoding='utf-8').write(qa)
    cl = ("# 규칙\n\n## 8. 확정 규격과 자동 검사\n\n"
          "- 새 영구 규격이 확정되면 이 문서와 `scripts/usan_qa.py` 에 함께 넣는다.\n"
          "- 검사를 통과시키려고 기준을 느슨하게 고치지 않는다. 기준을 바꾸는 것은 사람이 정한다.\n\n"
          "| 번호 | 규격 |\n|---|---|\n"
          "| H01 | 홈 워드마크 0건 |\n"
          "| F01 | 설치와 오프라인 |\n\n"
          "| 번호 | 예외 |\n|---|---|\n"
          "| E01 | history-map `李勣` |\n")
    open(os.path.join(d, 'CLAUDE.md'), 'w', encoding='utf-8').write(cl)


def _scene_clean():
    return {
        'version': 1, 'work': 'demo', 'mode': 'scene',
        'units': [
            {'id': 's1', 'kind': 'soldier', 'pos': [0, 0.9, 0], 'bbox': {'min': [-0.3, 0, -0.3], 'max': [0.3, 1.8, 0.3]},
             'ground_y': 0.0, 'material': 'ok', 'shadow_present': True, 'shadow_azimuth_deg': 225, 'sun_azimuth_deg': 45,
             'anim_phase_deg': 10, 'anim_speed': 1.0, 'stride_speed': 2.0, 'velocity': [1.0, 0, 1.0]},
            {'id': 's2', 'kind': 'soldier', 'pos': [2, 0.9, 0], 'bbox': {'min': [1.7, 0, -0.3], 'max': [2.3, 1.8, 0.3]},
             'ground_y': 0.0, 'material': 'ok', 'shadow_present': True, 'shadow_azimuth_deg': 225, 'sun_azimuth_deg': 45,
             'anim_phase_deg': 130, 'anim_speed': 1.0, 'stride_speed': 2.0, 'velocity': [1.0, 0, 1.0]},
            {'id': 's3', 'kind': 'soldier', 'pos': [4, 0.9, 0], 'bbox': {'min': [3.7, 0, -0.3], 'max': [4.3, 1.8, 0.3]},
             'ground_y': 0.0, 'material': 'ok', 'shadow_present': True, 'shadow_azimuth_deg': 225, 'sun_azimuth_deg': 45,
             'anim_phase_deg': 250, 'anim_speed': 1.0, 'stride_speed': 2.0, 'velocity': [1.0, 0, 1.0]},
            {'id': 's4', 'kind': 'soldier', 'pos': [6, 0.9, 0], 'bbox': {'min': [5.7, 0, -0.3], 'max': [6.3, 1.8, 0.3]},
             'ground_y': 0.0, 'material': 'ok', 'shadow_present': True, 'shadow_azimuth_deg': 225, 'sun_azimuth_deg': 45,
             'anim_phase_deg': 300, 'anim_speed': 1.0, 'stride_speed': 2.0, 'velocity': [1.0, 0, 1.0]},
            {'id': 'tank1', 'kind': 'tank', 'pos': [10, 1.5, 0], 'bbox': {'min': [8.5, 0, -1.5], 'max': [11.5, 3, 1.5]},
             'ground_y': 0.0, 'heading_deg': 0, 'velocity': [4.0, 0, 0], 'material': 'ok', 'solid': True,
             'shadow_present': True, 'shadow_azimuth_deg': 225, 'sun_azimuth_deg': 45},
            {'id': 'ship1', 'kind': 'ship', 'pos': [0, 0.5, 20], 'bbox': {'min': [-5, 0, 18], 'max': [5, 2, 22]},
             'sea_level': 1.0, 'heading_deg': 90, 'velocity': [0, 0, 3.0], 'wake_deg': 270, 'material': 'ok'},
        ],
        'camera': {'pos': [0, 8, 30], 'inside_solid': False},
        'particles': [{'id': 'p1', 'age_s': 1.0, 'max_age_s': 5.0, 'count': 50, 'prev_count': 40}],
        'zfight': [{'where': 'border', 'flips': 0}],
        'lod_events': [{'unit': 'tank1', 'from': 2, 'to': 1, 'screen_change_ratio': 1.4}],
        'paths': [{'id': 'route', 'points': [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]]}],
    }


def _scene_defects():
    p = _scene_clean()
    # G01 float: s1 0.5m 뜸 · G02 sink: s2 0.4m 관통
    p['units'][0]['bbox'] = {'min': [-0.3, 0.5, -0.3], 'max': [0.3, 2.3, 0.3]}
    p['units'][1]['bbox'] = {'min': [1.7, -0.4, -0.3], 'max': [2.3, 1.4, 0.3]}
    # G03 overlap: s3·s4 80% 겹침
    p['units'][3]['bbox'] = {'min': [3.75, 0, -0.3], 'max': [4.35, 1.8, 0.3]}
    # G04 heading mismatch: tank1 heading 0° 인데 남쪽(−z) 이동 180°
    p['units'][4]['velocity'] = [0, 0, -4.0]
    # G05 stride: s1 anim_speed 1 인데 속도 8 (stride_speed 2 → 4배)
    p['units'][0]['velocity'] = [0, 0, 8.0]
    # G06 shadow missing & wrong
    p['units'][1]['shadow_present'] = False
    p['units'][2]['shadow_azimuth_deg'] = 45
    # G07 material
    p['units'][2]['material'] = 'pink'
    # G08 zfight
    p['zfight'] = [{'where': 'border', 'flips': 4}]
    # G09 camera inside tank bbox
    p['camera']['pos'] = [10, 1.5, 0]
    # G10 lod jump
    p['lod_events'] = [{'unit': 'tank1', 'from': 2, 'to': 0, 'screen_change_ratio': 4.0}]
    # G11 particle age>max
    p['particles'] = [{'id': 'p1', 'age_s': 9.0, 'max_age_s': 5.0, 'count': 80}]
    # G12 ship floats above water (bottom 2.5 > sea 1.0), wake direction wrong (90 vs 270)
    p['units'][5]['bbox'] = {'min': [-5, 2.5, 18], 'max': [5, 4.5, 22]}
    p['units'][5]['wake_deg'] = 90
    # G13 path gap
    p['paths'] = [{'id': 'route', 'points': [[0, 0, 0], [1, 0, 0], [9, 0, 0], [10, 0, 0]]}]
    # G15 phase sync: all four soldiers at 10°
    for i in range(4):
        p['units'][i]['anim_phase_deg'] = 10 + i * 0.1
    # G14 NaN(null) + 비정상 좌표 + heading
    p['units'][2]['pos'] = [4, None, 0]
    p['units'][3]['heading_deg'] = 99999
    return p


def self_test(verbose=False):
    fails, passes, skips = [], [], []

    def check(name, cond, info=''):
        if cond:
            passes.append(name)
        else:
            fails.append('%s%s' % (name, (' — ' + str(info)[:300]) if info else ''))
        return cond

    # 1. Report 등급·통과율(SKIP 분모 제외)
    R = Report()
    R.add('F01', PASS, 'a'); R.add('F01', WARN, 'b'); R.add('F01', SKIP, 'c'); R.add('F02', BLOCK, 'd')
    check('Report 통과율 SKIP 제외', R.pass_rate() == 33.3 and len(R.scored()) == 3 and R.overall() == BLOCK,
          (R.pass_rate(), len(R.scored())))
    R2 = Report(); R2.add('F01', PASS, 'a'); R2.add('F01', SKIP, 'b'); R2.add('F01', SKIP, 'c')
    check('Report 모두 PASS+SKIP → 통과율 100·overall PASS', R2.pass_rate() == 100.0 and R2.overall() == PASS)
    R3 = Report(); R3.add('F01', SKIP, 'a')
    check('Report 전부 SKIP → 통과율 없음·exit 0', R3.pass_rate() is None and R3.overall() == SKIP and R3.exit_code() == 0)
    check('Report exit_code: BLOCK=1·기본 block', R.exit_code() == 1 and R.exit_code('none') == 0)
    for bad in ('P04', 'P10'):
        try:
            resolve_plan('quick', checks=[bad]); ok = False
        except ValueError as e:
            ok = bad in str(e)
        check('옛 번호 %s 거부(P01~P04 는 설치·사이트맵·링크·검색)' % bad, ok)

    # 2. tier 계획
    q = resolve_plan('quick')
    check('tier quick: GUARD·F10 있고 F03 없음', 'GUARD' in q['checks'] and 'F10' in q['checks'] and 'F03' not in q['checks'])
    n = resolve_plan('nightly')
    check('tier nightly: F03·F04·F06·F08·F09 포함', all(x in n['checks'] for x in ('F03', 'F04', 'F06', 'F08', 'F09')))
    m = resolve_plan('master')
    check('tier master: V02·MANIFEST·G14 포함', all(x in m['checks'] for x in ('V02', 'MANIFEST', 'G14')))
    f = resolve_plan('full')
    check('tier full: 두 화면(mobile·desktop) × 전체 작품', f['views'] == ['mobile', 'desktop'] and f['works'] == 'all')
    check('repeats 기본 5', resolve_plan('nightly')['repeats'] == 5)
    for bad, why in ((11, '최대 10'), (0, '1 이상')):
        try:
            resolve_plan('nightly', repeats=bad); ok = False
        except ValueError as e:
            ok = why in str(e)
        check('repeats=%d 거부(%s)' % (bad, why), ok)
    check('repeats=10 허용', resolve_plan('nightly', repeats=10)['repeats'] == 10)

    # 3. GUARD
    tmp = tempfile.mkdtemp(prefix='eqa_test_')
    try:
        repo = os.path.join(tmp, 'repo'); os.makedirs(repo)
        _mk_fake_repo(repo)
        lock = os.path.join(repo, 'scripts', 'qa_rules.lock.json')
        u = update_lock(repo, lock)
        check('GUARD 잠금 최초 생성 PASS', u['verdict'] == PASS and os.path.isfile(lock), u)
        check('GUARD 직후 verify PASS', verify_lock(repo, lock)['verdict'] == PASS)
        blocks, files, notes = build_snapshot(repo)
        check('GUARD 스냅샷: qa.spec 2개 · claude.spec 3개(H01·F01·E01)', len(blocks['qa.spec']['payload']) == 2 and len(blocks['claude.spec']['payload']) == 3,
              (blocks['qa.spec']['payload'], blocks['claude.spec']['payload']))
        check('GUARD 기준값 파싱(LUFS_TOL 1.0 · DROP 0.6)', blocks['qa.consts']['payload'].get('LUFS_TOL') == 1.0 and blocks['qa.consts']['payload'].get('DROP') == 0.6)

        qa_p = os.path.join(repo, 'scripts', 'usan_qa.py'); cl_p = os.path.join(repo, 'CLAUDE.md')
        qa0, cl0 = open(qa_p, encoding='utf-8').read(), open(cl_p, encoding='utf-8').read()

        # 3a. 완화: LUFS_TOL 1.0 → 3.0 → BLOCK + relaxed 분류
        open(qa_p, 'w', encoding='utf-8').write(qa0.replace('TP_TOL = -14.0, 1.0, -1.5, 0.1', 'TP_TOL = -14.0, 3.0, -1.5, 0.1'))
        v = verify_lock(repo, lock)
        rel = [c for c in v.get('changes', []) if c['kind'] == 'relaxed']
        check('GUARD 완화(LUFS_TOL 1.0→3.0) BLOCK·relaxed', v['verdict'] == BLOCK and rel and rel[0]['id'] == 'LUFS_TOL', v)
        v = verify_lock(repo, lock, reason='사람 승인')
        check('GUARD 완화+사유 → REVIEW(차단 아님)', v['verdict'] == REVIEW, v['verdict'])
        open(qa_p, 'w', encoding='utf-8').write(qa0)

        open(cl_p, 'w', encoding='utf-8').write(cl0.replace('| H01 | 홈 워드마크 0건 |\n', '| H01 | 홈 워드마크 0건 |\n| H01 | 옛 문장 |\n'))
        check('SYNTAX CLAUDE.md 규격 번호 중복 BLOCK', check_syntax(repo)['verdict'] == BLOCK, check_syntax(repo))
        open(cl_p, 'w', encoding='utf-8').write(cl0)

        # 3a'. 엔진 QA 기준값도 잠긴다
        eq_p = os.path.join(repo, 'scripts', 'usan_engine_qa.py')
        open(eq_p, 'w', encoding='utf-8').write("PERF = {'f06': {'frames_max': 2}}\n")
        check('GUARD 엔진 기준 새로 잠금 → WARN', verify_lock(repo, lock)['verdict'] == WARN)
        update_lock(repo, lock, reason='시험')
        open(eq_p, 'w', encoding='utf-8').write("PERF = {'f06': {'frames_max': 200}}\n")
        v = verify_lock(repo, lock)
        check('GUARD 엔진 기준 완화(frames_max 2→200) BLOCK', v['verdict'] == BLOCK and v['changes'][0]['id'] == 'PERF.f06.frames_max', v)
        os.remove(eq_p); os.remove(lock); update_lock(repo, lock)

        # 3b. 규칙 삭제: SPEC 항목 삭제 → BLOCK removed
        open(qa_p, 'w', encoding='utf-8').write(qa0.replace("    'F01': ('설치와 오프라인', r'^F01'),\n", ''))
        v = verify_lock(repo, lock)
        check('GUARD 규칙 삭제(F01) BLOCK·removed', v['verdict'] == BLOCK and any(c['kind'] == 'removed' and c['id'] == 'F01' for c in v['changes']), v.get('changes'))
        open(qa_p, 'w', encoding='utf-8').write(qa0)

        # 3c. CLAUDE.md 규칙 문장 삭제 → BLOCK
        open(cl_p, 'w', encoding='utf-8').write(cl0.replace('- 검사를 통과시키려고 기준을 느슨하게 고치지 않는다. 기준을 바꾸는 것은 사람이 정한다.\n', ''))
        v = verify_lock(repo, lock)
        check('GUARD CLAUDE 규칙 문장 삭제 BLOCK', v['verdict'] == BLOCK and any(c['block'] == 'claude.rules' for c in v['changes']), v.get('changes'))
        open(cl_p, 'w', encoding='utf-8').write(cl0)

        # 3d. 예외 추가(완화) → BLOCK exempt_added
        open(qa_p, 'w', encoding='utf-8').write(qa0.replace("    ('E01', 'history-map', '李勣', '구형 기기 글자'),\n",
                                                           "    ('E01', 'history-map', '李勣', '구형 기기 글자'),\n    ('E02', 'x', 'y', '새 예외'),\n"))
        v = verify_lock(repo, lock)
        check('GUARD 예외 추가(완화) BLOCK·exempt_added', v['verdict'] == BLOCK and any(c['kind'] == 'exempt_added' for c in v['changes']), v.get('changes'))
        open(qa_p, 'w', encoding='utf-8').write(qa0)

        # 3e. 규칙 추가(강화) → WARN, 갱신 사유 없음 → BLOCK (update_lock)
        qa1 = qa0.replace("    'F01': ('설치와 오프라인', r'^F01'),\n", "    'F01': ('설치와 오프라인', r'^F01'),\n    'F02': ('새 규칙', r'^F02'),\n")
        open(qa_p, 'w', encoding='utf-8').write(qa1)
        v = verify_lock(repo, lock)
        check('GUARD 규칙 추가(강화)만 → WARN', v['verdict'] == WARN and any(c['kind'] == 'added' for c in v['changes']), v)
        u2 = update_lock(repo, lock)
        check('GUARD 사유 없는 잠금 갱신 거부', u2['verdict'] == BLOCK)
        u3 = update_lock(repo, lock, reason='새 규격 F02 추가')
        check('GUARD 사유 있는 갱신 → 기록 추가·체인 유지', u3['verdict'] in (PASS, REVIEW) and len(load_lock(lock)['history']) == 2 and verify_lock(repo, lock)['verdict'] == PASS, u3)
        open(qa_p, 'w', encoding='utf-8').write(qa0)

        # 3f. 잠금 파일 손상(값 편집) → BLOCK
        L = load_lock(lock)
        L['blocks']['qa.consts']['payload']['LUFS_TOL'] = 9.0
        json.dump(L, open(lock, 'w', encoding='utf-8'), ensure_ascii=False)
        v = verify_lock(repo, lock)
        check('GUARD 잠금 파일 편집(값 바꿈) BLOCK', v['verdict'] == BLOCK and any('손상' in x or '편집' in x for x in v['items']), v)
        open(qa_p, 'w', encoding='utf-8').write(qa0)

        # 3g. 기록 삭제 → BLOCK
        _mk_fake_repo(repo); os.remove(lock)
        update_lock(repo, lock)
        L = load_lock(lock); L['history'] = []
        json.dump(L, open(lock, 'w', encoding='utf-8'), ensure_ascii=False)
        v = verify_lock(repo, lock)
        check('GUARD history 삭제 BLOCK', v['verdict'] == BLOCK, v)
        os.remove(lock)
        v = verify_lock(repo, lock)
        check('GUARD 잠금 없음 → WARN', v['verdict'] == WARN)
        update_lock(repo, lock)   # 다음 절 시험용 잠금 재생성(init)

        # ── 4. 성능 판정 ──
        ok = dict(frames=590, seconds=10.0, fps=59.0, p95=18.0, max_ms=45.0, stutter100=0, heap_mb=40.0)
        check('F01 59fps PC → PASS', judge_f01(ok, 'desktop', False)[0] == PASS)
        check('F01 45fps PC → WARN', judge_f01(dict(ok, fps=45.0), 'desktop', False)[0] == WARN)
        check('F01 20fps PC → BLOCK', judge_f01(dict(ok, fps=20.0), 'desktop', False)[0] == BLOCK)
        check('F01 32fps 모바일 → PASS', judge_f01(dict(ok, fps=32.0), 'mobile', False)[0] == PASS)
        check('F01 32fps PC 소프트웨어(목표 30) → PASS', judge_f01(dict(ok, fps=32.0), 'desktop', True)[0] == PASS)
        check('F02 0 스터터 → PASS', judge_f02(dict(ok, stutter100=0))[0] == PASS)
        check('F02 10초에 1회 → WARN', judge_f02(dict(ok, stutter100=1))[0] == WARN)
        check('F02 10초에 5회 → BLOCK', judge_f02(dict(ok, stutter100=5))[0] == BLOCK)
        stable = [dict(heap_mb=40.0 + (i % 2) * 0.3, geometries=100, textures=40, programs=12) for i in range(5)]
        check('F03 안정(진동) → PASS', judge_f03(stable)[0] == PASS, judge_f03(stable))
        leak = [dict(heap_mb=40.0 + 3.0 * i, geometries=100 + i, textures=40 + (i % 2), programs=12) for i in range(5)]
        check('F03 누수(heap +30%·연속증가) → BLOCK', judge_f03(leak)[0] == BLOCK, judge_f03(leak))
        slight = [dict(heap_mb=40.0 + 0.6 * i, geometries=100, textures=40, programs=12) for i in range(5)]
        check('F03 미세 증가 → WARN', judge_f03(slight)[0] == WARN, judge_f03(slight))
        check('F03 자료 1회 → SKIP', judge_f03(slight[:1])[0] == SKIP)
        check('F09 해제 정상 → PASS', judge_f09([dict(geometries=100, textures=40, programs=12)], dict(geometries=100, textures=40, programs=12))[0] == PASS)
        check('F09 잔여 +1 → WARN', judge_f09([dict(geometries=101, textures=40, programs=12)], dict(geometries=100, textures=40, programs=12))[0] == WARN)
        check('F09 잔여 +5 → BLOCK', judge_f09([dict(geometries=105, textures=40, programs=12)], dict(geometries=100, textures=40, programs=12))[0] == BLOCK)
        check('F04 복구 정상 → PASS', judge_f04({'supported': True, 'lost_after': False, 'errors': 0})[0] == PASS)
        check('F04 복구 실패 → BLOCK', judge_f04({'supported': True, 'lost_after': True, 'errors': 0})[0] == BLOCK)
        check('F04 컨텍스트만 돌아오고 다시 그리지 않음 → BLOCK', judge_f04({'supported': True, 'lost_after': False, 'errors': 0, 'drawn': False})[0] == BLOCK)
        check('F04 확장 없음 → SKIP', judge_f04({'supported': False, 'why': 'x'})[0] == SKIP)
        check('F05 3초 로딩 PC → PASS', judge_f05({'ready_ms': 3000}, 'desktop', False)[0] == PASS)
        check('F05 20초 로딩 PC → BLOCK', judge_f05({'ready_ms': 20000}, 'desktop', False)[0] == BLOCK)
        check('F06 숨김 1프레임 → PASS', judge_f06({'frames_rendered': 1, 'window_s': 3.0})[0] == PASS)
        check('F06 숨김 40프레임 → BLOCK', judge_f06({'frames_rendered': 40, 'window_s': 3.0})[0] == BLOCK)
        check('F06 skip → SKIP', judge_f06({'skip': 'x'})[0] == SKIP)
        check('F07 장면 60% → PASS', judge_f07({'calls': 800, 'triangles': 900000, 'textures': 80}, 'scene')[0] == PASS)
        check('F07 장면 150% → WARN', judge_f07({'calls': 3750, 'triangles': 900000, 'textures': 80}, 'scene')[0] == WARN)
        check('F07 장면 300% → BLOCK', judge_f07({'calls': 7500, 'triangles': 900000, 'textures': 80}, 'scene')[0] == BLOCK)
        check('F07 지도 기준 분리(같은 값이 장면은 BLOCK·지도는 PASS)', judge_f07({'calls': 1450, 'triangles': 900000, 'textures': 80}, 'map')[0] == PASS
              and judge_f07({'calls': 1500, 'triangles': 900000, 'textures': 80}, 'scene')[0] == PASS)
        check('F08 30분 0오류 → PASS', judge_f08([], [], 1800.0, 1800.0)[0] == PASS)
        check('F08 30분 오류 1 → BLOCK', judge_f08(['boom'], [], 1800.0, 1800.0)[0] == BLOCK)
        check('F08 60초만 측정 → SKIP', judge_f08([], [], 60.0, 1800.0)[0] == SKIP)
        check('F10 0건 → PASS', judge_f10([], [])[0] == PASS)
        check('F10 pageerror 1건 → BLOCK', judge_f10(['TypeError'], [])[0] == BLOCK)
        check('F10 unhandledrejection 1건 → BLOCK', judge_f10([], ['rej'])[0] == BLOCK)

        # ── 5. G 훅 schema·검증기 ──
        clean = _scene_clean()
        check('SCHEMA 정상 훅 오류 0', schema_errors(clean, G_HOOK_SCHEMA) == [], schema_errors(clean, G_HOOK_SCHEMA)[:5])
        bad_schema = {'version': 1, 'work': 'x', 'units': []}
        e = schema_errors(bad_schema, G_HOOK_SCHEMA)
        check('SCHEMA mode 없음·units 빈 배열 잡음', any('mode' in x for x in e))
        check('SCHEMA units 빈 배열은 schema 상 허용(내용 검사가 SKIP)', not any('units' in x for x in e))
        bads = {'version': 1, 'work': 'x', 'mode': 'nope', 'units': [{'id': 'u', 'kind': 'ufo', 'pos': [0, 0]}]}
        eb = schema_errors(bads, G_HOOK_SCHEMA)
        check('SCHEMA mode·kind·pos 길이 위반 검출', any('mode' in x for x in eb) and any('kind' in x for x in eb) and any('pos' in x for x in eb), eb)

        f_clean = {f['check']: f for f in validate_hooks(clean)}
        badv = {k: v['verdict'] for k, v in f_clean.items() if v['verdict'] != PASS}
        check('G 정상 씬 → G01~G15 모두 PASS', len(f_clean) == 15 and not badv, badv)
        det = [f for f in validate_hooks(clean) if f['verdict'] == BLOCK or f['verdict'] == WARN]
        check('G 정상 씬 오탐 0', not det, [(f['check'], f['verdict'], f['title'], f['items'][:2]) for f in det])

        sbad = _scene_defects()
        f_def = {f['check']: f for f in validate_hooks(sbad)}
        want_block = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13', 'G14', 'G15']
        got = {c: f_def[c]['verdict'] for c in want_block}
        not_caught = [c for c in want_block if got[c] not in (BLOCK, WARN)]
        check('G 결함 15종 모두 검출', not not_caught, not_caught)
        check('G14 결함: NaN(null) + 비정상 위치/회전 잡음', f_def['G14']['verdict'] == BLOCK and len(f_def['G14']['items']) >= 2, f_def['G14']['items'])
        check('G01 공중·G02 관통 둘 다 BLOCK', f_def['G01']['verdict'] == BLOCK and f_def['G02']['verdict'] == BLOCK)

        # mode=map 기준 분리: 과장 배치 허용, NaN 은 그대로 BLOCK
        pmap = _scene_clean()
        pmap['mode'] = 'map'
        pmap['units'][0]['bbox'] = {'min': [-0.3, 0.4, -0.3], 'max': [0.3, 2.2, 0.3]}   # 지도에선 뜬 게 정상(높이의 38%)
        pmap['units'][3]['bbox'] = {'min': [4.06, 0, -0.3], 'max': [4.66, 1.8, 0.3]}   # 40% 겹침: 씬은 WARN(35%↑), 지도는 PASS(75%↑)
        pmap['units'][4]['velocity'] = [0, 0, -4.0]                                       # 방향 반대여도 지도는 SKIP
        fmap = {f['check']: f for f in validate_hooks(pmap)}
        check('G 지도 모드: 뜸·겹침 과장 허용 → G01·G03 PASS', fmap['G01']['verdict'] == PASS and fmap['G03']['verdict'] == PASS,
              (fmap['G01'], fmap['G03']))
        check('G 지도 모드: G04·G12·G05·G06·G09·G10·G15 → SKIP', all(fmap[c]['verdict'] == SKIP for c in ('G04', 'G12', 'G05', 'G06', 'G09', 'G10', 'G15')),
              {c: fmap[c]['verdict'] for c in ('G04', 'G12', 'G05', 'G06', 'G09', 'G10', 'G15')})
        pmap['units'][2]['pos'] = [4, None, 0]
        fmap2 = {f['check']: f for f in validate_hooks(pmap)}
        check('G 지도 모드에서도 G14(NaN) 는 BLOCK', fmap2['G14']['verdict'] == BLOCK)

        # 자료 없는 항목은 SKIP
        only = {'version': 1, 'work': 'w', 'mode': 'scene', 'units': [{'id': 'a', 'kind': 'building', 'pos': [0, 0, 0]}]}
        fo = {f['check']: f['verdict'] for f in validate_hooks(only)}
        check('G 자료 없음 → 대부분 SKIP (G14 만 PASS)', fo['G01'] == SKIP and fo['G04'] == SKIP and fo['G12'] == SKIP and fo['G14'] == PASS, fo)

        # ── 6. V02 밝기 판정: 1프레임 검은 화면은 전수로만 잡힌다 ──
        L = [120.0] * 300
        L[61] = 2.0
        full = v02_judge_lumas(L)
        smp = v02_judge_lumas(v02_sample_lumas(L, 60.0))
        check('V02 합성: 60fps 1프레임 결함 전수 검사가 잡음', len(full) == 1 and '검은 프레임' in full[0], full)
        check('V02 합성: 12fps 표본은 같은 결함을 놓침', len(smp) == 0, smp)
        dip = [120.0] * 60 + [66.0] * 7 + [120.0] * 60
        check('V02 여러 장에 걸친 어두워짐(60fps 7장): 표본까지 함께 봐야 잡힘', v02_judge_lumas(dip) == [] and v02_all(dip, 60.0), v02_all(dip, 60.0))
        check('V02 천천히 밝아지는 화면 오탐 0', v02_all([60.0 + i * .5 for i in range(240)], 60.0) == [])
        check('V02 표본 포함률 12/60 = 20%', abs(v02_coverage(60.0) - 0.2) < 1e-9)
        cleanL = [120.0, 121.0, 119.0, 120.0] * 20
        check('V02 정상 화면 오탐 0', v02_judge_lumas(cleanL) == [])
        check('luma_judge 어두웠다 돌아옴 검출', any('어두워졌다' in x for x in luma_judge([(i, v) for i, v in enumerate([120, 120, 120, 120, 40, 120, 120, 120, 120])])))

        # ffmpeg 실제 영상으로 전수 vs 표본 (ffmpeg 있을 때만)
        if shutil.which('ffmpeg') and shutil.which('ffprobe'):
            vid = os.path.join(tmp, 'v02test.mp4')
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x808080:s=160x90:r=60:d=2',
                                '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill:enable='between(n,61,61)'",
                                '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '1', '-pix_fmt', 'yuv420p', vid],
                               capture_output=True, text=True, timeout=120)
            if r.returncode != 0:
                skips.append('V02 ffmpeg 영상 생성 실패: %s' % (r.stderr or '')[:120])
            else:
                info = probe_video(vid)
                lum = scan_video_lumas(vid)
                full2 = v02_judge_lumas(lum)
                smp2 = v02_judge_lumas(v02_sample_lumas(lum, info['fps']))
                check('V02 실영상: 60fps 120장 중 61번 프레임 검은 화면 전수 검출', len(lum) >= 118 and len(full2) >= 1, (len(lum), len(full2), min(lum) if lum else None))
                check('V02 실영상: 12fps 표본은 놓침', len(smp2) == 0, smp2)
                RR = Report(); run_v02(RR, argparse.Namespace(media=[vid]))
                check('V02 CLI: run_v02 → BLOCK', RR.rows and RR.rows[0]['verdict'] == BLOCK, RR.rows[:1])
        else:
            skips.append('ffmpeg 없음 — 실영상 V02 시험 생략')

        # ── 7. SHA-256 매니페스트 ──
        a = os.path.join(tmp, 'artifact_a.bin'); b = os.path.join(tmp, 'artifact_b.bin')
        open(a, 'wb').write(b'hello world' * 100)
        open(b, 'wb').write(bytes(range(256)) * 10)
        mp = os.path.join(tmp, 'M.json')
        man = make_manifest([a, b], tmp, mp)
        check('MANIFEST 생성: 2파일 sha256 기록', len(man['files']) == 2 and all(len(f['sha256']) == 64 for f in man['files']))
        v = verify_manifest(mp, tmp)
        check('MANIFEST 그대로 → PASS', v[0] == PASS, v)
        open(a, 'wb').write(b'hello world' * 100 + b'!')
        v = verify_manifest(mp, tmp)
        check('MANIFEST 파일 변조 → BLOCK', v[0] == BLOCK and any('sha256 다름' in x for x in v[3]), v)
        os.remove(b)
        v = verify_manifest(mp, tmp)
        check('MANIFEST 파일 삭제 → BLOCK', v[0] == BLOCK and any('파일 없음' in x for x in v[3]), v)

        # ── 8. FakePage 로 probe_page 흐름 검증 ──
        work = {'name': '테스트 지도', 'path': 'demo-map.html', 'url': 'demo-map.html', 'kind': 'map', 'mode': 'map'}
        plan = resolve_plan('standard', checks=['F01', 'F02', 'F05', 'F07', 'F10'], sample_s=0.1)
        fp = FakePage(sample={'frames': 600, 'seconds': 10.0, 'fps': 60.0, 'p95': 16.0, 'max_ms': 30.0, 'stutter100': 0,
                              'heap_mb': 50.0, 'err': [], 'rej': [], 'hook': True,
                              'three': {'geometries': 100, 'textures': 40, 'programs': 12, 'calls': 500, 'triangles': 500000},
                              'nav': {'dcl_ms': 700, 'load_ms': 1400}})
        rows = probe_page(fp, 'http://x/demo-map.html', work, 'desktop', plan, ['F01', 'F02', 'F05', 'F07', 'F10'], [], software=False)
        vv = {r['check']: r['verdict'] for r in rows}
        check('FakePage 정상: F01·F02·F05·F07·F10 모두 PASS', vv == {'F01': PASS, 'F02': PASS, 'F05': PASS, 'F07': PASS, 'F10': PASS}, vv)
        for nm, sm in (('빠름', fp.sample), ('느림', dict(fp.sample, fps=2.0, stutter100=30, nav={'dcl_ms': 9e4, 'load_ms': 9e4}))):
            rs = probe_page(FakePage(sample=sm), 'http://x/demo-map.html', work, 'desktop', plan, ['F01', 'F02', 'F05', 'F10'], [], software=True)
            RS = Report()
            for r in rs:
                RS.add(r['check'], r['verdict'], r['title'], ref=r['ref'])
            check('서버 속도(%s): F01·F02·F05 는 참고 🟡, 통과율·실패에서 제외, F10 은 그대로 판정' % nm, [r['verdict'] for r in rs] == [REVIEW] * 3 + [PASS]
                  and RS.pass_rate() == 100.0 and RS.exit_code('warn') == 0 and RS.overall() == PASS, [(r['check'], r['verdict']) for r in rs])
        check('그래픽 장치 이름으로 소프트웨어 렌더러를 알아봄', [is_software(x) for x in ('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15)', '', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'Adreno (TM) 740', 'ANGLE (NVIDIA GeForce RTX 3060)')] == [True] * 3 + [False] * 3)
        fp2 = FakePage(sample={'frames': 200, 'seconds': 10.0, 'fps': 18.0, 'p95': 180.0, 'max_ms': 260.0, 'stutter100': 9,
                               'heap_mb': 90.0, 'err': ['TypeError: x is undefined'], 'rej': ['promise'], 'hook': False,
                               'three': {'geometries': 9000, 'textures': 9000, 'programs': 12, 'calls': 9999, 'triangles': 9000000},
                               'nav': {'dcl_ms': 30000, 'load_ms': 40000}})
        rows2 = probe_page(fp2, 'http://x/demo-map.html', work, 'desktop', plan, ['F01', 'F02', 'F05', 'F07', 'F10'], [], software=False)
        vv2 = {r['check']: r['verdict'] for r in rows2}
        check('FakePage 불량: F01·F02·F05·F07·F10 모두 BLOCK', all(x == BLOCK for x in vv2.values()), vv2)
        plan_n = resolve_plan('nightly', checks=['F03', 'F04', 'F06', 'F08', 'F09'], sample_s=0.05, f08_seconds=0.2, repeats=3)
        snaps = [dict(geometries=100, textures=40, programs=12, heap_mb=50.0, hook=True, has_exit=True),
                 dict(geometries=103, textures=40, programs=12, heap_mb=58.0, hook=True, has_exit=True),
                 dict(geometries=106, textures=40, programs=12, heap_mb=64.0, hook=True, has_exit=True),
                 dict(geometries=109, textures=40, programs=12, heap_mb=70.0, hook=True, has_exit=True)]
        fp3 = FakePage(snapshots=snaps)
        rows3 = probe_page(fp3, 'http://x/demo-map.html', work, 'desktop', plan_n, ['F03', 'F04', 'F06', 'F08', 'F09'], [], software=False)
        vv3 = {r['check']: r['verdict'] for r in rows3}
        check('FakePage 야간: F04·F06 PASS', vv3.get('F04') == PASS and vv3.get('F06') == PASS, vv3)
        check('FakePage 야간: 반복 누수(F03) BLOCK · 자원 잔여(F09) BLOCK', vv3.get('F03') == BLOCK and vv3.get('F09') == BLOCK, vv3)
        check('FakePage 야간: 짧은 F08(0.2초) → SKIP', vv3.get('F08') == SKIP, vv3)
        fp4 = FakePage(hook={'hook': False, 'has_exit': False})
        rows4 = probe_page(fp4, 'http://x/demo-map.html', work, 'desktop', plan_n, ['F03', 'F09'], [], software=False)
        vv4 = {r['check']: r['verdict'] for r in rows4}
        check('FakePage 훅 없음: F03·F09 SKIP', vv4.get('F03') == SKIP and vv4.get('F09') == SKIP, vv4)

        # ── 9. tier 전체 흐름(브라우저 없이 --no-browser, 훅 파일) ──
        hp = os.path.join(tmp, 'hooks_clean.json')
        json.dump(clean, open(hp, 'w', encoding='utf-8'), ensure_ascii=False)
        ns = argparse.Namespace(tier='standard', root=repo, base=LIVE, local=False, only='', work='', views='',
                                checks='GUARD,SYNTAX,SCHEMA,G01,G14', sample_seconds=None, repeats=None,
                                f08_seconds=None, lock=lock, reason=None, hooks=[hp], hooks_dir='',
                                media=[], manifest='', manifest_out='', artifact=[], artifact_root='',
                                no_browser=True, hw_gpu=False, chrome='', timeout=30, json='', fail_on='block',
                                verbose=False, quiet=True)
        RT, code = run_tier(ns)
        ct = RT.counts()
        check('tier 실행(잠금 일치·정상 훅): BLOCK 0 · exit 0', code == 0 and ct[BLOCK] == 0 and RT.overall() == PASS, (ct, RT.rows[:3]))
        # 잠금 어긋난 상태에서 같은 실행 → GUARD BLOCK · exit 1
        open(qa_p, 'w', encoding='utf-8').write(qa0.replace('TP_TOL = -14.0, 1.0, -1.5, 0.1', 'TP_TOL = -14.0, 5.0, -1.5, 0.1'))
        RT2, code2 = run_tier(ns)
        check('tier 실행(규칙 완화 상태): GUARD BLOCK · exit 1', code2 == 1 and any(r['check'] == 'GUARD' and r['verdict'] == BLOCK for r in RT2.rows), code2)
        open(qa_p, 'w', encoding='utf-8').write(qa0)
        # 브라우저 검사가 --no-browser 로 SKIP 되는지
        ns2 = argparse.Namespace(**dict(vars(ns), checks='F10'))
        RT3, code3 = run_tier(ns2)
        check('--no-browser: F10 SKIP · exit 0 · 통과율 분모 제외', code3 == 0 and RT3.rows and RT3.rows[0]['verdict'] == SKIP and RT3.pass_rate() is None, RT3.rows[:1])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('자가 점검: 통과 %d · 실패 %d · 건너뜀 %d' % (len(passes), len(fails), len(skips)))
    for s in skips:
        print('  ⚪ 건너뜀: ' + s)
    if fails:
        for f in fails:
            print('  🔴 실패: ' + f)
        return 1
    print('자가 점검 통과: 시험 %d개 모두 PASS (G01~G15 결함 검출 · 지도/씬 기준 분리 · 완화 가드 · V02 전수/표본 · SHA-256)' % len(passes))
    return 0


# ════════════════════════════════════════════════════════════════════════════
# 8. CLI
# ════════════════════════════════════════════════════════════════════════════
def main(argv=None):
    a = argparse.ArgumentParser(description='우산노트 엔진 QA (F01~F10 · G01~G15 · GUARD · V02 · tier)')
    a.add_argument('--version', action='store_true')
    a.add_argument('--self-test', action='store_true', help='일부러 넣은 결함을 모두 잡는지(단위 시험 전체)')
    a.add_argument('--tier', choices=list(TIER_CHECKS), default='standard')
    a.add_argument('--checks', default='', help='검사 목록 덮어쓰기: GUARD,SYNTAX,SCHEMA,F10,G01,G14,V02,MANIFEST…')
    a.add_argument('--root', default=os.path.join(HERE, '..'), help='저장소 루트(scripts/usan_qa.py·CLAUDE.md·작품 html)')
    a.add_argument('--base', default=LIVE)
    a.add_argument('--local', action='store_true', help='저장소 파일을 로컬 서버로 띄워 검사')
    a.add_argument('--only', default='', help='이름에 이 글이 든 작품만')
    a.add_argument('--work', default='', help='검사할 작품 파일 경로 일부')
    a.add_argument('--views', default='', help='mobile,desktop (기본은 tier 에 따름)')
    a.add_argument('--sample-seconds', type=float, default=None, help='성능 표본 길이(초)')
    a.add_argument('--repeats', type=int, default=None, help='F03 반복 진입·종료(기본 5, 최대 10)')
    a.add_argument('--f08-seconds', type=float, default=None, help='F08 장시간 검사 길이(초, 기본 1800)')
    a.add_argument('--lock', default='', help='qa_rules.lock.json 경로(기본 <root>/scripts/qa_rules.lock.json)')
    a.add_argument('--reason', default=None, help='QA 기준 변경 승인 사유')
    a.add_argument('--guard-verify', action='store_true', help='잠금 대조만 하고 종료')
    a.add_argument('--guard-update', action='store_true', help='잠금 생성/갱신(기존 잠금이 있으면 --reason 필수)')
    a.add_argument('--hooks', action='append', default=[], help='G 훅 JSON 파일(여러 번 지정 가능)')
    a.add_argument('--hooks-dir', default='', help='G 훅 JSON 폴더 전체')
    a.add_argument('--schema-dump', default='', help='g_hooks.schema.json 경로(또는 - 로 표준 출력)')
    a.add_argument('--media', action='append', default=[], help='V02 전 프레임 검사할 영상 파일')
    a.add_argument('--manifest', default='', help='대조할 SHA-256 매니페스트 JSON')
    a.add_argument('--manifest-out', default='', help='새 SHA-256 매니페스트 JSON 경로')
    a.add_argument('--artifact', action='append', default=[], help='매니페스트에 넣을 산출물 파일')
    a.add_argument('--artifact-root', default='', help='매니페스트 기준 폴더')
    a.add_argument('--no-browser', action='store_true')
    a.add_argument('--hw-gpu', action='store_true', help='그래픽카드가 있는 컴퓨터에서 실제 GPU 로 잰다. F01·F02·F05 는 이때만 합격·불합격을 가린다(장치가 잡히지 않으면 참고)')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--timeout', type=float, default=180.0, help='페이지 열기 제한(초)')
    a.add_argument('--json', default='', help='결과 JSON 저장 경로')
    a.add_argument('--fail-on', choices=['block', 'review', 'warn', 'none'], default='block')
    a.add_argument('--verbose', action='store_true')
    a.add_argument('--quiet', action='store_true')
    args = a.parse_args(argv)

    if args.version:
        print('usan_engine_qa.py %s' % VERSION)
        return 0
    if args.schema_dump:
        txt = json.dumps(G_HOOK_SCHEMA, ensure_ascii=False, indent=1)
        if args.schema_dump == '-':
            print(txt)
        else:
            os.makedirs(os.path.dirname(os.path.abspath(args.schema_dump)), exist_ok=True)
            open(args.schema_dump, 'w', encoding='utf-8').write(txt + '\n')
            print('G 훅 schema 저장:', args.schema_dump)
        return 0
    if args.self_test:
        return self_test()
    root = os.path.abspath(args.root)
    lock = args.lock or _lock_file(root)
    if args.guard_verify:
        g = verify_lock(root, lock, reason=args.reason)
        print('%s %s' % (ICON[g['verdict']], g['title']))
        if g.get('detail'):
            print('   ' + g['detail'])
        for it in g.get('items', []):
            print('      ' + it)
        return 1 if g['verdict'] == BLOCK else 0
    if args.guard_update:
        g = update_lock(root, lock, reason=args.reason)
        print('%s %s' % (ICON[g['verdict']], g['title']))
        if g.get('detail'):
            print('   ' + g['detail'])
        for it in g.get('items', []):
            print('      ' + it)
        return 1 if g['verdict'] == BLOCK else 0
    R, code = run_tier(args)
    return code


if __name__ == '__main__':
    sys.exit(main())
