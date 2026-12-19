/* Casa en Hacienda del Bosque, Corregidora (dos plantas en privada de 36 casas; 3 recámaras, baño completo con jacuzzi
   y regadera, medio baño bajo la escalera, sala, comedor, cocina y jardín techado atrás).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: casas blancas de dos plantas con techito de teja sobre la puerta, jardín al frente con andador de losas;
// adentro piso de loseta beige, sala con muro azul, comedor de vidrio con vitrina, cocina con gabinetes altos turquesa
// y puerta de cristal al patio; escalera con muro gris y medio baño abajo con muro de piedra; arriba baño con jacuzzi,
// piso de madera, muro negro texturizado y regadera con muro de piedra oscura; recámara infantil rosa y menta;
// jardín atrás con pasto sintético, franja de piedra y techo de lámina
var T='#ddd0b6', EXT='#f4f2ec', DARK='#1f2022', CREMA='#f4efe6', PUERTA='#e9e6df', TEJA='#9a4a33', AZUL='#4f6f91', TURQ='#3f8f9c';
var W=5.0, D=9.6, P=4.5;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||PUERTA,mat:6,marco:'#bdb7ab'};}
var techo=[[0,2.6,D,W,2.63,D+P,'#d5d9dc',{mat:25}]];
for(var z=D+.3;z<D+P;z+=.6) techo.push([0,2.56,z,W,2.6,z+.04,'#7d8287',{mat:31}]);
var baja={
  sky:'#e5ecf3', center:[2.5,0,4.8], frame:DARK, tile:.5, gloss:.9, marble:.3, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdb995',
  ground:[
    [-10,-0.09,-16,15,22,'#c9c6bf',3],
    [-10,-0.06,-16,15,-7,'#c3c1bb',3],
    /* jardín al frente con andador de losas */
    [0,-0.03,-7,W,0,'#6f9a43',2],[3.7,-0.02,-7,4.7,0,'#cfcac0',3],[.4,-0.02,-7,1.6,-4.2,'#cfcac0',3],
    /* jardín atrás: pasto sintético y franja de piedra */
    [0,-0.02,D,W,D+P,'#5f8f3a',2],[1.6,-0.015,D,2.2,D+P,'#8c857a',12]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:3.95,to:4.8,head:2.15,kind:'door',hinge:'from',ang:0,color:'#ece8e0',mat:0,marco:DARK},
      {from:.6,to:2.0,sill:.95,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: ventana sobre la tarja y puerta de cristal al jardín */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:1.0,to:2.4,sill:1.15,head:2.1,kind:'window'},
      {from:3.55,to:4.45,head:2.15,kind:'glassdoor'}]},
    /* medio baño bajo la escalera */
    {ax:'z',c:W-1.0,from:5.4,to:6.9,open:[DOOR(5.55,6.25,'from',1.2)]},
    {ax:'x',c:6.9,from:W-1.0,to:W},
    /* bardas del jardín */
    {ax:'z',c:0,from:D,to:D+P,h:2.6,color:'#f1efea',mat:14},{ax:'z',c:W,from:D,to:D+P,h:2.6,color:'#f1efea',mat:14},
    {ax:'x',c:D+P,from:0,to:W,h:2.6,color:'#f1efea',mat:14}
  ],
  boxes:techo.concat([
    /* planta alta vista desde la calle */
    [-.1,2.6,-.1,W+.1,5.4,D+.1,EXT,{mat:34}],
    [.6,3.4,-.13,2.0,4.6,-.1,'#3b4652',{mat:30}],[3.2,3.4,-.13,4.4,4.6,-.1,'#3b4652',{mat:30}],
    [.5,3.3,-.2,2.1,3.38,-.1,'#e6e2da',{mat:34}],[3.1,3.3,-.2,4.5,3.38,-.1,'#e6e2da',{mat:34}],
    /* techito de teja sobre la puerta */
    [3.7,2.3,-.75,5.05,2.42,0,TEJA,{mat:12}],
    [-6.8,0,-1,-.1,5.4,D,'#f1efe9',{mat:11}],[W+.1,0,-1,W+6.8,5.4,D,'#efede7',{mat:11}],
    /* muro azul del comedor y muro gris de la escalera */
    [.1,0,3.6,.13,2.6,6.6,AZUL,{mat:14}],[W-.13,0,3.5,W-.1,2.6,5.4,'#9aa8b2',{mat:14}],
    /* gabinetes altos turquesa de la cocina */
    [.1,1.6,D-.45,.95,2.3,D-.1,TURQ,{mat:6}],[2.45,1.6,D-.45,3.4,2.3,D-.1,TURQ,{mat:6}],
    /* muro de piedra del medio baño */
    [W-.13,0,5.5,W-.1,2.4,6.8,'#8e8880',{mat:12}]
  ]),
  items:[
    ['planta',.3,-.4,0,{h:1.1,seed:3}],['planta',2.6,-.4,0,{h:.9,seed:5}],['arbol',-.6,-5.5,0,{h:3.0,r:1.1,seed:2}],
    /* escalera junto al muro derecho */
    ['escalera',W-.5,3.6,0,{w:.9,n:13,huella:.25,alto:2.6,color:'#e8e2d6',mat:1,barandal:1,abierta:1}],
    /* sala en L */
    ['sofa',1.6,3.4,180,{s:1,w:2.4,color:'#6c6c70',color2:'#7a7a7e'}],['sofa',.5,1.6,90,{s:1,w:1.6,color:'#6c6c70',color2:'#7a7a7e'}],
    ['mesaCentro',1.8,1.9,0,{s:1,w:.9,d:.6,color:'#c9d3d6'}],['tv',1.8,.12,0,{s:1,w:1.1}],['planta',3.2,.4,0,{s:1,h:1.0}],
    /* comedor de vidrio y vitrina */
    ['mesa',2.0,5.1,0,{s:1,w:1.2,d:.8,color:'#bcd0d4'}],
    ['silla',1.6,4.55,0,{s:1,color:'#1f1f22'}],['silla',2.4,4.55,0,{s:1,color:'#1f1f22'}],['silla',1.6,5.65,180,{s:1,color:'#1f1f22'}],['silla',2.4,5.65,180,{s:1,color:'#1f1f22'}],
    ['closet',.1,6.2,90,{s:1,w:1.0,color:'#2a2a2c'}],
    /* cocina */
    ['barra',1.7,D-.05,180,{len:3.2,tarja:-.0,estufa:1.0,color:'#efede8',cubierta:'#2f2f31'}],
    ['refri',.1,7.4,90,{s:1}],
    /* medio baño */
    ['wc',W-.1,6.5,-90],['lavabo',4.8,5.4,-90],
    /* jardín techado */
    ['lavadero',.1,D+P-.6,90],['lavadora',.1,D+P-1.4,90,{s:1}],['boiler',W-.12,D+.5,-90],['planta',W-.4,D+P-.4,0,{h:1.2}],
    ['plafon',1.8,1.9,0],['plafon',2.0,5.1,0],['plafon',2.2,8.4,0],['plafon',W-.5,6.1,0],['plafon',2.5,D+2.2,0]
  ]
};
var alta={
  sky:'#e5ecf3', center:[2.5,0,4.8], frame:DARK, tile:.5, gloss:.85, marble:.3, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdb995',
  ground:[[-10,-0.09,-16,15,22,'#d9dcde',0]],
  floors:[[0,0,W,3.6,T,1],[2.6,3.6,W,D,T,1],[0,6.8,2.6,D,T,1],[0,3.6,2.6,6.8,'#a87547',13]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:.6,to:2.0,sill:.9,head:2.1,kind:'window'},{from:3.2,to:4.4,sill:1.3,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.6,to:2.0,sill:.95,head:2.1,kind:'window'},{from:3.2,to:4.5,sill:.95,head:2.1,kind:'window'}]},
    /* recámara principal al frente */
    {ax:'x',c:3.6,from:0,to:W,open:[DOOR(3.05,3.8,'to',1.2)]},
    /* baño completo con jacuzzi */
    {ax:'z',c:2.6,from:3.6,to:6.8,open:[DOOR(5.9,6.6,'to',1.2)]},
    /* barandal negro del cubo de la escalera */
    {ax:'z',c:W-1.0,from:3.6,to:6.85,h:.95,t:.05,color:DARK},
    /* recámaras 2 y 3 al fondo */
    {ax:'x',c:6.8,from:0,to:W,open:[DOOR(2.75,3.5,'from',-1.2)]},
    {ax:'z',c:2.6,from:6.8,to:D}
  ],
  boxes:[[-6.8,0,-1,-.1,2.8,D,'#f1efe9',{mat:11}],[W+.1,0,-1,W+6.8,2.8,D,'#efede7',{mat:11}],
    /* baño: muro negro texturizado tras el jacuzzi y muro de piedra oscura en la regadera */
    [.1,0,3.7,.13,2.6,5.6,'#1d1d1f',{mat:12}],[.1,0,5.7,.13,2.6,6.7,'#3c3a38',{mat:12}],
    /* jacuzzi */
    [.13,0,3.75,1.0,.45,5.5,'#f4f3ef',{mat:0}],[.2,.45,3.82,.93,.47,5.43,'#9fd3e0',{mat:16}],
    [.13,.45,3.75,1.0,.56,3.84,'#f4f3ef',{mat:0}],[.13,.45,5.41,1.0,.56,5.5,'#f4f3ef',{mat:0}],[.13,.45,3.75,.21,.56,5.5,'#f4f3ef',{mat:0}],[.92,.45,3.75,1.0,.56,5.5,'#f4f3ef',{mat:0}],
    /* recámara infantil con triángulos rosa y menta */
    [W-.13,0,6.95,W-.1,2.6,8.2,'#f1a9b8',{mat:14}],[W-.13,0,8.2,W-.1,2.6,D-.1,'#a9dcc8',{mat:14}],
    /* persiana gris de la recámara principal */
    [.6,1.15,-.04,2.0,2.1,.02,'#8b8f93',{mat:7}]],
  items:[
    ['hueco',W-.5,3.6,0,{w:.95,l:3.25,lados:[],color:'#e8e2d6'}],
    /* recámara principal */
    ['cama',2.0,1.15,0,{s:1,w:1.6,manta:'#ecebe6'}],['buro',.8,.3,0,{s:1}],['tv',W-.12,1.6,-90,{s:1,w:1.0}],
    /* baño */
    ['regadera',.05,6.75,90,{w:1.0,d:1.0}],['wc',2.5,4.6,-90],['lavabo',2.5,3.9,-90],
    /* recámara 2 */
    ['cama',1.3,D-1.05,180,{s:1,w:1.35,manta:'#c9c2b6'}],['buro',.3,D-.3,180,{s:1}],['closet',.1,7.3,90,{s:1,w:.9,ropa:1}],
    /* recámara 3 infantil */
    ['cama',4.15,8.0,-90,{s:1,w:1.0,l:1.8,manta:'#e48aa0'}],['closetM',2.7,9.0,90,{w:.9,color:'#e6dccf'}],
    ['plafon',2.0,1.8,0],['plafon',1.3,5.2,0],['plafon',3.6,5.2,0],['plafon',1.3,8.2,0],['plafon',3.8,8.2,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala, comedor, cocina, medio baño bajo la escalera y jardín techado atrás.',lvl:0,t:[2.5,.2,5.6],yaw:-.6,pitch:.9,dist:17,fov:.62,f:[],v:{dist:22}},
  {n:'Fachada',d:'Casa de dos plantas en privada de 36 casas, con jardín al frente.',lvl:0,t:[2.5,2.5,0],yaw:-.3,pitch:.09,dist:12,fov:.75,f:[1],v:{dist:16}},
  V('Sala','Sala al frente, con la escalera a un lado.',0,3.2,4.6,1.0,.8,[7,13]),
  V('Comedor y cocina','Comedor con vitrina y cocina al fondo, con salida al jardín.',0,3.3,3.2,1.4,9.0,[12,16],{p:.22}),
  V('Escalera y medio baño','Escalera a la planta alta; abajo, el medio baño.',0,2.3,6.2,4.6,3.9,[8,4],{p:.05}),
  {n:'Jardín',d:'Jardín techado con pasto, franja de piedra, lavadero y boiler.',lvl:0,t:[2.5,.5,D+2.4],yaw:.15,pitch:1.0,dist:8,fov:.8,f:[9,10]},
  {n:'Planta alta',d:'Tres recámaras y baño completo con jacuzzi.',lvl:1,t:[2.5,.2,4.8],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:20}},
  V('Recámara principal','Recámara principal al frente, con ventana a la calle.',1,3.3,3.3,1.2,.6,[11]),
  V('Baño con jacuzzi','Baño completo con jacuzzi, regadera y piso de madera.',1,2.2,3.85,.5,6.2,[3,5,6,2],{p:.42,fov:1.35}),
  V('Recámara 2','Recámara al fondo con ventana al jardín.',1,2.3,7.1,.6,9.2,[]),
  V('Recámara 3','Recámara infantil al fondo, con muros rosa y menta.',1,3.6,6.95,3.9,9.4,[14,15],{p:.28})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',1.8,1.9],['Comedor',2.0,5.1],['Cocina',1.8,8.6],['Medio baño',W-.5,6.1],['Jardín',2.5,D+2.4],['Jardín frontal',2.2,-3.0]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara principal',2.0,1.8],['Baño',1.4,5.2],['Recámara 2',1.3,8.2],['Recámara 3',3.8,8.2]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
