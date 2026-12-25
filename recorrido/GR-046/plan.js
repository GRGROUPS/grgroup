/* Casa en Valle de Santiago (dos niveles en condominio, terreno de 60 m², 2 recámaras, 1 baño completo y medio baño,
   sala-comedor, cocina, patio de servicio techado y 1 estacionamiento privado).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada blanca con el módulo de la planta alta en rosa, puerta de madera café y ventanas con protección,
// jardín al frente con andador de concreto; adentro piso de loseta tipo madera, escalera junto al muro izquierdo,
// cocina al fondo; patio techado con lámina translúcida, muros de block, un muro turquesa, piso de loseta de piedra
// y cancel corredizo de madera; arriba piso laminado, recámara con un muro azul y recámara con muros rosas
var T='#b98157', LAM='#b7743f', EXT='#f1efea', ROSA='#e7a2ae', DARK='#2a2321', MURO='#efede7', BLOCK='#a4a19a', TURQ='#86d2cf';
var W=4.4, D=8.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#d9c9b3',mat:6,marco:'#b89a7a'};}
/* protección de herrería sobre una ventana de la fachada */
function reja(b,x0,x1,y0,y1,z,mat){
  for(var x=x0+.12;x<x1-.05;x+=.12) b.push([x-.012,y0,z-.03,x+.012,y1,z,DARK,{mat:mat}]);
  b.push([x0,y0,z-.03,x1,y0+.03,z,DARK,{mat:mat}],[x0,y1-.03,z-.03,x1,y1,z,DARK,{mat:mat}],[x0,(y0+y1)/2,z-.03,x1,(y0+y1)/2+.025,z,DARK,{mat:mat}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.3,D+.1,EXT,{mat:34}],
  /* módulo rosa de la planta alta y pretil */
  [.6,2.55,-.2,3.4,5.45,-.1,ROSA,{mat:34}],[-.1,5.3,-.14,W+.1,5.45,D+.1,EXT,{mat:34}],
  /* ventanitas cuadradas turquesa junto al módulo */
  [3.65,4.55,-.14,3.85,4.8,-.1,'#7fcfc4',{mat:34}],[3.95,4.55,-.14,4.15,4.8,-.1,'#7fcfc4',{mat:34}],
  /* casas vecinas del condominio, en blanco, gris y turquesa */
  [-4.5,0,-.15,-.1,5.4,D,'#e8e8e4',{mat:11}],[W+.1,0,-.15,W+4.5,5.4,D,'#cfd3d4',{mat:11}],
  [-3.4,3.2,-.2,-1.2,5.45,-.15,'#9fb3bf',{mat:31}],[-2.8,3.5,-.24,-1.8,4.6,-.2,'#3c4248',{mat:31}],[-3.0,.9,-.2,-1.9,2.0,-.15,'#3c4248',{mat:31}],[-1.4,0,-.2,-.6,2.1,-.15,'#6e2e22',{mat:31}],
  [W+.9,3.2,-.2,W+3.2,5.45,-.15,'#5fc6d4',{mat:31}],[W+1.6,3.5,-.24,W+2.6,4.6,-.2,'#3c4248',{mat:31}],[W+2.5,.9,-.2,W+3.6,2.0,-.15,'#3c4248',{mat:31}],[W+.9,0,-.2,W+1.7,2.1,-.15,'#6e2e22',{mat:31}]
];
/* ventana de aluminio blanco detrás de la protección del módulo rosa */
up.push([1.3,3.35,-.215,2.7,4.55,-.2,'#20262b',{mat:31}]);
reja(up,1.3,2.7,3.35,4.55,-.2,31);
var fr=[]; reja(fr,2.5,3.7,.95,2.05,-.2,0);
var baja={
  sky:'#9fc4ec', center:[2.2,0,4.0], frame:'#f4f2ee', tile:.5, gloss:.6, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#a8724a',
  ground:[
    [-12,-0.09,-14,W+12,20,'#cfcbc2',3],
    [-12,-0.07,-11,W+12,-5.2,'#3c3d40',3],
    [-12,-0.05,-5.2,W+12,-4.2,'#c9c4ba',3],
    /* jardín al frente con andador y lugar de estacionamiento */
    [-.1,-0.03,-4.2,W+.1,0,'#79964a',2],[1.0,-0.025,-4.2,1.9,0,'#c8c3b9',3],[2.2,-0.025,-4.2,W-.1,-2.6,'#cbc6bc',3],
    /* patio techado con loseta de piedra */
    [0,-0.02,D,W,D+2.6,'#97a093',1]
  ],
  floors:[[0,0,W,D,T,13]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta de madera y ventana con protección */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:1.0,to:1.9,head:2.15,kind:'door',hinge:'from',ang:-1.2,color:'#6e2e22',mat:6,marco:'#5a2a20'},
      {from:2.5,to:3.7,sill:.95,head:2.05,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: cancel corredizo de madera al patio y ventana de la cocina */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.3,to:1.9,head:2.25,kind:'glassdoor'},
      {from:2.6,to:3.7,sill:1.15,head:2.05,kind:'window'}]},
    /* medio baño junto a la escalera */
    {ax:'z',c:1.25,from:4.6,to:6.0,open:[DOOR(4.75,5.45,'from',1.2)]},
    {ax:'x',c:4.6,from:0,to:1.25},{ax:'x',c:6.0,from:0,to:1.25},
    /* patio: bardas de block, una pintada de turquesa */
    {ax:'z',c:0,from:D,to:D+2.6,h:2.5,color:BLOCK,mat:12},{ax:'z',c:W,from:D,to:D+2.6,h:2.5,color:TURQ,mat:14},
    {ax:'x',c:D+2.6,from:0,to:W,h:2.5,color:BLOCK,mat:12}
  ],
  boxes:up.concat(fr,[
    /* repisas de madera de la cocina */
    [1.5,1.5,D-.32,2.4,1.55,D-.05,'#a8865f',{mat:6}],[1.5,1.85,D-.32,2.4,1.9,D-.05,'#a8865f',{mat:6}],
    /* techo de lámina translúcida del patio con su estructura */
    [0,2.5,D,W,2.53,D+2.6,'#e9eef0',{mat:25}],
    [0,2.45,D+.85,W,2.5,D+.9,'#3c3f42',{mat:31}],[0,2.45,D+1.7,W,2.5,D+1.75,'#3c3f42',{mat:31}],
    /* tanque de gas */
    [W-.55,0,D+2.15,W-.2,1.25,D+2.5,'#3a8dc0',{mat:16}]
  ]),
  items:[
    ['camioneta',3.3,-2.55,180,{color:'#8c2f2a',modelo:'suv',s:.95}],['arbol',-.2,-3.6,0,{h:3.0,r:1.2,seed:5}],['planta',W+.2,-.5,0,{h:1.4}],
    /* escalera junto al muro izquierdo */
    ['escalera',.47,1.0,0,{w:.9,n:14,huella:.25,alto:2.6,color:'#b98157',mat:13,barandal:1}],
    /* sala */
    ['sofa',W-.5,1.8,-90,{s:1,w:1.9,color:'#6d6a68',color2:'#7a7775'}],['mesaCentro',2.9,1.8,90,{s:1,w:.9,d:.5,color:'#7b5638'}],
    ['planta',W-.22,.38,0,{s:1,h:1.1}],
    /* comedor redondo para 4 */
    ['mesa',2.8,4.6,0,{s:1,w:.95,d:.95,color:'#c99b62'}],
    ['silla',2.8,3.95,0,{s:1,color:'#f2f1ed'}],['silla',2.8,5.25,180,{s:1,color:'#f2f1ed'}],['silla',2.15,4.6,90,{s:1,color:'#f2f1ed'}],['silla',3.45,4.6,-90,{s:1,color:'#f2f1ed'}],
    /* cocina */
    ['barra',W-.05,6.9,-90,{len:2.0,tarja:.2,estufa:-.4,color:'#e9e5dc',cubierta:'#8a7f73'}],
    ['refri',2.3,7.85,-180,{s:1}],
    /* medio baño */
    ['wc',.1,5.3,90],['lavabo',.65,5.88,180],
    /* patio de servicio */
    ['lavadora',.1,D+1.2,90,{s:1}],['boiler',W-.12,D+.6,-90],['lavadero',.1,D+2.2,90],
    ['plafon',2.6,1.8,0],['plafon',2.8,4.6,0],['plafon',2.6,7.0,0],['plafon',.6,5.3,0],['plafon',2.2,D+1.3,0]
  ]
};
var alta={
  sky:'#9fc4ec', center:[2.2,0,4.0], frame:'#f4f2ee', tile:.5, gloss:.45, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#8f5a33',
  ground:[[-12,-0.09,-14,W+12,20,'#d6d4cf',0]],
  floors:[[0,0,W,3.4,LAM,13],[0,3.4,2.05,5.4,LAM,13],[0,5.4,W,D,LAM,13],[2.05,3.4,W,5.4,'#d8d3c8',1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.3,to:2.7,sill:.95,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,cin:'#d96a86',open:[{from:2.2,to:3.6,sill:.95,head:2.1,kind:'window'}]},
    /* recámara principal al frente; el hueco de la escalera queda a su lado */
    {ax:'z',c:.95,from:1.0,to:3.4},{ax:'x',c:1.0,from:0,to:.95},
    {ax:'x',c:3.4,from:.95,to:W,open:[DOOR(1.1,1.85,'from',-1.2)]},
    /* baño completo */
    {ax:'z',c:2.05,from:3.4,to:5.4,open:[DOOR(4.5,5.2,'to',1.2)]},
    /* recámara 2 al fondo */
    {ax:'x',c:5.4,from:0,to:W,open:[DOOR(1.0,1.75,'to',-1.2)]}
  ],
  boxes:[[-4.5,0,-.15,-.1,2.8,D,'#e8e8e4',{mat:11}],[W+.1,0,-.15,W+4.5,2.8,D,'#cfd3d4',{mat:11}],
    /* muro azul en la recámara principal */
    [W-.03,0,.1,W,2.6,3.3,'#a9cfd8',{mat:14}],
    /* muros rosas de la recámara 2 */
    [.1,0,5.5,.13,2.6,D-.1,'#d96a86',{mat:14}],[W-.13,0,5.5,W-.1,2.6,D-.1,'#d96a86',{mat:14}],
    /* gabinete alto de madera en la recámara 2 */
    [.06,1.7,5.55,.45,2.3,6.5,'#8a4e2c',{mat:6}],
    /* azulejo del baño */
    [2.1,0,5.32,W-.05,2.0,5.35,'#dcd8cf',{mat:17}],[W-.05,0,3.5,W-.02,2.0,5.35,'#dcd8cf',{mat:17}]],
  items:[
    ['hueco',.47,1.0,0,{w:.9,l:3.5,lados:[1],color:'#b98157'}],
    /* recámara principal */
    ['cama',2.65,1.05,0,{s:1,w:1.4,manta:'#b3242e'}],['buro',1.6,.3,0,{s:1}],['buro',3.7,.3,0,{s:1}],
    ['tv',1.0,2.0,90,{s:1,w:1.0,color:'#4b3428'}],
    /* baño */
    ['regadera',W-.05,5.35,180,{w:.95,d:1.0}],['wc',2.15,3.95,90],['lavabo',3.5,3.5,0],
    /* recámara 2 */
    ['cama',2.9,D-1.05,180,{s:1,w:1.0,manta:'#e8a6b8'}],['cama',1.0,6.6,90,{s:1,w:1.0,manta:'#5b4a6e'}],
    ['closetM',W-.1,6.0,-90,{w:.9,color:'#c9b8a3'}],
    ['plafon',2.6,1.7,0],['plafon',3.2,4.4,0],['plafon',2.2,6.7,0],['plafon',1.3,4.4,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala-comedor, cocina, medio baño y patio de servicio techado; jardín y 1 estacionamiento al frente.',lvl:0,t:[2.2,.2,4.0],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  {n:'Fachada',d:'Casa de 2 niveles en condominio, con jardín al frente.',lvl:0,t:[2.2,2.4,0],yaw:-.25,pitch:.08,dist:11,fov:.75,f:[1,2],v:{dist:14}},
  V('Sala','Sala al frente, junto a la escalera.',0,1.9,4.2,2.8,1.0,[5],{p:.18}),
  V('Comedor y cocina','Comedor entre la sala y la cocina, con salida al patio.',0,2.2,1.2,2.7,6.6,[5],{p:.2}),
  V('Medio baño','Medio baño junto a la escalera.',0,2.5,5.15,.3,5.3,[],{p:.3,fov:1.3}),
  {n:'Patio de servicio',d:'Patio techado con lámina translúcida, piso de loseta, lavadora y boiler.',lvl:0,t:[2.2,.5,D+1.3],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[3,6]},
  {n:'Planta alta',d:'Dos recámaras y baño completo, con piso laminado.',lvl:1,t:[2.2,.2,4.0],yaw:-.6,pitch:.9,dist:14,fov:.62,f:[],v:{dist:18}},
  V('Recámara principal','Recámara al frente con ventana a la calle.',1,1.6,3.1,3.4,.6,[4]),
  V('Baño','Baño completo con regadera.',1,2.3,5.2,3.9,3.6,[],{p:.32,fov:1.45}),
  V('Recámara 2','Recámara al fondo con ventana al patio.',1,3.7,5.7,1.0,7.7,[7])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',2.8,1.8],['Comedor',2.8,4.6],['Cocina',3.4,7.0],['Medio baño',.6,5.3],['Patio',2.2,D+1.3],['Jardín',2.2,-2.0]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',2.6,1.7],['Baño',3.2,4.4],['Recámara 2',2.2,6.7]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
