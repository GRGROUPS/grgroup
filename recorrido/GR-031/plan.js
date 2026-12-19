/* Casa en preventa en Zaru Residencial, Zákia (173 m² de construcción en terreno de 130 m², dos plantas).
   No hay plano: la distribución se armó con los renders, las fotos del avance de obra y la ficha; medidas aproximadas,
   distribución por confirmar con Iñaki. Metros. x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// renders: fachada blanca con volumen gris de block en la planta alta (ranuras horizontales), puerta de madera oscura,
// ventanal y cochera con piso de concreto y franjas de pasto; adentro porcelanato gris claro grande, sala-comedor abierta,
// cocina de madera oscura con isla de mármol y ventanales al jardín
var T='#dedbd6', EXT='#f2f1ee', GRIS='#7b7d80', DARK='#26272a', MADO='#4f3626', MARM='#dcd8d1', PUERTA='#f4f3ef';
var W=7.5, D=12;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#e9eef1', center:[3.75,0,6], frame:DARK, tile:.6, gloss:.85, marble:.35, wallOut:EXT, wallMat:14, wallIn:'#f6f5f2', zoclo:'#d6d3cd',
  ground:[
    [-10,-0.09,-17,18,26,'#8fae6b',2],
    [-10,-0.06,-17,18,-9.4,'#6f7174',0],
    [-10,-0.03,-9.4,18,-8.2,'#d3d0c9',3],
    /* acceso: losas de concreto con pasto entre ellas; cochera a la derecha */
    [4.2,-0.02,-8.2,7.4,0,'#cbc8c1',3],[.6,-0.025,-8.2,4.0,0,'#8bb062',2],
    [0,-0.015,D,W,D+3.6,'#86ad5c',2],[0,-0.012,D,W,D+1.1,'#cdc9c1',3]
  ].concat((function(){var a=[],i;for(i=0;i<5;i++)a.push([1.0,-0.018,-1.2-i*1.4,2.4,-.3-i*1.4,'#d6d3cc',3]);return a;})()),
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta de madera oscura a la izquierda y ventanal de la sala */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.8,out:-1,open:[
      {from:1.0,to:2.05,head:2.4,kind:'door',hinge:'from',ang:0,color:MADO,mat:6,marco:'#1f2022'},
      {from:3.3,to:5.8,sill:.45,head:2.3,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.8},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.8,open:[{from:5.0,to:6.8,sill:.9,head:2.3,kind:'window'}]},
    /* fondo: ventanales corredizos al jardín y ventana del lavado */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.8,open:[
      {from:.5,to:1.6,sill:1.1,head:2.2,kind:'window',mid:false},
      {from:2.6,to:7.0,head:2.45,kind:'glassdoor'}]},
    /* recibidor y medio baño a la izquierda de la entrada */
    {ax:'z',c:2.4,from:2.6,to:4.9,open:[{from:3.6,to:4.35,head:2.1,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:2.6,from:0,to:2.4},{ax:'x',c:4.9,from:0,to:2.4},
    /* cuarto de lavado al fondo */
    {ax:'z',c:2.3,from:9.6,to:D,open:[{from:9.8,to:10.55,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:9.6,from:0,to:2.3},
    /* jardín trasero */
    {ax:'z',c:0,from:D,to:D+3.6,h:2.3,color:'#d6d2ca'},{ax:'z',c:W,from:D,to:D+3.6,h:2.3,color:'#d6d2ca'},{ax:'x',c:D+3.6,from:0,to:W,h:2.3,color:'#d6d2ca'}
  ],
  boxes:[
    /* planta alta vista desde la calle: volumen gris de block con ranuras a la izquierda y volumen blanco con ventana */
    [-.1,2.8,-.25,3.4,5.9,D+.1,GRIS,{mat:32}],
    [.6,4.1,-.27,1.6,4.22,-.24,'#2b2c2e',{mat:34}],[.6,4.4,-.27,1.6,4.52,-.24,'#2b2c2e',{mat:34}],[.6,4.7,-.27,1.6,4.82,-.24,'#2b2c2e',{mat:34}],
    [2.2,4.1,-.27,3.1,4.22,-.24,'#2b2c2e',{mat:34}],[2.2,4.4,-.27,3.1,4.52,-.24,'#2b2c2e',{mat:34}],[2.2,4.7,-.27,3.1,4.82,-.24,'#2b2c2e',{mat:34}],
    [3.4,2.8,-.1,W+.1,5.9,D+.1,EXT,{mat:34}],
    [4.2,3.5,-.12,6.8,4.9,-.1,'#3d4a55',{mat:10}],[4.15,3.45,-.16,6.85,3.52,-.1,DARK,{mat:34}],
    /* marco de concreto aparente alrededor de la puerta, luminarias y casas vecinas */
    [.75,0,-.3,.9,2.8,0,GRIS,{mat:12}],[2.15,0,-.3,2.3,2.8,0,GRIS,{mat:12}],[.75,2.55,-.3,2.3,2.8,0,GRIS,{mat:12}],
    [-6.8,0,0,-.1,5.6,D,'#e7e5e0',{mat:11}],[W+.1,0,0,W+6.8,5.6,D,'#ecebe6',{mat:11}]
  ],
  items:[
    ['camioneta',5.8,-4.0,180,{color:'#e9e9e7'}],
    ['arbol',.4,-1.6,0,{h:3.6,r:1.1,seed:7}],['arbol',6.6,D+2.8,0,{h:3.2,r:1.0,seed:5}],
    /* escalera a lo largo del muro izquierdo */
    ['escalera',.55,5.0,0,{w:.95,n:15,huella:.25,alto:3.0,color:'#e3e0da',mat:1,barandal:1}],
    /* sala al frente, frente al ventanal */
    ['sofa',4.6,4.2,180,{s:1,w:2.6,color:'#4b4d52',color2:'#5a5c61'}],['tapete',4.6,2.6,0,{s:1,w:2.6,d:1.9,color:'#5e5f62',color2:'#525356'}],
    ['mesaCentro',4.6,2.7,0,{s:1,w:1.0,d:.6,color:'#cfc9bd'}],['planta',7.05,.5,0,{s:1,h:1.6}],['planta',2.9,.5,0,{s:1}],
    /* comedor y cocina con isla */
    ['mesa',5.4,6.3,90,{s:1,w:1.0,d:1.9,color:'#c8a57a'}],['silla',4.6,5.95,90,{s:1,color:'#3a3a3d'}],['silla',4.6,6.65,90,{s:1,color:'#3a3a3d'}],
    ['silla',6.2,5.95,-90,{s:1,color:'#3a3a3d'}],['silla',6.2,6.65,-90,{s:1,color:'#3a3a3d'}],['silla',5.4,5.2,0,{s:1,color:'#3a3a3d'}],['silla',5.4,7.4,180,{s:1,color:'#3a3a3d'}],
    ['barra',W-.1,9.7,-90,{len:3.6,estufa:-.6,tarja:.9,campana:1,color:MADO,mat:6,cubierta:'#2c2c2e',altos:[[-1.5,1.4]],colorAltos:MADO}],
    ['barra',4.7,9.7,90,{len:2.4,copete:false,color:MADO,mat:6,cubierta:MARM}],
    ['refri',W-.1,11.55,-90,{}],
    /* medio baño */
    ['wc',.08,3.3,90],['lavabo',1.2,2.68,0],
    /* lavado */
    ['lavadora',.5,11.9,180],['lavadero',1.55,11.9,180],
    ['planta',2.9,11.15,0,{s:1,h:1.4}],
    ['plafon',4.6,2.6,0],['plafon',5.4,6.3,0],['plafon',5.6,9.7,0],['plafon',1.2,1.3,0],['plafon',1.2,3.75,0],['plafon',1.15,10.8,0]
  ]
};
var alta={
  sky:'#e9eef1', center:[3.75,0,6], frame:DARK, tile:.6, gloss:.7, marble:.35, wallOut:EXT, wallMat:14, wallIn:'#f6f5f2', zoclo:'#d6d3cd',
  ground:[[-10,-0.09,-17,18,26,'#d9dcde',0]],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.7,open:[
      {from:.6,to:1.6,sill:1.3,head:2.0,kind:'window',mid:false},
      {from:4.2,to:6.8,sill:.75,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.7},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.7,open:[{from:5.1,to:5.9,sill:1.4,head:2.0,kind:'window',mid:false}]},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.7,open:[
      {from:.5,to:1.5,sill:1.3,head:2.0,kind:'window',mid:false},
      {from:3.6,to:6.6,sill:.6,head:2.1,kind:'window'}]},
    /* recámara 3 (frente izquierda) y recámara 2 (frente derecha) */
    {ax:'z',c:3.7,from:0,to:4.4,open:[{from:3.55,to:4.3,head:2.1,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:3.6,from:1.15,to:3.7,open:[{from:2.7,to:3.5,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:3.6,from:0,to:1.15},
    {ax:'x',c:4.4,from:3.7,to:W},
    /* baño completo de recámaras */
    {ax:'z',c:5.2,from:4.4,to:6.9,open:[{from:4.6,to:5.35,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    /* recámara principal al fondo, con vestidor y baño */
    {ax:'x',c:6.9,from:1.15,to:W,open:[{from:3.2,to:4.0,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'z',c:2.6,from:8.7,to:D,open:[{from:9.0,to:9.75,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:8.7,from:0,to:2.6,open:[{from:1.35,to:2.45,head:2.1,kind:'gap'}]},
    {ax:'x',c:10.0,from:0,to:2.6,open:[{from:1.75,to:2.5,head:2.1,kind:'gap'}]}
  ],
  boxes:[
    [-6.8,0,0,-.1,3.4,D,'#e7e5e0',{mat:11}],[W+.1,0,0,W+6.8,3.4,D,'#ecebe6',{mat:11}]
  ],
  items:[
    ['hueco',.55,5.0,0,{w:.95,l:3.75,lados:[1],color:'#e3e0da'}],
    /* recámara 3 */
    ['cama',1.85,1.05,0,{s:1,w:1.4,manta:'#9fb7c9'}],['buro',.75,.3,0,{s:1}],['closet',.1,2.4,90,{s:1,w:1.6}],
    /* recámara 2 */
    ['cama',5.6,1.05,0,{s:1,w:1.4,manta:'#d9b38c'}],['buro',4.45,.3,0,{s:1}],['buro',6.75,.3,0,{s:1}],['closet',3.8,2.6,90,{s:1,w:1.4}],
    /* baño de recámaras */
    ['regadera',W-.55,6.82,180,{w:1.0,d:.9}],['wc',W-.08,5.0,-90],['tocadorF',5.3,5.9,90,{w:.9,color:'#7a5a40',cubierta:MARM}],
    /* recámara principal */
    ['cama',5.4,D-1.05,180,{s:1,w:1.8,manta:'#6d7b88'}],['buro',4.15,D-.3,180,{s:1}],['buro',6.65,D-.3,180,{s:1}],
    ['tapete',5.4,9.9,0,{s:1,w:2.6,d:1.8,color:'#d6cfc2',color2:'#c8c0b1'}],['sofa',3.6,9.5,90,{s:1,w:1.4,color:'#a8a39a',color2:'#b7b2a9'}],
    /* vestidor y baño principal */
    ['vestidor',0.9,9.9,-180,{w:1.6}],
    ['regadera',1.06,D-.08,180,{w:.95,d:1.1}],['wc',2.5,11.3,-90],['tocadorF',.62,10.06,0,{w:.9,color:'#7a5a40',cubierta:MARM}],
    ['plafon',1.85,1.8,0],['plafon',5.6,2.0,0],['plafon',6.35,5.65,0],['plafon',3.3,5.6,0],['plafon',5.2,9.6,0],['plafon',1.3,9.35,0],['plafon',1.3,11.0,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Estancia con sala y comedor, cocina con isla, medio baño, cuarto de lavado y jardín.',lvl:0,t:[3.75,.2,6.2],yaw:-.6,pitch:.9,dist:20,fov:.62,f:[],v:{dist:26}},
  {n:'Fachada',d:'Casa nueva de dos plantas en privada, con cochera para 2 autos. Se muestra como en el render de preventa.',badge:'Preventa',lvl:0,t:[3.75,2.6,0],yaw:-.3,pitch:.08,dist:13.5,fov:.75,f:[1,4,5],v:{dist:18}},
  V('Sala','Sala al frente, con ventanal a la calle y porcelanato grande.',0,2.9,7.2,5.8,1.0,[2]),
  V('Cocina','Cocina integral de madera con isla de mármol, abierta al comedor y con vista al jardín.',0,3.0,7.4,6.9,11.0,[3],{p:.3}),
  V('Comedor','Comedor entre la sala y la cocina.',0,2.9,11.5,6.3,5.0,[]),
  V('Medio baño','Medio baño de visitas junto a la entrada.',0,2.2,4.7,.2,2.8,[],{p:.45,fov:1.35}),
  {n:'Jardín',d:'Jardín trasero con ventanales corredizos desde la cocina y el comedor.',lvl:0,t:[3.75,1.0,13.6],yaw:3.14,pitch:.85,dist:9,fov:.8,f:[8]},
  {n:'Planta alta',d:'Recámara principal con vestidor y baño, dos recámaras con clóset y baño completo.',lvl:1,t:[3.75,.2,6.0],yaw:-.6,pitch:.9,dist:19,fov:.62,f:[],v:{dist:25}},
  V('Recámara principal','Recámara principal al fondo, con ventanal al jardín.',1,3.0,7.2,6.6,11.6,[9]),
  V('Baño principal','Baño completo de la recámara principal, con vestidor a la entrada.',1,2.25,10.15,.3,11.85,[],{p:.42,fov:1.35}),
  V('Recámara 2','Recámara al frente con clóset y ventana a la calle.',1,7.0,4.1,3.9,.5,[10]),
  V('Recámara 3','Recámara al frente con clóset.',1,3.4,3.3,.4,.4,[11]),
  V('Baño completo','Baño de las recámaras, con regadera.',1,5.5,4.7,7.3,6.8,[],{p:.42,fov:1.35})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Recibidor',1.2,1.3],['Medio baño',1.2,3.75],['Sala',4.6,2.6],['Comedor',5.4,6.3],['Cocina',5.6,9.9],['Lavado',1.15,10.8],['Jardín',3.75,13.8],['Cochera',5.8,-3.5]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara 3',1.85,1.8],['Recámara 2',5.6,2.0],['Baño',6.35,5.65],['Recámara principal',5.2,9.6],['Vestidor',1.3,9.35],['Baño',1.3,11.0]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
