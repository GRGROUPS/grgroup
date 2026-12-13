/* Casa en Hacienda del Bosque, Corregidora (dos plantas dentro de privada; 3 recámaras, 2.5 baños, cochera para 2 autos).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: casas blancas de dos plantas con techito de teja sobre la puerta, cochera larga; adentro piso de loseta beige,
// muros crema, ventiladores de techo, escalera en L con barandal negro, patio de servicio con muros de block y techo traslúcido
var T='#d9c8a9', EXT='#f4f2ec', DARK='#1f2022', CREMA='#f3ead8', PUERTA='#7a5536', TEJA='#9a4a33', BLOCK='#b8b4ab';
var W=5.0, D=9.6;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#e5ecf3', center:[2.5,0,4.8], frame:DARK, tile:.5, gloss:.9, marble:.3, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdb995',
  ground:[
    [-10,-0.09,-16,15,20,'#c9c6bf',3],
    [-10,-0.06,-16,15,-9,'#c3c1bb',3],
    /* cochera larga de concreto con jardinera a la izquierda */
    [.9,-0.02,-9,W,0,'#c4c0b8',3],[0,-0.025,-9,.9,0,'#7a6a52',2],
    [0,-0.015,D,W,D+2.2,'#bdb9b1',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:3.95,to:4.8,head:2.15,kind:'door',hinge:'from',ang:0,color:'#ece8e0',mat:0,marco:DARK},
      {from:.6,to:2.0,sill:.95,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.8,to:2.0,sill:1.2,head:2.1,kind:'window',grille:true},
      {from:3.6,to:4.45,head:2.15,kind:'door',hinge:'to',ang:-1.0,color:'#f1f0ec',mat:0}]},
    /* recámara de planta baja al frente */
    {ax:'z',c:2.8,from:0,to:3.4},
    {ax:'x',c:3.4,from:0,to:2.8,open:[{from:1.9,to:2.65,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6}]},
    /* medio baño junto a la entrada */
    {ax:'x',c:1.9,from:3.8,to:W},
    {ax:'z',c:3.8,from:1.9,to:3.4,open:[{from:2.2,to:2.85,head:2.05,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:3.4,from:3.8,to:W},
    /* patio de servicio de block */
    {ax:'z',c:0,from:D,to:D+2.2,h:2.6,color:BLOCK,mat:4},{ax:'z',c:W,from:D,to:D+2.2,h:2.6,color:BLOCK,mat:4},{ax:'x',c:D+2.2,from:0,to:W,h:2.6,color:BLOCK,mat:4}
  ],
  boxes:[
    /* planta alta vista desde la calle */
    [-.1,2.6,-.1,W+.1,5.4,D+.1,EXT,{mat:34}],
    [.6,3.4,-.13,2.0,4.6,-.1,'#3b4652',{mat:30}],[3.2,3.4,-.13,4.4,4.6,-.1,'#3b4652',{mat:30}],
    [.5,3.3,-.2,2.1,3.38,-.1,'#e6e2da',{mat:34}],[3.1,3.3,-.2,4.5,3.38,-.1,'#e6e2da',{mat:34}],
    /* techito de teja sobre la puerta */
    [3.7,2.3,-.75,5.05,2.42,0,TEJA,{mat:12}],
    [-6.8,0,-1,-.1,5.4,D,'#f1efe9',{mat:11}],[W+.1,0,-1,W+6.8,5.4,D,'#efede7',{mat:11}],
    /* techo traslúcido del patio de servicio */
    [0,2.5,D,W,2.54,D+2.2,'#e9f0f2',{mat:0,a:.45}]
  ],
  items:[
    ['camioneta',2.95,-3.2,180,{color:'#e4e4e2'}],['planta',.45,-2,0,{h:1.2,seed:3}],['planta',.45,-5,0,{h:1.0,seed:5}],
    /* escalera junto al muro derecho */
    ['escalera',W-.5,3.6,0,{w:.9,n:13,huella:.25,alto:2.6,color:'#d4c2a3',mat:1,barandal:1}],
    /* recámara de planta baja */
    ['cama',1.05,1.7,90,{s:1,w:1.4,manta:'#c5b19a'}],['buro',.3,.55,90,{s:1}],
    /* sala */
    ['sofa',1.5,6.3,180,{s:1,w:2.2,color:'#8b8378',color2:'#978f84'}],['tapete',1.5,4.9,0,{s:1,w:2.2,d:1.8,color:'#c6b89f',color2:'#b7a98f'}],
    ['mesaCentro',1.5,4.9,0,{s:1,w:.9,d:.55,color:'#5e4330'}],['tv',1.5,3.52,0,{s:1,w:1.2}],
    /* comedor y cocina */
    ['mesa',2.4,7.6,0,{s:1,w:1.4,d:.85,color:'#a37d55'}],['silla',2.0,7.1,0,{s:1,color:'#5b4433'}],['silla',2.8,7.1,0,{s:1,color:'#5b4433'}],
    ['silla',2.0,8.1,180,{s:1,color:'#5b4433'}],['silla',2.8,8.1,180,{s:1,color:'#5b4433'}],
    ['barra',.1,8.3,90,{len:2.4,estufa:-.6,tarja:.6,campana:1,color:'#e6e1d6',mat:0,cubierta:'#4b4744',altos:[[-.2,2.0]],colorAltos:'#e6e1d6'}],
    ['refri',W-.1,8.5,-90,{s:1}],
    /* medio baño */
    ['wc',W-.08,2.9,-90],['lavabo',4.45,1.98,0],
    /* patio de servicio */
    ['lavadero',.6,D+1.95,180],['lavadora',1.6,D+1.95,180],['boiler',W-.35,D+1.9,0],
    ['plafon',1.4,1.7,0],['plafon',1.6,5.0,0],['plafon',2.4,7.4,0],['plafon',4.4,1.0,0],['plafon',4.4,2.6,0]
  ]
};
var alta={
  sky:'#e5ecf3', center:[2.5,0,4.8], frame:DARK, tile:.5, gloss:.85, marble:.3, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdb995',
  ground:[[-10,-0.09,-16,15,20,'#d9dcde',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:.6,to:2.0,sill:.9,head:2.1,kind:'window'},{from:3.2,to:4.4,sill:1.3,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.8,to:2.2,sill:.95,head:2.1,kind:'window'},{from:3.6,to:4.4,sill:1.4,head:2.1,kind:'window',mid:false}]},
    /* recámara principal al frente con su baño */
    {ax:'x',c:3.6,from:0,to:4.0,open:[{from:2.3,to:3.05,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:1.6,from:3.4,to:W,open:[{from:3.6,to:4.3,head:2.05,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'z',c:3.4,from:1.6,to:3.6},
    /* barandal negro del cubo de la escalera */
    {ax:'z',c:4.0,from:3.6,to:6.85,h:.95,t:.05,color:DARK},
    /* recámara 2 y baño completo al fondo */
    {ax:'x',c:7.0,from:0,to:3.0,open:[{from:1.9,to:2.65,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'z',c:3.0,from:7.0,to:D},
    {ax:'x',c:7.8,from:3.0,to:W,open:[{from:3.2,to:3.9,head:2.05,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]}
  ],
  boxes:[[-6.8,0,-1,-.1,2.8,D,'#f1efe9',{mat:11}],[W+.1,0,-1,W+6.8,2.8,D,'#efede7',{mat:11}]],
  items:[
    ['hueco',W-.5,3.6,0,{w:.95,l:3.25,lados:[],color:'#d4c2a3'}],
    /* recámara principal */
    ['cama',1.7,1.05,0,{s:1,w:1.6,manta:'#a7b3c0'}],['buro',.5,.3,0,{s:1}],['buro',2.9,.3,0,{s:1}],['closet',.1,2.6,90,{s:1,w:1.4,ropa:1}],
    /* baño de la recámara principal */
    ['regadera',W-.5,3.52,180,{w:.9,d:.9}],['wc',3.48,2.3,90],['lavabo',4.6,1.68,0],
    /* alcoba o sala de estar */
    ['sofa',.1,5.3,90,{s:1,w:1.9,color:'#6f7b88',color2:'#7b8794'}],['mesaCentro',1.2,5.3,0,{s:1,w:.6,d:.8,color:'#5e4330'}],['planta',3.6,4.0,0,{s:1,h:1.2}],
    /* recámara 2 */
    ['cama',1.5,D-1.05,180,{s:1,w:1.35,manta:'#d6b8a8'}],['buro',.4,D-.3,180,{s:1}],['closet',.1,7.9,90,{s:1,w:1.2,ropa:1}],
    /* baño completo */
    ['regadera',W-.5,D-.08,180,{w:.9,d:.9}],['wc',3.08,8.9,90],['lavabo',3.6,D-.08,180],
    ['plafon',1.7,1.8,0],['plafon',4.2,2.6,0],['plafon',1.6,5.3,0],['plafon',1.5,8.3,0],['plafon',4.0,8.7,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Recámara al frente, medio baño, sala, comedor, cocina y patio de servicio techado.',lvl:0,t:[2.5,.2,4.8],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:21}},
  {n:'Fachada',d:'Casa de dos plantas dentro de privada, con cochera para 2 autos. La privada tiene asadores, juegos y estacionamiento de visitas.',lvl:0,t:[2.5,2.5,0],yaw:-.3,pitch:.09,dist:12,fov:.75,f:[1,5,2,3,4],v:{dist:16}},
  V('Sala','Sala con piso de loseta, junto a la escalera.',0,3.4,4.0,.6,9.3,[6,19,21]),
  V('Cocina y comedor','Comedor y cocina al fondo, con salida al patio de servicio.',0,3.5,8.9,.4,3.8,[20],{p:.28}),
  V('Recámara de planta baja','Recámara en planta baja con ventana a la calle.',0,2.6,3.2,.3,.3,[7,9]),
  {n:'Patio de servicio',d:'Patio de servicio con muros de block, techo traslúcido, lavadero y calentador.',lvl:0,t:[4,1.55,10.05],yaw:-1.094,pitch:0.3,dist:0.01,fov:1.5,f:[23,24,25]},
  {n:'Planta alta',d:'Recámara principal con baño, alcoba o sala de estar, segunda recámara y baño completo.',lvl:1,t:[2.5,.2,4.8],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[14,18],v:{dist:20}},
  V('Recámara principal','Recámara principal al frente, con su baño completo.',1,3.2,3.3,.4,.3,[10,11,15,13]),
  V('Alcoba','Sala de estar o alcoba en la planta alta, junto a la escalera; al fondo, el baño completo.',1,3.7,6.7,.4,3.8,[22,17,12]),
  V('Recámara 2','Segunda recámara con ventana al fondo.',1,2.7,7.3,.3,9.3,[16])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Recámara',1.4,1.7],['Medio baño',4.4,2.6],['Sala',1.6,5.0],['Cocina',1.2,8.3],['Comedor',2.4,7.4],['Patio de servicio',2.5,10.7],['Cochera',2.95,-3.2]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',1.7,1.8],['Baño',4.2,2.6],['Alcoba',1.6,5.3],['Recámara 2',1.5,8.3],['Baño',4.0,8.7]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
