"""원본(../../tools)의 모듈을 이름을 바꿔 불러온다. 개선판은 바뀌는 함수만 덮어쓴다."""
import importlib.util, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OLD = os.path.normpath(os.path.join(HERE, '..', '..', 'tools'))
def order():                               # 개선판 폴더가 먼저
    for p in (OLD, HERE):
        while p in sys.path: sys.path.remove(p)
        sys.path.insert(0, p)
order()
def load(name):
    k = name + '_v1'
    if k not in sys.modules: s = importlib.util.spec_from_file_location(k, os.path.join(OLD, name + '.py')); m = importlib.util.module_from_spec(s); sys.modules[k] = m; s.loader.exec_module(m); order()
    return sys.modules[k]
def pull(name, g): m = load(name); g.update({k: v for k, v in vars(m).items() if not k.startswith('__')}); return m
