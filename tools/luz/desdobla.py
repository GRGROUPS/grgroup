# GR GROUP · Luz de los recorridos 3D, paso 1b: acomoda las caras de una casa nueva en el mapa de luz (crea luz<n>.bin).
# Solo hace falta la primera vez, o si cambian sus muros. Antes: node tools/luz/exporta.js ... ; después: repetir exporta.js.
# Uso:  python3 tools/luz/desdobla.py PREFIJO recorrido/GR-057/luz0.bin
import numpy as np,sys,json,struct
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
P,SAL=sys.argv[1:3];R=1024;J=json.load(open(P+'.json'))
V=np.fromfile(P+'.solid',np.float32).reshape(-1,11)[:J['nA']];n=len(V)//3
p=V[:n*3,:3].reshape(n,3,3).astype(float);e=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);ar=np.linalg.norm(e,axis=1)/2;nn=e/np.maximum(ar*2,1e-12)[:,None]
s=np.sign((nn*V[:n*3,3:6].reshape(n,3,3).mean(1)).sum(1));nn*=np.where(s==0,1,s)[:,None]
of=(nn*p.mean(1)).sum(1);bien=ar>1e-7
key=np.c_[np.round(nn*50),np.round(of/.004)].astype(np.int64);key[~bien]=9999
_,pl=np.unique(key,axis=0,return_inverse=True);pl=pl.ravel()
# trozos: triángulos del mismo plano que comparten una esquina
q=np.round(p/.002).astype(np.int64).reshape(-1,3);vk=np.c_[np.repeat(pl,3),q];_,vi=np.unique(vk,axis=0,return_inverse=True);vi=vi.ravel()
t=np.repeat(np.arange(n),3);g=coo_matrix((np.ones(n*3),(t,n+vi)),shape=(n+vi.max()+1,)*2);_,lab=connected_components(g,directed=False);lab=lab[:n]
_,lab=np.unique(lab,return_inverse=True)
ch=[]
for c in range(lab.max()+1):
    k=np.flatnonzero(lab==c)
    if not bien[k].any():continue
    m=nn[k[bien[k]][0]]
    a=np.array([0,1.,0]) if abs(m[1])<.8 else np.array([0,0,1.]);u=np.cross(a,m);u/=np.linalg.norm(u);v=np.cross(m,u)
    x=np.stack([p[k]@u,p[k]@v],-1);lo=x.min((0,1));d=x.max((0,1))-lo
    if d.max()<.03 or (m[1]<-.9 and p[k][...,1].max()<.02):continue      # muy chico, o la panza del piso
    ch.append((k,x-lo,d,min(1,(45/max(d[0]*d[1],45))**.8,16/max(d.max(),16))))   # terreno y losas grandes, más gruesos
def acomoda(den):
    W=[];
    for i,(k,x,d,f) in enumerate(ch):
        w=np.maximum(np.ceil(d*den*f),1)+4;W.append((w[1],w[0],i) if w[0]>=w[1] else (w[0],w[1],i))   # alto<=ancho: se acuesta
    W.sort(reverse=True);cx=cy=0;fila=0;pos={}
    for h,w,i in W:
        if w>R:return None
        if cx+w>R:cy+=fila;cx=0;fila=0
        fila=max(fila,h)
        if cy+h>R:return None
        pos[i]=(cx,cy);cx+=w
    return pos
a,b=2.,80.
for _ in range(18):
    m=(a+b)/2
    if acomoda(m):a=m
    else:b=m
pos=acomoda(a);uv=np.full((len(V),2),65535,np.uint16)
for i,(k,x,d,f) in enumerate(ch):
    w=np.maximum(np.ceil(d*a*f),1)+4;z=x*a*f+2
    if w[0]<w[1]:z=z[...,::-1]
    uv[(k[:,None]*3+np.arange(3)).ravel()]=np.clip((z+np.array(pos[i])).reshape(-1,2)/R*65535,0,65534)
h=json.dumps({'nA':J['nA'],'hA':J['nT'],'res':R}).encode();h+=b' '*(-len(h)%4)
open(SAL,'wb').write(struct.pack('<I',len(h))+h+uv.tobytes());print(len(ch),'trozos',round(100/a,2),'cm por punto, sin mapa',round((uv==65535).all(1).mean(),3))
