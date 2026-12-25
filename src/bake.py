import numpy as np, cv2, cairocffi as cairo, math
from scipy.ndimage import distance_transform_edt
from scipy.interpolate import PchipInterpolator
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
N=2048; P=2/N
ax=(np.arange(N)+.5)*P-1
X,Y=np.meshgrid(ax,-ax); X=X.astype('f4');Y=Y.astype('f4'); RR=np.hypot(X,Y); TH=np.arctan2(Y,X)
rng=np.random.default_rng(7)
font=TTFont('cinzel.ttf'); GS=font.getGlyphSet(); CM=font.getBestCmap(); UPM=font['head'].unitsPerEm
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mask(draw):
    s=cairo.ImageSurface(cairo.FORMAT_A8,N,N); c=cairo.Context(s)
    c.translate(N/2,N/2); c.scale(N/2,-N/2); draw(c); s.flush()
    return np.frombuffer(s.get_data(),'u1').reshape(N,s.get_stride())[:,:N].astype('f4')/255
def dist(m): # signed-ish AA distance in units
    b=m>.5
    d=distance_transform_edt(b).astype('f4')
    e=(d>0)&(d<1.5); d[e]=np.maximum(d[e]-.5+(m[e]-.5),0)
    return d*P
def puff(m,r,h,blur=1.5):
    d=dist(m); t=np.clip(d/r,0,1); o=h*np.sqrt(1-(1-t)**2)
    return cv2.GaussianBlur(o,(0,0),blur)
def bevel(m,r,h):
    return cv2.GaussianBlur(h*ss(0,r,dist(m)),(0,0),1.1)
def text(s,rad,size,top,track=0.02):
    sc=size/UPM; adv=[GS[CM[ord(ch)]].width*sc+track for ch in s]; tot=sum(adv)
    def dr(c):
        a=-tot/2
        for ch,w in zip(s,adv):
            mid=(a+w/2-track/2)
            c.save()
            if top: c.rotate(-mid/rad); c.translate(-(w-track)/2,rad)
            else: c.rotate(mid/(rad)); c.translate(-(w-track)/2,-rad)
            c.scale(sc,sc)
            pen=DecomposingRecordingPen(GS); GS[CM[ord(ch)]].draw(pen); cur=(0,0)
            for op,p in pen.value:
                if op=='moveTo': c.move_to(*p[0]);cur=p[0]
                elif op=='lineTo': c.line_to(*p[0]);cur=p[0]
                elif op=='curveTo': c.curve_to(*p[0],*p[1],*p[2]);cur=p[2]
                elif op=='qCurveTo':
                    pts=list(p)
                    for i in range(len(pts)-1):
                        q=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((q[0]+pts[i+1][0])/2,(q[1]+pts[i+1][1])/2)
                        c.curve_to(cur[0]+2/3*(q[0]-cur[0]),cur[1]+2/3*(q[1]-cur[1]),e[0]+2/3*(q[0]-e[0]),e[1]+2/3*(q[1]-e[1]),*e);cur=e
                else: c.close_path()
            c.fill(); c.restore(); a+=w
    return mask(dr)
def win(x,y,r):
    i0=max(0,int((1-y-r)/P)-1);i1=min(N,int((1-y+r)/P)+2);j0=max(0,int((x+1-r)/P)-1);j1=min(N,int((x+1+r)/P)+2)
    return slice(i0,i1),slice(j0,j1)
def ball(H,x,y,r,base,k=.62):
    w=win(x,y,r); d2=(X[w]-x)**2+(Y[w]-y)**2
    s=np.sqrt(np.maximum(r*r-d2,0))*k
    H[w]=np.where(d2<r*r,np.maximum(H[w],base+s),H[w])
