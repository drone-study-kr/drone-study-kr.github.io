#!/usr/bin/env python3
"""푸시로 바뀐 쪽의 카카오톡 공유 캐시 초기화 주소 목록을 출력한다.
사용: python3 scripts/kakao_cache_urls.py [이전커밋] [새커밋]   (기본: origin/main HEAD)
푸시할 때 저절로 나오게 하려면 저장소마다 한 번: git config core.hooksPath .githooks"""
import re, subprocess, sys
SITE = 'https://usannote.com/'
def git(*a):
    return subprocess.run(['git', '-c', 'core.quotepath=false', *a], capture_output=True, text=True, encoding='utf-8').stdout
def main():
    a = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
    b = sys.argv[2] if len(sys.argv) > 2 else 'HEAD'
    changed = set(git('diff', '--name-only', a, b).split('\n')) - {''}
    out = []
    for f in git('ls-tree', '-r', '--name-only', b).split('\n'):
        if not f.endswith('.html') or f.startswith(('_backup/', 'assets/')):
            continue
        img = re.search(r'https://usannote\.com/([^"?]+\.(?:jpg|png|webp))', git('grep', '-h', '-m1', 'og:image"', b, '--', f) or '')
        # 공유 그림이 바뀌었거나, 제목·설명·그림 주소(og 태그)가 바뀐 쪽만
        if (img and img.group(1) in changed) or (f in changed and re.search(r'^[+-](?![+-]).*(?:og:|<title)', git('diff', a, b, '--', f), re.M)):
            out.append(SITE + re.sub(r'(^|/)index\.html$', r'\1', f))
    print('\n[카카오 공유 캐시 초기화] https://developers.kakao.com/tool/clear/og 에 아래 주소를 하나씩 넣고 초기화')
    print('\n'.join('  ' + u for u in out) if out else '  바뀐 공유 정보 없음')
main()
