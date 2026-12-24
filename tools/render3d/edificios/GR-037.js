// Torre Momentum por fuera, dibujada a ojo desde la foto de la fachada (fotos/GR-037/1.jpg). Solo se usa para la imagen de su tarjeta:
// su recorrido trae nada más la oficina y el pasillo. Medidas y costados aproximados; lo que no se ve en la foto va liso.
// En metros: x de izquierda a derecha, y hacia arriba, z hacia atrás (el frente mira a z negativa). Al final se reduce al tamaño de las otras maquetas.
const ARENA='#dcb487',BLANCO='#f1efea',CLARO='#dedbd4',VIDRIO='#5fb5a6',VERDE='#3c8f82',CLARA='#a9dccf',OSCURO='#3d5a5e',S=.58,FONDO=15;
const B=[],box=(x0,y0,z0,x1,y1,z1,c,m)=>B.push([x0,y0,z0,x1,y1,z1,c].concat(m==null?[]:[{mat:m}]));
// ventana con marco: x0,x1,y0,y1 sobre el plano z
const vent=(x0,x1,y0,y1,z,n,c)=>{box(x0,y0,z-.06,x1,y1,z+.1,BLANCO);const a=.09,w=(x1-x0-a)/n;for(let i=0;i<n;i++)box(x0+a+i*w,y0+a,z-.1,x0+(i+1)*w,y1-a,z,Array.isArray(c)?c[i%c.length]:c)};

// ── torre ──
const T0=16,T1=34.9,F=0;
box(T0,0,F+.9,T1,23.4,FONDO,ARENA,14);
[[16,18.6,24.4],[21.2,23.8,26.8],[27.1,29.7,26.8],[32.4,34.9,24.4]].forEach(([a,b,h])=>{box(a,0,F,b,h,h>25?5.2:FONDO,ARENA,14);
  for(let y=5.2;y<23;y+=3.6)box(a,y,F-.02,b,y+.05,F,'#c39a6e')});
box(16,23.4,FONDO-.4,34.9,24.4,FONDO,ARENA,14);
[[18.6,21.2],[23.8,27.1],[29.7,32.4]].forEach(([a,b],k)=>{
  box(a,7.4,F+.55,b,23.4,F+.95,VIDRIO);
  [9,12.6,16.2,19.8].forEach((y,i)=>{vent(a+.05,b-.05,y,y+2.3,F+.5,3,[[OSCURO,CLARA,OSCURO],[CLARA,OSCURO,CLARA],[CLARA,CLARA,OSCURO],[OSCURO,OSCURO,CLARA]][(i+k)%4]);
    box(a,y-1.0,F+.5,b,y-.12,F+.6,VERDE)});
  box(a,22.4,F+.48,b,22.5,F+.56,BLANCO);
  box(a,23.4,F+.35,b,24.3,F+.42,CLARA);   // barandal de cristal de la terraza
});
// remate blanco, en dos escalones
box(18.6,23.4,2.6,32.4,26.8,13,BLANCO,14);
[[24.1,25.1],[25.8,26.8]].forEach(([a,b])=>box(a,23.9,2.5,b,25.7,2.6,VERDE));
box(20.2,26.8,2.2,30.9,30.6,12,BLANCO,14);box(20,30.6,2,31.1,30.95,12.2,CLARO);
for(let i=0;i<6;i++)box(21.4+i*1.5,27.4,2.1,22.05+i*1.5,28.5,2.2,VERDE);
// el nombre del edificio, en letra de cuadritos
const L={M:['10001','11011','10101','10001','10001'],O:['111','101','101','101','111'],E:['111','100','110','100','111'],N:['1001','1101','1011','1001','1001'],T:['111','010','010','010','010'],U:['101','101','101','101','111']};
{const t='MOMENTUM',n=[...t].reduce((a,c)=>a+L[c][0].length+1,-1),w=8.6/n;let x=25.55-4.3;
 for(const c of t){L[c].forEach((r,j)=>[...r].forEach((d,i)=>{if(d==='1')box(x+i*w,30.05-(j+1)*.27,2.02,x+(i+1)*w+.01,30.05-j*.27+.01,2.2,'#2a2a2c')}));x+=(L[c][0].length+1)*w}}
