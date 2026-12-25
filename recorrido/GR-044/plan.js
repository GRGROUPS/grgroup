/* Casa nueva modelo Córdoba en Real Solare (68.74 m² de construcción, dos plantas, 2 recámaras,
   1 baño completo y medio baño, sala, comedor, cocina, área de servicio, jardín y 2 cajones de estacionamiento).
   Las fotos son de la casa muestra amueblada: los muebles se marcan como sugeridos.
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada en dos tonos, beige abajo y arena arriba, tejadillo de teja oscura sobre la ventana de arriba,
// puerta negra; adentro loseta beige, muros greige con un muro acento más oscuro, persianas tipo zebra grises,
// escalera con barandal negro, medio baño bajo la escalera, cocina en L de madera clara con cubierta de granito gris,
// patio de servicio con grava, lavadero y boiler; baño con cancel esmerilado
var T='#dcd0bd', EXT='#e9dfcd', ARENA='#bfa98f', DARK='#1e1d1c', MAD='#b59a7c', GRIS='#a7a29b', GREIGE='#e2d9cb', ACENTO='#bcae9b', TEJA='#4a3a33';
var W=4.8, D=8.2;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#f0ede6',mat:0,marco:'#e5dfd3'};}
var up=[
  [-.1,2.6,-.1,W+.1,5.4,D+.1,ARENA,{mat:34}],
  /* franja blanca entre plantas y remate */
  [-.1,2.55,-.2,W+.1,2.7,-.1,'#f2efe8',{mat:34}],[-.15,5.3,-.22,W+.15,5.45,D+.15,'#f2efe8',{mat:34}],
  /* tejadillo de teja sobre la ventana de la recámara */
  [.9,3.5,-.13,2.4,4.3,-.1,'#3a4048',{mat:30}],[1.63,3.5,-.15,1.67,4.3,-.12,'#3a3c3f',{mat:30}],[2.8,4.35,-.13,3.15,4.7,-.1,'#3a4048',{mat:30}],[3.3,4.35,-.13,3.65,4.7,-.1,'#3a4048',{mat:30}],
  [.7,4.35,-.6,2.7,4.45,-.1,TEJA,{mat:25}],[.75,4.45,-.5,2.65,4.55,-.1,'#3b2e28',{mat:25}],
  [.78,4.0,-.55,.82,4.35,-.1,DARK,{mat:36}],[2.58,4.0,-.55,2.62,4.35,-.1,DARK,{mat:36}],
  /* casas vecinas del mismo fraccionamiento, en tonos alternados */
  [-5.0,0,-.15,-.1,5.4,D,'#efe6cf',{mat:11}],[W+.1,0,-.15,W+5.0,5.4,D,'#d9c5ae',{mat:11}],
  [-4.2,3.2,-.18,-2.6,4.4,-.15,'#38414a',{mat:31}],[-4.3,4.35,-.55,-2.5,4.45,-.15,'#b05a3b',{mat:31}],[-4.4,.9,-.18,-2.6,2.1,-.15,'#38414a',{mat:31}],[-1.9,0,-.18,-1.0,2.1,-.15,'#2a2522',{mat:31}],
  [W+2.5,3.2,-.18,W+4.1,4.4,-.15,'#38414a',{mat:31}],[W+2.4,4.35,-.55,W+4.2,4.45,-.15,TEJA,{mat:31}],[W+2.6,.9,-.18,W+4.4,2.1,-.15,'#38414a',{mat:31}],[W+1.0,0,-.18,W+1.9,2.1,-.15,'#2a2522',{mat:31}]
];
var baja={
  sky:'#cfdff0', center:[2.4,0,4.1], frame:'#3a3c3f', tile:.6, gloss:.85, marble:.25, wallOut:EXT, wallMat:14, wallIn:GREIGE, zoclo:'#cbbda6',
  ground:[
    [-12,-0.09,-16,W+12,22,'#cfcbc2',3],
    [-12,-0.07,-13,W+12,-6.6,'#3c3d40',3],
    [-12,-0.05,-6.6,W+12,-5.6,'#c9c4ba',3],
    [-.1,-0.03,-5.6,W+.1,0,'#d0cbc1',3],
    [.9,-0.025,-5.6,1.4,0,'#7d9a4a',2],[3.4,-0.025,-5.6,3.9,0,'#7d9a4a',2],
    [0,-0.02,D,W,D+3.0,'#8f8a83',15],[0,-0.015,D,1.8,D+1.4,'#c6c1b7',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: ventanal de la sala y puerta negra */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.45,to:2.55,sill:.55,head:2.25,kind:'window',blind:.45,blindColor:'#5e6064'},
      {from:2.9,to:3.75,head:2.15,kind:'door',hinge:'to',ang:1.25,color:'#1e1e1f',mat:16,marco:DARK}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: puerta de servicio al patio y ventana de la cocina */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.2,to:1.0,head:2.1,kind:'door',hinge:'from',ang:-1.1,color:'#f3f1ec',mat:0,marco:'#e5dfd3'},
      {from:1.7,to:2.8,sill:1.1,head:2.05,kind:'window',blind:.3,blindColor:'#5e6064'}]},
    /* medio baño junto a la escalera */
    {ax:'z',c:3.6,from:4.6,to:6.2,open:[DOOR(4.75,5.45,'from',-1.2)]},
    {ax:'x',c:4.6,from:3.6,to:W},{ax:'x',c:6.2,from:3.6,to:W},
    /* patio de servicio */
    {ax:'z',c:0,from:D,to:D+3.0,h:2.4,color:'#c9c3b8',mat:12},{ax:'z',c:W,from:D,to:D+3.0,h:2.4,color:'#c9c3b8',mat:12},
    {ax:'x',c:D+3.0,from:0,to:W,h:2.4,color:'#c9c3b8',mat:12}
  ],
  boxes:up.concat([
    /* muro acento detrás de la sala, con espejo de marco de madera */
    [0,0,.2,.03,2.6,3.4,ACENTO,{mat:14}],[.03,1.15,.9,.07,2.05,2.4,'#6e4b30',{mat:6}],[.07,1.22,.97,.08,1.98,2.33,'#c9d2d6',{mat:16}],
    /* alacena alta de la cocina */
    [1.2,1.55,D-.38,1.65,2.3,D-.05,MAD,{mat:6}],[2.85,1.55,D-.38,W-.05,2.3,D-.05,MAD,{mat:6}],
    /* bancos de block en el patio */
    [-.05,0,D+2.85,W+.05,2.4,D+3.0,'#bdb6aa',{mat:12}]
  ]),
  items:[
    ['camioneta',2.4,-3.2,180,{color:'#5d6670'}],['planta',.3,-.35,0,{h:.8}],
    /* escalera con barandal negro */
    ['escalera',4.32,1.0,0,{w:.95,n:14,huella:.25,alto:2.6,color:'#e4dccd',mat:1,barandal:-1}],
    /* sala */
    ['sofa',.55,1.8,90,{s:1,w:2.0,color:'#e5e2dc',color2:'#eeebe5'}],['tapete',1.6,1.8,90,{s:1,w:2.2,d:1.6,color:'#c7c2b8',color2:'#b4aea3'}],
    ['mesaCentro',1.6,1.8,90,{s:1,w:1.0,d:.55,color:'#6b4a2f'}],['planta',2.7,0.45,0,{s:1,h:1.4}],
    /* comedor de 4 */
    ['mesa',1.7,4.4,0,{s:1,w:1.0,d:1.0,color:'#6f4a2e'}],
    ['silla',1.7,3.65,0,{s:1,color:'#d8d2c7',patas:'#4a4644'}],['silla',1.7,5.15,180,{s:1,color:'#d8d2c7',patas:'#4a4644'}],
    ['silla',.95,4.4,90,{s:1,color:'#d8d2c7',patas:'#4a4644'}],['silla',2.45,4.4,-90,{s:1,color:'#d8d2c7',patas:'#4a4644'}],
    /* cocina en L, madera clara y granito gris */
    ['barra',2.675,D-.05,180,{len:2.95,tarja:.1,color:MAD,mat:6,cubierta:GRIS}],
    ['barra',W-.05,7.3,-90,{len:1.6,estufa:.1,campana:1,color:MAD,mat:6,cubierta:GRIS}],
    ['refri',.1,6.6,90,{s:1}],
    /* medio baño */
    ['wc',W-.1,5.7,-90],['lavabo',4.4,4.71,0],
    /* patio de servicio */
    ['lavadero',.1,D+2.0,90],['boiler',.12,D+.6,90],
    ['mesa',3.2,D+1.6,0,{s:1,w:.9,d:.9,color:'#3b3836'}],['silla',3.2,D+.95,0,{s:1,color:'#3b3836',patas:'#2b2928'}],['silla',3.2,D+2.25,180,{s:1,color:'#3b3836',patas:'#2b2928'}],
    ['planta',W-.4,D+2.6,0,{h:1.0}],['planta',W-.4,D+.5,0,{h:.8}],
    ['plafon',1.6,1.8,0],['plafon',1.7,4.4,0],['plafon',2.4,7.2,0],['plafon',4.2,5.4,0],['plafon',3.3,.8,0]
  ]
};
var alta={
  sky:'#cfdff0', center:[2.4,0,4.1], frame:'#3a3c3f', tile:.6, gloss:.85, marble:.25, wallOut:EXT, wallMat:14, wallIn:GREIGE, zoclo:'#cbbda6',
  ground:[[-12,-0.09,-16,W+12,22,'#d6d4cf',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:.9,to:2.4,sill:.9,head:1.7,kind:'window',blind:.4,blindColor:'#5e6064'},{from:2.8,to:3.15,sill:1.75,head:2.1,kind:'window',mid:false},{from:3.3,to:3.65,sill:1.75,head:2.1,kind:'window',mid:false}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:2.2,to:3.6,sill:.95,head:2.1,kind:'window',blind:.4,blindColor:'#5e6064'},{from:.6,to:.95,sill:1.75,head:2.1,kind:'window',mid:false},{from:1.15,to:1.5,sill:1.75,head:2.1,kind:'window',mid:false}]},
    /* recámara principal al frente; el hueco de la escalera queda a su lado */
    {ax:'z',c:3.85,from:1.0,to:3.6},{ax:'x',c:1.0,from:3.85,to:W},
    {ax:'x',c:3.6,from:0,to:3.85,open:[DOOR(2.65,3.4,'to',1.2)]},
    /* baño completo */
    {ax:'z',c:2.4,from:3.6,to:5.5,open:[DOOR(4.6,5.3,'to',1.2)]},
    /* recámara 2 al fondo */
    {ax:'x',c:5.5,from:0,to:W,open:[DOOR(3.0,3.75,'from',-1.2)]}
  ],
  boxes:[[-5.0,0,-.15,-.1,2.8,D,'#efe6cf',{mat:11}],[W+.1,0,-.15,W+5.0,2.8,D,'#d9c5ae',{mat:11}],
    /* muro acento de la cabecera */
    [0,0,.15,.03,2.6,3.5,ACENTO,{mat:14}]],
  items:[
    ['hueco',4.32,1.0,0,{w:.95,l:3.5,lados:[-1],color:'#e4dccd'}],
    /* recámara principal */
    ['cama',1.05,1.8,90,{s:1,w:1.6,manta:'#a8794a'}],['buro',.3,.65,90,{s:1}],['buro',.3,2.95,90,{s:1}],
    ['closetM',4.33,.1,0,{w:.85,color:'#8f8173'}],
    /* baño con cancel */
    ['regadera',.1,4.45,0,{w:.95,d:1.0}],['wc',1.45,3.7,0],['lavabo',2.0,3.65,0],
    /* recámara 2 */
    ['cama',1.05,6.85,90,{s:1,w:1.4,manta:'#5d6142'}],['buro',.3,5.85,90,{s:1}],['buro',.3,7.85,90,{s:1}],
    ['closetM',W-.1,6.9,-90,{w:1.6,color:'#8f8173'}],
    ['plafon',2.0,1.8,0],['plafon',1.2,4.5,0],['plafon',2.4,6.9,0],['plafon',3.6,4.6,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala, comedor, cocina en L, medio baño y patio de servicio; 2 cajones de estacionamiento al frente.',lvl:0,t:[2.4,.2,4.1],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  {n:'Fachada',d:'Casa nueva en fraccionamiento, con 2 cajones de estacionamiento.',lvl:0,t:[2.4,2.4,0],yaw:-.25,pitch:.08,dist:11,fov:.75,f:[14,13],v:{dist:14}},
  V('Sala','Sala con ventanal a la calle y muro acento.',0,3.3,3.4,.6,1.0,[1,12],{p:.18}),
  V('Comedor','Comedor para 4 entre la sala y la cocina.',0,3.3,1.0,1.2,5.6,[2],{p:.2}),
  V('Cocina','Cocina en L con alacena, campana y salida al patio.',0,2.2,5.2,3.4,8.0,[11],{p:.25}),
  V('Medio baño','Medio baño junto a la escalera.',0,3.3,5.1,4.4,5.2,[4],{p:.3}),
  {n:'Patio de servicio',d:'Patio con grava, lavadero y boiler; espacio para una mesa.',lvl:0,t:[2.4,.5,D+1.4],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[6]},
  {n:'Planta alta',d:'Dos recámaras con clóset y baño completo.',lvl:1,t:[2.4,.2,4.1],yaw:-.6,pitch:.9,dist:14,fov:.62,f:[5],v:{dist:18}},
  V('Recámara principal','Recámara al frente con ventana a la calle y clóset.',1,3.3,3.2,.6,1.6,[7,9]),
  V('Baño','Baño completo con cancel de vidrio esmerilado.',1,2.1,5.2,.6,4.0,[10],{p:.3}),
  V('Recámara 2','Recámara al fondo con clóset.',1,3.6,7.7,.6,6.5,[8,3])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',1.6,1.8],['Comedor',1.7,4.4],['Cocina',2.4,7.2],['Medio baño',4.2,5.4],['Patio',2.4,D+1.5],['Estacionamiento',2.4,-3.0]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',2.0,1.8],['Baño',1.2,4.5],['Recámara 2',2.4,6.9]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
