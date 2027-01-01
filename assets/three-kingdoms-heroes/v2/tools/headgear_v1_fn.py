"""원본 headgear 에서 그림용 함수만 꺼내 쓴다(머리 모듈끼리 서로 부르는 것을 피한다)."""
import v1, sys
m = v1.load('headgear'); value3, fbm, head_uv, UF, UU = m.value3, m.fbm, m.head_uv, m.UF, m.UU
