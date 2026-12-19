/* Casa en Coto Capital Sur, modelo Fuentes (dos plantas, 2 recámaras, 1.5 baños, cochera para 1 auto).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada blanca con franja de piedra, puerta de madera, ventana con herrería y balcón arriba; adentro sala con escalera
// de barandal negro junto al muro izquierdo, comedor, cocina en L de madera oscura con azulejo beige; patio con pasto y bardas de block
var T='#e2ddd3', EXT='#f3f2ee', DARK='#1f2022', MADO='#4a2f22', PIED='#857b72', BLOCK='#b9b6ae', PUERTA='#f4f3ef';
var W=5.2, D=8.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#dfeaf6', center:[2.6,0,4], frame:DARK, tile:.45, gloss:.7, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f5f3ef', zoclo:'#d6d0c5',
  ground:[
    [-10,-0.09,-13,15,18,'#c9c6bf',3],
    [-10,-0.06,-13,15,-6.5,'#6f7174',0],
    [-10,-0.03,-6.5,15,-5.4,'#d3d0c9',3],
    /* jardincito con andador a la izquierda y cochera para un auto */
    [0,-0.02,-5.4,1.9,0,'#86ad5c',2],[1.0,-0.018,-1.6,1.9,0,'#cfcbc3',3],[1.9,-0.02,-5.4,W,0,'#bdb9b1',3],
    [0,-0.015,D,W,D+3.2,'#86ad5c',2],[0,-0.012,D,W,D+.8,'#cdc9c1',3]
  ],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta de madera y ventana con herrería */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:1.0,to:1.9,head:2.15,kind:'door',hinge:'from',ang:0,color:MADO,mat:6,marco:DARK},
      {from:2.9,to:4.3,sill:.9,head:2.1,kind:'window',grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: ventana de la cocina y puerta al patio */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.8,to:2.2,sill:1.2,head:2.1,kind:'window'},
      {from:3.9,to:4.8,head:2.15,kind:'door',hinge:'to',ang:-1.0,color:'#f1f0ec',mat:0}]},
    /* medio baño a la derecha */
    {ax:'x',c:3.4,from:3.9,to:W},{ax:'x',c:5.0,from:3.9,to:W},
    {ax:'z',c:3.9,from:3.4,to:5.0,open:[{from:3.6,to:4.3,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    /* bardas de block del patio */
    {ax:'z',c:0,from:D,to:D+3.2,h:2.5,color:BLOCK,mat:4},{ax:'z',c:W,from:D,to:D+3.2,h:2.5,color:BLOCK,mat:4},{ax:'x',c:D+3.2,from:0,to:W,h:2.5,color:BLOCK,mat:4}
  ],
  boxes:[
    /* planta alta vista desde la calle: volumen blanco, franja de piedra, ventana con balcón de herrería */
    [-.1,2.6,-.1,W+.1,5.3,D+.1,EXT,{mat:34}],
    [-.05,0,-.26,.85,2.6,-.2,PIED,{mat:12}],[-.05,2.6,-.27,.85,5.3,-.24,PIED,{mat:32}],
    [1.3,4.2,-.13,1.8,4.7,-.1,'#2e3440',{mat:30}],
    [2.9,2.85,-.13,4.0,4.85,-.1,'#2e3440',{mat:30}],[2.8,2.85,-.5,4.1,3.0,-.1,'#cfcbc3',{mat:23}],[2.8,3.0,-.5,4.1,3.9,-.48,DARK,{mat:36,a:.8}],
    [-6.8,0,-1,-.1,5.3,D,'#efeeea',{mat:11}],[W+.1,0,-1,W+6.8,5.3,D,'#e9e8e4',{mat:11}],
  ],
  items:[
    ['camioneta',3.55,-2.9,180,{color:'#55585c'}],['planta',.45,-.5,0,{h:1.1,seed:6}],
    /* escalera junto al muro izquierdo, barandal negro */
    ['escalera',.5,1.4,0,{w:.9,n:13,huella:.25,alto:2.6,color:'#d8d2c6',mat:1,barandal:1}],
    /* sala */
    ['sofa',3.0,3.1,180,{s:1,w:2.0,color:'#8e3a2c',color2:'#9c4434',accent:'#efe9dd'}],['mesaCentro',3.0,1.9,0,{s:1,w:.8,d:.5,color:'#5a3a28'}],
    ['tapete',3.0,1.9,0,{s:1,w:2.0,d:1.4,color:'#c9c0b2',color2:'#b9b0a2'}],
    /* comedor */
    ['mesa',2.3,5.4,90,{s:1,w:.9,d:1.5,color:'#3f2c21'}],['silla',1.65,5.0,90,{s:1,color:'#3a2a20'}],['silla',1.65,5.8,90,{s:1,color:'#3a2a20'}],
    ['silla',2.95,5.0,-90,{s:1,color:'#3a2a20'}],['silla',2.95,5.8,-90,{s:1,color:'#3a2a20'}],
    ['closetM',.15,5.35,90,{s:1,w:1.3}],
    /* cocina en L de madera oscura */
    ['barra',1.75,D-.1,180,{len:3.1,estufa:.7,tarja:-.6,campana:0,color:MADO,mat:6,cubierta:'#d7c9b3',altos:[[-1.5,1.5]],colorAltos:MADO}],
    ['barra',.1,6.6,90,{len:1.2,copete:true,color:MADO,mat:6,cubierta:'#d7c9b3'}],
    ['refri',W-.1,6.4,-90,{}],
    /* medio baño */
    ['wc',W-.08,4.6,-90],['lavabo',4.5,4.92,180],
    /* patio */
    ['lavadero',0.55,11.1,-180],['planta',4.6,D+2.8,0,{h:1.3,seed:3}],['planta',2.6,D+2.9,0,{h:.8,seed:9}],
    ['plafon',3.0,1.9,0],['plafon',2.3,5.4,0],['plafon',1.6,7.1,0],['plafon',4.55,4.2,0]
  ]
};
var alta={
  sky:'#dfeaf6', center:[2.6,0,4], frame:DARK, tile:.45, gloss:.6, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f5f3ef', zoclo:'#d6d0c5',
  ground:[[-10,-0.09,-13,15,18,'#d9dcde',0]],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[
      {from:1.3,to:1.8,sill:1.5,head:2.0,kind:'window',mid:false},
      {from:2.9,to:4.0,sill:.2,head:2.2,kind:'glassdoor'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:1.6,to:3.4,sill:.9,head:2.1,kind:'window'}]},
    /* recámara del frente junto al cubo de la escalera */
    {ax:'z',c:1.1,from:0,to:3.6},
    {ax:'x',c:3.6,from:1.1,to:W,open:[{from:1.25,to:2.0,head:2.05,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    /* baño */
    {ax:'z',c:2.2,from:3.6,to:5.6,open:[{from:3.75,to:4.45,head:2.05,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:6}]},
    /* recámara del fondo */
    {ax:'x',c:5.6,from:0,to:W,open:[{from:1.1,to:1.85,head:2.05,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6}]}
  ],
  boxes:[
    [-6.8,0,-1,-.1,2.8,D,'#efeeea',{mat:11}],[W+.1,0,-1,W+6.8,2.8,D,'#e9e8e4',{mat:11}],
    /* balcón de herrería */
    [2.8,-.05,-.5,4.1,.1,-.1,'#cfcbc3',{mat:3}],[2.8,.1,-.5,4.1,1.0,-.48,DARK,{mat:16,a:.8}]
  ],
  items:[
    ['hueco',.5,1.4,0,{w:.95,l:3.25,lados:[1],color:'#d8d2c6'}],
    /* recámara del frente */
    ['cama',W-1.05,1.8,-90,{s:1,w:1.5,manta:'#8b2f3a'}],['buro',W-.3,.6,-90,{s:1}],['closet',1.25,1.9,90,{s:1,w:1.2,ropa:1}],
    /* baño */
    ['regadera',W-.55,3.68,0,{w:1.0,d:.9}],['wc',2.3,5.1,90],['lavabo',3.3,5.52,180],
    /* recámara del fondo */
    ['cama',2.5,D-1.05,180,{s:1,w:1.4,manta:'#9a2f3c'}],['buro',1.4,D-.3,180,{s:1}],['closet',3.9,5.72,0,{s:1,w:1.3,ropa:1}],
    ['planta',.4,7.6,0,{s:1,h:1.1}],
    ['plafon',3.2,1.8,0],['plafon',3.7,4.6,0],['plafon',2.6,6.8,0],['plafon',1.1,5.1,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala con escalera, comedor, cocina en L, medio baño y patio con jardín.',lvl:0,t:[2.6,.2,4.2],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:20}},
  {n:'Fachada',d:'Casa de dos plantas en coto privado, con cochera para un auto y jardincito al frente.',lvl:0,t:[2.6,2.4,0],yaw:-.3,pitch:.09,dist:11,fov:.75,f:[3,13],v:{dist:15}},
  V('Sala','Sala al frente, con la escalera junto al muro y el comedor y la cocina al fondo.',0,1.6,.5,3.6,7.6,[4]),
  V('Comedor','Comedor entre la sala y la cocina.',0,3.7,7.5,1.2,.6,[12]),
  V('Cocina','Cocina en L de madera con ventana al patio.',0,3.6,4.9,.6,7.8,[2],{p:.28}),
  {n:'Patio',d:'Patio con pasto, bardas de block y lavadero.',lvl:0,t:[2.6,.5,9.4],yaw:3.14,pitch:1.05,dist:8,fov:.8,f:[5,8,11]},
  {n:'Planta alta',d:'Dos recámaras con clóset y baño completo.',lvl:1,t:[2.6,.2,4.2],yaw:-.6,pitch:.9,dist:14,fov:.62,f:[],v:{dist:19}},
  V('Recámara del frente','Recámara al frente, con balcón a la calle.',1,1.4,3.4,W-.2,.5,[1,6]),
  V('Recámara del fondo','Recámara con ventana al patio.',1,4.95,6.9,.6,7.2,[],{fov:1.3}),
  V('Baño completo','Baño completo de la planta alta, con regadera.',1,4.95,4.4,2.4,3.6,[7],{p:.4,fov:1.5})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',3.0,1.6],['Medio baño',4.55,4.2],['Comedor',2.3,5.4],['Cocina',1.7,7.1],['Patio',2.6,9.9],['Cochera',3.55,-2.9]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara',3.2,1.8],['Baño',3.7,4.6],['Recámara',2.6,6.8]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
