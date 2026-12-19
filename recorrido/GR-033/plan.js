/* Casa en Aurora, Zákia (modelo de 106 m², dos plantas). Se arma con las fotos de la casa muestra y la ficha.
   No hay plano: medidas y distribución aproximadas. Metros. x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada gris de dos niveles con puerta roja, celosía de madera y andador entre pasto; adentro plafón tipo madera,
// porcelanato claro, sala con sillón blanco y mesa redonda de madera, comedor redondo, cocina gris con alacenas altas e isla
// de granito oscuro con lámpara lineal, estudio con libreros de madera, patio con plantas; arriba estancia y recámaras
var T='#e3ddd2', EXT='#9a9c9d', DARK='#232427', ROJO='#9b2d24', MAD='#8a6440', PLAF='#dcc19a', GRIS='#c9c6c0', GRAN='#2f2c2a', PUERTA='#f4f3ef';
var W=6.0, D=9.4;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#dfeaf6', center:[3,0,4.7], frame:DARK, tile:.6, gloss:.85, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f4f1ec', zoclo:'#d7d0c4',
  ground:[
    [-10,-0.09,-14,16,22,'#86ad5c',2],
    [-10,-0.06,-14,16,-7,'#6f7174',0],
    [-10,-0.03,-7,16,-5.8,'#d3d0c9',3],
    /* andador de concreto al centro, pasto a los lados y patio trasero */
    [3.3,-0.02,-5.8,4.4,0,'#cfcbc3',3],
    [0,-0.015,D,W,D+2.6,'#7fa957',2],[3.1,-0.012,D,5.6,D+1.0,'#d6d1c6',1]
  ],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta roja y ventana de la cocina */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.8,out:-1,open:[
      {from:3.4,to:4.3,head:2.4,kind:'door',hinge:'from',ang:0,color:ROJO,mat:6,marco:DARK},
      {from:.6,to:1.9,sill:1.2,head:2.1,kind:'window',mid:false}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.8},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.8,open:[{from:5.9,to:7.1,sill:.8,head:2.3,kind:'window'}]},
    /* fondo: puerta de vidrio al patio y ventana de la sala */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.8,open:[
      {from:3.3,to:5.5,head:2.4,kind:'glassdoor'},
      {from:.5,to:2.5,sill:.6,head:2.3,kind:'window'}]},
    /* medio baño detrás de la escalera */
    {ax:'x',c:4.0,from:4.3,to:W},{ax:'x',c:5.6,from:4.3,to:W},
    {ax:'z',c:4.3,from:4.0,to:5.6,open:[{from:4.4,to:5.15,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    /* barda del patio */
    {ax:'z',c:0,from:D,to:D+2.6,h:2.6,color:'#ebe8e2'},{ax:'z',c:W,from:D,to:D+2.6,h:2.6,color:'#ebe8e2'},{ax:'x',c:D+2.6,from:0,to:W,h:2.6,color:'#ebe8e2'}
  ],
  boxes:[
    /* planta alta vista desde la calle: volumen gris con ventanas oscuras */
    [-.1,2.8,-.15,W+.1,5.7,D+.1,'#8e9091',{mat:34}],
    [.7,3.6,-.18,2.5,5.0,-.14,'#2e3440',{mat:30}],[3.0,3.6,-.18,4.5,5.0,-.14,'#2e3440',{mat:30}],
    [.65,3.55,-.2,2.55,3.62,-.14,DARK,{mat:34}],[2.95,3.55,-.2,4.55,3.62,-.14,DARK,{mat:34}],
    /* celosía de madera junto a la puerta y casas vecinas */
    [4.45,0,-.26,5.3,2.6,-.2,MAD,{mat:6}],
    [-6.8,0,-1,-.1,5.7,D,'#7f8384',{mat:11}],[W+.1,0,-1,W+6.8,5.7,D,'#8a8d8e',{mat:11}],
    /* plafón tipo madera */
    [0,2.45,0,W,2.49,D,PLAF,{mat:26}],
    /* alacenas altas de piso a techo y librero del estudio */
    [.1,0,2.7,.7,2.5,3.8,GRIS,{mat:0}],
    [5.55,0,5.75,5.9,2.1,7.2,MAD,{mat:6}],[5.2,.72,5.75,5.9,.78,7.2,MAD,{mat:6}],
    /* lámpara lineal sobre la isla */
    [1.85,2.0,1.0,2.0,2.06,2.8,'#3b3027',{mat:9}]
  ],
  items:[
    ['arbol',.9,-2.8,0,{h:3.0,r:.9,seed:3}],['planta',2.8,-.5,0,{h:.9}],['planta',5.2,-.5,0,{h:.9}],
    ['planta',.4,D+2.1,0,{h:1.6,seed:2}],['planta',1.3,D+2.2,0,{h:1.2,seed:4}],['arbol',5.5,D+2.1,0,{h:2.8,r:.8,seed:8}],
    /* escalera junto al muro derecho */
    ['escalera',W-.5,.4,0,{w:.95,n:14,huella:.25,alto:2.8,color:'#ddd6c9',mat:1,barandal:1}],
    /* cocina gris con isla de granito */
    ['barra',.1,1.4,90,{len:2.4,estufa:-.4,tarja:.7,campana:1,color:GRIS,mat:0,cubierta:GRAN,altos:[[-.6,1.2]],colorAltos:MAD}],
    ['refri',.1,3.15,90,{}],
    ['barra',1.95,1.9,90,{len:1.9,copete:false,color:GRIS,mat:0,cubierta:GRAN}],
    ['planta',1.95,2.5,0,{s:1,h:.4,maceta:'#e9e5dd'}],
    /* sala */
    ['sofa',.1,6.4,90,{s:1,w:2.3,color:'#ece8e0',color2:'#f2efe8',accent:'#d18b3a'}],['tapete',1.8,6.4,0,{s:1,w:2.2,d:2.4,color:'#b7bcc0',color2:'#a7acb0'}],
    ['mesaCentro',1.8,6.4,0,{s:1,w:.8,d:.8,color:MAD}],['planta',.4,8.9,0,{s:1,h:1.7}],
    /* comedor redondo */
    ['mesa',4.2,7.85,0,{s:1,w:1.15,d:1.15,color:MAD}],['silla',4.2,7.35,0,{s:1,color:'#ddd7cc'}],['silla',4.2,8.85,180,{s:1,color:'#ddd7cc'}],
    ['silla',3.45,8.1,90,{s:1,color:'#ddd7cc'}],['silla',4.95,8.1,-90,{s:1,color:'#ddd7cc'}],
    /* estudio */
    ['silla',4.75,6.45,90,{s:1,color:'#a9a39a'}],
    /* medio baño */
    ['wc',W-.08,5.0,-90],['lavabo',4.75,5.52,180],
    ['plafon',1.8,6.4,0],['plafon',4.2,8.1,0],['plafon',3.6,1.0,0],['plafon',5.2,4.8,0]
  ]
};
var alta={
  sky:'#dfeaf6', center:[3,0,4.7], frame:DARK, tile:.6, gloss:.7, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f4f1ec', zoclo:'#d7d0c4',
  ground:[[-10,-0.09,-14,16,22,'#d9dcde',0]],
  floors:[[0,0,W,D,'#d8d2c7']],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.7,open:[
      {from:.8,to:2.4,sill:.8,head:2.2,kind:'window'},{from:3.1,to:4.4,sill:.8,head:2.2,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.7},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.7},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.7,open:[
      {from:.6,to:2.2,sill:.9,head:2.2,kind:'window'},{from:3.4,to:5.6,sill:.5,head:2.3,kind:'window'}]},
    /* baño */
    {ax:'x',c:3.9,from:0,to:2.0},
    {ax:'z',c:2.0,from:3.9,to:5.6,open:[{from:4.2,to:4.95,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    /* recámaras al fondo */
    {ax:'x',c:5.6,from:0,to:W,open:[
      {from:2.1,to:2.8,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6},
      {from:3.5,to:4.25,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'z',c:2.9,from:5.6,to:D}
  ],
  boxes:[
    [-6.8,0,-1,-.1,3.0,D,'#7f8384',{mat:11}],[W+.1,0,-1,W+6.8,3.0,D,'#8a8d8e',{mat:11}],
    [4.85,0,.4,5.0,1.0,3.9,'#ece9e3',{mat:14}]
  ],
  items:[
    ['hueco',W-.5,.4,0,{w:1.0,l:3.5,lados:[],color:'#ddd6c9'}],
    /* estancia de tele al frente */
    ['sofa',2.4,3.5,180,{s:1,w:2.2,color:'#3e4a66',color2:'#4a5675'}],['tapete',2.4,2.1,0,{s:1,w:2.4,d:1.7,color:'#e2ded6',color2:'#8a9bb0'}],
    ['mesaCentro',2.4,2.0,0,{s:1,w:.7,d:.7,color:'#a86f3d'}],['tv',4.8,0.75,-90,{s:1,w:1.3}],['planta',.4,.5,0,{s:1,h:1.4}],
    /* baño */
    ['regadera',0.4,3.98,0,{w:1.0,d:.9}],['wc',1.92,5.1,-90],['lavabo',.6,5.52,180],
    /* recámara 2 */
    ['cama',1.05,7.6,90,{s:1,w:1.3,manta:'#c7b9a8'}],['buro',.3,6.5,90,{s:1}],['closet',2.8,7.0,-90,{s:1,w:1.4}],
    /* recámara principal */
    ['cama',4.45,D-1.05,180,{s:1,w:1.6,manta:'#e3b8b0',cabecera:'#9a9590'}],['buro',3.35,D-.3,180,{s:1}],['buro',5.55,D-.3,180,{s:1}],
    ['tapete',4.45,7.6,0,{s:1,w:2.2,d:1.6,color:'#b5b7b9',color2:'#a3a6a9'}],['closet',W-.1,6.6,-90,{s:1,w:1.6}],
    ['plafon',2.4,2.0,0],['plafon',1.0,4.75,0],['plafon',1.45,7.5,0],['plafon',4.45,7.5,0],['plafon',4.0,4.75,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Cocina con isla al frente, sala y comedor al fondo junto al patio, estudio y medio baño.',lvl:0,t:[3,.2,4.7],yaw:-.6,pitch:.9,dist:17,fov:.62,f:[],v:{dist:23}},
  {n:'Fachada',d:'Casa de dos niveles en fraccionamiento privado, con andador al centro y jardín al frente.',lvl:0,t:[3,2.5,0],yaw:-.25,pitch:.09,dist:12,fov:.75,f:[3],v:{dist:16}},
  V('Sala','Sala con plafón tipo madera, abierta al comedor y al patio.',0,3.9,3.9,.4,7.6,[1]),
  V('Comedor','Comedor junto a la puerta de vidrio que da al patio.',0,1.4,4.5,4.6,8.6,[6,7,10]),
  V('Cocina','Cocina con alacenas altas, isla de granito y lámpara lineal.',0,3.4,4.4,.3,.6,[2,4,12],{p:.28}),
  V('Estudio','Rincón de estudio con librero de madera y ventana.',0,2.6,8.4,5.9,5.9,[5,9]),
  {n:'Patio',d:'Patio trasero con pasto y plantas, con salida por la puerta de vidrio.',lvl:0,t:[3,1.0,10.6],yaw:3.14,pitch:.8,dist:8,fov:.8,f:[8,11]},
  {n:'Planta alta',d:'Estancia de tele al frente, baño, recámara principal y segunda recámara.',lvl:1,t:[3,.2,4.7],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:22}},
  V('Estancia','Estancia de tele en la planta alta, junto a la escalera.',1,4.5,3.7,.6,.3,[13]),
  V('Recámara principal','Recámara principal al fondo, con ventanal y clóset.',1,3.1,5.8,5.6,9.2,[14]),
  V('Recámara 2','Segunda recámara con clóset.',1,2.5,9.2,.2,6.0,[])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Cocina',1.5,1.9],['Recibidor',3.9,1.6],['Medio baño',5.15,4.8],['Sala',1.6,6.4],['Comedor',4.2,8.1],['Estudio',5.1,6.4],['Patio',3,10.7]]},
  {n:'Planta alta',plan:alta,rooms:[['Estancia',2.4,2.0],['Baño',1.0,4.75],['Recámara 2',1.45,7.5],['Recámara principal',4.45,7.4]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
