/* Departamento en Privalia Ambienta (primer nivel, 2 recámaras, 2 baños completos, sala-comedor, cocina y área de servicio).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde el jardín, z = fondo. El jardín del conjunto queda en z negativo. */
(function(){
// fotos: edificio de 5 niveles color crema con jardín y reja; adentro piso cerámico beige brillante, muros blancos,
// puertas en gris oscuro, clósets de madera clara con cajonera, persianas enrollables, cocina en L blanca con cubierta negra,
// baños con regadera de azulejo, área de servicio con lavadero, boiler y ventana de persiana fija
var T='#d6c5a8', EXT='#efe7d8', DARK='#2b2b2d', PUERTA='#2f3033', CLO='#d6ccb7', BLANCO='#f5f3ef', AZ='#ece8df';
var W=7.2, D=10.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var DOOR=function(a,b,h,ang){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:PUERTA,mat:0,marco:'#e7e4dc'};};
var boxes=[
  /* edificio: niveles de arriba, color crema, con ventanas */
  [-.1,2.6,-.1,W+.1,13.4,D+.1,EXT,{mat:34}],
  [-.1,2.55,-.35,W+.1,2.7,-.1,'#e6ddcc',{mat:34}]
];
[0,1,2,3].forEach(function(k){var y=3.3+k*2.6;
  boxes.push([.5,y,-.13,3.1,y+1.35,-.1,'#465260',{mat:30}],[.5,y-.06,-.16,3.1,y,-.1,'#e9e1d2',{mat:34}],[1.78,y,-.15,1.82,y+1.35,-.1,'#f1ede6',{mat:34}]);
  boxes.push([4.3,y+.35,-.13,5.3,y+1.35,-.1,'#465260',{mat:30}],[6.1,y+.55,-.13,6.9,y+1.35,-.1,'#465260',{mat:30}]);
});
/* reja del jardín: barrotes cafés y dos travesaños */
var RX0=-4.5, RX1=W+5;
boxes.push([RX0,.1,-3.92,RX1,.15,-3.88,'#5b4a3c',{mat:16}],[RX0,1.05,-3.92,RX1,1.1,-3.88,'#5b4a3c',{mat:16}]);
for(var x=RX0;x<=RX1;x+=.16) boxes.push([x-.012,0,-3.91,x+.012,1.12,-3.89,'#5b4a3c',{mat:16}]);
/* edificios vecinos del conjunto */
boxes.push([-17,0,2,-8,13.4,12,'#ece4d5',{mat:11}],[W+9,0,4,W+18,13.4,14,'#eee6d8',{mat:11}]);
var plan={
  sky:'#d6e6f6', center:[3.6,0,5], frame:DARK, tile:.45, gloss:.9, marble:.25, wallOut:EXT, wallMat:14, wallIn:BLANCO, zoclo:'#cdbb9c',
  ground:[
    [-16,-0.09,-16,W+17,24,'#7d9a5a',2],
    [-16,-0.07,-6.6,W+17,-5.1,'#c4c1ba',3],
    [-16,-0.06,-3.95,W+17,-.6,'#80a05c',2],
    [-16,-0.05,-.6,W+17,0,'#d2cec6',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* frente al jardín: ventanal de la sala, ventana de la cocina y del área de servicio */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.5,to:3.1,sill:.45,head:2.2,kind:'window',blind:.12,roller:true,blindColor:'#dcd8d0'},
      {from:5.05,to:5.7,sill:1.05,head:2.1,kind:'window',mid:false,blind:.25,roller:true,blindColor:'#e6e2da'},
      {from:6.1,to:6.9,sill:1.3,head:2.1,kind:'window',mid:false,grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6,open:[{from:2.2,to:4.6,sill:.9,head:2.2,kind:'window'}]},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6,open:[
      {from:3.2,to:4.15,head:2.15,kind:'door',hinge:'from',ang:0,color:PUERTA,mat:0,marco:DARK},
      {from:5.4,to:6.2,sill:1.6,head:2.1,kind:'window',mid:false}]},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.7,to:2.6,sill:1.0,head:2.15,kind:'window',blind:.35,roller:true,blindColor:'#d9d5cc'},
      {from:4.6,to:6.4,sill:1.0,head:2.15,kind:'window',blind:.3,roller:true,blindColor:'#d9d5cc'}]},
    /* cocina: medio muro hacia la sala y puerta al pasillo */
    {ax:'z',c:3.6,from:0,to:3.0,open:[{from:.5,to:2.6,sill:1.05,head:2.1,kind:'gap'}]},
    {ax:'x',c:3.0,from:3.6,to:W,open:[DOOR(4.9,5.65,'from',-1.2)]},
    {ax:'z',c:5.8,from:0,to:3.0,open:[DOOR(2.05,2.8,'to',1.2)]},
    /* pasillo hacia las recámaras, baño 2 y entrada */
    {ax:'z',c:3.6,from:4.3,to:7.2,open:[DOOR(6.3,7.05,'to',-1.25)]},
    {ax:'x',c:5.4,from:0,to:3.6},
    {ax:'x',c:4.2,from:4.6,to:W},
    {ax:'z',c:4.6,from:4.2,to:7.2,open:[DOOR(4.95,5.7,'from',-1.2)]},
    {ax:'x',c:7.2,from:3.6,to:W,open:[DOOR(3.75,4.5,'from',1.2)]},
    /* baño de la recámara principal */
    {ax:'x',c:7.4,from:0,to:1.9,open:[DOOR(1.05,1.75,'to',1.2)]},
    {ax:'z',c:1.9,from:5.4,to:7.4}
  ],
  boxes:boxes.concat([
    /* azulejo en las regaderas */
    [.1,0,5.5,.12,2.2,6.5,AZ,{mat:17}],[.1,0,5.5,1.1,2.2,5.52,AZ,{mat:17}],
    [W-.12,0,4.3,W-.1,2.2,5.35,AZ,{mat:17}],[5.9,0,4.3,W-.1,2.2,4.32,AZ,{mat:17}]
  ]),
  items:[
    ['arbol',-2.5,-5.9,0,{h:4.6,r:1.6,seed:3}],['arbol',W+2.4,-6.0,0,{h:4.2,r:1.5,seed:7}],['planta',1.2,-2.4,0,{h:.9}],['planta',4.6,-2.2,0,{h:.8}],
    /* sala */
    ['sofa',3.0,1.5,-90,{s:1,w:2.2,color:'#8b8a86',color2:'#9a9994'}],['tapete',1.75,1.5,0,{s:1,w:1.6,d:2.3,color:'#d6cdbd',color2:'#c5bba9'}],
    ['mesaCentro',1.8,1.5,90,{s:1,w:.9,d:.55,color:'#3a302a'}],['tv',.1,1.4,90,{s:1,w:1.3}],['planta',.4,.45,0,{s:1,h:1.2}],
    /* comedor */
    ['mesa',1.8,4.1,0,{s:1,w:1.5,d:.9,color:'#a88a66'}],['silla',1.4,3.55,0,{s:1,color:'#4a4a4c'}],['silla',2.2,3.55,0,{s:1,color:'#4a4a4c'}],
    ['silla',1.4,4.65,180,{s:1,color:'#4a4a4c'}],['silla',2.2,4.65,180,{s:1,color:'#4a4a4c'}],
    /* cocina en L, blanca con cubierta negra */
    ['barra',4.72,.1,0,{len:2.0,estufa:-.35,campana:1,color:'#ecebe6',mat:0,cubierta:'#1f1f21',altos:[[-.35,1.05]],colorAltos:'#ecebe6'}],
    ['barra',5.7,1.3,-90,{len:1.2,tarja:-.25,copete:true,color:'#ecebe6',mat:0,cubierta:'#1f1f21'}],['refri',4.25,2.9,-180,{s:1}],
    /* área de servicio */
    ['lavadero',6.55,.1,0],['lavadora',W-.1,1.55,-90],['boiler',W-.3,2.55,0],
    /* recámara principal */
    ['cama',1.85,D-1.05,180,{s:1,w:1.6,manta:'#b9c3cb'}],['buro',.7,D-.3,180,{s:1}],['buro',3.0,D-.3,180,{s:1}],
    ['closetM',2.05,6.9,90,{w:1.9,color:CLO}],
    /* baño principal */
    ['regadera',.1,5.5,0,{w:1.0,d:.95}],['wc',1.4,5.48,0],['lavabo',1.82,6.6,-90],
    /* recámara 2 */
    ['cama',W-1.05,8.65,-90,{s:1,w:1.4,manta:'#cbb79c'}],['buro',W-.3,7.6,-90,{s:1}],['closetM',3.7,8.7,90,{w:1.9,color:CLO}],
    /* baño 2 */
    ['regadera',W-.1,4.3,-90,{w:1.05,d:.9}],['wc',W-.08,6.35,-90],['lavabo',5.4,7.1,180],
    /* entrada */
    ['planta',6.31,3.81,0,{s:1,h:1.1}],
    ['plafon',1.75,1.75,0],['plafon',1.8,4.1,0],['plafon',4.7,1.5,0],['plafon',6.5,1.5,0],['plafon',4.1,5.4,0],['plafon',5.9,3.6,0],
    ['plafon',2.7,8.6,0],['plafon',.95,6.4,0],['plafon',5.9,8.6,0],['plafon',5.9,5.7,0]
  ]
};
var stops=[
  {n:'Departamento',d:'Sala-comedor, cocina, área de servicio, dos recámaras y dos baños completos, en primer nivel.',lvl:0,t:[3.6,.2,5],yaw:-.6,pitch:.95,dist:18,fov:.62,f:[1],v:{dist:23}},
  {n:'Edificio',d:'Edificio dentro del conjunto, con jardín y reja perimetral.',lvl:0,t:[3.4,3.6,0],yaw:-.35,pitch:.12,dist:15,fov:.8,f:[2],v:{dist:24}},
  V('Sala y comedor','Sala-comedor con ventanal al jardín y medio muro hacia la cocina.',0,2.6,5.1,1.6,.3,[1,10],{p:.2}),
  V('Cocina','Cocina en L con estufa, campana, alacenas y cubierta negra.',0,5.25,2.6,4.2,.3,[13],{p:.3}),
  V('Área de servicio','Área de servicio con lavadero, toma para lavadora y boiler.',0,6.2,2.75,6.85,.3,[12,11],{p:.3}),
  V('Pasillo','Pasillo hacia las recámaras y el baño completo.',0,4.1,3.3,4.1,7.1,[8],{p:.12}),
  V('Recámara principal','Recámara principal con clóset de madera, cajonera y baño propio.',0,2.4,6.2,1.6,9.6,[3,4],{p:.24,fov:1.3}),
  V('Baño principal','Baño completo con regadera dentro de la recámara.',0,0.3,7.25,1.8,5.5,[5,7],{p:.4,fov:1.5}),
  V('Recámara 2','Segunda recámara con clóset de madera y ventana con persiana.',0,4.3,7.5,6.8,9.6,[6,14]),
  V('Baño 2','Segundo baño completo junto al pasillo.',0,4.9,6.6,6.8,4.6,[9],{p:.25})
];
window.TOUR={levels:[
  {n:'Departamento',plan:plan,rooms:[['Sala',1.75,1.75],['Comedor',1.8,4.1],['Cocina',4.7,1.5],['Área de servicio',6.5,1.5],['Recámara principal',2.6,8.6],['Baño',.95,6.4],['Recámara 2',5.9,8.6],['Baño',5.9,5.7],['Entrada',5.9,3.6]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
