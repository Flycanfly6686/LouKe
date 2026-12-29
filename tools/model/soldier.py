# 官兵 bg：鐵盔、札甲、長槍、火把；潰兵 bx：頭上纏布、殘破的甲、拄著斷槍。由 bg.py、bx.py 帶入設定
import soldier_who,man,gown; from sculpt import *; WHO=soldier_who.WHO; BX=WHO=='bx'
man.setup(w=1.05 if BX else 1.12,d=1. if BX else 1.05,ex=.0335,hw=((.70,1.30),(.7215,1.28),(.735,1.23),(.7505,1.16),(.79,1.05),(.8137,1.01),(.865,1.),(.95,1.)),neck=(.0455,.052),nose=1.18,cheek=1.08,slim=1.15,male=1.05,
 lm=dict(eyes=((319,520),(581,520)),tip=(450,688),base=(450,725),mouthR=(354,793),mouth=(450,784),mouthL=(548,796),chin=(450,936)),
 rs=(.014,.045,.055,.058,.056,.042),ds=(0,0,.012,.026,.006),le=.80 if BX else .93,cuff=None if BX else (.020,.0050),hem=-.13 if BX else -.20,rag=.09 if BX else .02,npl=12,pleat=.7,XR=[(.675,.056),(.655,.056),(.500,-.034),(.375,-.115)],XL=[(.675,.056),(.655,.056),(.500,.034)],yv=.500,lw=.044,iw=.012,
 bands=((.372,.0235,.0090,.0060,'B1',.0),(.345,.0070,.0120,.0045,'B1',-.05)),knot=(-.060,.360),tails=(([(-.062,.355),(-.068,.28),(-.072,.20)],.0110),([(-.054,.354),(-.052,.29),(-.052,.23)],.0095)),bowk=.7,trs=(.072,.056,.036,-.43 if BX else -.46,.03 if BX else .0),ft=1.18)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HC=np.float32([0,.866,-.016])
# ---------- 盔、纏頭 ----------
def dome(p): return smin(HEAD(p)-.0290,ell(p,HC,(.104,.146,.120)),.03)
def BR(p): return .846-.10*np.clip(.02-p[...,2],0,.2)   # 盔沿：後面低一點
def ang_(p): return np.arctan2(p[...,0],p[...,2]+.016)
def helm(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=ang_(p); u=dome(p); b=BR(p); rib=np.exp(-(((a*4/np.pi)%1-.5)/.045)**2); d=smax(np.abs(u)-.0042-.0030*rib,b-y,.002); rim=np.maximum(np.abs(u-.0035)-.0065,np.abs(y-b-.012)-.0115); d=smin(d,rim,.003); r=np.hypot(x,(z+.016)*.92); vis=smax(np.maximum(r-.158,.098-r),np.abs(y-(b+.004-.30*np.maximum(r-.114,0)))-.0036,.002); vis=np.where(z>.02,vis,9.); d=np.minimum(d,vis)
    d=np.minimum(d,np.maximum(np.hypot(x,z+.016)-np.interp(y,[.984,.999,1.011,1.027,1.047,1.057],[.030,.018,.0085,.013,.0075,.001]).astype(np.float32),np.maximum(.975-y,y-1.057))); for_=np.min([np.linalg.norm(np.stack([np.sin(k)*.1160-x,b+.012-y,np.cos(k)*.1310-.016-z],-1),axis=-1) for k in np.arange(0,6.28,.45)],0)-.0046; return np.minimum(d,for_)*.85
def curt(p):   # 頓項：從盔沿垂到肩的一片片鐵甲，臉前面留空
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.030); t=np.clip((BR(p)-y)/.165,0,1); r=np.hypot(x,(z+.030)*.93); R_=.114+.030*t**1.3+.0016*np.cos(y*2*np.pi/.024); d=np.maximum(np.abs(r-R_)-.0042,np.maximum(y-BR(p)-.004,.690+.012*np.cos(a*2)-y)); return smax(d,(1.02-np.abs(a))*.09,.003)*.85
PL=[smooth_pts([(0,1.046,-.016),(.004,1.082,-.030),(.004,1.076,-.080),(.0,1.022,-.126),(-.004,.962,-.156)],18)]
def plume(p): dc,u=curve(p,PL[0]); a=np.arctan2(p[...,0],p[...,1]-1.03); return (dc-np.interp(u,[0,.15,.6,1],[.004,.013,.019,.004]).astype(np.float32)*(1+.22*np.cos(a*9+u*8)))*.8
def wrapc(p): q=p-np.float32([0,.878,-.012]); y=q[...,1]+.10*q[...,2]-.16*q[...,0]; return q,y
def bandage(p):
    q,y=wrapc(p); h=HEAD(p); a=np.arctan2(q[...,0],q[...,2]); w=.0055*np.sin(a*2+1); st=np.abs(((y+w)*42)%1-.5); d=smax(np.abs(h-.0085)-.0040-.0016*sm(.1,.4,st),np.abs(y)-.030,.003); y2=q[...,1]-.55*q[...,0]+.02; d=np.minimum(d,smax(np.abs(h-.0120)-.0034,np.abs(y2)-.0115,.002)); k=np.float32([-.062,.868,-.075]); d=smin(d,ell(p,k,(.014,.012,.013)),.004); t1=curve(p,smooth_pts([k,(-.075,.835,-.092),(-.079,.790,-.096),(-.076,.745,-.090)],14)); return np.minimum(d,smax(smax(t1[0]-.0115,np.abs((p-np.float32([-.077,0,-.093]))[...,2]*.7+(p[...,0]+.077)*.7)-.0028,.001),.750-p[...,1],.001)*.8)
