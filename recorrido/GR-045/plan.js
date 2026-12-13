/* Casa nueva modelo Cantabria en Real Solare (98.74 m² de construcción en 90 m² de terreno, dos plantas,
   3 recámaras, 1.5 baños, sala-comedor, cocina independiente, área de servicio, jardín y 2 estacionamientos).
   Las fotos son de la casa muestra amueblada: los muebles se marcan como sugeridos.
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada estilo colonial con planta alta forrada de piedra, planta baja en gris verdoso, puertas negras,
// ventanas de marco blanco con persiana zebra y balcón de herrería; adentro loseta beige, muros gris cálido con
// papel tapiz en las cabeceras, escalera con celosía de madera, cocina en L de madera con cubierta negra,
// jardín de pasto sintético con bardas de block y lavadero a un lado; baño con azulejo beige
var T='#ddd3c2', EXT='#b1b29e', PIEDRA='#9c7f66', DARK='#1d1d1c', MAD='#6b4a33', NEGRO='#26272a', MURO='#e3ddd3', TAPIZ='#b8b3ab', AZUL='#d9bf98';
var W=6.0, D=9.4;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#efece6',mat:0,marco:'#e3ddd1'};}
/* ventana de la planta alta vista desde la calle, con marco blanco */
function vent(b,x0,x1,y0,y1){
  b.push([x0,y0,-.2,x1,y1,-.16,'#39414a',{mat:30}],[x0-.08,y0-.08,-.22,x1+.08,y0,-.15,'#f3f1ec',{mat:34}],[x0-.08,y1,-.22,x1+.08,y1+.08,-.15,'#f3f1ec',{mat:34}],
    [x0-.08,y0,-.22,x0,y1,-.15,'#f3f1ec',{mat:34}],[x1,y0,-.22,x1+.08,y1,-.15,'#f3f1ec',{mat:34}],[(x0+x1)/2-.02,y0,-.21,(x0+x1)/2+.02,y1,-.17,'#f3f1ec',{mat:34}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.4,D+.1,'#d8cfc0',{mat:34}],
  /* planta alta forrada de piedra al frente, cornisa y alero de teja */
  [-.1,2.6,-.16,W+.1,5.4,-.1,PIEDRA,{mat:39}],[-.1,2.55,-.35,W+.1,2.68,-.1,'#e8e3da',{mat:34}],
  [-.15,5.4,-.45,W+.15,5.5,.2,'#e8e3da',{mat:34}],[-.15,5.5,-.5,W+.15,5.62,.1,'#a5523a',{mat:25}],
  /* balcón de herrería en la recámara principal */
  [.85,3.15,-.55,2.95,3.22,-.16,'#e8e3da',{mat:34}],[.85,3.22,-.53,2.95,3.25,-.5,DARK,{mat:36}],[.85,3.95,-.53,2.95,3.99,-.5,DARK,{mat:36}],
  /* casas vecinas: una de piedra y otra terracota, como en el fraccionamiento */
  [-6.2,0,-.15,-.1,5.4,D,'#b5b19c',{mat:11}],[-6.2,2.6,-.2,-.1,5.4,-.15,'#a38469',{mat:31}],[-4.6,3.4,-.24,-3.0,4.6,-.2,'#39414a',{mat:31}],[-1.8,3.4,-.24,-.8,4.6,-.2,'#39414a',{mat:31}],
  [-4.4,.9,-.2,-2.6,2.0,-.15,'#39414a',{mat:31}],[-1.7,0,-.2,-.8,2.1,-.15,DARK,{mat:31}],
  [W+.1,0,-.15,W+6.2,5.4,D,'#b9573c',{mat:11}],[W+1.0,3.4,-.2,W+2.6,4.6,-.15,'#39414a',{mat:31}],[W+3.6,3.4,-.2,W+5.0,4.6,-.15,'#39414a',{mat:31}],
  [W+.9,.9,-.2,W+2.7,2.0,-.15,'#39414a',{mat:31}],[W+4.0,0,-.2,W+4.9,2.1,-.15,DARK,{mat:31}]
];
vent(up,1.0,2.8,3.3,4.75); vent(up,4.2,5.6,3.55,4.6);
/* celosía de madera junto a la escalera */
var cel=[]; for(var i=0;i<14;i++) cel.push([4.9,0,2.75+i*.13,4.96,2.6,2.8+i*.13,'#8a5f3c',{mat:6}]);
var baja={
  sky:'#cde0f3', center:[3.0,0,4.7], frame:'#f1efea', tile:.6, gloss:.85, marble:.25, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#cdbfa7',
  ground:[
    [-12,-0.09,-16,W+12,24,'#c9c6bd',3],
    [-12,-0.07,-13,W+12,-6.8,'#3c3d40',3],
    [-12,-0.05,-6.8,W+12,-5.8,'#cbc6bc',3],
    [-.1,-0.03,-5.8,W+.1,0,'#8a8f63',2],
    [.3,-0.025,-5.6,2.7,-.2,'#d2cdc3',3],[3.3,-0.025,-5.6,5.7,-.2,'#d2cdc3',3],
    [0,-0.02,D,W,D+3.4,'#5f8a3e',2],[0,-0.015,D,4.5,D+.9,'#c8c3b9',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: ventana de la sala y puerta negra */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:1.0,to:3.2,sill:.85,head:2.15,kind:'window',blind:.45,blindColor:'#eeeae2'},
      {from:4.8,to:5.7,head:2.15,kind:'door',hinge:'to',ang:1.25,color:'#1c1c1d',mat:16,marco:DARK}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: ventana de la cocina y cancel al jardín */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.8,to:2.0,sill:1.1,head:2.05,kind:'window',blind:.35,blindColor:'#eeeae2'},
      {from:3.3,to:4.4,head:2.25,kind:'glassdoor'}]},
    /* medio baño junto a la escalera */
    {ax:'z',c:4.6,from:6.3,to:8.0,open:[DOOR(6.45,7.15,'from',-1.2,'#2b2a29')]},
    {ax:'x',c:6.3,from:4.6,to:W},{ax:'x',c:8.0,from:4.6,to:W},
    /* jardín */
    {ax:'z',c:0,from:D,to:D+3.4,h:2.4,color:'#a9a69f',mat:12},{ax:'z',c:W,from:D,to:D+3.4,h:2.4,color:'#a9a69f',mat:12},
    {ax:'x',c:D+3.4,from:0,to:W,h:2.4,color:'#a9a69f',mat:12}
  ],
  boxes:up.concat(cel,[
    /* alacena alta sobre el lado de la estufa */
    [.05,1.55,6.6,.4,2.3,8.75,MAD,{mat:6}],
    /* consola con espejo en la sala */
    [4.45,1.2,.5,4.5,2.1,1.5,'#c9d2d6',{mat:16}]
  ]),
  items:[
    ['camioneta',1.5,-3.0,180,{color:'#e8e8e6'}],
    /* escalera */
    ['escalera',5.48,2.6,0,{w:1.0,n:14,huella:.25,alto:2.6,color:'#e6ddcf',mat:1,barandal:-1}],
    /* sala en L */
    ['sofa',.55,1.75,90,{s:1,w:2.2,color:'#8d8178',color2:'#988c82'}],['sofa',1.85,3.05,180,{s:1,w:1.6,color:'#8d8178',color2:'#988c82'}],
    ['tapete',1.9,1.7,0,{s:1,w:2.0,d:1.8,color:'#bdb8ae',color2:'#a7a196'}],['mesaCentro',1.95,1.7,0,{s:1,w:.9,d:.6,color:'#9a6a3e'}],
    ['planta',.4,.35,0,{s:1,h:1.3}],
    /* comedor de 6 */
    ['mesa',2.4,4.6,0,{s:1,w:1.8,d:.9,color:'#6d6a66'}],
    ['silla',1.8,3.9,0,{s:1,color:'#dcd9d2'}],['silla',2.4,3.9,0,{s:1,color:'#dcd9d2'}],['silla',3.0,3.9,0,{s:1,color:'#dcd9d2'}],
    ['silla',1.8,5.3,180,{s:1,color:'#dcd9d2'}],['silla',2.4,5.3,180,{s:1,color:'#dcd9d2'}],['silla',3.0,5.3,180,{s:1,color:'#dcd9d2'}],
    /* cocina en L con cubierta negra */
    ['barra',1.55,D-.05,180,{len:2.9,tarja:0,color:MAD,mat:6,cubierta:NEGRO}],
    ['barra',.05,7.7,90,{len:2.2,estufa:0,campana:1,color:MAD,mat:6,cubierta:NEGRO}],
    ['refri',.1,6.1,90,{s:1}],
    /* medio baño */
    ['wc',W-.1,7.2,-90],['lavabo',5.3,6.35,0],
    /* jardín y área de lavado */
    ['lavadero',W-.1,D+1.0,-90],['planta',.4,D+3.0,0,{h:1.1}],['planta',1.4,D+3.0,0,{h:.9}],['planta',W-.4,D+3.0,0,{h:1.2}],
    ['plafon',1.9,1.7,0],['plafon',2.4,4.6,0],['plafon',2.0,7.6,0],['plafon',5.3,7.15,0],['plafon',5.3,1.2,0]
  ]
};
var alta={
  sky:'#cde0f3', center:[3.0,0,4.7], frame:'#f1efea', tile:.6, gloss:.85, marble:.25, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#cdbfa7',
  ground:[[-12,-0.09,-16,W+12,24,'#d6d4cf',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.0,to:2.8,sill:.7,head:2.15,kind:'window',blind:.35,blindColor:'#eeeae2'},{from:4.2,to:5.6,sill:.95,head:2.0,kind:'window',blind:.35,blindColor:'#eeeae2'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:3.6,to:5.0,sill:.95,head:2.1,kind:'window',blind:.35,blindColor:'#eeeae2'}]},
    /* recámara 3 al frente */
    {ax:'x',c:2.6,from:3.8,to:W,open:[DOOR(3.95,4.7,'to',1.2)]},
    /* recámara principal con vestidor, y baño */
    {ax:'z',c:3.8,from:0,to:7.0,open:[DOOR(3.5,4.25,'from',-1.2),DOOR(4.6,5.3,'to',-1.2)]},
    {ax:'x',c:4.4,from:0,to:3.8,open:[{from:.2,to:1.6,head:2.15,kind:'gap'}]},
    {ax:'z',c:1.8,from:4.4,to:7.0},
    /* recámara 2 al fondo */
    {ax:'x',c:7.0,from:0,to:W,open:[DOOR(4.0,4.75,'from',1.2)]}
  ],
  boxes:[[-6.2,0,-.15,-.1,2.8,D,'#b5b19c',{mat:11}],[W+.1,0,-.15,W+6.2,2.8,D,'#b9573c',{mat:11}],
    /* papel tapiz en las cabeceras */
    [0,0,.3,.03,2.6,4.1,TAPIZ,{mat:14}],[.3,0,D-.03,4.1,2.6,D,TAPIZ,{mat:14}],
    /* azulejo beige del baño */
    [1.85,0,6.9,3.75,2.2,6.95,AZUL,{mat:17}],[1.85,0,4.45,1.9,2.2,6.9,AZUL,{mat:17}]],
  items:[
    ['hueco',5.48,2.6,0,{w:1.0,l:3.5,lados:[-1],color:'#e6ddcf'}],
    /* recámara principal */
    ['cama',1.05,2.2,90,{s:1,w:1.6,manta:'#8da08f'}],['buro',.3,1.05,90,{s:1}],['buro',.3,3.35,90,{s:1}],
    ['closetM',.1,5.7,90,{w:2.2,color:'#cfc8bd'}],
    /* baño */
    ['regadera',1.9,5.9,0,{w:1.0,d:1.0}],['wc',3.7,6.4,-90],['tocadorF',2.6,4.5,0,{w:1.0,color:'#efece6',cubierta:'#d6cbb8'}],
    /* recámara 3 con escritorio */
    ['cama',5.4,1.05,0,{s:1,w:1.0,manta:'#2f7c86'}],['mesa',4.35,.4,0,{s:1,w:.8,d:.5,color:'#26272a'}],['silla',4.35,.9,180,{s:1,color:'#2f7c86',patas:'#c9a56b'}],
    /* recámara 2 */
    ['cama',2.2,D-1.05,180,{s:1,w:1.4,manta:'#d78f99'}],['buro',1.15,D-.3,180,{s:1}],['buro',3.25,D-.3,180,{s:1}],
    ['closetM',W-.1,8.3,-90,{w:1.6,color:'#cfc8bd'}],
    ['plafon',1.9,2.2,0],['plafon',4.9,1.3,0],['plafon',2.8,5.5,0],['plafon',.9,5.7,0],['plafon',2.6,8.2,0],['plafon',4.4,4.8,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala-comedor, cocina independiente, medio baño y jardín; 2 estacionamientos al frente.',lvl:0,t:[3.0,.2,4.7],yaw:-.6,pitch:.9,dist:17,fov:.62,f:[],v:{dist:21}},
  {n:'Fachada',d:'Casa nueva en fraccionamiento con acceso controlado, vigilancia 24/7 y áreas verdes.',lvl:0,t:[3.0,2.6,0],yaw:-.25,pitch:.08,dist:12,fov:.75,f:[6],v:{dist:15}},
  V('Sala','Sala con ventana a la calle y escalera con celosía de madera.',0,4.3,3.4,.8,1.0,[7],{p:.18}),
  V('Comedor','Comedor para 6 entre la sala y la cocina.',0,4.2,1.2,1.4,6.2,[1],{p:.2}),
  V('Cocina','Cocina en L con cubierta negra y salida al jardín.',0,3.6,6.0,.8,8.8,[9],{p:.25}),
  {n:'Jardín',d:'Jardín con pasto y área de lavado.',lvl:0,t:[3.0,.5,D+1.7],yaw:.15,pitch:1.0,dist:7.5,fov:.8,f:[5,2]},
  {n:'Planta alta',d:'Tres recámaras y baño completo.',lvl:1,t:[3.0,.2,4.7],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:20}},
  V('Recámara principal','Recámara al frente con balcón, papel tapiz y vestidor.',1,3.3,.6,.8,3.0,[4,3]),
  V('Recámara 2','Recámara al fondo con clóset.',1,4.8,7.3,1.4,9.0,[3]),
  V('Recámara 3','Recámara al frente con espacio para escritorio.',1,4.3,2.2,5.6,.4,[8]),
  V('Baño','Baño completo con azulejo beige y regadera.',1,3.5,4.6,2.3,6.9,[10],{p:.38,fov:1.45})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',1.9,1.7],['Comedor',2.4,4.6],['Cocina',2.0,7.8],['Medio baño',5.3,7.15],['Jardín',3.0,D+1.8],['Estacionamiento',3.0,-3.0]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',1.9,2.2],['Recámara 3',4.9,1.3],['Baño',2.8,5.5],['Vestidor',.9,5.7],['Recámara 2',2.6,8.2]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