def star(H,x,y,R,base,h,n=5,inner=.42,rot=0):
    w=win(x,y,R); dx=X[w]-x;dy=Y[w]-y
    a=np.arctan2(dx,dy)-rot; seg=math.pi/n; a=np.abs((a+seg)%(2*seg)-seg); r=np.hypot(dx,dy)
    px,py=r*np.cos(a),r*np.sin(a); ix,iy=R*inner*math.cos(seg),R*inner*math.sin(seg)
    # facet: plane through apex(0,0,h), tip(R,0,0), inner
    t=(px*iy+py*(R-ix))/(R*iy); v=h*(1-t)
    H[w]=np.where(t<1,np.maximum(H[w],base+v),H[w])
def flake(H,x,y,R,h):
    def dr(c):
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        for k in range(6):
            c.save();c.translate(x,y);c.rotate(k*math.pi/3+.2)
            c.set_line_width(R*.13);c.move_to(0,0);c.line_to(0,R)
            for q,l in((.45,.33),(.72,.24)):
                for s in(-1,1): c.move_to(0,R*q);c.line_to(s*R*l*.87,R*(q+l*.6))
            c.stroke();c.restore()
    H[:]=np.maximum(H,puff(mask(dr),R*.065,h,1))
def common(top,bottom):
    H=.024*RR**2                       # slightly dished field
    H=np.maximum(H,.062*ss(.945,.962,RR)*(1-.55*ss(.982,1.0,RR)))
    H=np.maximum(H,.024*(1-ss(.004,.0075,np.abs(RR-.728))))
    for k in range(120):
        a=k*math.tau/120; ball(H,.921*math.cos(a),.921*math.sin(a),.0165,.020,1.2)
    t=np.maximum(text(top,.775,.135,True),text(bottom,.868,.118,False,.022))
    t=cv2.dilate(t,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)));H=H+bevel(t,.010,.034)
    for s in(-1,1): star(H,s*.822*math.cos(-.30),.822*math.sin(-.30),.042,.017,.036)
    return H
