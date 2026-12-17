/* Casa en Ciudad del Sol (dos plantas en privada, 2 recámaras, 1 baño, sala-comedor, cocina, estacionamiento al frente
   y patio muy amplio atrás).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada blanca con el módulo de la recámara de arriba en rojo, puerta blanca y ventanita lateral, franjas de pasto
// con andadores de concreto al frente; adentro piso de loseta beige, muros blancos, escalera junto al muro derecho,
// cocina con gabinetes de madera; patio amplio de tierra con bardas de block, lavadero y puerta de herrería
var T='#dccfb6', EXT='#f3f2ee', DARK='#1f2022', MURO='#f1efea', ROJO='#e05547', BLOCK='#a9a59d', PUERTA='#e9e7e1';
var W=3.6, D=7.6, P=5.0;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:PUERTA,mat:0,marco:'#d9d6cf'};}
var up=[
  [-.1,2.6,-.1,W+.1,5.3,D+.1,EXT,{mat:34}],[-.1,5.3,-.14,W+.1,5.42,D+.1,EXT,{mat:34}],
  /* módulo rojo de la recámara de arriba */
  [.9,2.55,-.22,2.9,5.42,-.1,ROJO,{mat:34}],[1.35,3.4,-.25,2.45,4.5,-.21,'#3e4650',{mat:30}],
  /* casas vecinas de colores */
  [-3.7,0,-.15,-.1,5.4,D,'#cfe7e2',{mat:11}],[-3.1,2.55,-.2,-1.4,5.42,-.15,'#4fb9a8',{mat:31}],
  [W+.1,0,-.15,W+3.7,5.4,D,'#f0ede6',{mat:11}],[W+.7,2.55,-.2,W+2.6,5.42,-.15,'#e98a3a',{mat:31}]
];
var baja={
  sky:'#a9cdf0', center:[1.8,0,5.0], frame:'#f4f2ee', tile:.45, gloss:.6, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#c9bba3',
  ground:[
    [-12,-0.09,-14,W+12,D+P+8,'#cfcbc2',3],
    [-12,-0.07,-12,W+12,-6.0,'#3d3e41',3],
    [-12,-0.05,-6.0,W+12,-5.0,'#c9c4ba',3],
    /* franjas de pasto y andadores de concreto al frente (estacionamiento) */
    [-.1,-0.03,-5.0,W+.1,0,'#7f9c4c',2],[.3,-0.025,-5.0,1.0,-.2,'#c8c3b9',3],[1.8,-0.025,-5.0,2.7,0,'#c8c3b9',3],
    /* patio amplio de tierra */
    [0,-0.02,D,W,D+P,'#8c7156',3],[1.2,-0.015,D,2.4,D+1.0,'#bdb8ae',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: ventana y puerta blanca */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.3,to:1.2,sill:.9,head:2.05,kind:'window'},
      {from:1.8,to:2.7,head:2.15,kind:'door',hinge:'to',ang:1.2,color:'#ece9e2',mat:0,marco:'#d9d6cf'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: puerta al patio y ventana */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:1.3,to:2.15,head:2.15,kind:'door',hinge:'from',ang:1.1,color:'#ece9e2',mat:0,marco:'#d9d6cf'},
      {from:2.55,to:3.3,sill:1.1,head:2.05,kind:'window'}]},
    /* bardas de block del patio */
    {ax:'z',c:0,from:D,to:D+P,h:2.3,color:BLOCK,mat:4},{ax:'z',c:W,from:D,to:D+P,h:2.3,color:BLOCK,mat:4},
    {ax:'x',c:D+P,from:0,to:W,h:2.3,color:BLOCK,mat:4}
  ],
  boxes:up.concat([
    /* puerta de herrería en el patio */
    [W-.12,0,D+.2,W-.06,2.0,D+.24,DARK,{mat:0}],[W-.12,0,D+1.1,W-.06,2.0,D+1.14,DARK,{mat:0}],
    [W-.12,.4,D+.2,W-.06,.44,D+1.14,DARK,{mat:0}],[W-.12,1.2,D+.2,W-.06,1.24,D+1.14,DARK,{mat:0}],[W-.12,1.96,D+.2,W-.06,2.0,D+1.14,DARK,{mat:0}]
  ]),
  items:[
    ['arbol',-.3,-1.5,0,{h:1.9,r:.7,seed:6}],['planta',W+.3,-.6,0,{h:1.1}],
    /* escalera junto al muro derecho */
    ['escalera',W-.47,1.2,0,{w:.9,n:14,huella:.25,alto:2.6,color:'#e1d6c2',mat:1,barandal:1}],
    /* sala */
    ['sofa',.5,2.2,90,{s:1,w:1.8,color:'#7d7368',color2:'#887e72'}],['mesaCentro',1.4,2.2,90,{s:1,w:.8,d:.45,color:'#6b4a33'}],
    /* comedor */
    ['mesa',1.6,4.4,0,{s:1,w:.9,d:.9,color:'#a98055'}],
    ['silla',1.6,3.8,0,{s:1,color:'#6b4a33'}],['silla',1.6,5.0,180,{s:1,color:'#6b4a33'}],['silla',1.0,4.4,90,{s:1,color:'#6b4a33'}],['silla',2.2,4.4,-90,{s:1,color:'#6b4a33'}],
    /* cocina con gabinetes de madera */
    ['barra',.05,6.3,90,{len:2.2,tarja:.5,estufa:-.4,campana:1,color:'#a0603a',mat:6,cubierta:'#d9d4c8',altos:[[-.9,.9]],colorAltos:'#a0603a'}],
    ['refri',W-.1,D-.4,-90,{s:1}],
    /* patio */
    ['lavadero',.1,D+.9,90],['boiler',.12,D+1.8,90],['tinaco',W-.7,D+P-.7,0,{y0:0,r:.55,h:1.4}],
    ['plafon',1.3,2.2,0],['plafon',1.6,4.4,0],['plafon',1.2,6.6,0],['plafon',1.8,D+2.5,0]
  ]
};
var alta={
  sky:'#a9cdf0', center:[1.8,0,5.0], frame:'#f4f2ee', tile:.45, gloss:.5, marble:0, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#c9bba3',
  ground:[[-12,-0.09,-14,W+12,D+P+8,'#d6d4cf',0]],
  floors:[[0,0,W,3.4,T,1],[1.8,3.4,W,D,T,1],[0,5.3,1.8,D,T,1],[0,3.4,1.8,5.3,'#e4e1da',1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.35,to:2.45,sill:.85,head:1.95,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.5,to:1.7,sill:1.0,head:2.05,kind:'window'}]},
    /* recámara 1 al frente; el hueco de la escalera queda a su lado */
    {ax:'z',c:W-.95,from:1.2,to:3.4},{ax:'x',c:1.2,from:W-.95,to:W},
    {ax:'x',c:3.4,from:0,to:W-.95,open:[DOOR(1.7,2.45,'to',1.2)]},
    /* baño */
    {ax:'z',c:1.8,from:3.4,to:5.3,open:[DOOR(4.4,5.1,'to',1.2)]},
    /* recámara 2 al fondo */
    {ax:'x',c:5.3,from:0,to:W,open:[DOOR(2.0,2.75,'from',1.2)]}
  ],
  boxes:[[-3.7,0,-.15,-.1,2.8,D,'#cfe7e2',{mat:11}],[W+.1,0,-.15,W+3.7,2.8,D,'#f0ede6',{mat:11}],
    /* azulejo del baño */
    [.1,0,3.5,.13,1.9,5.2,'#e7e3da',{mat:17}],[.1,0,5.17,1.7,1.9,5.2,'#e7e3da',{mat:17}]],
  items:[
    ['hueco',W-.47,1.2,0,{w:.9,l:3.5,lados:[0],color:'#e1d6c2'}],
    /* recámara 1 */
    ['cama',1.3,1.05,0,{s:1,w:1.4,manta:'#b78c79'}],['buro',.3,.3,0,{s:1}],
    /* baño */
    ['regadera',.1,5.2,90,{w:.9,d:.9}],['wc',.1,3.85,90],['lavabo',1.7,3.75,-90],
    /* recámara 2 */
    ['cama',1.6,D-1.05,180,{s:1,w:1.35,manta:'#8e9fb1'}],['closet',W-.1,6.0,-90,{s:1,w:1.0}],
    ['plafon',1.3,1.8,0],['plafon',.9,4.4,0],['plafon',2.6,4.4,0],['plafon',1.8,6.5,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala-comedor y cocina; estacionamiento al frente y patio muy amplio atrás.',lvl:0,t:[1.8,.2,5.5],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  {n:'Fachada',d:'Casa de dos plantas en privada, con estacionamiento al frente.',lvl:0,t:[1.8,2.4,-.5],yaw:-.25,pitch:.08,dist:11,fov:.75,f:[1,2],v:{dist:14}},
  V('Sala y comedor','Sala al frente con la escalera a un lado.',0,1.8,6.6,1.2,.6,[3],{p:.18}),
  V('Cocina','Cocina con gabinetes de madera y salida al patio.',0,2.4,3.0,1.0,D-.2,[4],{p:.22}),
  {n:'Patio',d:'Patio muy amplio con bardas de block, lavadero y boiler; hay espacio para ampliar.',lvl:0,t:[1.8,.5,D+3.2],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[5,6,8]},
  {n:'Planta alta',d:'Dos recámaras y un baño.',lvl:1,t:[1.8,.2,4.0],yaw:-.6,pitch:.9,dist:13,fov:.62,f:[],v:{dist:17}},
  V('Recámara 1','Recámara al frente con ventana a la calle.',1,2.2,3.1,.8,.4,[]),
  V('Baño','Baño completo con regadera.',1,1.6,3.55,.3,5.0,[],{p:.32,fov:1.4}),
  V('Recámara 2','Recámara al fondo con ventana al patio.',1,2.6,5.6,1.0,D-.3,[7])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',1.3,2.2],['Comedor',1.6,4.4],['Cocina',1.2,6.6],['Patio',1.8,D+2.5],['Estacionamiento',2.2,-2.6]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara 1',1.3,1.8],['Baño',.9,4.4],['Recámara 2',1.8,6.5]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
