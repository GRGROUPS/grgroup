// xvfb-run -a node render.js REPO salida%.png GR-xxx all|0,1,2 [ancho alto]   (PLAN=archivo.js o borrador.json para uno que no está publicado)
const fs=require('fs'),path=require('path'),jpeg=require('jpeg-js'),{PNG}=require('pngjs'),vm=require('vm');
const [,,REPO,OUT,CASA,IDX,W0,H0]=process.argv;const W=+(W0||960),H=+(H0||600);
const R=path.join(REPO,'recorrido');
const createGL=require('gl');const gl=createGL(W,H,{preserveDrawingBuffer:true,antialias:false});
const pix=f=>{const d=jpeg.decode(fs.readFileSync(f),{useTArray:true,formatAsRGBA:false,maxMemoryUsageInMB:2048});return{data:d.data,w:d.width,h:d.height}};
const ab=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
gl.getContextAttributes=()=>({antialias:false});
const ext=gl.getExtension.bind(gl);
const canvas={width:W,height:H,getContext:()=>gl,getBoundingClientRect:()=>({width:W,height:H,left:0,top:0}),addEventListener(){},setPointerCapture(){},style:{}};
let raf=[],T=0;
const win={console,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:true}),requestAnimationFrame:f=>raf.push(f),performance:{now:()=>T},setTimeout:(f)=>raf.push(f),clearTimeout(){},Date,Math,Float32Array,Uint16Array,Uint32Array,Uint8Array,Int8Array,Int16Array,DataView,JSON,Object,Array,String,Number,Error,isNaN,parseInt,parseFloat,GR_NOLOAD:1};
win.window=win;win.document={getElementById:()=>null,currentScript:null,querySelector:()=>null};
win.GR_CIELO=pix(R+'/cielo.jpg');win.GR_TX=['tx0','tx1'].map(n=>pix(R+'/'+n+'.jpg'));
const Mz={};win.GR_M=n=>{const f=R+'/muebles/m/'+n+'.bin';return fs.existsSync(f)?ab(f):null};win.GR_JPG=b=>{const d=jpeg.decode(Buffer.from(b),{useTArray:true,formatAsRGBA:false});return{data:d.data,w:d.width,h:d.height}};win.URL=URL;
const D=path.join(R,CASA);win.GR_LUZ={};
for(let i=0;i<6;i++)if(fs.existsSync(D+`/luz${i}.bin`)){const LJ=process.env.LUZ&&fs.existsSync(process.env.LUZ+'/'+CASA+'-'+i+'.jpg')?process.env.LUZ+'/'+CASA+'-'+i+'.jpg':D+`/luz${i}.jpg`;win.GR_LUZ[i]={bin:ab(D+`/luz${i}.bin`),px:pix(LJ)}};
(process.env.GR||'').split(',').filter(Boolean).forEach(k=>{const[a,b]=k.split('=');win[a]=b===undefined?1:+b});
vm.createContext(win);
const PL=process.env.PLAN||D+'/plan.js',txt=fs.readFileSync(PL,'utf8');vm.runInContext(/\.json$/.test(PL)?'window.TOUR='+JSON.stringify(JSON.parse(txt)):txt,win);
vm.runInContext(fs.readFileSync(R+'/visor.js','utf8'),win);
if(process.env.PROBE)vm.runInContext(fs.readFileSync(process.env.PROBE,'utf8'),win);
const tour=win.TOUR,stops=tour.stops;let l0=(stops[+IDX.split(',')[0]]||stops[0]).lvl||0;
const v=win.GRVisor(canvas,tour.levels[l0].plan,{onFail(){console.log('FAIL')}});
if(!v){process.exit(1)}
const pump=n=>{for(let i=0;i<n;i++){const q=raf;raf=[];T+=16;q.forEach(f=>f(T))}};
pump(4);let cur=l0;
const list=IDX==='all'?stops.map((_,i)=>i):IDX.split(',').map(Number);
for(const i of list){const s=stops[i];if((s.lvl||0)!==cur){cur=s.lvl||0;v.setPlan(tour.levels[cur].plan);pump(3)}
 v.goTo(s,true);v.setInset(0);pump(3);
 const b=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);
 const p=new PNG({width:W,height:H});for(let y=0;y<H;y++)Buffer.from(b.buffer,(H-1-y)*W*4,W*4).copy(p.data,y*W*4);for(let k=3;k<p.data.length;k+=4)p.data[k]=255;
 const o=OUT.replace('%',CASA+'-'+i);fs.writeFileSync(o,PNG.sync.write(p));console.log(o,s.n,'fotos',(s.f||[]).join(','),'glerr',gl.getError())}
process.exit(0);
