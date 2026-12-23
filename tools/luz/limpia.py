# GR GROUP · Luz de los recorridos 3D, paso 3.
# Uso:  python3 tools/luz/limpia.py PREFIJO salida.jpg [ganancia] [K_SOL] [K_AO]
# Limpia el ruido siguiendo cada plano real de la casa (no cada recorte del mapa): así no quedan cortes entre tramos de un mismo muro.
import warnings;warnings.filterwarnings('ignore');import numpy as np,sys,json
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
H=np.array([1,4,6,4,1],np.float32)/16
G=lambda a,s:nd.gaussian_filter(a,s)
def filtra(x,ok):
    """x HxWx3, ok máscara; à-trous que respeta sombras"""
    w=ok.astype(np.float32);l=x.mean(-1)
    nb=nd.uniform_filter(w,5)
    md=nd.uniform_filter(l*w,5)/np.maximum(nb,1e-3)
    x=x*np.minimum(1,(3.2*md+1e-4)/np.maximum(l,1e-6))[...,None]
    out=x*w[...,None];hay=ok.copy()
    for st,sg,sr in ((1,1.6,.6),(2,1.2,.42),(4,1.1,.30),(8,1.2,.20),(3,.8,.14),(1,.6,.11)):
        ws=G(hay.astype(np.float32),sg);lg=np.log(np.maximum(G(out.mean(-1)*hay,sg)/np.maximum(ws,1e-3),1e-4))
        num=np.zeros_like(out);den=np.zeros(ok.shape,np.float32);p=2*st
        O=np.pad(out,((p,p),(p,p),(0,0)));L=np.pad(lg,p);K=np.pad(hay,p)
        h,wd=ok.shape
        for i in range(-2,3):
            for j in range(-2,3):
                sl=(slice(p+i*st,p+i*st+h),slice(p+j*st,p+j*st+wd))
                W=H[i+2]*H[j+2]*np.exp(-((L[sl]-lg)/sr)**2*.5)*K[sl]
                num+=O[sl]*W[...,None];den+=W
        g=den>1e-6;out=np.where((g&hay)[...,None],num/np.maximum(den,1e-9)[...,None],out)
    return out
