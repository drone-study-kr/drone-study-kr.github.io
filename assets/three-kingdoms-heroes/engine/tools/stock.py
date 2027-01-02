"""자주 쓰는 재료(쇠, 금, 가죽, 옻칠)와 머리를 몸에 얹는 함수"""
import numpy as np
from kit import *
from body import *
def M_(c, pat='plain', metal=0., rough=.6, sheen=0., tile=1.): return Mat(c, metal, rough, pat, sheen, tile)
GOLD = M_('#c2934a', 'emboss', .95, .32); GOLDP = M_('#cfa258', 'plain', .95, .27); STEEL = M_('#c9d0d8', 'blade', .96, .22); IRON = M_('#3a3c42', 'hammered', .85, .46); BLACKCLOTH = M_('#17161a', 'linen', 0, .85); LACQ = M_('#1b1412', 'wood', .05, .28)
def put_head(h, cut): h.r.headcut = cut; h.r.face = h
