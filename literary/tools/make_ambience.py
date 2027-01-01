#!/usr/bin/env python3
"""밤의 서재에 까는 배경 소리 3종을 만든다(합성한 소리, 낭독 아님).  python3 literary/tools/make_ambience.py

40초마다 이어지는 주기 신호라 반복 이음매가 없고, 갑자기 커지는 곳이 없도록 만든 뒤 ffmpeg ebur128 로 잰다.
파일은 41초: 플레이어는 0.5초부터 40.5초까지만 되풀이한다(MP3 앞뒤 여백을 피한다).
"""
import numpy as np,subprocess,os,re
SR=44100;T=40;N=SR*T;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../audio/');t=np.arange(N)/SR
def noise(seed,shape):
    r=np.random.default_rng(seed);f=np.fft.rfftfreq(N,1/SR);s=shape(np.maximum(f,1))*np.exp(2j*np.pi*r.random(len(f)));s[0]=0
    x=np.fft.irfft(s,N);return x/x.std()
band=lambda lo,hi,p:(lambda f:f**-p/np.sqrt(1+(lo/f)**6)/np.sqrt(1+(f/hi)**4))
lfo=lambda n,ph:.5+.5*np.sin(2*np.pi*n*t/T+ph)
def sea(c):
    a=noise(10+c,band(60,420,.9));b=noise(20+c,band(350,2200,.8));e=.62+.38*lfo(4,c*.5);g=.35+.65*lfo(3,2+c*.6)**2
    return a*e+.38*b*g
def river(c):return .7*noise(30+c,band(180,1400,.7))*(.85+.15*lfo(5,c))+.3*noise(40+c,band(900,3200,.5))*(.8+.2*lfo(7,1+c))+.5*noise(50+c,band(50,220,1))
def night(c):return noise(60+c,band(45,260,1.1))*(.9+.1*lfo(20,0))+.3*noise(70+c,band(250,1100,.9))*(.55+.45*lfo(3,c*.7))
for n,f in(('sea',sea),('river',river),('night',night)):
    x=np.stack([f(0),f(1)],1);x=np.concatenate([x,x[:SR]]);x*=.05/x.std();assert abs(x).max()<.6
    p=OUT+n+'.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-26:TP=-9:LRA=5:linear=true','-ar','44100','-b:a','80k',p],input=x.astype('<f4').tobytes(),check=True)
    e=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    M=[float(v) for v in re.findall(r' M:\s*(-?[\d.]+)',e)][6:];I=re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1];P=re.findall(r'Peak:\s+(-?[\d.]+)',e)[-1]
    print(f'{n}: {os.path.getsize(p)} B · {I} LUFS · 피크 {P} dBTP · 0.1초 사이 가장 큰 변화 {max(abs(np.diff(M))):.1f} LU · 전체 폭 {max(M)-min(M):.1f} LU')