GA=.75
def limpia(P,ks=1.0,ka=.011):
    J=json.load(open(P+'.json'));d=np.load(P+'.npz');m=d['m'];c=d['cie'].astype(np.float32);s=d['sol'].astype(np.float32)
    ao=d['ao'].astype(np.float32);x=c+s*ks+(ka*ao**1.3)[...,None]*np.array([1.04,1,.94],np.float32);x[~m]=0
    pos=d['pos'];nor=d['nor'].astype(np.int16)
    crudo=c.mean(-1)+s.mean(-1)+ao*.02
    a3=nd.uniform_filter(crudo*m,3)/np.maximum(nd.uniform_filter(m.astype(np.float32),3),1e-3)
    ok=m&(a3>6e-5)
    # orilla de cada cara: puntos casi negros porque quedan dentro del muro o piso vecino
    bo=m&(nd.uniform_filter(m.astype(np.float32),5)<.985);w=ok.astype(np.float32);md=nd.uniform_filter(crudo*w,9)/np.maximum(nd.uniform_filter(w,9),1e-3)
    ok&=~(bo&(a3<.38*md))
    ok&=(ao>.001)|(crudo>1e-5)      # ni un rayo salió de ahí: está tapado
    am=nd.uniform_filter(ao*m,3)/np.maximum(nd.uniform_filter(m.astype(np.float32),3),1e-3);ref=np.median(a3[ok])
    ok&=~((am<.09)&(a3<.25*ref)&(np.abs(nor[...,2])<40))      # canto de muro metido en otro: casi nada le llega
    ok&=nd.uniform_filter(ok.astype(np.float32),5)>.4*nd.uniform_filter(m.astype(np.float32),5)   # puntos sueltos en medio de una zona tapada
    # tamaño real de cada punto (el terreno de afuera va más grueso)
    dx=np.linalg.norm(np.diff(pos,axis=1,append=pos[:,-1:]),axis=-1);dx[:,:-1][~(m[:,1:]&m[:,:-1])]=9
    lab,_=nd.label(m);mn=nd.median(dx+np.where(dx>5,np.nan,0) if 0 else dx,lab,np.arange(lab.max()+1));tam=mn[lab]
    ax=np.abs(nor).argmax(-1);pl=(np.abs(nor).max(-1)>125)&ok
    out=x.copy()
    Y,X=np.nonzero(pl);A=ax[Y,X];sg=np.sign(nor[Y,X,A]);of=pos[Y,X,A];cl=np.round(np.log2(np.clip(tam[Y,X],.005,4)/.034)*2).astype(int);gr=(A*2+(sg>0))*100+cl
    od=np.lexsort((of,gr));nu=np.r_[True,(np.diff(gr[od])!=0)|(np.diff(of[od])>.002)];K=np.cumsum(nu);cut=np.flatnonzero(np.r_[True,K[1:]!=K[:-1]]);cut=np.r_[cut,len(K)]
    for a,b in zip(cut[:-1],cut[1:]):
        ii=od[a:b];y,x_=Y[ii],X[ii]
        if len(ii)<12:continue
        u,v=[q for q in range(3) if q!=A[ii[0]]];cel=float(np.median(tam[y,x_]));pu=pos[y,x_,u]/cel;pv=pos[y,x_,v]/cel
        gu=np.round(pu-pu.min()).astype(int);gv=np.round(pv-pv.min()).astype(int);sh=(gu.max()+1,gv.max()+1)
        if sh[0]*sh[1]>6e6:continue
        f=gu*sh[1]+gv;n=np.bincount(f,minlength=sh[0]*sh[1]).reshape(sh).astype(np.float32)
        im=np.stack([np.bincount(f,x[y,x_,q],minlength=sh[0]*sh[1]).reshape(sh) for q in range(3)],-1).astype(np.float32);im/=np.maximum(n,1)[...,None];o2=n>0
        # huecos de una celda por el desfase entre recortes
        nb=nd.uniform_filter(n>0,3,output=np.float32);fl=(~o2)&(nb>.6);S=nd.uniform_filter(im*o2[...,None],(3,3,1));im[fl]=S[fl]/nb[fl][:,None];o3=o2|fl
        r=filtra(im,o3)
        w=o3.astype(np.float32);den=nd.map_coordinates(w,[pu-pu.min(),pv-pv.min()],order=1,mode='nearest')
        res=np.stack([nd.map_coordinates(r[...,q]*w,[pu-pu.min(),pv-pv.min()],order=1,mode='nearest') for q in range(3)],-1)/np.maximum(den,1e-3)[:,None]
        g=den>.2;out[y[g],x_[g]]=res[g]
    # caras giradas (puertas): promedio con sus vecinos reales de la misma cara, sin chispas de ruido
    ro=ok&~pl
    if ro.sum()>50:
        pr=np.c_[pos[ro],nor[ro]/127.*.7];k=min(90,len(pr));dd,ii=cKDTree(pr).query(pr,k=k,workers=2);xr=x[ro];lr=xr.mean(-1);w=np.exp(-(dd/.11)**2*.5)*(dd<.35)
        md=(lr[ii]*w).sum(1)/w.sum(1);xr=xr*np.minimum(1,(3.2*md+1e-4)/np.maximum(lr,1e-6))[:,None];out[ro]=np.einsum('ijk,ij->ik',xr[ii],w)/w.sum(1)[:,None]
    cur=ok.copy();out[~cur]=0
    # lo que queda tapado dentro de un muro toma el tono de la superficie visible más cercana (si no, se asoman puntitos negros o blancos en las uniones)
    tap=m&~cur
    if tap.any() and cur.any():
        vis=cur&m;pv_=pos[vis];vv=out[vis];q=pos[tap]
        mz=lambda p,n:np.c_[p+n/127.*.15,n/127.*.45];sv_=mz(pv_,nor[vis]);sq_=mz(q,nor[tap])      # primero su mismo muro; y corridos hacia su lado, para no copiar la luz del cuarto de atrás
        _,ii=cKDTree(sv_).query(sq_,k=4,workers=2);r=np.median(vv[ii],1);aot=np.median(ao[vis][ii],1)
        # lo de adentro toma tono de adentro y lo de afuera, de afuera (la luz es muy distinta y el visor las expone distinto)
        def dentro(p,n):
            g=p+n/127.*.06;o=np.zeros(len(g),bool)
            for x0,z0,x1,z1,h in J['cei']:o|=(g[:,0]>min(x0,x1))&(g[:,0]<max(x0,x1))&(-g[:,1]>min(z0,z1))&(-g[:,1]<max(z0,z1))&(g[:,2]<h+.3)
            return o
        dv=dentro(pv_,nor[vis]);dq=dentro(q,nor[tap])
        for sv,sq in ((dv,dq),(~dv,~dq)):
            if sv.sum()>50 and sq.any():
                dd,ii=cKDTree(sv_[sv]).query(sq_[sq],k=4,workers=2);g=dd[:,-1]<1.3;k=np.flatnonzero(sq)[g];r[k]=np.median(vv[sv][ii[g]],1);aot[k]=np.median(ao[vis][sv][ii[g]],1)
        out[tap]=r;ao=ao.copy();ao[tap]=aot;cur|=tap
    # cuarto sin ventana o muy oscuro: se ve como con su luz prendida (en la foto real nadie lo deja a oscuras)
    if J['cei'] and tap.any():
        Y,X=np.nonzero(m&cur);pq=pos[Y,X];nq=nor[Y,X];di=dentro(pq,nq);Y,X=Y[di],X[di]
        if len(Y)>500:
            g=pos[Y,X]+nor[Y,X]/127.*.5;l=np.log(np.maximum(out[Y,X].mean(-1),2e-5));bu=(~tap&(ao>.06))[Y,X]*1.+1e-6      # las caras escondidas no opinan
            vk=np.floor(g/.35).astype(int);vk-=vk.min(0);sh=vk.max(0)+1
            _,iv=np.unique(vk[:,0]*sh[1]*sh[2]+vk[:,1]*sh[2]+vk[:,2],return_inverse=True);n=np.bincount(iv,bu)
            ce=np.stack([np.bincount(iv,g[:,q]*bu)/n for q in range(3)],1);lv=np.bincount(iv,l*bu)/n;n=np.minimum(n,60);T_=cKDTree(ce);k=min(40,len(ce))
            dd,ii=T_.query(ce,k=k);w=np.exp(-(dd/.7)**2)*n[ii];E=(lv[ii]*w).sum(1)/w.sum(1)
            ln=np.bincount(iv,np.exp(l)*bu)/np.bincount(iv,bu);Ln=(ln[ii]*w).sum(1)/w.sum(1)
            dd,ii=T_.query(g,k=min(6,len(ce)),workers=2);w=1/(dd+.05)**2;e=(E[ii]*w).sum(1)/w.sum(1);pi_=.13*(Ln[ii]*w).sum(1)/w.sum(1)
            ga=np.maximum(0,np.log(.011)-e)*.8;o=out[Y,X]*np.exp(ga)[:,None]
            y_=np.maximum(o.mean(-1),1e-5);o=o*(np.minimum(np.sqrt(y_**2+(pi_*np.exp(ga))**2),y_+.02)/y_)[:,None]      # ni el rincón más tapado queda negro: rebota algo del cuarto
            # bajo escaleras y repisas: oscuro sí, pero sin que parezca mancha
            Lw=np.log(np.maximum(o.mean(-1),1e-5));cl=np.bincount(iv,Lw*bu)/np.bincount(iv,bu);dd,ii=T_.query(ce,k=min(200,len(ce)));w=np.exp(-(dd/1.1)**2)*n[ii];Tw=(cl[ii]*w).sum(1)/w.sum(1)
            dd,ii=T_.query(g,k=min(6,len(ce)),workers=2);w=1/(dd+.05)**2;ti=(Tw[ii]*w).sum(1)/w.sum(1);fa=np.maximum(0,ti-Lw-.55);o=o*np.exp(fa*.62)[:,None]
            # al aclarar se notan manchas: cada punto no se aparta mucho de su pedazo de muro, ni en claridad ni en color
            z=ga>.25
            if z.sum()>500:
                nz=nor[Y,X][z];ax=np.abs(nz).argmax(1);cara=ax*2+(nz[np.arange(len(nz)),ax]>0);pz=pos[Y,X][z]+cara[:,None]*np.array([50.,0,0]);oz=o[z];lz=np.log(np.maximum(oz.mean(-1),1e-4))
                vk=np.floor(pz/.15).astype(int);vk-=vk.min(0);sh=vk.max(0)+1;_,iv=np.unique(vk[:,0]*sh[1]*sh[2]+vk[:,1]*sh[2]+vk[:,2],return_inverse=True);bz=bu[z];n=np.bincount(iv,bz)
                ce=np.stack([np.bincount(iv,pz[:,q]*bz)/n for q in range(3)],1);cv=np.stack([np.bincount(iv,oz[:,q]*bz)/n for q in range(3)],1);q_=n>.5
                if q_.sum()>20:ce=ce[q_];cv=cv[q_]
                T_=cKDTree(ce);dd,ii=T_.query(ce,k=min(24,len(ce)));cm=np.where((dd<.75)[...,None],cv[ii],np.nan);cm=np.nanmedian(cm,1)
                dd,ii=T_.query(pz,k=min(6,len(ce)),workers=2);w=(1/(dd+.04)**2)[...,None];M=(cm[ii]*w).sum(1)/w.sum(1);ml=M.mean(-1)
                f=np.clip((ga[z]-.25)/.5,0,1)[:,None];d_=lz-np.log(np.maximum(ml,1e-4));r_=np.exp(.3*np.tanh(d_/.3))[:,None]
                o[z]=oz*(1-f)+f*r_*(M*.8+oz/np.maximum(oz.mean(-1),1e-4)[:,None]*ml[:,None]*.2)
            # adentro el horno trae pocas muestras y quedan manchas suaves en muros y techos: se separa la sombra de rincón (limpia) y lo demás se empareja
            nx=nor[Y,X];ax=np.abs(nx).argmax(1);nn=np.arange(len(Y));pp=pos[Y,X];rec=np.abs(nx[nn,ax])>125
            mf=m.astype(np.float32);sua=nd.gaussian_filter(ao*mf,2.2,truncate=2)/np.maximum(nd.gaussian_filter(mf,2.2,truncate=2),1e-3);la=GA*np.log(np.clip(sua[Y,X],.25,1));lz=np.log(np.maximum(o.mean(-1),1e-4))-la
            cr=o/np.maximum(o.mean(-1),1e-4)[:,None];cara=(ax*2+(nx[nn,ax]>0))*40.;of=np.round(pp[nn,ax]/.04)*3.
            u_=pp[nn,(ax+1)%3];v_=pp[nn,(ax+2)%3];key=np.stack([cara,of,np.floor(u_/.09),np.floor(v_/.09)],1);z=rec
            if z.sum()>800:
                _,ig,ng=np.unique(key[z][:,0]*1e4+key[z][:,1],return_inverse=True,return_counts=True);z[np.flatnonzero(z)[ng[ig.ravel()]<700]]=False      # piezas chicas (lámparas, cantos) se quedan igual
                _,iv=np.unique(key[z],axis=0,return_inverse=True);iv=iv.ravel();b_=bu[z];n=np.bincount(iv,b_);q3=np.stack([cara+of,u_,v_],1)[z]
                ce=np.stack([np.bincount(iv,q3[:,q]*b_)/n for q in range(3)],1);R=np.bincount(iv,lz[z]*b_)/n;C3=np.stack([np.bincount(iv,cr[z][:,q]*b_)/n for q in range(3)],1);pe=np.minimum(n,40)
                T_=cKDTree(ce);dd,ii=T_.query(ce,k=min(28,len(ce)),distance_upper_bound=.3);ii_=np.minimum(ii,len(ce)-1);Rm=np.nanmedian(np.where(np.isfinite(dd)&(n[ii_]>.5),R[ii_],np.nan),1);Rm=np.where(np.isfinite(Rm),Rm,R)
                dd,ii=T_.query(ce,k=min(260,len(ce)),distance_upper_bound=.95,workers=2);ok_=np.isfinite(dd);ii=np.minimum(ii,len(ce)-1);dd=np.where(ok_,dd,9.)
                w=np.exp(-(dd/.38)**2*.5)*pe[ii]*np.exp(-((Rm[ii]-Rm[:,None])/.75)**2)+1e-12*(dd<.01);Rs=(Rm[ii]*w).sum(1)/w.sum(1);Cs=np.einsum('ij,ijk->ik',w,C3[ii])/w.sum(1)[:,None]
                dd,ii=T_.query(q3,k=min(6,len(ce)),workers=2);w=1/(dd+.03)**2*(dd<.4)+1e-9;w/=w.sum(1)[:,None];Rf=(Rs[ii]*w).sum(1);Cf=np.einsum('ij,ijk->ik',w,Cs[ii]);cerca=dd[:,0]<.25
                l0=lz[z];dev=l0-Rf;nl=Rf+.1*np.tanh(dev/.35)+np.maximum(0,dev-.4)*np.clip((l0+la[z]-(e+ga)[z]-.35)/.3,0,1);f=np.where(cerca,1.,0.);oz=np.exp(nl+la[z])[:,None]*(Cf*.95+cr[z]*.05);o[z]=np.where(cerca[:,None],oz,o[z])
            out[Y,X]=o
    for t in range(6):
        sm=nd.uniform_filter(out*cur[...,None],(3,3,1))*9;ct=nd.uniform_filter(cur.astype(np.float32),3)*9
        nw=(~cur)&(ct>.5)
        out[nw]=sm[nw]/ct[nw][:,None];cur=cur|nw
    if cur.any() and not cur.all():      # el resto del mapa, del color más cercano: así el JPG no mancha las orillas
        _,q=nd.distance_transform_edt(~cur,return_indices=True);out=out[q[0],q[1]]
    return out
def guarda(o,f,g=1.05,q=86):
    v=np.clip(o*g/1.42,0,1)**.25*255+np.random.default_rng(1).random(o.shape[:2]+(1,))-.5
    Image.fromarray(np.clip(v+.5,0,255).astype(np.uint8)).save(f,quality=q,subsampling=2,optimize=True)
if __name__=='__main__':
    a=sys.argv;guarda(limpia(a[1],*map(float,a[4:6])),a[2],float(a[3]) if len(a)>3 else 1.05)
