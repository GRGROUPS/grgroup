/* Casa en Jardines de Santiago (dos niveles, 154 m² de construcción en terreno de 104 m², sobre avenida).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas, distribución por confirmar con Iñaki.
   Metros. x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada de estuco blanco con teja roja sobre la puerta y ventanas con herrería en arco, árbol en jardinera y
// cochera de concreto al frente; loseta blanca cuadrada en planta baja, duela clara y domos en la planta alta,
// escalera con barandal negro junto a la sala, cocina con ventana al patio y patio de servicio con lavadora
var T='#ebe7df', DUELA='#c99a63', EXT='#f3f2ee', DARK='#2a2b2e', TEJA='#b5523b', PUERTA='#f1efe9', MAD='#8a5a3b';
var W=7.2, D=10.8;
var baja={
  sky:'#e9eef1', center:[3.6,0,5.4], frame:DARK, tile:.32, gloss:.5, wallOut:EXT, wallMat:14, wallIn:'#f5f4f1', zoclo:'#dcd8d0',
  ground:[
    [-10,-0.09,-16,17,24,'#8fae6b',2],
    [-10,-0.06,-16,17,-8.6,'#7b7d80',0],
    [-10,-0.03,-8.6,17,-7.4,'#cfccc5',3],
    [-1.2,-0.02,-7.4,8.4,0,'#c9c6bf',3],
    [0,-0.015,D,W,D+2.6,'#9a9893',3]
  ],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: ventana de la recámara a la izquierda; puerta y ventana bajo la teja a la derecha */
    {ax:'x',c:0,from:0,to:W,t:.18,h:2.7,out:-1,open:[
      {from:.8,to:2.0,sill:.95,head:2.15,kind:'window',grille:true},
      {from:4.15,to:5.05,head:2.2,kind:'door',hinge:'from',ang:0,color:DARK,mat:6,marco:'#222326'},
      {from:5.6,to:6.75,sill:.95,head:2.15,kind:'window',grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.18,h:2.7},
    {ax:'z',c:W,from:0,to:D,t:.18,h:2.7},
    /* fondo: ventana de la cocina y puerta de herrería al patio */
    {ax:'x',c:D,from:0,to:W,t:.18,h:2.7,open:[
      {from:.9,to:2.3,sill:1.0,head:2.1,kind:'window'},
      {from:4.7,to:5.55,head:2.15,kind:'door',hinge:'to',ang:-1.2,color:'#f4f4f1',mat:6}]},
    /* recámara de planta baja, al frente */
    {ax:'z',c:3.2,from:0,to:3.8,open:[{from:2.85,to:3.65,head:2.1,kind:'door',hinge:'to',ang:1.3,color:PUERTA,mat:6}]},
    {ax:'x',c:3.8,from:0,to:3.2},
    /* baño de planta baja */
    {ax:'x',c:5.8,from:0,to:2.1,open:[{from:1.1,to:1.85,head:2.1,kind:'door',hinge:'to',ang:-1.3,color:PUERTA,mat:6}]},
    {ax:'z',c:2.1,from:3.8,to:5.8},
    /* cocina al fondo, abierta al comedor */
    {ax:'x',c:6.8,from:0,to:3.6,open:[{from:2.2,to:3.45,head:2.2,kind:'gap'}]},
    {ax:'z',c:3.6,from:6.8,to:D,open:[{from:7.3,to:8.6,head:2.2,kind:'gap'}]},
    /* patio de servicio */
    {ax:'z',c:0,from:D,to:D+2.6,h:2.2,color:'#d9d6cf'},{ax:'z',c:W,from:D,to:D+2.6,h:2.2,color:'#d9d6cf'},{ax:'x',c:D+2.6,from:0,to:W,h:2.2,color:'#d9d6cf'}
  ],
  boxes:[
    /* teja roja sobre la puerta y la ventana de la derecha */
    [3.7,2.55,-.75,W+.15,2.68,0,TEJA,{mat:3}],[3.7,2.68,-.6,W+.15,2.78,-.05,'#a84a36',{mat:3}],[3.7,2.78,-.4,W+.15,2.86,0,'#9e4533',{mat:3}],
    /* volumen que divide la fachada y jardinera con muro bajo a la izquierda */
    [3.15,0,-.35,3.7,3.2,0,EXT,{mat:14}],
    [.1,0,-1.6,3.1,.5,-1.45,EXT,{mat:14}],[.1,0,-1.6,.25,.5,-.09,EXT,{mat:14}],[2.95,0,-1.6,3.1,.5,-.35,EXT,{mat:14}],
    [.25,0,-1.45,2.95,.42,-.09,'#6b5a45',{mat:2}],
    /* planta alta vista desde la calle (remetida) y casas vecinas */
    [-.09,2.7,2.5,W+.09,5.5,D+.09,EXT,{mat:34}],
    [.9,3.55,2.39,2.6,4.75,2.41,'#3d4a55',{mat:10}],[4.4,3.55,2.39,5.8,4.75,2.41,'#3d4a55',{mat:10}],
    [-.09,2.7,-.09,W+.09,2.95,2.5,EXT,{mat:34}],
    [-6.6,0,0,-.09,5.6,D,'#e6e2da',{mat:11}],[W+.09,0,0,W+6.6,3.4,D,'#ecebe7',{mat:11}]
  ],
  items:[
    ['tinaco',5.6,9.4,0,{y0:5.5,r:.55,h:1.1}],
    ['arbol',1.6,-.8,0,{h:5.2,copa:'#3f6b34',r:1.7,seed:3}],
    ['camioneta',5.4,-4.2,180,{color:'#8a8f96'}],
    /* sala con la escalera al fondo, junto al muro derecho */
    ['escalera',6.7,4.75,0,{w:.9,n:14,huella:.25,alto:2.8,color:'#e9e6df',mat:1,barandal:1}],
    ['sofa',3.75,2.2,90,{s:1,w:2.2,color:'#a3492f',color2:'#b4583c'}],['tapete',5.2,2.2,90,{s:1,w:2.3,d:1.6,color:'#d8d1c4',color2:'#c8c0b1'}],['mesaCentro',5.2,2.2,90,{s:1}],
    ['tv',W-.08,2.2,-90,{s:1,w:1.5,color:MAD}],['planta',6.75,.5,0,{s:1}],
    /* comedor de madera para 6 */
    ['mesa',4.85,6.6,0,{s:1,w:.95,d:1.7,color:MAD}],['silla',4.85,5.55,0,{s:1,color:'#7a5236'}],['silla',4.85,7.65,180,{s:1,color:'#7a5236'}],
    ['silla',4.15,6.2,90,{s:1,color:'#7a5236'}],['silla',4.15,7.0,90,{s:1,color:'#7a5236'}],['silla',5.55,6.2,-90,{s:1,color:'#7a5236'}],['silla',5.55,7.0,-90,{s:1,color:'#7a5236'}],
    /* cocina */
    ['barra',1.7,D-.08,180,{len:3.1,estufa:-.6,tarja:.7,color:'#efede8',mat:6,cubierta:'#3a3a3c',altos:[[-1.2,1.0]]}],
    ['refri',.4,7.25,90,{}],
    /* baño */
    ['regadera',.55,5.72,180,{w:.95,d:.9}],['wc',.08,4.45,90],['lavabo',1.0,3.88,0],
    /* recámara de planta baja */
    ['cama',1.05,1.9,90,{s:1,w:1.5,manta:'#b7a6d6'}],['buro',.3,.8,90,{s:1}],['buro',.3,3.0,90,{s:1}],['closet',3.1,1.4,-90,{s:1,w:1.5}],
    /* patio de servicio */
    ['lavadora',5.6,D+2.25,180],['lavadero',3.9,D+2.25,180],['boiler',6.75,D+2.3,0],
    ['plafon',5.2,2.2,0],['plafon',4.85,6.6,0],['plafon',1.7,8.8,0],['plafon',1.6,1.9,0],['plafon',1.05,4.8,0],['plafon',2.7,5.3,0]
  ]
};
var alta={
  sky:'#e9eef1', center:[3.6,0,6.2], frame:DARK, tile:.32, gloss:.5, wallOut:EXT, wallMat:14, wallIn:'#f5f4f1', zoclo:'#dcd8d0',
  ground:[[-10,-0.09,-16,17,24,'#d9dcde',0],[0,-0.03,0,W,2.5,'#cfcac1',3]],
  floors:[[0,2.5,4.6,6.4,DUELA,13],[4.6,2.5,W,4.7,DUELA,13],[4.6,4.7,W,8.6,T],[0,6.4,2.3,8.6,T],[2.3,6.4,4.6,8.6,T],[0,8.6,4.6,D,DUELA,13],[4.6,8.6,W,D,T]],
  ceilings:[[0,2.5,W,D]],
  walls:[
    {ax:'x',c:2.5,from:0,to:W,t:.18,h:2.7,open:[
      {from:.9,to:2.6,sill:.85,head:2.05,kind:'window'},
      {from:4.95,to:6.35,sill:.85,head:2.05,kind:'window'}]},
    {ax:'z',c:0,from:2.5,to:D,t:.18,h:2.7},
    {ax:'z',c:W,from:2.5,to:D,t:.18,h:2.7},
    {ax:'x',c:D,from:0,to:W,t:.18,h:2.7,open:[
      {from:.8,to:2.4,sill:.9,head:2.05,kind:'window'},
      {from:5.4,to:6.3,sill:1.4,head:2.05,kind:'window',mid:false}]},
    /* recámara grande del frente (duela y domos) y recámara chica */
    {ax:'z',c:4.6,from:2.5,to:6.4,open:[{from:5.4,to:6.2,head:2.1,kind:'door',hinge:'to',ang:0,color:MAD,mat:6}]},
    {ax:'x',c:4.7,from:4.6,to:W,open:[{from:4.8,to:5.6,head:2.1,kind:'door',hinge:'from',ang:1.3,color:MAD,mat:6}]},
    {ax:'x',c:6.4,from:0,to:4.6},
    /* baño completo y estancia */
    {ax:'z',c:2.3,from:6.4,to:8.6,open:[{from:7.5,to:8.25,head:2.1,kind:'door',hinge:'to',ang:-1.3,color:PUERTA,mat:6}]},
    /* recámara del fondo y bodega */
    {ax:'x',c:8.6,from:0,to:4.6,open:[{from:3.4,to:4.2,head:2.1,kind:'door',hinge:'to',ang:1.3,color:MAD,mat:6}]},
    {ax:'x',c:8.6,from:4.6,to:W,open:[{from:4.8,to:5.55,head:2.1,kind:'door',hinge:'from',ang:1.3,color:PUERTA,mat:6}]},
    {ax:'z',c:4.6,from:8.6,to:D},
    /* pretil de la azotea del frente */
    {ax:'x',c:0,from:0,to:W,t:.15,h:.9,color:EXT},{ax:'z',c:0,from:0,to:2.5,t:.15,h:.9,color:EXT},{ax:'z',c:W,from:0,to:2.5,t:.15,h:.9,color:EXT}
  ],
  boxes:[
    /* domos de la recámara grande */
    [1.2,2.48,3.6,1.9,2.5,4.3,'#ffffff',{mat:9}],[2.9,2.48,4.6,3.6,2.5,5.3,'#ffffff',{mat:9}],
    [-6.6,0,0,-.09,3.4,D,'#e6e2da',{mat:11}],[W+.09,0,0,W+6.6,3.4,D,'#ecebe7',{mat:11}]
  ],
  items:[
    ['hueco',6.7,4.75,0,{w:.9,l:3.5,lados:[-1],color:'#e9e6df'}],
    /* recámara grande */
    ['cama',1.1,4.45,90,{s:1,w:1.6,manta:'#5a7fa8'}],['buro',.3,3.3,90,{s:1}],['buro',.3,5.6,90,{s:1}],
    ['tapete',2.7,4.45,90,{s:1,w:2.2,d:1.6,color:'#d7cdbd',color2:'#c4b9a7'}],['closet',4.5,3.4,-90,{s:1,w:1.5}],
    /* recámara chica del frente */
    ['cama',5.9,3.25,0,{s:1,w:1.0,manta:'#e0b36b'}],['buro',6.75,2.85,-90,{s:1,lampara:false}],
    /* estancia */
    ['sofa',2.75,7.5,90,{s:1,w:1.6,color:'#e9e3d6',color2:'#f1ece1'}],['planta',4.3,6.75,0,{s:1}],
    /* baño completo */
    ['regadera',.55,8.52,180,{w:.95,d:.9}],['wc',.08,7.0,90],['lavabo',1.2,6.48,0],
    /* recámara del fondo */
    ['cama',1.05,9.7,90,{s:1,w:1.4,manta:'#b7a6d6'}],['buro',.3,8.75,90,{s:1}],['closet',4.5,9.9,-90,{s:1,w:1.3}],
    ['plafon',2.3,4.45,0],['plafon',5.9,3.6,0],['plafon',5.4,6.6,0],['plafon',1.15,7.5,0],['plafon',3.45,7.5,0],['plafon',2.3,9.7,0],['plafon',5.9,9.7,0]
  ]
};
// vista en primera persona: desde (ex,ez) mirando hacia (tx,tz)
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f};}
var stops=[
  {n:'Planta baja',d:'Sala, comedor, cocina, recámara, baño completo y patio de servicio.',lvl:0,t:[3.6,.2,5.4],yaw:-.6,pitch:.9,dist:19,fov:.62,f:[],v:{dist:25}},
  {n:'Fachada',d:'Casa sobre avenida con teja roja en la entrada, árbol en jardinera y cochera para 2 autos.',lvl:0,t:[3.6,2.2,0],yaw:-.3,pitch:.1,dist:13,fov:.75,f:[38],v:{dist:17}},
  V('Sala','Sala amplia al frente, con la escalera de barandal negro junto al muro.',0,6.75,.45,3.6,4.2,[7,9,15]),
  {n:'Comedor',d:'Comedor entre la sala y la cocina.',lvl:0,t:[5.9,1.55,9.2],yaw:-2.75,pitch:.25,dist:.01,fov:1.2,f:[27,29,33]},
  V('Cocina','Cocina al fondo, con ventana al patio y abierta al comedor.',0,3.3,7.15,.4,10.4,[26],{p:.3}),
  {n:'Recámara en planta baja',d:'Recámara al frente, con ventana a la calle; sirve también como consultorio u oficina.',lvl:0,t:[2.9,1.55,3.5],yaw:-2.45,pitch:.25,dist:.01,fov:1.2,f:[21,32,35]},
  V('Baño de planta baja','Baño completo con regadera.',0,0.85,5.45,0.1,3.9,[25],{p:.4,fov:1.5}),
  {n:'Patio de servicio',d:'Patio con lavadora, lavadero y calentador.',lvl:0,t:[3.6,1.0,12.0],yaw:3.14,pitch:.95,dist:8.5,fov:.8,f:[13,20]},
  {n:'Planta alta',d:'Tres recámaras, estancia y baño completo; las recámaras tienen duela.',lvl:1,t:[3.6,.2,6.6],yaw:-.6,pitch:.9,dist:18,fov:.62,f:[],v:{dist:24}},
  {n:'Recámara grande',d:'Recámara amplia al frente, con duela y domos de luz natural.',lvl:1,t:[4.35,1.55,6.15],yaw:-2.45,pitch:.22,dist:.01,fov:1.2,f:[2,4,5,6,11]},
  V('Estancia','Estancia de la planta alta, entre las recámaras y el baño.',1,5.6,7.4,2.4,7.5,[10,18,31]),
  V('Baño completo','Baño completo de la planta alta.',1,2.05,8.3,.2,6.5,[],{p:.45,fov:1.35}),
  V('Recámara del fondo','Recámara con ventana al patio y clóset.',1,3.8,9.0,.3,10.4,[])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Recámara',1.6,1.9],['Sala',5.2,2.2],['Baño',1.05,4.8],['Comedor',4.85,6.6],['Cocina',1.7,8.8],['Patio',3.6,12.0],['Cochera',4.5,-3.5]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara grande',2.3,4.45],['Recámara',5.9,3.6],['Baño',1.15,7.5],['Estancia',3.45,7.5],['Recámara',2.3,9.7],['Bodega',5.9,9.7]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
