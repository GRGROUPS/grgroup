# GR GROUP · Luz de los recorridos 3D, paso 4: pone la luz limpia en la página de cada casa.
# Uso:  python3 tools/luz/instala.py CARPETA_JPG CARPETA_JSON      (CARPETA_JPG/GR-001-0.jpg y GR-001-0v.jpg; CARPETA_JSON/GR-001-0.json de exporta.js)
# En luz<n>.bin anota la huella de la casa y qué muebles había al calcular la luz (pz).
import json,struct,os,shutil,glob,re,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','recorrido','');JP,JS=sys.argv[1:3];n=0;falta=[]
for b in sorted(glob.glob(R+'GR-*/luz*.bin')):
    c=b.split('/')[-2];l=re.search(r'luz(\d+)',b).group(1);k=c+'-'+l
    if not os.path.exists(f'{JP}/{k}.jpg'):falta.append(k);continue
    shutil.copy(f'{JP}/{k}.jpg',b[:-3]+'jpg');n+=1
    v=os.path.exists(f'{JP}/{k}v.jpg')
    if v:shutil.copy(f'{JP}/{k}v.jpg',b[:-4]+'v.jpg')
    else:falta.append(k+'v')
    d=open(b,'rb').read();h=struct.unpack('<I',d[:4])[0];H=json.loads(d[4:4+h]);o=json.dumps(H);J=json.load(open(f'{JS}/{k}.json'))
    if '"lmap":{"k":"'+J['nT']+'"' not in open(f'{R}{c}/plan.js').read().replace(' ',''):   # casa cambiada en el editor: el archivo conserva la huella de antes
        if H['hA']!=J['nT']:assert H['nA']==J['nA'],k;H['hA']=J['nT'];print('huella',k)
    if v:H['pz']=J['pz']
    if json.dumps(H)!=o:
        s=json.dumps(H,separators=(',',':'),ensure_ascii=True).encode();s+=b' '*((-len(s))%4)
        open(b,'wb').write(struct.pack('<I',len(s))+s+d[4+h:])
print(n,'falta',falta)
