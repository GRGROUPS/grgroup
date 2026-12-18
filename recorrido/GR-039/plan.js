/* Casa en Misión Carrillo (98 m², dos plantas, 3 recámaras arriba, 2.5 baños, cochera para 2 autos, 2 patios de servicio).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada blanca con cochera techada sobre columnas y ventanal cuadriculado arriba; adentro muros blancos texturizados,
// loseta blanca, puertas grises, escalera recta entre muros, cocina con barra hacia el patio, ventanal con protección de herrería
var T='#e6e4df', EXT='#f5f5f2', DARK='#26272a', GRIS='#5c6066', BLANCO='#f7f6f3', PUERTA='#5c6066';
var W=6.0, D=9.2;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#d9e7f5', center:[3,0,4.6], frame:DARK, tile:.5, gloss:.85, marble:.3, wallOut:EXT, wallMat:14, wallIn:BLANCO, zoclo:'#dddbd5',
  ground:[
    [-10,-0.09,-15,16,20,'#c9c6bf',3],
    [-10,-0.06,-15,16,-8,'#6f7174',0],
    [-10,-0.03,-8,16,-6.6,'#d3d0c9',3],
    [0,-0.02,-6.6,W,0,'#c8c4bc',3],
    [0,-0.015,D,W,D+2.4,'#c3c0b9',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta y ventanal con protección de herrería */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:1.0,to:1.9,head:2.15,kind:'door',hinge:'from',ang:0,color:GRIS,mat:0,marco:DARK},
      {from:3.4,to:4.8,sill:.3,head:2.2,kind:'window',grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.15,to:.9,head:2.15,kind:'door',hinge:'from',ang:1.0,color:'#f1f0ec',mat:0},
      {from:2.4,to:4.6,sill:1.0,head:2.1,kind:'window'}]},
    /* escalera recta entre muros */
    {ax:'z',c:1.0,from:4.0,to:7.6},
    /* medio baño */
    {ax:'x',c:4.0,from:4.7,to:W},{ax:'x',c:5.5,from:4.7,to:W},
    {ax:'z',c:4.7,from:4.0,to:5.5,open:[{from:4.2,to:4.9,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:0}]},
    /* patio de servicio trasero */
    {ax:'z',c:0,from:D,to:D+2.4,h:2.6,color:'#ecebe7'},{ax:'z',c:W,from:D,to:D+2.4,h:2.6,color:'#ecebe7'},{ax:'x',c:D+2.4,from:0,to:W,h:2.6,color:'#c3bdb1',mat:4}
  ],
  boxes:[
    /* planta alta vista desde la calle: volumen blanco con ventanal cuadriculado */
    [-.1,2.6,-.1,W+.1,5.4,D+.1,EXT,{mat:34}],
    [2.6,3.0,-.13,5.4,4.9,-.1,'#3b4652',{mat:30}],
    [2.6,3.95,-.16,5.4,4.0,-.1,'#f2f2f0',{mat:34}],[3.5,3.0,-.16,3.55,4.9,-.1,'#f2f2f0',{mat:34}],[4.45,3.0,-.16,4.5,4.9,-.1,'#f2f2f0',{mat:34}],
    [.4,3.6,-.13,1.4,4.6,-.1,'#3b4652',{mat:30}],
    /* cochera techada con columnas */
    [-.1,2.55,-6.0,W+.1,2.75,0,'#f3f3f0',{mat:0}],[W-.35,0,-6.0,W,2.55,-5.7,'#f3f3f0',{mat:0}],[W-.35,0,-3.2,W,2.55,-2.9,'#f3f3f0',{mat:0}],
    [-6.8,0,-1,-.1,5.4,D,'#e9e7e1',{mat:11}],[W+.1,0,-1,W+6.8,4.2,D,'#ebe9e3',{mat:11}]
  ],
  items:[
    ['camioneta',2.3,-3.2,180,{color:'#9aa0a6'}],['arbol',-1.2,-7.2,0,{h:4.0,r:1.4,seed:4}],
    /* escalera que sube hacia el frente */
    ['escalera',.5,7.6,180,{w:.95,n:13,huella:.25,alto:2.6,color:'#dcd9d2',mat:1,barandal:0}],
    /* sala */
    ['sofa',4.0,3.4,180,{s:1,w:2.3,color:'#6f747a',color2:'#7c8187'}],['tapete',4.0,2.0,0,{s:1,w:2.4,d:1.7,color:'#cfcac0',color2:'#bfb9ae'}],
    ['mesaCentro',4.0,2.0,0,{s:1,w:.9,d:.55,color:'#4b3a2c'}],['planta',.4,.5,0,{s:1,h:1.4}],
    /* comedor */
    ['mesa',2.8,5.0,0,{s:1,w:1.5,d:.9,color:'#a48461'}],['silla',2.4,4.45,0,{s:1,color:'#454a50'}],['silla',3.2,4.45,0,{s:1,color:'#454a50'}],
    ['silla',2.4,5.55,180,{s:1,color:'#454a50'}],['silla',3.2,5.55,180,{s:1,color:'#454a50'}],
    /* cocina en L con barra */
    ['barra',W-.1,7.6,-90,{len:3.0,estufa:.6,tarja:-.6,campana:1,color:'#e9e7e1',mat:0,cubierta:'#9b9590',altos:[[-1.5,.25],[.95,1.5]],colorAltos:'#e9e7e1'}],
    ['barra',3.4,D-.1,180,{len:2.0,copete:true,color:'#e9e7e1',mat:0,cubierta:'#9b9590'}],['refri',1.45,D-.1,180,{s:1}],
    /* medio baño */
    ['wc',W-.08,4.9,-90],['lavabo',5.35,4.08,0],
    /* patio de servicio */
    ['lavadero',W-.6,D+2.15,180],['planta',.5,D+2.0,0,{h:1.0}],
    ['plafon',4.0,2.0,0],['plafon',2.8,5.0,0],['plafon',4.0,7.6,0],['plafon',5.35,4.75,0]
  ]
};
var alta={
  sky:'#d9e7f5', center:[3,0,4.6], frame:DARK, tile:.5, gloss:.8, marble:.3, wallOut:EXT, wallMat:14, wallIn:BLANCO, zoclo:'#dddbd5',
  ground:[[-10,-0.09,-15,16,20,'#d9dcde',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:2.6,to:5.4,sill:.4,head:2.3,kind:'window'},{from:.4,to:1.4,sill:1.0,head:2.0,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6,open:[{from:4.4,to:5.6,sill:1.0,head:2.0,kind:'window'},{from:7.2,to:8.4,sill:1.0,head:2.0,kind:'window'}]},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.5,to:1.4,sill:1.5,head:2.0,kind:'window',mid:false}]},
    /* recámara principal al frente */
    {ax:'x',c:3.8,from:1.0,to:W,open:[{from:1.25,to:2.0,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:0}]},
    {ax:'x',c:3.8,from:0,to:1.0,h:.95,t:.05,color:'#e8e6e1'},
    /* pasillo, recámaras 2 y 3 y baño */
    {ax:'z',c:1.0,from:4.35,to:7.6,h:.95,t:.08,color:'#e8e6e1'},
    {ax:'z',c:2.2,from:3.8,to:D,open:[
      {from:4.1,to:4.85,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:0},
      {from:6.8,to:7.55,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:0}]},
    {ax:'x',c:6.5,from:2.2,to:W},
    {ax:'x',c:7.6,from:0,to:2.2,open:[{from:1.25,to:1.95,head:2.05,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:0}]}
  ],
  boxes:[[-6.8,0,-1,-.1,2.8,D,'#e9e7e1',{mat:11}],[W+.1,0,-1,W+6.8,1.6,D,'#ebe9e3',{mat:11}]],
  items:[
    ['hueco',.5,4.35,0,{w:.95,l:3.25,lados:[],color:'#dcd9d2'}],
    /* recámara principal */
    ['cama',3.9,1.05,0,{s:1,w:1.6,manta:'#9aa9b8'}],['buro',2.7,.3,0,{s:1}],['buro',5.1,.3,0,{s:1}],['closet',.1,2.0,90,{s:1,w:1.6,ropa:1}],
    /* recámara 2 */
    ['cama',W-1.05,5.15,-90,{s:1,w:1.35,manta:'#c9b49a'}],['closet',3.4,3.9,0,{s:1,w:1.3,ropa:1}],
    /* recámara 3 */
    ['cama',W-1.05,7.85,-90,{s:1,w:1.35,manta:'#a9b9a5'}],['closet',3.4,D-.1,180,{s:1,w:1.3,ropa:1}],
    /* baño completo */
    ['regadera',.55,D-.08,180,{w:1.0,d:.9}],['wc',2.12,8.6,-90],['lavabo',1.55,7.68,0],
    ['plafon',3.6,1.9,0],['plafon',4.1,5.15,0],['plafon',4.1,7.85,0],['plafon',1.1,8.4,0],['plafon',1.6,5.6,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala con ventanal, comedor, cocina con barra, medio baño y patio de servicio.',lvl:0,t:[3,.2,4.6],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:21}},
  {n:'Fachada',d:'Casa de dos plantas con cochera techada para 2 autos.',lvl:0,t:[3,2.5,0],yaw:-.3,pitch:.09,dist:12.5,fov:.75,f:[1],v:{dist:16.5}},
  V('Sala','Sala al frente con ventanal y protección de herrería.',0,2.2,4.1,4.6,.3,[8,14]),
  V('Comedor y cocina','Comedor y cocina con barra y ventana al patio de servicio.',0,4.4,.8,2.4,8.9,[13,17],{p:.25}),
  {n:'Patio de servicio',d:'Patio de servicio con lavadero; la casa tiene dos patios.',lvl:0,t:[0.55,1.55,9.35],yaw:0.993,pitch:0.3,dist:0.01,fov:1.5,f:[15,16]},
  {n:'Planta alta',d:'Tres recámaras con clóset y baño completo, con la escalera entre muros.',lvl:1,t:[3,.2,4.6],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[2,10],v:{dist:20}},
  V('Recámara principal','Recámara principal al frente, con ventanal a la calle.',1,4.9,3.4,1.2,.5,[5,7]),
  V('Recámara 2','Recámara con ventana lateral.',1,2.5,6.2,5.6,4.0,[9,6]),
  V('Recámara 3','Recámara del fondo con ventana lateral.',1,2.5,6.8,5.7,9.0,[3,4]),
  V('Pasillo y baño','Pasillo de la planta alta y baño completo al fondo.',1,1.0,4.3,1.6,8.9,[11,12],{p:.2,fov:1.3})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',4.0,2.0],['Comedor',2.8,5.0],['Cocina',4.2,7.8],['Medio baño',5.35,4.75],['Patio de servicio',3,10.4],['Cochera',2.3,-3.2]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',3.6,1.9],['Recámara 2',4.1,5.15],['Recámara 3',4.1,7.85],['Baño',1.1,8.4]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
