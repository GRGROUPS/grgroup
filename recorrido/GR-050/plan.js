/* Casa cerca de Plaza Portales (dos niveles, terreno de 67.5 m², 2 recámaras, 1 baño completo arriba y espacio para
   medio baño abajo, sala, comedor, cocina, cochera con portón y patio amplio).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: cochera con portón de herrería negro y bardas de ladrillo; fachada blanca con puerta negra y ventanas con
// protección; adentro piso de loseta clara, escalera blanca con barandal negro junto al muro, sala con muro gris azulado,
// cocina con muro rosado y gabinetes negros; patio con muros blancos, remate de block, lavadero y boiler;
// arriba recámaras en café claro con repisas negras y tubo de closet, baño con azulejo claro
var PISO='#d9d5cc', EXT='#f3f2ee', DARK='#1f1f22', MURO='#f1efea', GRIS='#9fb0b0', ROSA='#c99c88', CAFE='#c8ab92', LAD='#b77a5c', BLOCK='#a9a49b';
var W=4.5, D=8.0, P=4.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#6b3e27',mat:6,marco:'#4f2c1c'};}
/* protección de herrería sobre una ventana */
function reja(b,x0,x1,y0,y1,z,mat){
  for(var x=x0+.12;x<x1-.05;x+=.12) b.push([x-.012,y0,z-.03,x+.012,y1,z,DARK,{mat:mat}]);
  b.push([x0,y0,z-.03,x1,y0+.03,z,DARK,{mat:mat}],[x0,y1-.03,z-.03,x1,y1,z,DARK,{mat:mat}],[x0,(y0+y1)/2,z-.03,x1,(y0+y1)/2+.025,z,DARK,{mat:mat}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.3,D+.1,EXT,{mat:34}],[-.1,5.3,-.14,W+.1,5.45,D+.1,EXT,{mat:34}],
  /* casas vecinas */
  [-4.5,0,-.15,-.1,5.4,D,'#e3ddd2',{mat:11}],[W+.1,0,-.15,W+4.5,5.4,D,'#d9d2c4',{mat:11}]
];
/* ventanas de la planta alta: vidrio y marco detrás de la protección */
up.push([.55,3.55,-.14,1.65,4.65,-.1,'#2b3036',{mat:0}],[.6,3.6,-.15,1.6,4.6,-.12,'#3c4248',{mat:31}],
  [2.55,3.55,-.14,3.95,4.65,-.1,'#2b3036',{mat:0}],[2.6,3.6,-.15,3.9,4.6,-.12,'#3c4248',{mat:31}]);
reja(up,.6,1.6,3.6,4.6,-.2,31); reja(up,2.6,3.9,3.6,4.6,-.2,31);
var fr=[]; reja(fr,2.3,3.8,.9,2.05,-.2,0);
/* portón de herrería de la cochera */
var porton=[];
for(var x=.1;x<W-.05;x+=.14) porton.push([x-.015,0,-4.63,x+.015,2.3,-4.58,DARK,{mat:0}]);
porton.push([0,0,-4.65,W,.06,-4.56,DARK,{mat:0}],[0,1.15,-4.65,W,1.2,-4.56,DARK,{mat:0}],[0,2.24,-4.65,W,2.3,-4.56,DARK,{mat:0}]);
var baja={
  sky:'#9fc4ec', center:[2.25,0,4.0], frame:'#f4f2ee', tile:.45, gloss:.6, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#bfb8ab',
  ground:[
    [-12,-0.09,-14,W+12,22,'#cfcbc2',3],
    [-12,-0.07,-12.5,W+12,-6.0,'#3c3d40',3],
    [-12,-0.05,-6.0,W+12,-4.7,'#c9c4ba',3],
    /* cochera de concreto y patio */
    [-.1,-0.03,-4.7,W+.1,0,'#a9a59d',3],
    [0,-0.02,D,W,D+P,'#8f8b84',3]
  ],
  floors:[[0,0,W,D,PISO,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta negra y ventana con protección */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:1.0,to:1.9,head:2.15,kind:'door',hinge:'from',ang:-1.2,color:'#26272a',mat:0,marco:'#1c1c1f'},
      {from:2.3,to:3.8,sill:.9,head:2.05,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: puerta de herrería con vidrio al patio y ventana de la cocina */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.3,to:1.15,head:2.15,kind:'door',hinge:'from',ang:1.2,color:'#2a2a2d',mat:0,marco:'#1c1c1f'},
      {from:2.3,to:3.6,sill:1.1,head:2.05,kind:'window'}]},
    /* espacio para medio baño, al pie de la escalera */
    {ax:'z',c:1.3,from:5.0,to:6.4,open:[DOOR(5.15,5.85,'from',-1.2)]},
    {ax:'x',c:5.0,from:0,to:1.3},{ax:'x',c:6.4,from:0,to:1.3},
    /* cochera: bardas de ladrillo */
    {ax:'z',c:0,from:-4.6,to:0,h:2.4,color:LAD,mat:12},{ax:'z',c:W,from:-4.6,to:0,h:2.4,color:LAD,mat:12},
    /* patio: bardas blancas con remate de block */
    {ax:'z',c:0,from:D,to:D+P,h:2.6,color:'#f0eee9',mat:14},{ax:'z',c:W,from:D,to:D+P,h:2.6,color:'#f0eee9',mat:14},
    {ax:'x',c:D+P,from:0,to:W,h:2.6,color:'#f0eee9',mat:14}
  ],
  boxes:up.concat(fr,porton,[
    /* muro gris azulado de la sala y muro rosado de la cocina */
    [W-.13,0,.1,W-.1,2.6,4.6,GRIS,{mat:14}],
    [W-.13,0,6.4,W-.1,2.6,D-.1,ROSA,{mat:14}],[1.4,0,D-.13,W-.1,2.6,D-.1,ROSA,{mat:14}],
    /* gabinetes altos negros */
    [W-.45,1.55,6.0,W-.1,2.25,7.9,'#232326',{mat:6}],
    /* remate de block en las bardas del patio */
    [-.12,1.9,D,0,2.6,D+P,BLOCK,{mat:12}],[W,1.9,D,W+.12,2.6,D+P,BLOCK,{mat:12}],[0,1.9,D+P,W,2.6,D+P+.12,BLOCK,{mat:12}],
    /* azulejo rosado en una barda del patio */
    [W-.03,0,D+.3,W,1.9,D+2.4,'#c7a495',{mat:17}],
    /* tanque de gas */
    [W-.55,0,D+P-.5,W-.2,1.25,D+P-.15,'#3a8dc0',{mat:16}]
  ]),
  items:[
    ['camioneta',2.25,-2.36,180,{color:'#5d6a76',modelo:'suv',e:[.95,.95,.95]}],['planta',W+.3,-5.2,0,{h:1.3}],
    /* escalera junto al muro izquierdo */
    ['escalera',.47,1.2,0,{w:.9,n:14,huella:.25,alto:2.6,color:'#f2f1ed',mat:1,barandal:1}],
    /* sala */
    ['sofa',W-.5,2.0,-90,{s:1,w:1.8,color:'#c8bca8',color2:'#d3c8b5'}],['mesaCentro',3.0,2.0,90,{s:1,w:.9,d:.5,color:'#6b4a33'}],
    ['tapete',2.9,2.0,0,{w:1.6,d:1.2,color:'#bdb3a4'}],
    /* comedor */
    ['mesa',2.6,5.0,0,{s:1,w:1.1,d:.75,color:'#8a5d3b'}],
    ['silla',2.3,4.45,0,{s:1,color:'#2c2c2f'}],['silla',2.9,4.45,0,{s:1,color:'#2c2c2f'}],['silla',2.3,5.55,180,{s:1,color:'#2c2c2f'}],['silla',2.9,5.55,180,{s:1,color:'#2c2c2f'}],
    /* cocina */
    ['barra',W-.05,6.95,-90,{len:1.9,tarja:.1,estufa:-.45,color:'#e9e5dc',cubierta:'#d2cdc3'}],
    ['refri',1.9,D-.1,180,{s:1}],
    /* espacio para medio baño: lavabo ya instalado */
    ['lavabo',.65,6.28,180],
    /* patio */
    ['lavadero',.1,D+P-.7,90],['boiler',.12,D+.6,90],['lavadora',.1,D+1.6,90,{s:1}],['planta',W-.4,D+.4,0,{h:1.0}],
    ['plafon',2.9,2.0,0],['plafon',2.6,5.0,0],['plafon',3.0,7.1,0],['plafon',.65,5.7,0],['plafon',2.25,D+2.0,0]
  ]
};
var alta={
  sky:'#9fc4ec', center:[2.25,0,4.0], frame:'#f4f2ee', tile:.45, gloss:.5, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#bfb8ab',
  ground:[[-12,-0.09,-14,W+12,22,'#d6d4cf',0]],
  floors:[[0,0,W,5.4,PISO,1],[1.6,5.4,W,D,PISO,1],[0,5.4,1.6,D,'#e4e1da',1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:.6,to:1.6,sill:1.0,head:2.0,kind:'window'},{from:2.6,to:3.9,sill:1.0,head:2.0,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.35,to:1.1,sill:1.4,head:2.0,kind:'window'},{from:2.4,to:3.8,sill:1.0,head:2.1,kind:'window'}]},
    /* recámara principal al frente; el hueco de la escalera queda a su lado */
    {ax:'z',c:.95,from:1.2,to:3.6},{ax:'x',c:1.2,from:0,to:.95},
    {ax:'x',c:3.6,from:.95,to:W,open:[DOOR(1.1,1.85,'from',1.2,'#efe9df')]},
    /* baño y recámara 2 al fondo */
    {ax:'x',c:5.4,from:0,to:W,open:[DOOR(.4,1.1,'to',-1.2,'#efe9df'),DOOR(2.0,2.75,'from',-1.2,'#efe9df')]},
    {ax:'z',c:1.6,from:5.4,to:D}
  ],
  boxes:[[-4.5,0,-.15,-.1,2.8,D,'#e3ddd2',{mat:11}],[W+.1,0,-.15,W+4.5,2.8,D,'#d9d2c4',{mat:11}],
    /* muros café claro en las recámaras */
    [W-.13,0,.1,W-.1,2.6,3.5,CAFE,{mat:14}],[1.05,0,.1,1.08,2.6,1.1,CAFE,{mat:14}],
    [W-.13,0,5.5,W-.1,2.6,D-.1,'#a87c5f',{mat:14}],
    /* repisas negras de la recámara principal */
    [W-.4,1.45,2.2,W-.13,1.5,3.2,DARK,{mat:0}],[1.08,1.6,.4,1.35,1.65,1.0,DARK,{mat:0}],
    /* azulejo del baño */
    [.05,0,7.0,.08,1.9,D-.1,'#e7e3da',{mat:17}],[.1,0,D-.13,1.5,1.9,D-.1,'#e7e3da',{mat:17}]],
  items:[
    ['hueco',.47,1.2,0,{w:.9,l:3.5,lados:[1],color:'#f2f1ed'}],
    /* recámara principal */
    ['cama',2.85,1.05,0,{s:1,w:1.4,manta:'#7d6a57'}],['buro',1.8,.3,0,{s:1}],['buro',3.9,.3,0,{s:1}],
    /* baño */
    ['regadera',.05,D-.05,90,{w:.95,d:1.0}],['wc',.1,6.05,90],['lavabo',.1,6.85,90],
    /* recámara 2, con tubo de closet */
    ['cama',3.0,D-1.05,180,{s:1,w:1.2,manta:'#9a8f86'}],['buro',2.0,D-.3,180,{s:1}],
    ['closet',W-.1,6.2,-90,{w:1.0,color:'#a87c5f'}],
    ['plafon',2.8,1.8,0],['plafon',2.6,4.5,0],['plafon',3.0,6.7,0],['plafon',.8,6.7,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala, comedor, cocina, espacio para medio baño, cochera al frente y patio amplio atrás.',lvl:0,t:[2.25,.2,4.0],yaw:-.6,pitch:.9,dist:17,fov:.62,f:[],v:{dist:21}},
  {n:'Fachada',d:'Casa de 2 plantas con cochera y portón de herrería.',lvl:0,t:[2.25,2.4,-1.8],yaw:-.25,pitch:.08,dist:13.5,fov:.75,f:[1,11,6],v:{dist:15}},
  V('Sala','Sala al frente, con la escalera a un lado.',0,1.6,4.0,3.2,1.0,[5,14,9],{p:.18}),
  V('Comedor y cocina','Comedor en medio y cocina al fondo, con salida al patio.',0,2.0,1.2,3.3,7.0,[2],{p:.2}),
  V('Escalera','Escalera a la planta alta; abajo queda el espacio para medio baño.',0,2.6,3.2,.4,4.4,[3,13],{p:.12}),
  {n:'Patio',d:'Patio amplio con lavadero y boiler; hay espacio para ampliar.',lvl:0,t:[2.25,.5,D+2.6],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[8,18,19]},
  {n:'Planta alta',d:'Dos recámaras y un baño completo.',lvl:1,t:[2.25,.2,4.0],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  V('Pasillo','Llegada de la escalera a las recámaras y al baño.',1,3.9,3.9,1.2,5.4,[7],{p:.2}),
  V('Recámara principal','Recámara al frente con dos ventanas a la calle.',1,1.6,3.3,3.5,.6,[12,17]),
  V('Baño','Baño completo con regadera.',1,1.35,5.55,.4,7.4,[4,15],{p:.3,fov:1.4}),
  V('Recámara 2','Recámara al fondo con ventana al patio y tubo de closet.',1,2.4,5.6,3.4,7.6,[10,16])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',2.9,2.0],['Comedor',2.6,5.0],['Cocina',3.1,7.1],['Medio baño',.65,5.7],['Patio',2.25,D+2.0],['Cochera',2.25,-2.3]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',2.8,1.8],['Baño',.8,6.7],['Recámara 2',3.0,6.7]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
