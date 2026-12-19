/* Casa en La Pradera, dentro de privada (dos niveles, 4 recámaras y 3 baños completos, sala-comedor, cocina integral,
   patio de servicio con escalera a la azotea y lugar de estacionamiento).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada clara con protecciones de herrería blanca, privada con reja de acceso; adentro loseta blanca,
// muro acento amarillo con puerta de madera oscura, cocina integral con barra desayunadora y alacenas oscuras,
// escalera forrada de loseta blanca con nariz negra y bodega abajo; arriba pasillo con barandal-repisero blanco;
// baño con azulejo beige y cortina; patio de servicio con escalera metálica a la azotea
var T='#ecebe7', EXT='#efe4df', DARK='#2a2a2c', AMA='#efae1c', PUERTA='#4a2f26', MURO='#f3f2ee', HERR='#f4f4f2', AZUL='#e2d6c3';
var W=4.5, D=9.6;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:PUERTA,mat:6,marco:'#3c261f'};}
/* protección de herrería blanca sobre una ventana de la fachada */
function reja(b,x0,x1,y0,y1,z,mat){
  for(var x=x0+.14;x<x1-.05;x+=.14) b.push([x-.012,y0,z-.03,x+.012,y1,z,HERR,{mat:mat}]);
  for(var y=y0;y<=y1+.01;y+=(y1-y0)/3) b.push([x0,y-.015,z-.03,x1,y+.015,z,HERR,{mat:mat}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.3,D+.1,EXT,{mat:34}],[-.15,5.3,-.15,W+.15,5.42,D+.1,'#f6f2ee',{mat:34}],
  /* bloques de vidrio junto a la ventana de arriba */
  [.35,3.4,-.14,.6,3.65,-.1,'#bcd0d6',{mat:34}],[.35,3.8,-.14,.6,4.05,-.1,'#bcd0d6',{mat:34}],[.75,3.4,-.14,1.0,3.65,-.1,'#bcd0d6',{mat:34}],[.75,3.8,-.14,1.0,4.05,-.1,'#bcd0d6',{mat:34}],
  /* tinaco y casas vecinas de la privada */
  [-4.6,0,-.15,-.1,5.4,D,'#e9ddd0',{mat:11}],[W+.1,0,-.15,W+4.6,5.4,D,'#e3e0d8',{mat:11}],
  [-3.6,3.3,-.2,-1.4,4.6,-.15,'#3c4248',{mat:31}],[-3.8,.9,-.2,-2.0,2.1,-.15,'#3c4248',{mat:31}],[-1.5,0,-.2,-.6,2.1,-.15,'#4a2f26',{mat:31}],
  [W+1.2,3.3,-.2,W+3.4,4.6,-.15,'#3c4248',{mat:31}],[W+2.3,.9,-.2,W+4.1,2.1,-.15,'#3c4248',{mat:31}],[W+.8,0,-.2,W+1.7,2.1,-.15,'#4a2f26',{mat:31}]
];
reja(up,1.6,3.4,3.3,4.6,-.2,31);
up.push([1.55,3.25,-.14,3.45,4.65,-.1,'#2b3036',{mat:0}],[1.6,3.3,-.15,3.4,4.6,-.12,'#3c4248',{mat:31}]);
var fr=[]; reja(fr,1.9,3.9,.9,2.1,-.2,0);
var baja={
  sky:'#c9d6e2', center:[2.25,0,4.8], frame:'#f4f4f2', tile:.45, gloss:.9, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#dcdad4',
  ground:[
    [-12,-0.09,-14,W+12,22,'#cfcbc2',3],
    [-12,-0.07,-11,W+12,-5.6,'#4a4b4e',3],
    [-12,-0.05,-5.6,W+12,-4.6,'#c9c4ba',3],
    /* cajón de estacionamiento de piedra y pasto al frente */
    [-.1,-0.03,-4.6,W+.1,0,'#a29b8f',15],
    [0,-0.02,D,W,D+2.4,'#d8d5ce',1]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta a la izquierda y ventana con protección */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.3,to:1.2,head:2.15,kind:'door',hinge:'from',ang:-1.2,color:'#ede8e2',mat:0,marco:'#e0d9d0'},
      {from:1.9,to:3.9,sill:.9,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: ventana de la recámara, ventanita del baño y puerta al patio */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.35,to:1.0,sill:1.5,head:2.05,kind:'window',mid:false},
      {from:1.55,to:2.3,head:2.1,kind:'door',hinge:'from',ang:-1.1,color:HERR,mat:0,marco:'#d9d6cf'},
      {from:2.9,to:4.0,sill:1.0,head:2.05,kind:'window'}]},
    /* muro amarillo con la puerta de la recámara de abajo */
    {ax:'x',c:5.5,from:2.4,to:W,open:[DOOR(3.3,4.1,'to',1.2)]},
    /* cocina en nicho; atrás baño completo y pasillo a la puerta de servicio */
    {ax:'z',c:2.4,from:5.5,to:D},
    {ax:'x',c:7.6,from:0,to:1.4},
    {ax:'z',c:1.4,from:7.6,to:D,open:[DOOR(7.8,8.5,'to',-1.2)]},
    /* patio de servicio */
    {ax:'z',c:0,from:D,to:D+2.4,h:2.5,color:'#e9c9c0',mat:14},{ax:'z',c:W,from:D,to:D+2.4,h:2.5,color:'#e9c9c0',mat:14},
    {ax:'x',c:D+2.4,from:0,to:W,h:2.5,color:'#e9c9c0',mat:14}
  ],
  boxes:up.concat(fr,[
    /* muro acento amarillo y repisas flotantes */
    [2.45,0,5.42,3.3,2.6,5.44,AMA,{mat:14}],[4.1,0,5.42,W-.05,2.6,5.44,AMA,{mat:14}],[3.3,2.1,5.42,4.1,2.6,5.44,AMA,{mat:14}],
    [.03,0,5.5,.06,2.6,7.55,AMA,{mat:14}],
    [2.7,1.55,5.25,3.1,1.58,5.42,'#2b2b2b',{mat:6}],[2.7,1.85,5.25,3.1,1.88,5.42,'#2b2b2b',{mat:6}],
    /* barra desayunadora */
    [.95,0,5.5,1.7,.95,5.72,'#f3f1ec',{mat:4}],[.9,.95,5.42,1.75,1.0,5.8,'#d9cfbf',{mat:8}],
    /* alacenas oscuras */
    [.05,1.55,5.6,.4,2.3,7.5,'#3b2c27',{mat:6}],
    /* cuadros rojos del comedor */
    [W-.05,1.3,2.6,W-.03,1.9,3.0,'#c8262b',{mat:0}],[W-.05,1.3,3.15,W-.03,1.9,3.55,'#c8262b',{mat:0}],[W-.05,1.3,3.7,W-.03,1.9,4.1,'#c8262b',{mat:0}],
    /* azulejo beige del baño */
    [.05,0,D-.07,1.35,2.0,D-.05,AZUL,{mat:17}],[.05,0,7.65,.07,2.0,D-.07,AZUL,{mat:17}]
  ]),
  items:[
    ['camioneta',2.25,-2.4,180,{color:'#eceae6',modelo:'hatch'}],['planta',-.2,-.4,0,{h:1.2}],
    /* escalera forrada de loseta junto al muro izquierdo */
    ['escalera',.47,1.6,0,{w:.9,n:14,huella:.25,alto:2.6,color:'#f2f1ee',mat:1}],
    /* sala y comedor */
    ['sofa',W-.5,1.6,-90,{s:1,w:1.9,color:'#7d756c',color2:'#8a8279'}],['mesaCentro',2.6,1.6,90,{s:1,w:.9,d:.5,color:'#2f2c2a'}],
    ['mesa',2.9,3.9,0,{s:1,w:1.0,d:1.0,color:'#2e2a28'}],
    ['silla',2.9,3.25,0,{s:1,color:'#2e2a28',patas:'#2e2a28'}],['silla',2.9,4.55,180,{s:1,color:'#2e2a28',patas:'#2e2a28'}],['silla',2.25,3.9,90,{s:1,color:'#2e2a28',patas:'#2e2a28'}],['silla',3.55,3.9,-90,{s:1,color:'#2e2a28',patas:'#2e2a28'}],
    /* cocina integral */
    ['barra',.05,6.55,90,{len:1.9,estufa:.2,campana:1,tarja:-.5,color:'#3b2c27',mat:6,cubierta:'#d9cfbf'}],
    ['refri',2.32,6.05,-90,{s:1}],
    /* recámara de abajo */
    ['cama',3.45,D-1.05,180,{s:1,w:1.4,manta:'#6d7f95'}],['buro',2.6,D-.3,180,{s:1}],['closetM',W-.1,6.92,-90,{w:1.2,color:'#cdbfae'}],
    /* baño completo de abajo */
    ['regadera',.05,D-1.0,0,{w:.95,d:.95}],['wc',.15,8.35,90],['lavabo',.7,7.7,0],
    /* patio: lavadero, boiler y escalera metálica a la azotea */
    ['lavadero',W-.1,D+1.2,-90],['boiler',W-.12,D+.4,-90],
    ['escalera',.45,D+.1,0,{w:.7,n:12,huella:.19,alto:2.6,color:'#e7e7e4',mat:16}],
    ['tinaco',3.5,D-.8,0,{y0:5.42,r:.5,h:.8,color:'#2d2d2f'}],
    ['plafon',2.6,1.6,0],['plafon',2.9,3.9,0],['plafon',1.2,6.6,0],['plafon',3.45,7.5,0],['plafon',.7,8.6,0]
  ]
};
var alta={
  sky:'#c9d6e2', center:[2.25,0,4.8], frame:'#f4f4f2', tile:.45, gloss:.8, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#dcdad4',
  ground:[[-12,-0.09,-14,W+12,22,'#d6d4cf',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.6,to:3.4,sill:.95,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.4,to:1.6,sill:.95,head:2.1,kind:'window'},{from:2.8,to:4.0,sill:.95,head:2.1,kind:'window'}]},
    /* recámara principal al frente; el hueco de la escalera queda a su lado */
    {ax:'z',c:.95,from:1.6,to:3.6},{ax:'x',c:1.6,from:0,to:.95},
    {ax:'x',c:3.6,from:.95,to:W,open:[DOOR(1.1,1.85,'from',-1.2)]},
    /* baño 2 y baño 3 junto al pasillo */
    {ax:'z',c:2.2,from:3.6,to:5.1,open:[DOOR(3.8,4.5,'to',1.2)]},
    {ax:'x',c:5.1,from:2.2,to:W},
    {ax:'z',c:3.1,from:5.1,to:7.0,open:[DOOR(5.6,6.3,'to',-1.2)]},
    /* recámaras 2 y 3 al fondo */
    {ax:'x',c:7.0,from:0,to:W,open:[DOOR(.3,1.05,'to',-1.2),DOOR(2.3,3.05,'from',-1.2)]},
    {ax:'z',c:2.2,from:7.0,to:D}
  ],
  boxes:[[-4.6,0,-.15,-.1,2.8,D,'#e9ddd0',{mat:11}],[W+.1,0,-.15,W+4.6,2.8,D,'#e3e0d8',{mat:11}],
    /* barandal-repisero blanco al final de la escalera */
    [.95,0,5.05,1.0,1.0,5.15,HERR,{mat:6}],[.95,.95,5.05,2.2,1.0,5.15,HERR,{mat:6}],
    /* azulejo beige de los baños */
    [2.25,0,3.65,W-.05,2.0,3.67,AZUL,{mat:17}],[3.15,0,6.93,W-.05,2.0,6.95,AZUL,{mat:17}]],
  items:[
    ['hueco',.47,1.6,0,{w:.9,l:3.5,lados:[1],color:'#f2f1ee'}],
    /* recámara principal */
    ['cama',2.7,1.05,0,{s:1,w:1.4,manta:'#8b6a4f'}],['buro',1.65,.3,0,{s:1}],['buro',3.75,.3,0,{s:1}],
    ['closetM',.1,.8,90,{w:1.4,color:'#cdbfae'}],
    /* baño 2 */
    ['regadera',W-.05,5.05,180,{w:.95,d:1.0}],['wc',2.3,4.85,90],['lavabo',2.75,3.75,0],
    /* baño 3 */
    ['regadera',W-.05,6.9,180,{w:.95,d:1.0}],['wc',3.2,5.4,90],
    /* recámara 2 */
    ['cama',3.35,D-1.05,180,{s:1,w:1.4,manta:'#a3a8a0'}],['buro',2.5,D-.3,180,{s:1}],
    /* recámara 3 */
    ['cama',1.1,D-1.0,180,{s:1,w:1.0,manta:'#c86f57'}],['closetM',.1,7.6,90,{w:1.0,color:'#cdbfae'}],
    ['plafon',2.7,1.8,0],['plafon',3.35,4.35,0],['plafon',1.8,5.6,0],['plafon',3.35,8.3,0],['plafon',1.1,8.3,0],['plafon',3.8,6.0,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala-comedor, cocina integral con barra, una recámara con baño completo y patio de servicio.',lvl:0,t:[2.25,.2,4.8],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:20}},
  {n:'Fachada',d:'Casa de 2 niveles dentro de privada con reja de acceso; lugar de estacionamiento al frente.',lvl:0,t:[2.25,2.4,0],yaw:-.25,pitch:.08,dist:11,fov:.75,f:[1,10,12],v:{dist:14}},
  V('Sala y comedor','Sala-comedor con muro acento amarillo.',0,3.9,.5,2.4,5.4,[2],{p:.2}),
  V('Cocina','Cocina integral con barra desayunadora.',0,2.1,4.9,.7,7.2,[5],{p:.22,fov:1.3}),
  V('Escalera','Escalera forrada de loseta, con bodega abajo.',0,2.0,.6,.5,3.0,[6,4],{p:.05}),
  V('Recámara planta baja','Recámara con ventana al patio.',0,2.9,5.9,3.8,9.2,[]),
  V('Baño planta baja','Baño completo con regadera.',0,1.2,7.8,.4,9.4,[],{p:.32,fov:1.45}),
  {n:'Patio de servicio',d:'Patio con escalera a la azotea.',lvl:0,t:[2.25,.5,D+1.2],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[3]},
  {n:'Planta alta',d:'Tres recámaras y dos baños completos.',lvl:1,t:[2.25,.2,4.8],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  V('Pasillo','Pasillo con barandal-repisero al llegar de la escalera.',1,2.6,6.6,1.0,4.4,[9,8],{p:.18,fov:1.3}),
  V('Recámara principal','Recámara al frente con ventana a la calle.',1,1.6,3.3,3.5,.6,[]),
  V('Baño','Baño completo con azulejo beige.',1,2.45,4.9,4.2,3.9,[7],{p:.32,fov:1.45}),
  V('Recámara 2','Recámara al fondo con ventana.',1,2.5,7.3,3.9,9.3,[]),
  V('Recámara 3','Recámara al fondo con clóset.',1,1.9,7.3,.5,9.3,[])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',2.6,1.6],['Comedor',2.9,3.9],['Cocina',1.2,6.6],['Recámara',3.45,7.6],['Baño',.7,8.6],['Patio',2.25,D+1.2]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',2.7,1.8],['Baño',3.35,4.35],['Baño',3.8,6.0],['Recámara 2',3.35,8.3],['Recámara 3',1.1,8.3]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
