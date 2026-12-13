/* Casa en Santa Ana (dos plantas, 4 recámaras con una en planta baja, estudio, 2 baños, cochera techada y terraza).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada rosa salmón con alero de teja, ventana con protección abajo y portón de madera oscura en la cochera,
// ventanas blancas cuadriculadas arriba; adentro loseta beige, muros cálidos, barandal de herrería en la escalera,
// clóset de madera oscura, baño con loseta beige y cancel, terraza con piso de piedra café y patio trasero con escalera
var T='#d8c3a2', EXT='#e4b8a2', TEJA='#b4563b', DARK='#2c2522', MAD='#4e3324', CREMA='#f1e6d2', MOST='#e2b66a', PUERTA='#7a5236';
var W=6.6, D=12.6, DA=10;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#f3f0ea',mat:0,marco:'#e9e2d4'};}
/* ventana blanca cuadriculada de la planta alta vista desde la calle */
function vent(b,x0,x1,y0,y1){
  b.push([x0,y0,-.13,x1,y1,-.1,'#3d4752',{mat:30}],[x0-.06,y0-.06,-.16,x1+.06,y0,-.08,'#f2efe8',{mat:34}]);
  for(var i=0;i<=3;i++){var x=x0+(x1-x0)*i/3;b.push([x-.025,y0,-.15,x+.025,y1,-.1,'#f4f2ee',{mat:34}]);}
  b.push([x0,(y0+y1)/2-.025,-.15,x1,(y0+y1)/2+.025,-.1,'#f4f2ee',{mat:34}],[x0,y1-.025,-.15,x1,y1+.025,-.1,'#f4f2ee',{mat:34}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.4,DA+.1,EXT,{mat:34}],
  [-.1,2.6,DA,W+.1,3.6,D+.1,EXT,{mat:34}],
  /* alero de teja sobre la planta baja y remate arriba */
  [-.1,2.6,-.55,W+.1,2.72,-.1,TEJA,{mat:25}],[-.1,2.72,-.45,W+.1,2.82,-.1,'#a84d34',{mat:25}],
  [-.2,5.4,-.45,W+.2,5.55,DA+.2,'#d9ad97',{mat:34}],[-.2,5.55,-.45,W+.2,5.68,.1,TEJA,{mat:25}],
  /* portón de la cochera, de madera oscura */
  [3.45,0,-.14,6.35,2.4,-.06,'#3a2a20',{mat:26}],[3.45,1.18,-.16,6.35,1.22,-.12,'#2a1e17',{mat:26}],[4.9,0,-.16,4.94,2.4,-.12,'#2a1e17',{mat:26}],
  /* poste de luz y casas vecinas */
  [-1.0,0,-2.4,-.82,8.5,-2.22,'#9c9a95',{mat:3}],
  [-7.2,0,-.2,-.1,5.0,D,'#e8c35a',{mat:11}],[W+.1,0,-.2,W+7.2,3.2,D,'#ece7df',{mat:11}]
];
vent(up,.5,2.1,3.5,4.8); vent(up,3.4,4.6,3.5,4.8); vent(up,5.0,6.2,3.5,4.8);
var baja={
  sky:'#d4e3f3', center:[3.3,0,6.3], frame:DARK, tile:.45, gloss:.75, marble:.2, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#b99f7c',
  ground:[
    [-12,-0.09,-16,W+12,22,'#cfcbc3',3],
    [-12,-0.07,-11,W+12,-2.8,'#3f4043',3],
    [-12,-0.05,-2.8,W+12,0,'#cdc8bf',3],
    [3.3,-0.02,0,W,5.0,'#b9b4ab',3],
    [0,-0.02,D,W,D+2.5,'#9d6a52',3]
  ],
  floors:[[0,0,3.3,D,T,1],[3.3,5.0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: ventana con protección; la cochera abre con portón */
    {ax:'x',c:0,from:0,to:3.3,t:.2,h:2.6,out:-1,open:[{from:.7,to:2.5,sill:.9,head:2.1,kind:'window',grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6,open:[{from:9.0,to:9.8,sill:1.4,head:2.0,kind:'window',mid:false}]},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:2.2,to:3.05,head:2.15,kind:'door',hinge:'from',ang:-1.0,color:PUERTA,mat:6,marco:'#e9e2d4'},
      {from:4.4,to:5.6,sill:1.1,head:2.1,kind:'window'}]},
    /* recámara de planta baja y entrada desde la cochera */
    {ax:'x',c:4.0,from:0,to:3.3,open:[DOOR(2.4,3.15,'to',1.2,PUERTA)]},
    {ax:'z',c:3.3,from:0,to:5.0,open:[{from:4.1,to:4.95,head:2.15,kind:'door',hinge:'to',ang:1.0,color:PUERTA,mat:6,marco:DARK}]},
    {ax:'x',c:5.0,from:3.3,to:W,t:.15},
    /* baño de planta baja */
    {ax:'x',c:8.6,from:0,to:1.8},
    {ax:'z',c:1.8,from:8.6,to:10.6,open:[DOOR(8.75,9.45,'from',1.2,PUERTA)]},
    {ax:'x',c:10.6,from:0,to:1.8},
    /* patio trasero */
    {ax:'z',c:0,from:D,to:D+2.5,h:2.8,color:'#e9d3c3'},{ax:'z',c:W,from:D,to:D+2.5,h:2.8,color:'#e9d3c3'},{ax:'x',c:D+2.5,from:0,to:W,h:2.8,color:'#e2c9b8'}
  ],
  boxes:up.concat([
    /* jacuzzi del patio */
    [.4,0,D+.3,2.4,.55,D+2.2,'#f3f1ec',{mat:0}],[.55,.38,D+.45,2.25,.5,D+2.05,'#6fb3c6',{mat:0,a:.75}],
    /* repisa de la cocina hacia el comedor */
    [3.75,0,9.4,3.85,1.0,11.2,'#d9cdb8',{mat:0}]
  ]),
  items:[
    ['camioneta',4.95,2.4,180,{color:'#7b828a'}],
    /* recámara de planta baja con clóset de madera oscura */
    ['cama',1.65,1.05,0,{s:1,w:1.4,manta:'#c7ad8c'}],['buro',.55,.3,0,{s:1}],['closetM',.1,2.85,90,{w:1.8,color:MAD}],
    /* escalera con barandal de herrería */
    ['escalera',.5,4.05,0,{w:.95,n:13,huella:.265,alto:2.6,color:'#d9c6a6',mat:1,barandal:1}],
    /* sala */
    ['sofa',4.7,7.9,180,{s:1,w:2.3,color:'#8c7b6a',color2:'#9a8977'}],['tapete',4.7,6.6,0,{s:1,w:2.4,d:1.7,color:'#d9cbb4',color2:'#c9b89e'}],
    ['mesaCentro',4.7,6.6,0,{s:1,w:.9,d:.55,color:'#4a3426'}],['tv',4.7,5.1,0,{s:1,w:1.5,color:'#6a4a33'}],['planta',1.35,5.3,0,{s:1,h:1.3}],
    /* comedor */
    ['mesa',2.75,11.0,90,{s:1,w:1.4,d:.85,color:'#8a6446'}],['silla',2.2,10.6,90,{s:1,color:'#6b5444'}],['silla',2.2,11.4,90,{s:1,color:'#6b5444'}],
    ['silla',3.3,10.6,-90,{s:1,color:'#6b5444'}],['silla',3.3,11.4,-90,{s:1,color:'#6b5444'}],
    /* cocina en L */
    ['barra',W-.1,10.6,-90,{len:2.0,estufa:.3,campana:1,color:'#8a6446',mat:6,cubierta:'#c9b9a0',altos:[[.2,1.4]],colorAltos:'#8a6446'}],
    ['barra',4.9,D-.1,180,{len:2.0,tarja:-.2,copete:true,color:'#8a6446',mat:6,cubierta:'#c9b9a0'}],['refri',W-.1,9.05,-90,{s:1}],
    /* baño de planta baja */
    ['regadera',.1,9.6,0,{w:.95,d:.95}],['wc',1.72,10.15,-90],['lavabo',1.0,8.68,0],
    /* patio trasero: lavadero y escalera a la azotea */
    ['lavadero',W-.6,D+2.25,180],['escalera',5.1,D+.15,0,{w:.8,n:7,huella:.26,alto:1.3,color:'#8a4d36',mat:1}],['planta',.4,D+.2,0,{h:.9}],
    ['plafon',1.65,2.0,0],['plafon',1.7,4.5,0],['plafon',4.7,6.6,0],['plafon',2.75,11.0,0],['plafon',5.2,10.5,0],['plafon',.9,9.6,0]
  ]
};
var alta={
  sky:'#d4e3f3', center:[3.3,0,6.3], frame:DARK, tile:.45, gloss:.7, marble:.2, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#b99f7c',
  ground:[[-12,-0.09,-16,W+12,22,'#d6d4cf',0]],
  floors:[[0,0,W,DA,T,1],[0,DA,W,D,'#9a6449',12]],
  ceilings:[[0,0,W,DA]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[
      {from:.5,to:2.1,sill:.9,head:2.2,kind:'window'},{from:3.4,to:4.6,sill:.9,head:2.2,kind:'window'},{from:5.0,to:6.2,sill:.9,head:2.2,kind:'window'}]},
    {ax:'z',c:0,from:0,to:DA,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:DA,t:.2,h:2.6,open:[{from:6.0,to:7.2,sill:1.0,head:2.1,kind:'window'}]},
    {ax:'x',c:DA,from:0,to:W,t:.2,h:2.6,open:[
      {from:.6,to:2.0,sill:1.0,head:2.1,kind:'window'},
      {from:3.5,to:5.6,head:2.2,kind:'glassdoor'}]},
    /* barda de la terraza */
    {ax:'z',c:0,from:DA,to:D,t:.2,h:1.0,color:EXT},{ax:'z',c:W,from:DA,to:D,t:.2,h:1.0,color:EXT},{ax:'x',c:D,from:0,to:W,t:.2,h:1.0,color:EXT},
    /* estudio al frente */
    {ax:'x',c:2.8,from:0,to:2.0,open:[DOOR(1.15,1.9,'to',1.2)]},
    {ax:'z',c:2.0,from:0,to:7.35,open:[DOOR(2.9,3.6,'from',1.2),DOOR(3.85,4.55,'from',1.2),DOOR(5.85,6.55,'from',1.2)]},
    /* recámara 2, baño y recámara 3 */
    {ax:'x',c:3.6,from:2.0,to:W},{ax:'x',c:5.4,from:2.0,to:W},{ax:'x',c:7.8,from:2.0,to:W},
    /* recámara principal al fondo */
    {ax:'x',c:7.8,from:0,to:1.0}
  ],
  boxes:[[-7.2,0,-.2,-.1,2.4,D,'#e8c35a',{mat:11}],[W+.1,0,-.2,W+7.2,.6,D,'#ece7df',{mat:11}]],
  items:[
    ['hueco',.5,4.05,0,{w:.95,l:3.45,lados:[1],color:'#d9c6a6'}],
    /* estudio */
    ['mesa',1.0,.55,0,{s:1,w:1.2,d:.6,color:'#6a4a33'}],['silla',1.0,1.15,180,{s:1,color:'#2e2e30'}],
    /* recámara 2 */
    ['cama',4.3,2.55,180,{s:1,w:1.4,manta:'#b7a48c'}],['buro',3.3,3.3,180,{s:1}],['closetM',W-.1,1.6,-90,{w:1.6,color:MAD}],
    /* baño */
    ['regadera',W-.1,3.7,-90,{w:1.6,d:1.0}],['wc',4.4,5.32,180],['lavabo',3.4,5.32,180],
    /* recámara 3 */
    ['cama',W-1.05,6.7,-90,{s:1,w:1.2,manta:'#d6c09d'}],['buro',W-.3,7.5,-90,{s:1}],
    /* recámara principal */
    ['cama',4.3,8.85,0,{s:1,w:1.6,manta:'#a9b2ba'}],['buro',3.1,8.1,0,{s:1}],['buro',5.5,8.1,0,{s:1}],['closetM',.1,8.9,90,{w:1.6,color:MAD}],
    /* terraza */
    ['planta',.4,DA+.5,0,{h:1.1}],['planta',W-.4,D-.4,0,{h:.9}],['silla',2.4,11.6,30,{color:'#e5ddd0'}],['silla',3.4,11.7,-20,{color:'#e5ddd0'}],
    ['plafon',1.0,1.4,0],['plafon',4.3,1.8,0],['plafon',4.3,4.5,0],['plafon',4.3,6.6,0],['plafon',3.3,8.9,0],['plafon',1.5,5.0,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Recámara, sala, comedor, cocina, baño completo, cochera techada y patio trasero.',lvl:0,t:[3.3,.2,6.3],yaw:-.6,pitch:.9,dist:19,fov:.62,f:[],v:{dist:24}},
  {n:'Fachada',d:'Casa de dos plantas en calle abierta, con alero de teja y cochera techada para 1 auto.',lvl:0,t:[3.3,2.6,0],yaw:-.3,pitch:.09,dist:12.5,fov:.75,f:[1],v:{dist:16.5}},
  V('Recámara planta baja','Recámara en planta baja con clóset de madera.',0,2.9,3.6,.8,.6,[14],{p:.2}),
  V('Sala y comedor','Sala, comedor y cocina abiertos hacia el patio.',0,1.6,5.4,5.2,11.8,[],{p:.22}),
  V('Escalera','Escalera con barandal de herrería hacia la planta alta.',0,2.4,4.5,.5,7.6,[13,12],{p:.05}),
  {n:'Patio trasero',d:'Patio de servicio con lavadero, área de jacuzzi y escalera a la azotea.',lvl:0,t:[3.3,.5,D+1.5],yaw:.15,pitch:1.0,dist:8,fov:.8,f:[11]},
  V('Baño planta baja','Baño completo en planta baja.',0,1.6,8.8,0.6,10.5,[15],{p:.42,fov:1.5}),
  {n:'Planta alta',d:'Recámara principal con salida a la terraza, dos recámaras, estudio y baño completo.',lvl:1,t:[3.3,.2,6.3],yaw:-.6,pitch:.9,dist:18,fov:.62,f:[10],v:{dist:23}},
  V('Pasillo','Pasillo de la planta alta junto al cubo de la escalera.',1,1.5,7.5,1.5,3.0,[9],{p:.12}),
  V('Recámara principal','Recámara principal con clóset y salida a la terraza.',1,1.3,8.3,4.6,9.9,[7,8]),
  V('Terraza','Terraza con piso de piedra y vista abierta.',1,1.2,10.6,5.5,12.2,[4,6],{p:.2}),
  V('Recámara 2','Recámara al frente con dos ventanas y clóset.',1,2.6,3.2,5.4,.4,[2,5]),
  V('Recámara 3','Recámara con ventana lateral.',1,2.3,7.55,6.0,5.8,[16],{p:.25,fov:1.35}),
  V('Baño','Baño completo con loseta y cancel de vidrio.',1,2.5,4.2,6.3,4.3,[3],{p:.28}),
  V('Estudio','Pequeño estudio al frente de la planta alta.',1,1.6,2.5,.8,.4,[],{p:.25})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Recámara',1.65,2.0],['Cochera',4.95,2.4],['Sala',4.7,6.8],['Comedor',2.75,11.0],['Cocina',5.3,11.3],['Baño',.9,9.6],['Patio',3.3,D+1.3]]},
  {n:'Planta alta',plan:alta,rooms:[['Estudio',1.0,1.4],['Recámara 2',4.3,1.8],['Baño',4.3,4.5],['Recámara 3',4.3,6.6],['Recámara principal',3.3,8.9],['Terraza',3.3,11.3]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