// planta baja de la torre: panel claro, marquesina y entrada
box(21.6,0,F-1.1,28.9,7.1,F+.9,CLARO,14);box(32.4,0,F-.2,34.9,7.1,F+.5,ARENA,14);box(28.9,5.7,F-1.1,34.2,7.1,F+.9,CLARO,14);
box(28.9,0,F+.2,32.4,5.7,F+.4,OSCURO);[30,31.2].forEach(x=>box(x,0,F+.12,x+.08,5.7,F+.2,VERDE));box(28.9,2.9,F+.12,32.4,3,F+.2,VERDE);
box(21.4,7.1,F-1.4,34.4,7.5,F+.5,BLANCO);
box(23.2,3.6,F-1.16,26.9,5.4,F-1.1,'#8d8f8c');

// ── ala baja de la izquierda ──
const A=-1.6;
box(.2,8.9,A+.5,16.6,14.6,FONDO-2,ARENA,14);box(0,14.6,A+.3,16.8,14.95,FONDO-1.8,BLANCO);
[[.4,3.4,3],[6,10.2,4],[12.7,16,3]].forEach(([a,b,n],k)=>{vent(a,b,10,12.9,A+.45,n,[[CLARA,CLARA,OSCURO],[CLARA,VIDRIO,CLARA,VIDRIO],[OSCURO,CLARA,CLARA]][k]);vent(a,b,9.1,10,A+.45,n,VIDRIO)});
box(0,0,A,16.3,8.6,FONDO-2,CLARO,14);box(-.2,8.6,A-.25,16.6,8.95,A+1,BLANCO);
[[1.2,3.2],[4.3,6.9],[8,10.3],[12,14.9]].forEach(([a,b])=>vent(a,b,4.75,7,A-.02,2,[OSCURO,'#4c6d70']));
[[1.2,3.2,.9],[4.3,6.9,0],[8,10.3,0],[12,14.9,0]].forEach(([a,b,y])=>vent(a,b,y,3.4,A-.02,2,OSCURO));
box(3.9,3.5,A-1.5,10.7,3.7,A,CLARO);
box(12.3,14.95,6,16,17.2,11,BLANCO,14);

// ── banqueta: palmeras y arbustos ──
const palma=(x,z,h)=>{box(x-.17,0,z-.17,x+.17,h,z+.17,'#9a7b58',6);box(x-.3,h-.9,z-.3,x+.3,h,z+.3,'#7c6a3f',6);
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{[[0,.9,.2],[.8,1.5,.05],[1.4,1.85,-.3]].forEach(([p,q,y])=>{const e=.22;box(x+Math.min(a*p,a*q)-(b?e:0),h+y-(y<0?.35:0),z+Math.min(b*p,b*q)-(a?e:0),x+Math.max(a*p,a*q)+(b?e:0),h+y+(y<0?.45:.2),z+Math.max(b*p,b*q)+(a?e:0),'#5f8a3f',2)})});
  box(x-.55,h+.2,z-.55,x+.55,h+.55,z+.55,'#6f9a48',2)};
palma(10.9,-4.2,6.4);palma(17.6,-4,6);palma(20.4,-4.2,6.6);palma(27.2,-4,6.8);
[[1.2,1.5],[5.6,1.1],[14,1.4],[23.6,1.3],[33.6,1.2]].forEach(([x,r])=>{box(x-r/1.4,0,-4.8,x+r/1.4,r,-3.6,'#4f7a3a',2);box(x-r/2,r,-4.6,x+r/2,r+.35,-3.8,'#5f8a3f',2)});

module.exports={caja:[-.3,-5.2,35.1,FONDO].map(v=>v*S),plan:{sky:'#cfe2f3',center:[17*S,0,7*S],frame:'#2b2b2d',tile:0,gloss:.2,wallOut:BLANCO,wallMat:14,wallIn:BLANCO,zoclo:BLANCO,
  ground:[],floors:[],ceilings:[],walls:[],items:[],hq:true,boxes:B.map(q=>q.map((v,i)=>i<6?v*S:v))}};