def scarf(p): x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.012); r=np.hypot(x,(z+.012)*.95); f=.006*noise(a*3,y*40,2.)+.005*np.cos(y*210+a*1.5); return smax(np.abs(r-.0700-.020*sm(.690,.645,y))-.0125-f,np.abs(y-.672-.010*np.cos(a))-.022,.008)*.75
# ---------- 甲：胸背一整片、肩上披膊、腰下甲裙 ----------
RW,PW=.0290,.0200
def lam(y,s): r=np.floor(y/RW); v=y/RW-r; u=s/PW+(r%2)*.5; return v,u-np.floor(u),r,np.floor(u)   # 一片片甲葉：列內高度、片內寬度
def hole_(p,s): return 0.
def cuir(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; t=torso0(p); v,u,r,c=lam(y,x); off=.0205+.0030*(1-v); sh=.655-.55*np.clip(np.abs(x)-.052,0,.2)-.03*(z>0); arm=np.abs(x)-np.interp(y,[.36,.50,.58,.66],[.30,.30,.128,.112]).astype(np.float32); d=smax(np.abs(t-off)-.0046,np.maximum(np.maximum(.392-y,y-sh),arm),.003); nk=np.hypot(x,(y-.672)*.9)-.066; d=smax(d,-np.where(z>0,nk,np.hypot(x,(y-.690)*.9)-.058),.003)
    if BX: rip=(np.hypot(x-.085,(y-.500)*.8)-.040-.016*noise(np.arctan2(y-.5,x-.085)*3,1.,1.)); d=smax(d,-np.where(z>0,rip,9.),.002)   # 胸口缺一大塊
    return d*.85
STR=[[(s*.080,.612,front(s*.080,.612,.030)),(s*.092,.662,.030),(s*.094,.672,-.025),(s*.088,.640,-.086)] for s in(1,-1)]; STR=[smooth_pts(c,18) for c in STR]
def strap(p): d=np.minimum(*[curve(p,c)[0] for c in STR]); return np.maximum(d-.0155,np.abs(torso0(p)-.0265)-.0042)*.8
def pads(p):
    q=arm_tl(p); l=q[...,0]; s=sleeve0(p); a=np.arctan2(q[...,1],q[...,2]); v=((l+.05)/RW)%1; e=.150; d=smax(np.abs(s-.0155-.0030*v)-.0044,np.maximum(-.012-l,l-e),.003); up=q[...,1]; d=smax(d,-(up+.030),.003)
    if BX: d=np.where(p[...,0]>0,smax(d,l-.075-.02*noise(a*2,1.,3.),.002),9.)
    return d*.85
def tass(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=ang(p); s=skirt0(p); v=(y/RW)%1; lo=.085+.02*np.cos(a*2) if not BX else .150+.09*noise(a*2.2,2.,5.); d=smax(np.abs(s-.0125-.0030*(1-v))-.0042,np.maximum(lo-y,y-.352),.003); gap=np.min([np.abs(np.arctan2(np.sin(a-k),np.cos(a-k))) for k in(0.,1.30,-1.30)],0); d=smax(d,(.055+.05*sm(.35,.1,y)-gap)*.16,.002); return (smax(d,-np.where((a<-.3)&(a>-1.6),0*a+1.,-1.)*.03,.002) if BX else d)*.8
def hair():
    global HW; H=Hair(66); J=H.J
    if BX:
        comb(H,(np.pi,.9),.026,.95,.017,.012)
        for s in(1,-1):
            for k in range(7): H.add(strand_on([(s*(.050+.003*k),.905-.010*k),(s*(.066+.002*k)+J(.003),.850-.012*k),(s*(.070+.003*k)+J(.004),.790-.012*k),(s*(.072+.003*k)+J(.006),.735-.014*k)],.0092,.007,16))
        for k in range(4): H.add(strand_on([(-.030+.020*k,.915),(-.034+.022*k+J(.004),.880),(-.036+.024*k+J(.005),.850+J(.008))],.0070,.012,12))
    else:
        for s in(1,-1):
            for k in range(4): H.add(strand_on([(s*(.0600+.0015*k),.846-.010*k),(s*(.0640+.001*k),.822-.010*k),(s*(.0630+.0015*k)+J(.001),.796-.010*k)],.0088,.006,14))
    o=H.build(); HW=H.W; return o
X_=dict(bandage=(bandage,(-.12,.735,-.13),(.12,.94,.115),.0021,11000)) if BX else dict(helm=(helm,(-.172,.79,-.185),(.172,1.09,.155),.0024,20000),curt=(curt,(-.17,.67,-.195),(.17,.87,.11),.0026,12000),plume=(plume,(-.05,.95,-.19),(.05,1.13,.02),.0022,5000))
PARTS=std_parts(.46,**X_,scarf=(scarf,(-.12,.63,-.13),(.12,.71,.11),.0026,6000),cuir=(cuir,(-.20,.38,-.17),(.20,.67,.17),.0026,22000),strap=(strap,(-.13,.58,-.13),(.13,.70,.16),.0026,3000),pads=(pads,(-.40,.42,-.13),(.40,.68,.11),.0028,12000),tass=(tass,(-.24,.05,-.21),(.24,.37,.21),.0030,16000)); PARTS['skirt']=(skirt,(-.36,-.30,-.32),(.36,S.ytop+.03,.32),.0040,30000)
ARM0=-.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
IR=(78,76,72) if BX else (96,96,94)
def iron(p,nn,fs,k=1.): x,y,z=p.T; n1=noise(x*70,y*70,z*70); rust=sm(.52,.74,noise(x*26+3,y*20,z*26)); c=mix(col(*IR),col(96,64,46),(rust*(.75 if BX else .35))[:,None]); return c*(.45+.75*n1)[:,None]*(.35+.65*ao(p,nn,fs))*k
def plates(p,nn,y,s,fs):
    v,u,r,c=lam(y,s); e=np.maximum(line(u,.05),line(1-u,.05)); lo=line(v,.10); h=np.minimum(np.hypot((u-.5)*PW,(v-.78)*RW),np.hypot((u-.5)*PW,(v-.22)*RW)); var=.70+.55*noise(r*3.1,c*1.7,2.); cord=(np.abs(u-.5)<.10)&(v>.66)&(v<.92); k=iron(p,nn,fs)*(var*(1-.70*e)*(1-.75*lo)*(1+.35*np.exp(-((v-.45)/.2)**2)))[:,None]; k=np.where(cord[:,None],col(122,52,42)*(.55+.4*noise(p[:,0]*200,p[:,1]*200,p[:,2]*200)[:,None]),k); return k*(1-.7*(h<.0016)[:,None])
def extra(n,p,nn):
    x,y,z=p.T
    if n=='helm': a=ang_(p); rv=(np.abs(y-BR(p)-.012)<.013)|(y>.990); c=iron(p,nn,[helm,head])*(1-.55*line(((a*4/np.pi)%1-.5),.075))[:,None]; return np.where(rv[:,None],c*np.float32([.72,.86,1.10]),c)
    if n=='curt': a=np.arctan2(x,z+.030); return plates(p,nn,y,a*.115,[curt,head])
    if n=='plume': _,u=curve(p,PL[0]); return col(150,46,38)*(.40+.75*noise(x*150,u*9,z*150)[:,None])*(.5+.5*ao(p,nn,[plume,helm]))
    if n=='bandage': q,Y=wrapc(p); st=line(np.abs(((Y+.0055*np.sin(np.arctan2(q[:,0],q[:,2])*2+1))*42)%1-.5)-.5,.09); bl=sm(.050,.018,np.hypot(x-.044,(y-.888)*1.1)+.02*noise(x*60,y*60,1.))*(z>0); c=cloth(col(158,148,126),p,nn,ridge(noise(x*30,y*60,z*30))**4*.6,st*.6,[bandage,head],33,.5); return mix(c,col(88,26,20)*(.6+.5*noise(x*90,y*90,3.)[:,None]),(bl*.9)[:,None])
    if n=='scarf': return cloth(col(128,46,38) if not BX else col(96,48,40),p,nn,ridge(noise(x*20,y*46,z*20))**3*.8,0*x,[scarf,shirt],35,.3)
    if n=='cuir': return plates(p,nn,y,x*(1+3*np.abs(x)),[cuir,shirt])
    if n=='tass': return plates(p,nn,y,ang(p)*.150,[tass,skirt])
    if n=='pads': q=arm_tl(p); a=np.arctan2(q[:,1],q[:,2]); return plates(p,nn,-q[:,0]-.05+10*RW,a*.062,[pads,shirt])
    if n=='strap': return cloth(col(70,52,42),p,nn,0*x,0*x,[strap,cuir],36,.3)
RD=(98,44,38)
GP.setup(globals(),dict(img=WHO+'_r.webp',keep=True,skin=(150,112,88) if BX else (160,120,94),fade=(.0660,.0940),mix_=.30),
 dict(shirt=(82,60,52) if BX else RD,collar=(60,48,44),cuff=(58,46,42),inner=(110,100,88),B1=(58,46,38),tie=(58,46,38),skirt=(78,58,50) if BX else (90,44,38),skirt2=(90,70,60) if BX else (104,54,46),skirt3=(62,48,44),trousers=(66,60,54),legs=(140,106,82),boots=(44,40,37),blush=.3,stain=.5 if BX else .28),extra,hc=(32,31,32),dens=dict(helm=1.0,curt=.9,plume=.8,cuir=1.0,tass=.9,pads=1.0,scarf=1.,strap=1.,bandage=1.2,trousers=.8,skirt=.8),
 patches=(('skirt',1,.02,-.04,.032,.036,.1,(66,52,46)),) if BX else ())
# ---------- 骨頭、兵器、動作 ----------
def own(name,p,put):
    x,y,z=p.T
    if name=='trousers': GW.legs_w(p,put); return True
    if name in('cuir','strap'): GW.torso_w(p,put); return True
    if name=='scarf': put('neck',.5); put('chest',.5); return True
    if name=='tass': cloth_w(p,put); return True
    if name=='curt': k=sm(.86,.70,y)*.35; put('head',1-k); put('neck',k); return True
    if name=='pads':
        l=arm_tl(p)[:,0]; k=sm(-.02,.05,l)
        for q,m in(('L',x>0),('R',x<=0)): put('arm'+q,k*m); put('clav'+q,(1-k)*m)
        return True
from gown_wear import cloth_w
GW.setup(globals(),lap=-.028,head=('helm','plume','bandage'),own=own,wide=False,arms='down',props=('spear','torch'),dz=.0,stance=.078,hw_=.030,nod=5 if BX else 0,tilt=3 if BX else 0,A=.150 if BX else .200,B=.255)
S0=1.07 if BX else 1.12; STOOP=10 if BX else 0; UP=1.02; DN=-.99   # 槍：握點往上、往下的長度
def shaft(p):
    if BX: a=np.arctan2(p[...,0],p[...,2]); return np.maximum(np.hypot(p[...,0]+.006*np.sin(p[...,1]*4),p[...,2])-.0125,np.maximum(p[...,1]-.40-.045*noise(a*3,1.,1.)-.03*np.cos(a*2),DN+.02-p[...,1]))*.8
    return np.maximum(np.hypot(p[...,0],p[...,2])-.0118,np.maximum(p[...,1]-UP+.12,DN-p[...,1]))
def tipm(p): x,y,z=p[...,0],p[...,1],p[...,2]; w=np.interp(y,[UP-.10,UP-.05,UP+.02,UP+.19],[.007,.0240,.0210,.0006]).astype(np.float32); b=np.maximum(np.abs(x)-w,np.abs(z)-np.interp(np.abs(x),[0,.024],[.0068,.0012])); b=np.maximum(b,UP-.10-y); return np.minimum(b,np.maximum(np.hypot(x,z)-.0155,np.abs(y-UP+.14)-.050))*.8
def tass_(p): x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z); t=np.clip((UP-.17-y)/.16,0,1); return np.maximum(np.hypot(x,z)-(.017+.026*t)*(1+.25*np.cos(a*8+y*30)),np.maximum(y-UP+.17,UP-.33+.02*np.cos(a*5)-y))*.7
def stick(p): return np.minimum(np.maximum(np.hypot(p[...,0],p[...,2])-.0125,np.abs(p[...,1]-.04)-.20),smax(np.hypot(p[...,0],p[...,2])-np.interp(p[...,1],[.17,.24,.33,.36],[.018,.034,.040,.028]).astype(np.float32)-.0025*np.cos(p[...,1]*190+np.arctan2(p[...,0],p[...,2])*2),np.maximum(.17-p[...,1],p[...,1]-.36),.004))*.85
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='tipm': return iron(p,nn,[tipm],1.35)*(1+.6*line(np.abs(x)-.018,.004))[:,None]
        if n=='tass': return col(142,42,34)*(.4+.75*noise(np.arctan2(x,z)*9,y*12,1.)[:,None])
        if n=='stick': hd=y>.165; ch=noise(x*70,y*40,z*70); return np.where(hd[:,None],mix(col(52,42,34),col(255,150,60),sm(.62,.8,ch)[:,None])*(.6+.5*ch)[:,None],wood(col(92,70,48),p,nn,stick,.8))*(.5+.5*ao(p,nn,[f]))
        return wood(col(104,78,54) if not BX else col(92,74,56),p,nn,shaft,.8)*(.5+.5*ao(p,nn,[f]))
    L=[('shaft',shaft,(-.03,DN-.01,-.03),(.03,UP+.02,.03),.0030,4000),('stick',stick,(-.06,-.18,-.06),(.06,.38,.06),.0026,5000)]; O=['spear','torch']
    if not BX: L+=[('tipm',tipm,(-.03,UP-.20,-.02),(.03,UP+.20,.02),.0022,4000),('tass',tass_,(-.06,UP-.36,-.06),(.06,UP-.15,.06),.0026,4000)]; O+=['spear','spear']
    return GW.make(L,pt,O)
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink; FL=GY-.060
    def basis(d,f=(0,0,1)): d=A(d,float); d=d/np.linalg.norm(d); z=A(f,float); z=z-d*(z@d); z=z/np.linalg.norm(z); return np.stack([np.cross(d,z),d,z],1)
    def spear(q,w,d=(0,1,0),floor=True):   # 右手握槍；floor：槍尾頂著地
        d=A(d,float); d=d/np.linalg.norm(d); o=A(w,float)+A([.018,.002,.052]); q['wR']=A(w,float); q['pR']=(-.85,-.55,-.25); q['hR']=((.10,-.02,.99),(-.99,.02,.10)); q['cR']=.95; q['thR']=.75; q['spear']=(o-d*((o[1]-FL)/d[1]+DN) if floor else o,basis(d)); return q
    def torch(q,w,d=(.10,1,.16)): o=A(w,float)+A([-.018,.0,.052]); q['wL']=A(w,float); q['pL']=(.85,-.65,-.15); q['hL']=((-.10,.05,.99),(.99,.02,.10)); q['cL']=.95; q['thL']=.75; q['torch']=(o,basis(d)); return q
    if BX:
        def two(q,b=0.,o=(0,0,0)): q=spear(q,A([-.085,.470+b,.190])+A(o),(.03,1,.05)); w=A(q['wR']); q['wL']=w+A([.105,-.120,.004]); q['pL']=(.9,-.5,-.1); q['hL']=((-.93,.10,.34),(.30,.05,.95)); q['cL']=.90; q['thL']=.6; return q
        def idle(t): b=s_(t*2); q=two(N.idle(t),.0025*b); q.update(hp=(-.012,-.022+.002*b,.012),hr=E3(4,6,2),sp=E3(9+1.2*b,-4,1),ch=E3(8-b,-4),nk=E3(3),hd=E3(-4+b,6*s_(t),5)); return q
        def walk(t): q=N.walk(t); q=two(q,.012*np.cos(4*np.pi*t),(0,0,.035*s_(t,.25))); lm_=max(0,s_(t,.1)); q.update(sp=E3(10+2*lm_,0,3*s_(t)),ch=E3(7,-3*s_(t,.25)),hd=E3(0,0,4+3*s_(t))); q['hp']=A(q.get('hp',(0,0,0)),float)+A([0,-.020-.018*lm_,0]); return q
        def run(t): q=N.run(t); q.update(sp=E3(16,0,5*s_(t)),ch=E3(6,-6*s_(t,.25)),hd=E3(-10,12*s_(t),4*s_(t))); return q
        def bang(t):   # 兩隻拳頭輪流砸門
            q=N.idle(t); f=lambda k:abs(np.sin(np.pi*((t*6+k)%1)))**.6; a,b=f(0.),f(.5)
            for k,s,u in(('L',1,a),('R',-1,b)): q['w'+k]=(s*.105,.700+.075*u,.300-.110*u); q['p'+k]=(s*.75,-.75,-.1); q['h'+k]=((-s*.05,.92,.36),(s*.10,.36,-.92)); q['c'+k]=1.; q['th'+k]=.8
            q.update(hp=(0,-.014,.03),hr=E3(4),sp=E3(6+2*(a-b),4*(a-b)),ch=E3(5,5*(a-b)),nk=E3(3),hd=E3(-6,7*np.sin(2*np.pi*t),3),bl=blink(t,.3,.8),aL=(.080,GY,.070),aR=(-.085,GY,-.090),yL=6,yR=14); return q
        def beg(t):   # 伸手討吃的
            a=E((0,0),(.18,1),(.84,1),(1,0))(t); b=s_(t*3)*a; q=N.idle(t); r=dict(q); r.update(wL=(.050,.505+.012*b,.330),wR=(-.050,.500+.012*b,.330),pL=(.85,-.6,-.2),pR=(-.85,-.6,-.2),hL=((-.25,.12,.96),(.10,-.98,.15)),hR=((.25,.12,.96),(-.10,-.98,.15)),cL=.35,cR=.35,thL=.1,thR=.1); N.lerp(q,r,a); q.update(hp=(0,-.03*a,.01*a),sp=E3(8+6*a+b),ch=E3(6+4*a),nk=E3(2),hd=E3(-6-4*a+1.5*b,0,4*a),bl=blink(t,.1,.5,.9)); return q
        def look(t):   # 回頭看後面有沒有東西追來
            k=N.K((0,0),(.14,1),(.46,1),(.60,-.4),(.80,-.4),(.94,0))(t); q=two(N.idle(t)); q.update(hp=(-.012,-.022,.012),hr=E3(3,14*k),sp=E3(8,14*k),ch=E3(6,18*k),nk=E3(2,16*k),hd=E3(-2,30*k,2),bl=blink(t,.05,.52,.88)); return q
        return [('idle',idle,4.),('walk',walk,1.5),('run',run,.66),('bang',bang,1.6),('beg',beg,4.2),('look2',look,5.),('bow',N.gong,3.4)]
    def idle(t): b=s_(t*2); q=spear(N.idle(t),(-.225,.440+.0015*b,.095)); q['wL']=(.165,.350,.055); q['pL']=(1.,.05,-.55); q['hL']=((-.62,-.52,.55),(.60,.05,.80)); q['cL']=.6; q['thL']=.4; return q
    def walk(t): q=N.walk(t); q=spear(q,(-.205,.500+.006*np.cos(4*np.pi*t),.120),(-.03,1,-.10),False); q['spear']=(A(q['spear'][0])+A(basis((-.03,1,-.10))[:,1])*.12,q['spear'][1]); return q
    def light(t): q=torch(walk(t),(.200,.560+.006*np.cos(4*np.pi*t+1),.225)); return q
    def hold(t): b=s_(t*2); q=torch(idle(t),(.205,.545+.002*b,.215)); return q
    def halt(t):   # 舉手喝止
        a=E((0,0),(.14,1),(.84,1),(1,0))(t); j=np.sin(2*np.pi*t*4)*sm(.14,.2,t)*sm(.84,.78,t); q=idle(t); r=dict(q); r.update(wL=(.110,.640+.008*j,.350),pL=(.8,-.6,-.2),hL=((-.05,.97,-.22),(.05,-.22,-.97)),cL=.08,thL=.15); N.lerp(q,r,a); q.update(sp=E3(2*a),ch=E3(2*a+j,-8*a),hd=E3(2*j,3*a),bl=blink(t,.3,.72)); return q
    def gong_(t):   # 朝門縫裡看
        a=E((0,0),(.2,1),(.8,1),(1,0))(t); q=idle(t); q.update(sp=E3(10*a),ch=E3(6*a,6*a),nk=E3(4),hd=E3(-6*a,-8*a+8*s_(t*2)*a,5*a)); return q
    return [('idle',idle,5.),('walk',walk,1.12),('march',light,1.12),('torch',hold,5.),('halt',halt,3.6),('peer',gong_,4.2),('bow',N.gong,3.4)]
