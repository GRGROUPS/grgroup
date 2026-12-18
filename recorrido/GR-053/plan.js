/* Departamento Veronese en Residencial Las Haciendas (planta baja, 60 m², 2 recámaras, 2 baños completos,
   sala-comedor, cocina, área de lavado, patio trasero y 1 cajón de estacionamiento).
   No hay plano: la distribución se armó con las fotos de la desarrolladora y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde el andador, z = fondo. El andador queda en z negativo. */
(function(){
// fotos (las mismas para los modelos del residencial): edificios blancos de 3 niveles con zócalos de piedra y andadores
// de losas sobre pasto; adentro piso de loseta beige, muros blancos con un muro gris azulado, recámara con tapiz de rayas,
// cocina con gabinetes bajos de madera gris y altos blancos brillantes, puerta negra con vidrios al patio;
// patio trasero con barda de block, pasto y franja de concreto; alberca con palapa y juegos infantiles en el residencial
var T='#dcc8a6', EXT='#f3f2ee', DARK='#1d1e20', MURO='#f2f1ed', GRIS='#b7c0c8', RAYA='#cfd4d8', PIEDRA='#b48d62', BLOCK='#a8a49c', PUERTA='#d8c3a3';
var W=6.4, D=9.4, S=3.4, P=2.6;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:PUERTA,mat:6,marco:'#c9b18e'};}
var boxes=[
  /* niveles de arriba del edificio */
  [-.1,2.6,-.1,W+.1,8.0,D+.1,EXT,{mat:34}],[-.1,8.0,-.25,W+.1,8.2,D+.25,'#e9e7e2',{mat:34}],
  /* zócalo de piedra junto a la entrada */
  [S-.2,0,-.16,S+.3,2.6,-.1,PIEDRA,{mat:12}],[W-.6,0,-.16,W+.1,2.6,-.1,PIEDRA,{mat:12}],
  /* edificios vecinos */
  [-9,0,-.2,-.1,8.2,D,'#eeede9',{mat:11}],[W+.1,0,-.2,W+9,8.2,D,'#eceae5',{mat:11}]
];
[0,1].forEach(function(k){var y=3.4+k*2.6;
  boxes.push([.5,y,-.13,1.9,y+1.2,-.1,'#465260',{mat:30}],[S+.6,y,-.13,W-.7,y+1.2,-.1,'#465260',{mat:30}]);
  /* balcón trasero de los niveles de arriba */
  boxes.push([.4,y-.85,D+.1,2.6,y-.75,D+1.0,'#e9e7e2',{mat:34}],[.4,y-.75,D+.95,2.6,y+.2,D+1.0,'#2b2c2e',{mat:31}]);
});
/* patio trasero: techo de nada, barda de block */
var plan={
  sky:'#cfe3f6', center:[W/2,0,D/2], frame:DARK, tile:.45, gloss:.85, marble:.2, wallOut:EXT, wallMat:14, wallIn:MURO, zoclo:'#cdb995',
  ground:[
    [-16,-0.09,-16,W+16,D+16,'#cfcbc2',3],
    [-16,-0.07,-12,W+16,-7.5,'#3e3f42',3],
    [-16,-0.05,-7.5,W+16,-6.4,'#c9c4ba',3],
    /* jardín con andador de losas */
    [-16,-0.04,-6.4,W+16,0,'#84a65a',2],
    [S-1.1,-0.03,-6.4,S-.3,-5.8,'#d2cdc3',3],[S-1.1,-0.03,-5.3,S-.3,-4.7,'#d2cdc3',3],[S-1.1,-0.03,-4.2,S-.3,-3.6,'#d2cdc3',3],
    [S-1.1,-0.03,-3.1,S-.3,-2.5,'#d2cdc3',3],[S-1.1,-0.03,-2.0,S-.3,-1.4,'#d2cdc3',3],[S-1.1,-0.03,-.9,S-.3,0,'#d2cdc3',3],
    /* patio trasero: pasto y franja de concreto */
    [0,-0.02,D,W,D+P,'#7d9b4c',2],[0,-0.015,D,W,D+.9,'#bdb8ae',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* frente: ventana de la sala, puerta de entrada y ventana de la recámara */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.4,to:1.9,sill:.9,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e6e2d8'},
      {from:S-1.15,to:S-.25,head:2.15,kind:'door',hinge:'to',ang:0,color:'#2a2b2e',mat:0,marco:DARK},
      {from:S+.6,to:W-.7,sill:.95,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e6e2d8'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* fondo: ventana de la cocina, puerta negra con vidrios al patio y ventana de la recámara */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.5,to:1.5,sill:1.15,head:2.1,kind:'window',blind:.35,roller:true,blindColor:'#e6e2d8'},
      {from:S-1.15,to:S-.25,head:2.15,kind:'glassdoor'},
      {from:S+.6,to:W-.7,sill:.95,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e6e2d8'}]},
    /* recámara 2 al frente */
    {ax:'z',c:S,from:0,to:3.4},
    {ax:'x',c:3.4,from:S,to:W,open:[DOOR(S+.15,S+.9,'from',1.2)]},
    /* baño completo junto al pasillo */
    {ax:'z',c:4.5,from:3.4,to:5.6,open:[DOOR(3.7,4.4,'to',1.2)]},
    /* recámara principal al fondo, con su baño */
    {ax:'x',c:5.6,from:S,to:W,open:[DOOR(S+.15,S+.9,'from',-1.2)]},
    {ax:'z',c:S,from:5.6,to:D},
    {ax:'z',c:W-1.5,from:5.6,to:7.4,open:[DOOR(6.55,7.25,'to',-1.2)]},
    {ax:'x',c:7.4,from:W-1.5,to:W},
    /* barda de block del patio */
    {ax:'z',c:0,from:D,to:D+P,h:2.2,color:BLOCK,mat:4},{ax:'z',c:W,from:D,to:D+P,h:2.2,color:BLOCK,mat:4},
    {ax:'x',c:D+P,from:0,to:W,h:2.2,color:BLOCK,mat:4}
  ],
  boxes:boxes.concat([
    /* muro gris azulado de la sala y tapiz de rayas en la recámara principal */
    [.1,0,.1,.13,2.6,6.1-.2,GRIS,{mat:14}],
    [S+.03,0,7.5,S+.06,2.6,D-.1,RAYA,{mat:14}],
    /* azulejo de los baños */
    [W-.12,0,3.5,W-.1,2.1,4.6,'#e9e6df',{mat:17}],[4.6,0,5.48,W-.1,2.1,5.5,'#e9e6df',{mat:17}],
    [W-.12,0,5.7,W-.1,2.1,6.7,'#e9e6df',{mat:17}],[W-1.4,0,5.7,W-.1,2.1,5.72,'#e9e6df',{mat:17}]
  ]),
  items:[
    ['arbol',-2.4,-4.2,0,{h:3.4,r:1.2,seed:4}],['arbol',W+2.2,-4.8,0,{h:3.0,r:1.1,seed:9}],['planta',S+.5,-.5,0,{h:.9}],
    /* sala */
    ['sofa',S-.5,1.8,-90,{s:1,w:2.0,color:'#5b6170',color2:'#666c7b'}],['mesaCentro',S-1.45,1.8,90,{s:1,w:.8,d:.5,color:'#2c2c2e'}],
    ['tv',.1,1.8,90,{s:1,w:1.1}],['planta',.4,.45,0,{s:1,h:1.3}],
    /* comedor de madera con sillas negras */
    ['mesa',1.8,4.7,0,{s:1,w:.85,d:1.4,color:'#c08f57'}],
    ['silla',1.8-.55,4.7-.35,90,{s:1,color:'#1f1f22'}],['silla',1.8-.55,4.7+.35,90,{s:1,color:'#1f1f22'}],
    ['silla',1.8+.55,4.7-.35,-90,{s:1,color:'#1f1f22'}],['silla',1.8+.55,4.7+.35,-90,{s:1,color:'#1f1f22'}],
    /* cocina */
    ['barra',.05,7.7,90,{len:2.4,tarja:.5,estufa:-.4,campana:1,color:'#8f8578',mat:6,cubierta:'#bdb6ad',altos:[[-.9,.9]],colorAltos:'#f4f4f2'}],
    ['refri',.1,6.1+.1,90,{s:1}],
    /* patio */
    ['lavadero',W-.1,D+1.9,-90],['lavadora',W-.1,D+1.1,-90,{s:1}],['boiler',S+.3,D+.15,0],
    /* recámara principal */
    ['cama',4.2,D-1.04,180,{s:1,w:1.4,l:1.7,manta:'#8fb2d8'}],['buro',3.75,D-.3,180,{s:1}],['silla',W-.45,D-.5,-135,{s:1,color:'#d8352a'}],
    /* recámara 2 */
    ['cama',4.9,1.0,0,{s:1,w:1.2,l:1.8,manta:'#9a9ea3'}],['buro',3.85,.3,0,{s:1}],
    /* baño 1 */
    ['regadera',W-.1,5.5,180,{w:.95,d:1.0}],['wc',4.6,4.6,90],['lavabo',4.65,3.85,90],
    /* baño 2 */
    ['regadera',W-.1,5.7,-90,{w:.95,d:.95}],['wc',W-1.0,7.3,180],['lavabo',W-.1,7.0,-90],
    ['plafon',1.8,1.8,0],['plafon',1.8,4.7,0],['plafon',1.3,7.7,0],['plafon',4.9,1.7,0],['plafon',5.45,4.5,0],['plafon',4.3,7.8,0],['plafon',W-.75,6.5,0],['plafon',3.95,4.5,0]
  ]
};
var stops=[
  {n:'Departamento',d:'Sala-comedor, cocina, dos recámaras y dos baños completos, en planta baja con patio trasero.',lvl:0,t:[W/2,.2,D/2+.6],yaw:-.6,pitch:.95,dist:17,fov:.62,f:[],v:{dist:22}},
  {n:'Edificio',d:'Edificio de 3 niveles en el residencial, con andadores de losas. El residencial tiene alberca, juegos infantiles y área canina.',lvl:0,t:[W/2,3.0,0],yaw:-.3,pitch:.1,dist:15,fov:.8,f:[8,12,6,7],v:{dist:20}},
  V('Sala y comedor','Sala al frente y comedor junto a la cocina.',0,2.4,6.8,1.2,.8,[11,4],{p:.18}),
  V('Cocina','Cocina con gabinetes de madera, alacenas blancas y salida al patio.',0,2.8,4.5,.4,8.0,[5,9],{p:.26}),
  V('Recámara principal','Recámara al fondo con baño propio y ventana al patio.',0,4.5,5.9,4.2,9.2,[10,2]),
  V('Baño de la recámara','Baño completo dentro de la recámara principal.',0,5.15,5.85,6.1,7.2,[],{p:.32,fov:1.4}),
  V('Recámara 2','Recámara al frente con ventana al andador.',0,4.7,3.1,4.9,.3,[3]),
  V('Baño','Baño completo junto al pasillo.',0,6.1,3.6,4.7,5.3,[],{p:.32,fov:1.4}),
  {n:'Patio trasero',d:'Patio trasero con pasto, área de lavado y boiler.',lvl:0,t:[W/2,.5,D+1.3],yaw:.2,pitch:1.0,dist:7,fov:.8,f:[13]}
];
window.TOUR={levels:[
  {n:'Departamento',plan:plan,rooms:[['Sala',1.8,1.8],['Comedor',1.8,4.7],['Cocina',1.1,7.7],['Recámara 2',4.9,1.7],['Baño',5.45,4.5],['Recámara principal',4.2,8.2],['Baño',W-.75,6.5],['Patio',W/2,D+1.4]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
