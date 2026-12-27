# 연필로 그은 줄(목록 사이)과 묶음표(참가자 연필 네 자루 위의 "한 팀")
import sys; sys.path.insert(0,'.'); from hand import *
import math
r=random.Random(3); n=52; S=[[(i/n*14,.0+r.uniform(-.006,.006)+.004*math.sin(i*.9)) for i in range(n+1)]]
im,_=draw(S,14,.0,200,.030,'fin/rule.png',m=.045,seed=9,env=dict(PASS='9',LINE='.018',KD='.11',PRESS='.95'),dark=40); print('줄',im.size)
r=random.Random(5); n=14; S=[[(.0,.42),(-.004,.2),(.004,.012)]+[(i/n*4,r.uniform(-.008,.008)) for i in range(1,n)]+[(3.996,.01),(4.006,.21),(3.998,.43)]]
im,_=draw(S,4,.43,90,.115,'fin/team.png',m=.08,seed=11,env=dict(PASS='26',LINE='.03',KD='.17',PRESS='.95'),dark=40); print('묶음표',im.size)