def place(P,F,k,dy,sign,size,rad):
    # the picture sits a little higher; the maker's name goes underneath, in the exergue
    M=np.float32([[k,0,N/2*(1-k)],[0,k,N/2*(1-k)-dy*N/2]])
    P=cv2.warpAffine(P,M,(N,N),flags=cv2.INTER_AREA if k<1 else cv2.INTER_LINEAR)
    t=cv2.dilate(text(sign,rad,size,False,.026),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
    return np.maximum(F,P)+bevel(t,.012,.040)
def tree():
    F=common('MERRY CHRISTMAS','NO CASH VALUE');H=np.zeros_like(F)
    for x,y,r in((-.47,.28,.085),(.47,.30,.085),(-.33,.52,.055),(.33,.52,.055),(-.60,.0,.06),(.60,.02,.06)): flake(H,x,y,r,.017)
    # ground line + trunk
    g=mask(lambda c:(c.move_to(-.62,-.545),c.curve_to(-.3,-.49,.3,-.49,.62,-.545),c.line_to(.60,-.572),c.curve_to(.3,-.522,-.3,-.522,-.60,-.572),c.fill()))
    H=np.maximum(H,puff(g,.014,.030))
    t=mask(lambda c:(c.rectangle(-.05,-.58,.10,.2),c.fill())); H=np.maximum(H,puff(t,.05,.05))
    top,bot=.57,-.44
    def half(y): return .045+.40*max((top-y)/(top-bot),0)**.92
    def body(x,y): u=np.clip(np.abs(x)/half(y),0,1); return .030+.062*np.sqrt(1-u*u*.96)*(.45+.55*max((top-y)/(top-bot),0))
    tiers=13
    for i in range(tiers):
        f=(i/(tiers-1)); y0=bot+.05+(top-bot-.07)*f**.93
        w=half(y0); n=max(5,int(w*46)); 
        for row in(0,1):
          for j in rng.permutation(n):
            u=((j+.5*row+.25)/n*2-1); u=max(-1,min(1,u+rng.normal(0,.02)))
            L=(.135-.055*f)*(1+.12*rng.normal()); wd=L*.27
            ang=-math.pi/2+u*1.02+rng.normal(0,.05)
            rx,ry=u*w*.80,y0+.035*(1-row)+.03*(1-u*u)
            cx,cy=math.cos(ang),math.sin(ang)
            W=win(rx+cx*L/2,ry+cy*L/2,L*.6); dx=X[W]-rx;dy=Y[W]-ry
            s=(dx*cx+dy*cy)/L; q=(-dx*cy+dy*cx)
            prof=wd*np.sqrt(np.clip(s*1.15+.04,0,1))*np.sqrt(np.clip(1-s,0,1))*1.25
            m=(np.abs(q)<prof)&(s>0)&(s<1); z=np.abs(q)/np.maximum(prof,1e-6)
            needles=.0020*np.cos((s*L-np.abs(q)*.9)*math.tau/.018)*ss(.08,.3,z)
            val=body(rx+cx*L*.5,ry+cy*L*.5)+.020*s+.016*np.sqrt(np.clip(1-z*z,0,1))+needles-.004*(1-ss(0,.1,z))
            H[W]=np.where(m,val,H[W])
    # bead garlands
    for k,(ya,sag) in enumerate(((.33,.05),(.12,.07),(-.09,.085),(-.30,.095))):
        w=half(ya)*.96; n=int(w*2/.026)
        for j in range(n+1):
            u=j/n*2-1; x=u*w; y=ya-sag*(1-u*u)+.05*u*(1 if k%2 else -1)
            ball(H,x,y,.0125,float(body(np.array(x*.97),y))+.026,1.0)
    for x,y,r in((-.10,.20,.036),(.13,.16,.034),(-.02,.36,.028),(.02,.02,.040),(-.22,-.03,.036),(.24,-.06,.037),(-.10,-.20,.042),(.13,-.24,.043),(-.31,-.29,.038),(.33,-.32,.038),(0,-.42,.042),(-.2,-.41,.036),(.21,-.43,.035)):
        ball(H,x,y,r,float(body(np.array(x),y))+.016,.85)
    star(H,0,.605,.115,.030,.062)
    # presents
    for x,y,w,h in((-.30,-.575,.15,.10),(.17,-.59,.17,.115),(-.115,-.60,.10,.075)):
        m=mask(lambda c:(c.rectangle(x,y,w,h),c.fill())); H=np.where(m>.5,np.maximum(H*.0+.030,.030+bevel(m,.012,.030)),H)
        for (a,b,cw,ch) in((x+w/2-.011,y,.022,h),(x,y+h*.62,w,.018)):
            r=mask(lambda c:(c.rectangle(a,b,cw,ch),c.fill())); H=np.maximum(H,(r>.5)*(.058)+bevel(r,.006,.012))
        for s in(-1,1):
            b=mask(lambda c:(c.move_to(x+w/2,y+h),c.curve_to(x+w/2+s*.02,y+h+.05,x+w/2+s*.075,y+h+.045,x+w/2,y+h),c.fill())); H=np.maximum(H,(b>.5)*.03+puff(b,.012,.035))
    return place(H,F,.89,.075,'KAKU',.150,.655)
def bell():
    F=common('RING FOR A SONG','ONE MORE TOSS');H=np.zeros_like(F)
    prof=PchipInterpolator([0,.03,.09,.18,.38,.60,.80,.93,1.0],[0,.075,.125,.158,.178,.200,.248,.305,.318])
    def onebell(H,px,py,ang,S,base):
        ca,sa=math.cos(ang),math.sin(ang); dx=(X-px);dy=(Y-py)
        x=(dx*ca+dy*sa)/S; v=-(-dx*sa+dy*ca)/S/.62
        # clapper then mouth then body
        cyv=1.0
        ex=x/.318; ey=(v-cyv)*.62/.062
        e=ex*ex+ey*ey; inside=e<1; front=1-.1*np.sqrt(np.clip(1-ex*ex,0,1))
        Hm=base+.010+.040*np.sqrt(np.clip(e,0,1))**6
        H=np.where(inside,Hm,H)
        cr=.060*S; cxw=px+(-sa*0)+(sa*(1.075*.62*S)); cyw=py-(ca*(1.075*.62*S))
        ball(H,cxw,cyw,cr,base+.018,.95)
        R=prof(np.clip(v,0,1)).astype('f4')
        # curve the bands so they read as rounded
        vb=v-.09*(np.sqrt(np.clip(1-(x/np.maximum(R,1e-4))**2,0,1))-0)*np.clip(v,0,1)
        add=0
        for c0,wd,h in((.16,.012,.007),(.20,.008,.005),(.66,.012,.008),(.70,.007,.005),(.865,.018,.010)):
            add=add+h*np.exp(-((vb-c0)/wd)**2)
        lip=ex*ex<1
        vmax=1+.062/.62*np.sqrt(np.clip(1-ex*ex,0,1))*.0
        m=(v>0)&(v<=front)&(np.abs(x)<R)
        z=np.sqrt(np.clip(R*R-x*x,0,None))*.27*S
        H=np.where(m,base+z+add,H)
        # rim roll
        rr=np.abs(np.sqrt(e)-1)*.062; roll=(rr<.012)
        H=np.where(roll,np.maximum(H,base+.035+.018*np.sqrt(np.clip(1-(rr/.012)**2,0,1))),H)
        # star frieze
        for u in(-.55,0,.55):
            vv=.45; rx=float(prof(vv))*math.sin(u*1.35)*S; yy=-vv*.62*S-.05*S*math.cos(u*1.35)*.6
            wx,wy=px+rx*ca-yy*sa, py+rx*sa+yy*ca
            b=base+float(prof(vv))*math.cos(u*1.35)*.27*S-.002
            star(H,wx,wy,.050*S*(.75+.25*math.cos(u*1.35)),b,.018)
        return H
    H=onebell(H,-.07,.30,-.50,.98,.020)
    H=onebell(H,.09,.30,.42,1.06,.045)
    # holly
    def leaf(px,py,a,L,W):
        def dr(c):
            c.save();c.translate(px,py);c.rotate(a);n=4;c.move_to(0,0)
            for s in(1,-1):
                rng2=range(n) if s==1 else range(n-1,-1,-1)
                for i in rng2:
                    t0,t1=(i/n,(i+1)/n) if s==1 else((i+1)/n,i/n)
                    w=lambda t:W*math.sin(math.pi*min(max(t,0),1))**.7+(.012 if 0<t<1 else 0)
                    c.curve_to(L*(t0+(t1-t0)*.3),s*w(t0)*.45,L*(t0+(t1-t0)*.7),s*w(t1)*.45,L*t1,s*w(t1))
            c.close_path();c.fill();c.restore()
        m=mask(dr); dx=X-px;dy=Y-py; s=(dx*math.cos(a)+dy*math.sin(a))/L; q=np.abs(-dx*math.sin(a)+dy*math.cos(a))
        o=.050+puff(m,W*.8,.034)-.012*np.exp(-(q/.006)**2)-.0035*np.exp(-(((s*L-q*.8)%.034-.017)/.004)**2)
        return m>.5,o
    for a in((-.02,.40,2.75,.36,.095),(.02,.40,.36,.36,.095),(-.02,.42,2.10,.25,.078),(.02,.42,1.02,.25,.078)):
        m,o=leaf(*a); H=np.where(m,np.maximum(o,H*.0),H)
    # bow
    for s in(-1,1):
        t=mask(lambda c:(c.move_to(0,.36),c.curve_to(s*.08,.30,s*.10,.2,s*.20,.10),c.line_to(s*.235,.155),c.line_to(s*.29,.135),c.curve_to(s*.2,.25,s*.12,.34,s*.02,.38),c.fill()))
        H=np.where(t>.5,.085+puff(t,.03,.028),H)
    for s in(-1,1):
        l=mask(lambda c:(c.move_to(0,.37),c.curve_to(s*.10,.52,s*.30,.50,s*.29,.38),c.curve_to(s*.28,.27,s*.11,.28,s*.0,.37),c.fill()))
        k=mask(lambda c:(c.move_to(s*.07,.385),c.curve_to(s*.13,.45,s*.235,.44,s*.23,.38),c.curve_to(s*.22,.33,s*.13,.335,s*.07,.385),c.fill()))
        fold=.004*np.cos(np.arctan2(Y-.37,np.abs(X))*22)*ss(.03,.1,np.hypot(X,Y-.37))
        H=np.where(l>.5,.088+puff(l,.05,.045)+fold-puff(k,.03,.040,2.5),H)
    ball(H,0,.372,.052,.105,.75)
    for x,y in((-.055,.475),(.055,.475),(0,.525)): ball(H,x,y,.040,.080,.95)
    return place(H,F,.90,.075,'HOPPY-HAPPY',.118,.648)
JPG=[cv2.IMWRITE_JPEG_QUALITY,96,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444,cv2.IMWRITE_JPEG_OPTIMIZE,1] # full colour resolution: these are directions, not a picture
def finish(H,name):
    H=cv2.GaussianBlur(H.astype('f4'),(0,0),.9)
    # wear: soften the high points, faint field scratches
    wear=np.zeros((N,N),'f4')
    for _ in range(420):
        a=rng.uniform(0,math.tau);x,y=rng.uniform(0,N,2);l=rng.exponential(110)
        cv2.line(wear,(int(x),int(y)),(int(x+l*math.cos(a)),int(y+l*math.sin(a))),float(rng.uniform(.15,.8)),1,cv2.LINE_AA)
    Hn=H-wear*.00010
    gx=cv2.Sobel(Hn,cv2.CV_32F,1,0,ksize=3)/8/P; gy=-cv2.Sobel(Hn,cv2.CV_32F,0,1,ksize=3)/8/P
    k=1.15; n=np.dstack([-gx*k,-gy*k,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    cv2.imwrite(name+'_n.jpg',np.clip((n[:,:,::-1]*.5+.5)*255+rng.random((N,N,1),'f4'),0,255).astype('u1'),JPG)
    cav=0
    for s,wg in((6,.35),(18,.35),(50,.3)): cav=cav+wg*np.clip((cv2.GaussianBlur(H,(0,0),s)-H)/(.0011*s**.75),-1,1.6)
    ao=np.clip(1-.62*np.clip(cav,0,1.3),.12,1); hi=np.clip(-cav,0,1)
    noise=cv2.resize(rng.normal(0,1,(64,64)).astype('f4'),(N,N),interpolation=cv2.INTER_CUBIC)
    rough=np.clip(.30-.10*hi+.34*(1-ao)+.012*noise+.10*wear,.12,.85)
    orm=np.dstack([np.full((N,N),255,'f4'),rough*255,ao*255])  # BGR: B metal, G rough, R ao
    cv2.imwrite(name+'_orm.jpg',orm.astype('u1'),JPG)
    hs=cv2.resize(H,(512,512),interpolation=cv2.INTER_AREA); cv2.imwrite(name+'_h.png',np.clip(hs/.16*255,0,255).astype('u1'))
    L=np.array([-.45,.55,.7]);L/=np.linalg.norm(L); sh=np.clip(n@L,0,1)*ao
    print(name,H.max()); return (np.clip(sh*255,0,255)).astype('u1')
a=finish(tree(),'tree');b=finish(bell(),'bell')
cv2.imwrite('prev.png',cv2.resize(np.hstack([a,b]),(2000,1000),interpolation=cv2.INTER_AREA))
