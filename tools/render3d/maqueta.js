// Dibuja la maqueta (la planta sin techo, sobre transparente) que sale en la tarjeta de cada casa con recorrido 3D.
// xvfb-run -a node maqueta.js REPO salida.png GR-xxx   (PLAN=archivo.js o borrador.json para un plano que no está publicado)
// Lo usa tools/maqueta3d.py, que la recorta, la reduce y la guarda en media/maqueta/. No cambia nada del recorrido: los ajustes van sobre una copia en memoria.
const fs=require('fs'),path=require('path'),jpeg=require('jpeg-js'),{PNG}=require('pngjs'),vm=require('vm');
const [,,REPO,OUT,CASA]=process.argv;const W=1920,H=1440;
const YAW=-0.6,PITCH=0.9,ORILLA=0.7;   // el mismo ángulo y la misma orilla de losa en todas las casas
// casas que se ven por fuera: el edificio completo de ese nivel del recorrido, recortado a su terreno (x0,z0,x1,z1) y visto más de frente que las plantas
const EDIFICIO={'GR-004':{nivel:'Edificio',caja:[-.2,-2.05,21.2,11.1],yaw:-.6,pitch:.42},
  // su recorrido no trae el edificio: se dibuja aparte, en edificios/, solo para esta imagen
  'GR-037':{aparte:'GR-037',yaw:-.6,pitch:.42}};
const R=path.join(REPO,'recorrido'),D=path.join(R,CASA);
const gl=require('gl')(W,H,{preserveDrawingBuffer:true,antialias:false});
if(!gl){console.error('sin WebGL');process.exit(3)}
const pix=f=>{const d=jpeg.decode(fs.readFileSync(f),{useTArray:true,formatAsRGBA:false,maxMemoryUsageInMB:2048});return{data:d.data,w:d.width,h:d.height}};
const ab=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
gl.getContextAttributes=()=>({antialias:false});
const canvas={width:W,height:H,getContext:()=>gl,getBoundingClientRect:()=>({width:W,height:H,left:0,top:0}),addEventListener(){},setPointerCapture(){},style:{}};
let raf=[],T=0;
const win={console,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:true}),requestAnimationFrame:f=>raf.push(f),performance:{now:()=>T},setTimeout:f=>raf.push(f),clearTimeout(){},GR_NOLOAD:1,URL,
  Date,Math,Float32Array,Uint16Array,Uint32Array,Uint8Array,Int8Array,Int16Array,DataView,JSON,Object,Array,String,Number,Error,isNaN,parseInt,parseFloat};
win.window=win;win.document={getElementById:()=>null,currentScript:null,querySelector:()=>null};
win.GR_CIELO=pix(R+'/cielo.jpg');win.GR_TX=['tx0','tx1'].map(n=>pix(R+'/'+n+'.jpg'));
win.GR_M=n=>{const f=R+'/muebles/m/'+n+'.bin';return fs.existsSync(f)?ab(f):null};
win.GR_JPG=b=>{const d=jpeg.decode(Buffer.from(b),{useTArray:true,formatAsRGBA:false});return{data:d.data,w:d.width,h:d.height}};
win.GR_LUZ={};for(let i=0;i<6;i++)if(fs.existsSync(D+`/luz${i}.bin`)&&fs.existsSync(D+`/luz${i}.jpg`))win.GR_LUZ[i]={bin:ab(D+`/luz${i}.bin`),px:pix(D+`/luz${i}.jpg`)};
vm.createContext(win);
const PL=process.env.PLAN||D+'/plan.js',txt=fs.readFileSync(PL,'utf8');vm.runInContext(/\.json$/.test(PL)?'window.TOUR='+JSON.stringify(JSON.parse(txt)):txt,win);

const E=EDIFICIO[CASA],AP=E&&E.aparte?require('./edificios/'+E.aparte+'.js'):null;
if(AP){E.caja=AP.caja;win.GR_LUZ={}}
// el visor, con dos ajustes: el corte de los muros en blanco y un fondo liso (negro o blanco) en vez del cielo
let VS=fs.readFileSync(R+'/visor.js','utf8');
const rep=(a,b)=>{if(VS.split(a).length!==2){console.error('visor.js cambió, no encuentro una sola vez: '+a);process.exit(4)}VS=VS.replace(a,()=>b)};
rep("wallTop: '#3c3a37'","wallTop: '#ffffff'");
rep("' c*=1.0-0.05*dot(vQ,vQ);gl_FragColor=vec4(c,1.0);}'","' gl_FragColor=vec4(uH+c*0.0,1.0);}'");
rep('gl.uniform3f(u3.uH, sky[0], sky[1], sky[2])','gl.uniform3f(u3.uH, window.GR_FONDO, window.GR_FONDO, window.GR_FONDO)');
if(E){   // a esta distancia el visor pone bruma y la sombra del sol no alcanza a todo el edificio
  rep('col=mix(col,uSky,0.85*smoothstep(38.0,95.0,dist));','');
  rep('ortho(-13, 13, -13, 13, 8, 62)','ortho(-20, 20, -20, 20, 2, 68)');
}
win.GR_FONDO=0;vm.runInContext(VS,win);

