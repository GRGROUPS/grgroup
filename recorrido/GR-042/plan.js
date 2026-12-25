/* Casa en La Palma Residencial, El Refugio (166 m² de construcción en 140 m² de terreno, dos plantas,
   3 recámaras con baño, medio baño, estudio, cocina con barra, patio trasero y 2 estacionamientos).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada blanca con volumen de piedra clara arriba, ventanas negras con marco blanco, puerta de madera oscura,
// cochera descubierta con setos; adentro porcelanato beige grande, muros blancos, sala gris, comedor para 8 con sillas
// tapizadas, cocina en L de madera nogal con granito, campana de acero y barra con bancos, canceles al patio
var T='#e1d3bb', EXT='#f4f3f0', DARK='#1f2022', NOG='#5a3824', GRAN='#b6a68c', PIEDRA='#d9cbad', BLANCO='#f7f6f3';
var W=7.0, D=12.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.15,kind:'door',hinge:h,ang:ang,color:c||NOG,mat:6,marco:'#4a2e1e'};}
var up=[
  [-.1,2.6,-.1,W+.1,5.5,D+.1,EXT,{mat:34}],
  /* volumen de piedra con ventanal negro y marco blanco */
  [.3,2.75,-.3,4.5,5.6,-.1,PIEDRA,{mat:39}],
  [.85,3.3,-.33,3.15,4.75,-.3,'#f4f3f0',{mat:34}],[1.0,3.42,-.36,3.0,4.63,-.3,'#30373f',{mat:30}],[1.98,3.42,-.38,2.02,4.63,-.33,DARK,{mat:30}],
  [5.5,3.9,-.13,6.2,4.6,-.1,'#30373f',{mat:30}],[5.42,3.82,-.15,6.28,3.9,-.1,DARK,{mat:30}],
  /* setos y bardas de las casas vecinas */
  [-.6,0,-5.4,-.1,1.1,-.6,'#4f7a3b',{mat:2}],[W+.1,0,-5.4,W+.6,1.1,-2.2,'#4f7a3b',{mat:2}],
  [-7.4,0,-.2,-.6,5.6,D,'#eceae6',{mat:11}],[-7.4,2.8,-.25,-3.0,5.4,-.2,'#3d3e42',{mat:31}],
  [W+.6,0,-.2,W+7.4,5.6,D,'#efeeea',{mat:11}],[W+2.5,3.0,-.25,W+7.0,5.5,-.2,'#3a3b3f',{mat:31}]
];
var baja={
  sky:'#d3e4f4', center:[3.5,0,6], frame:DARK, tile:.6, gloss:.95, marble:.35, wallOut:EXT, wallMat:14, wallIn:BLANCO, zoclo:'#d8cab1',
  ground:[
    [-12,-0.09,-16,W+12,26,'#cdc9c0',3],
    [-12,-0.07,-11,W+12,-6.0,'#3b3c3f',3],
    [-12,-0.05,-6.0,W+12,-5.4,'#c8c3b9',3],
    [-.1,-0.03,-5.4,W+.1,0,'#cfc4b0',15],
    [0,-0.02,D,W,D+3.2,'#c9b8a0',1]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: medio baño, puerta principal y ventana de la cocina */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.8,to:1.4,sill:1.3,head:1.9,kind:'window',mid:false},
      {from:2.55,to:3.5,head:2.3,kind:'door',hinge:'from',ang:0,color:'#4a2d1f',mat:6,marco:DARK},
      {from:4.3,to:5.5,sill:.95,head:2.1,kind:'window',blind:.45,roller:true,blindColor:'#8d8f92'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* canceles corredizos al patio */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.4,to:3.3,head:2.4,kind:'glassdoor'},{from:3.7,to:6.6,head:2.4,kind:'glassdoor'}]},
    /* medio baño y recibidor */
    {ax:'z',c:2.2,from:0,to:2.6,open:[DOOR(1.7,2.45,'to',1.2)]},
    {ax:'x',c:2.6,from:0,to:2.2},
    /* cocina y cuarto de lavado */
    {ax:'z',c:3.8,from:0,to:2.6},
    {ax:'z',c:5.6,from:0,to:2.6,open:[{from:1.7,to:2.45,head:2.15,kind:'door',hinge:'to',ang:0,color:'#e8edef',mat:0,marco:DARK}]},
    {ax:'x',c:2.6,from:5.6,to:W},
    /* muro de la escalera y de la tele */
    {ax:'z',c:1.0,from:2.6,to:6.4,h:.95,t:.06,color:'#e9e7e2'},
    /* patio trasero */
    {ax:'z',c:0,from:D,to:D+3.2,h:2.6,color:'#f1efea'},{ax:'z',c:W,from:D,to:D+3.2,h:2.6,color:'#f1efea'},{ax:'x',c:D+3.2,from:0,to:W,h:2.6,color:'#ebe8e2'}
  ],
  boxes:up.concat([
    /* alacena alta con refri empotrado y repisa de cocina */
    [W-.62,0,2.75,W-.1,2.35,3.55,NOG,{mat:6}],[W-.62,0,4.35,W-.1,2.35,4.95,NOG,{mat:6}],
    /* muro de la tele en la sala */
    [0,0,6.4,2.6,2.6,6.6,BLANCO,{mat:14}]
  ]),
  items:[
    ['camioneta',2.0,-2.65,180,{color:'#2e3135',modelo:'suv'}],['planta',W-.3,-.4,0,{h:.9}],['planta',.3,-.4,0,{h:.9}],
    /* medio baño */
    ['wc',.1,1.2,90],['lavabo',1.1,.12,0],
    /* escalera */
    ['escalera',.5,2.8,0,{w:.95,n:14,huella:.25,alto:2.6,color:'#e6dccb',mat:1,barandal:1}],['planta',3.5,0.7,0,{s:1,h:1.3}],
    /* cocina en L de nogal con granito y barra */
    ['barra',4.7,.1,0,{len:1.62,tarja:.1,color:NOG,mat:6,cubierta:GRAN}],
    ['barra',3.9,2.25,90,{len:3.1,estufa:.2,campana:1,copete:true,color:NOG,mat:6,cubierta:GRAN}],
    ['barra',5.4,5.0,0,{len:2.6,color:NOG,mat:6,cubierta:GRAN}],['refri',W-.1,4.0,-90,{s:1}],
    ['silla',4.6,5.95,180,{s:1,color:'#3a3b3e'}],['silla',5.4,5.95,180,{s:1,color:'#3a3b3e'}],['silla',6.2,5.95,180,{s:1,color:'#3a3b3e'}],
    /* lavado */
    ['lavadora',W-.1,1.2,-90],['lavadero',6.0,.1,0],
    /* comedor para 8 */
    ['mesa',5.3,8.4,90,{s:1,w:2.2,d:1.0,color:'#5d3a25'}],
    ['silla',4.7,7.6,90,{s:1,color:'#a9a49c'}],['silla',4.7,8.4,90,{s:1,color:'#a9a49c'}],['silla',4.7,9.2,90,{s:1,color:'#a9a49c'}],
    ['silla',5.9,7.6,-90,{s:1,color:'#a9a49c'}],['silla',5.9,8.4,-90,{s:1,color:'#a9a49c'}],['silla',5.9,9.2,-90,{s:1,color:'#a9a49c'}],
    ['silla',5.3,7.0,0,{s:1,color:'#a9a49c'}],['silla',5.3,9.8,180,{s:1,color:'#a9a49c'}],
    /* sala */
    ['tv',1.7,6.62,0,{s:1,w:1.7,color:NOG}],['sofa',1.7,10.4,180,{s:1,w:2.6,color:'#5f6368',color2:'#6c7075'}],
    ['sofa',3.3,8.5,-90,{s:1,w:1.9,color:'#5f6368',color2:'#6c7075'}],['tapete',1.8,8.6,0,{s:1,w:2.4,d:2.0,color:'#d5cfc4',color2:'#c4bdb0'}],
    ['mesaCentro',1.8,8.6,0,{s:1,w:1.1,d:.6,color:'#6e4229'}],['planta',0.44,9.63,0,{s:1,h:1.5}],
    /* patio trasero */
    ['planta',.4,D+2.8,0,{h:1.4}],['planta',W-.4,D+2.8,0,{h:1.2}],['silla',3.0,D+1.5,30,{color:'#3b3c3f'}],['silla',4.0,D+1.5,-30,{color:'#3b3c3f'}],
    ['plafon',1.1,1.3,0],['plafon',3.0,1.3,0],['plafon',4.8,1.8,0],['plafon',6.3,1.3,0],['plafon',5.3,8.4,0],['plafon',1.8,8.6,0],['plafon',2.2,4.5,0],['plafon',5.4,4.2,0]
  ]
};
var alta={
  sky:'#d3e4f4', center:[3.5,0,6], frame:DARK, tile:.6, gloss:.9, marble:.35, wallOut:EXT, wallMat:14, wallIn:BLANCO, zoclo:'#d8cab1',
  ground:[[-12,-0.09,-16,W+12,26,'#d8d7d3',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.0,to:3.0,sill:.75,head:2.0,kind:'window',blind:.3,roller:true,blindColor:'#e9e6df'},{from:5.5,to:6.2,sill:1.3,head:2.0,kind:'window',mid:false}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6,open:[{from:3.0,to:4.6,sill:.9,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e9e6df'}]},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.8,to:2.8,sill:.9,head:2.1,kind:'window',blind:.35,roller:true,blindColor:'#e9e6df'},
      {from:4.2,to:6.4,sill:.9,head:2.1,kind:'window',blind:.35,roller:true,blindColor:'#e9e6df'}]},
    /* recámara 2 con su baño */
    {ax:'x',c:2.8,from:0,to:3.8,open:[DOOR(1.6,2.35,'to',1.2)]},
    {ax:'z',c:3.8,from:0,to:2.0,open:[DOOR(.4,1.1,'from',1.2)]},
    {ax:'x',c:2.0,from:3.8,to:W},
    /* estudio y recámara principal */
    {ax:'z',c:3.8,from:2.0,to:6.6,open:[DOOR(4.35,5.1,'from',-1.2),DOOR(5.85,6.55,'from',1.2)]},
    {ax:'x',c:5.8,from:3.8,to:W},
    /* baño de la recámara principal */
    {ax:'z',c:5.3,from:5.8,to:8.2},{ax:'x',c:8.2,from:5.3,to:W,open:[DOOR(5.5,6.2,'from',1.2)]},
    /* recámara 3 con su baño */
    {ax:'x',c:7.2,from:0,to:3.8,open:[DOOR(2.0,2.75,'from',-1.2)]},
    {ax:'x',c:9.4,from:0,to:1.8},{ax:'z',c:1.8,from:7.2,to:9.4,open:[DOOR(8.5,9.2,'to',1.2)]},
    {ax:'z',c:3.8,from:6.6,to:D}
  ],
  boxes:[[-7.4,0,-.2,-.6,3.0,D,'#eceae6',{mat:11}],[W+.6,0,-.2,W+7.4,3.0,D,'#efeeea',{mat:11}]],
  items:[
    ['hueco',.5,2.8,0,{w:.95,l:3.5,lados:[1],color:'#e6dccb'}],
    /* recámara 2 con nicho de escritorio */
    ['cama',1.05,1.4,90,{s:1,w:1.4,manta:'#8e9399'}],['buro',.3,.35,90,{s:1}],['buro',.3,2.45,90,{s:1}],
    ['closetM',3.1,2.7,180,{w:1.3,color:NOG}],
    /* baño 2 */
    ['regadera',W-.1,.1,-90,{w:1.0,d:1.0}],['wc',5.4,.08,0],['tocadorF',4.4,1.92,180,{w:.9,color:NOG,cubierta:GRAN}],
    /* estudio */
    ['sofa',5.9,4.0,-90,{s:1,w:2.4,color:'#a69a88',color2:'#b3a895'}],['mesa',4.5,2.5,90,{s:1,w:1.2,d:.6,color:'#3d2c22'}],
    ['silla',4.95,2.5,-90,{s:1,color:'#2b2b2d'}],['closetM',5.6,5.7,180,{w:1.6,color:NOG}],
    /* recámara principal */
    ['cama',5.0,D-1.05,180,{s:1,w:1.6,manta:'#6f7378'}],['buro',3.85,D-.3,180,{s:1}],['buro',6.15,D-.3,180,{s:1}],['closetM',3.9,9.4,90,{w:1.8,color:NOG}],
    /* baño principal */
    ['regadera',W-.1,5.9,-90,{w:1.0,d:.95}],['wc',5.38,7.45,90],['tocadorF',6.55,8.12,180,{w:.7,color:NOG,cubierta:GRAN}],
    /* recámara 3 */
    ['cama',2.6,D-1.05,180,{s:1,w:1.4,manta:'#b5aca0'}],['buro',1.45,D-.3,180,{s:1}],['closetM',3.7,8.4,-90,{w:1.6,color:NOG}],
    /* baño 3 */
    ['regadera',.1,8.35,0,{w:.95,d:1.0}],['wc',.1,7.75,90],['tocadorF',1.2,7.28,0,{w:.8,color:NOG,cubierta:GRAN}],
    ['plafon',1.9,1.4,0],['plafon',5.4,1.0,0],['plafon',5.4,3.9,0],['plafon',5.0,10.0,0],['plafon',6.2,7.0,0],['plafon',2.6,10.0,0],['plafon',.9,8.3,0],['plafon',2.4,5.0,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Recibidor, medio baño, sala, comedor para 8, cocina con barra, cuarto de lavado y patio trasero.',lvl:0,t:[3.5,.2,6],yaw:-.6,pitch:.9,dist:19,fov:.62,f:[],v:{dist:24}},
  {n:'Fachada',d:'Casa en privada con seguridad 24 h, alberca, gimnasio y salón de usos múltiples; 2 estacionamientos.',lvl:0,t:[3.5,2.6,0],yaw:-.3,pitch:.09,dist:13,fov:.75,f:[1,14],v:{dist:17}},
  V('Sala','Sala con muro para pantalla y canceles corredizos al patio.',0,2.4,11.4,1.6,6.8,[2,3],{p:.18}),
  V('Comedor','Comedor para 8 junto a la barra de la cocina, con salida al patio.',0,3.2,11.2,5.6,5.6,[4,8],{p:.2}),
  V('Cocina','Cocina en L de nogal con cubierta de granito, campana de acero y barra con bancos.',0,6.3,6.8,4.4,.8,[5,6,7],{p:.25}),
  {n:'Patio trasero',d:'Patio trasero con salida desde la sala y el comedor.',lvl:0,t:[3.5,.5,D+1.4],yaw:.15,pitch:1.0,dist:8,fov:.8,f:[]},
  {n:'Planta alta',d:'Tres recámaras, cada una con baño completo y clóset, y estudio.',lvl:1,t:[3.5,.2,6],yaw:-.6,pitch:.9,dist:18,fov:.62,f:[],v:{dist:23}},
  V('Recámara principal','Recámara principal con clóset, ventana con persiana y baño propio.',1,6.5,8.6,4.4,11.6,[11]),
  V('Baño principal','Baño completo con cancel de vidrio y tocador de madera.',1,5.7,6.4,6.3,8.2,[13],{p:.3}),
  V('Estudio','Estudio con espacio para sala de TV y mueble de nogal para oficina.',1,4.1,5.4,6.4,2.6,[9,10,12]),
  V('Recámara 2','Recámara al frente con clóset y baño propio.',1,3.3,.6,.6,1.8,[]),
  V('Recámara 3','Recámara con clóset y baño completo.',1,2.65,9.2,2.2,12,[],{p:.32,fov:1.3})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Medio baño',1.1,1.3],['Recibidor',3.0,1.3],['Cocina',4.8,1.8],['Lavado',6.3,1.3],['Comedor',5.3,8.4],['Sala',1.8,8.6],['Patio',3.5,D+1.6],['Estacionamiento',4.5,-2.6]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara 2',1.9,1.4],['Baño',5.4,1.0],['Estudio',5.4,3.9],['Recámara principal',5.0,10.0],['Baño',6.2,7.0],['Recámara 3',2.6,10.4],['Baño',.9,8.3]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
