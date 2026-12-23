// GR GROUP · Luz de los recorridos 3D, paso 1: saca la geometría de una planta tal como la dibuja recorrido/visor.js.
// Uso:  node tools/luz/exporta.js . GR-001 0 /tmp/luz/GR-001-0     (necesita: npm i jpeg-js)
const fs=require('fs'),path=require('path'),vm=require('vm');const jpeg=require('jpeg-js');
const [,,REPO,CASA,LV,OUT]=process.argv;const R=path.join(REPO,'recorrido'),D=path.join(R,CASA);
const ab=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const win={console,atob,Float32Array,Uint16Array,Uint32Array,Uint8Array,Int8Array,Int16Array,DataView,JSON,Object,Array,String,Number,Error,Math,Date,isNaN,parseInt,parseFloat,GR_NOLOAD:1,addEventListener(){},matchMedia:()=>({matches:true}),setTimeout:f=>f()};
win.window=win;win.document={getElementById:()=>null,currentScript:null,querySelector:()=>null};
win.GR_M=n=>{const f=R+'/muebles/m/'+n+'.bin';return fs.existsSync(f)?ab(f):null};
win.GR_JPG=b=>{const d=jpeg.decode(Buffer.from(b),{useTArray:true,formatAsRGBA:false});return{data:d.data,w:d.width,h:d.height}};win.URL=URL;
vm.createContext(win);vm.runInContext(fs.readFileSync(D+'/plan.js','utf8'),win);vm.runInContext(fs.readFileSync(R+'/visor.js','utf8'),win);
const plan=win.TOUR.levels[+LV].plan;plan.__noao=1;let r;
const go=()=>{r=win.GRVisor._build(plan,true)};
win.GRVisor._loadKit(go);
if(!r)go();
const F=D+'/luz'+LV+'.bin',vacio=()=>{const h=Buffer.from(JSON.stringify({nA:r.nA,hA:'',res:1024}).padEnd(64)),o=Buffer.alloc(68+r.nA*4,255);o.writeUInt32LE(64,0);h.copy(o,4);return o.buffer.slice(o.byteOffset,o.byteOffset+o.length)};   // casa nueva: falta desdobla.py
const b=fs.existsSync(F)?ab(F):vacio(),hl=new DataView(b).getUint32(0,true),hd=JSON.parse(Buffer.from(b,4,hl).toString());
let uv=new Uint16Array(b,4+hl,hd.nA*2);
const lm={nA:hd.nA,hA:hd.hA,uv:Float32Array.from(uv,q=>q===65535?-1:q/65535)},cam=(hd.nA!==r.nA||hd.hA!==r.hA)&&plan.lmap?win.GRVisor._lmapUv(plan.lmap,lm,r):null;   // casa cambiada en el editor: sus muros nuevos
if(cam)uv=Uint16Array.from(cam,q=>q<0?65535:Math.min(65534,Math.round(q*65535)));
const ok=!!cam||hd.nA===r.nA&&hd.hA===r.hA;
const w=(n,a)=>fs.writeFileSync(OUT+n,Buffer.from(a.buffer,a.byteOffset,a.byteLength));
if(OUT){w('.solid',r.solid);w('.glass',r.glass);w('.uv',uv);
 const k=r.kit;w('.kv',k?k.v:new Float32Array(0));
 // índices absolutos y color medio por triángulo
 const idx=[];if(k){let vb=0;(k.b||[]).forEach(bt=>{const base=bt[0]/44;bt[1].forEach(q=>{for(let i=0;i<q[1];i++)idx.push(base+k.i[q[0]/2+i])})})}
 w('.ki',new Uint32Array(idx));
 let M=[1,1,1];
 fs.writeFileSync(OUT+'.json',JSON.stringify({casa:CASA,lv:+LV,nA:r.nA,ok,res:hd.res,sun:plan.sun||[0.36,0.62,-0.7],nT:r.hA,cei:(plan.ceilings||[]).map(q=>[q[0],q[1],q[2],q[3],q[4]||2.5]),ind:win.GRVisor._ir(plan).map(q=>q.slice(0,4)),kv:k?k.v.length/11:0,ki:idx.length,nB:win.TOUR.levels.length,pz:win.GRVisor._piezas(plan,true)}));}   // pz: muebles con los que se calcula la luz
console.log(CASA,LV,'nA',r.nA,cam?'EDITADA sin luz '+uv.filter((q,i)=>!(i&1)&&q===65535&&uv[i+1]===65535).length:ok?'OK':'MAL '+hd.nA+' '+hd.hA+' '+r.hA,'kit',r.kit?r.kit.v.length/11:0);