// la planta de la primera parada, sin patio, coches ni árboles, sobre una losa clara
delete win.TOUR.luz;   // con el sol de siempre, para que todas las tarjetas se vean igual aunque a una casa le cambien la luz
const tour=win.TOUR,s=tour.stops[0],l0=AP?0:E?tour.levels.findIndex(l=>l.n===E.nivel):s.lvl||0;
if(l0<0){console.error('el recorrido ya no tiene el nivel '+E.nivel);process.exit(10)}
const p=AP?AP.plan:tour.levels[l0].plan;
let b=[1e9,1e9,-1e9,-1e9];const add=(x,z)=>{b=[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)]};
(p.floors||[]).forEach(f=>{add(f[0],f[1]);add(f[2],f[3])});
(p.walls||[]).forEach(w=>{if(w.ax==='x'){add(w.from,w.c);add(w.to,w.c)}else{add(w.c,w.from);add(w.c,w.to)}});
if(E)b=E.caja.slice();
if(!(b[2]-b[0]>1&&b[3]-b[1]>1)){console.error('plano sin pisos ni muros');process.exit(5)}
const m=ORILLA;
p.ground=[[b[0]-m,-0.10,b[1]-m,b[2]+m,b[3]+m,'#e4e6ec',0]].concat((p.ground||[]).filter(q=>q[0]>=b[0]-.2&&q[3]<=b[2]+.2&&q[2]>=b[1]-.2&&q[4]<=b[3]+.2));
p.items=(p.items||[]).filter(i=>i[1]>=b[0]-.3&&i[1]<=b[2]+.3&&i[2]>=b[1]-.3&&i[2]<=b[3]+.3&&!/camioneta|sedan|auto|suv|arbol/.test(i[0]));
const alto=E?1e3:(p.walls||[]).reduce((a,w)=>Math.max(a,w.h||2.5),2.2);   // lo que empieza donde acaban los muros es del piso de arriba: sin techo quedaría flotando
if(p.boxes)p.boxes=p.boxes.filter(q=>!(q[1]>alto-.3&&q[4]>alto+.1)&&q[0]>=b[0]-m&&q[3]<=b[2]+m&&q[2]>=b[1]-m&&q[5]<=b[3]+m);
const techo=E?Math.max(...p.boxes.map(q=>q[4])):1.2;
const cam={t:[(b[0]+b[2])/2,techo/2,(b[1]+b[3])/2],yaw:E?E.yaw:YAW,pitch:E?E.pitch:PITCH,fov:0.42,dist:Math.hypot(b[2]-b[0]+2*m,b[3]-b[1]+2*m,E?techo:0)/2/Math.tan(.21)*1.08};

const v=win.GRVisor(canvas,p,{onFail(){console.error('el visor no arrancó')}});if(!v)process.exit(1);
const pump=n=>{for(let i=0;i<n;i++){const q=raf;raf=[];T+=16;q.forEach(f=>f(T))}};
const foto=fondo=>{win.GR_FONDO=fondo;v.goTo(cam,true);v.setInset(0);pump(3);const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
pump(4);const A=foto(0),B=foto(1);
if(gl.getError()){console.error('error de WebGL');process.exit(6)}
if(A[20]>8||B[20]<247){console.error('el fondo no quedó liso');process.exit(7)}

// lo que cambia entre fondo negro y blanco es transparente; adentro de la casa todo queda sólido (los vidrios también)
const N=W*H,al=new Float32Array(N);
for(let i=0;i<N;i++){const k=i*4;let x=1-((B[k]-A[k])+(B[k+1]-A[k+1])+(B[k+2]-A[k+2]))/765;al[i]=x>.97?1:x<.03?0:x}
const orilla=(M,quita)=>{const o=new Uint8Array(M);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;const n=[x?M[i-1]:0,x<W-1?M[i+1]:0,y?M[i-W]:0,y<H-1?M[i+W]:0];
  if(quita){if(M[i]&&!(n[0]&&n[1]&&n[2]&&n[3]))o[i]=0}else if(!M[i]&&(n[0]||n[1]||n[2]||n[3]))o[i]=1}return o};
const fuera=new Uint8Array(N),cola=[];const ve=i=>{if(!fuera[i]&&al[i]<=.5){fuera[i]=1;cola.push(i)}};
for(let x=0;x<W;x++){ve(x);ve(N-1-x)}for(let y=0;y<H;y++){ve(y*W);ve(y*W+W-1)}
while(cola.length){const i=cola.pop(),x=i%W;if(x)ve(i-1);if(x<W-1)ve(i+1);if(i>=W)ve(i-W);if(i<N-W)ve(i+W)}
const mas=new Uint8Array(N);for(let i=0;i<N;i++)mas[i]=fuera[i]?0:1;
let den=mas,amp=mas;for(let i=0;i<3;i++)den=orilla(den,true);for(let i=0;i<2;i++)amp=orilla(amp,false);
const png=new PNG({width:W,height:H}),G=new Uint8Array(256);for(let i=0;i<256;i++)G[i]=Math.round(255*Math.pow(i/255,.86));
let llenos=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(H-1-y)*W+x,k=i*4,o=(y*W+x)*4;const a=den[i]?1:amp[i]?al[i]:0;if(a>.5)llenos++;
  for(let c=0;c<3;c++)png.data[o+c]=a>.02?G[Math.min(255,Math.round(A[k+c]/a))]:0;png.data[o+3]=Math.round(a*255)}
const borde=(()=>{for(let x=0;x<W;x++)if(amp[x]||amp[N-1-x])return true;for(let y=0;y<H;y++)if(amp[y*W]||amp[y*W+W-1])return true;return false})();
if(borde){console.error('la maqueta no cabe en la imagen (¿la primera parada es un edificio?)');process.exit(9)}
if(llenos<N*.05){console.error('la maqueta salió casi vacía');process.exit(8)}
fs.writeFileSync(OUT,PNG.sync.write(png));console.log(CASA,'maqueta lista',b.map(x=>x.toFixed(1)).join(' '));process.exit(0);
