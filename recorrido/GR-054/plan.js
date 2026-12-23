/* Departamento Bonarda en Residencial Las Haciendas (planta baja, 82.3 m², 3 recámaras, 2 baños completos,
   sala-comedor, cocina, área de lavado, patio trasero y 1 cajón de estacionamiento).
   No hay plano: la distribución se armó con las fotos de la desarrolladora y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde el andador, z = fondo. El andador queda en z negativo. */
(function(){
// fotos (las mismas para los modelos del residencial): edificios blancos de 3 niveles con zócalos de piedra y andadores
// de losas sobre pasto; adentro piso de loseta beige, muros blancos con un muro gris azulado, recámara con tapiz de rayas,
// cocina con gabinetes bajos de madera gris y altos blancos brillantes, puerta negra con vidrios al patio;
// patio trasero con barda de block, pasto y franja de concreto; alberca con palapa y juegos infantiles en el residencial
var T='#dcc8a6', EXT='#f3f2ee', DARK='#1d1e20', MURO='#f2f1ed', GRIS='#b7c0c8', RAYA='#cfd4d8', PIEDRA='#b48d62', BLOCK='#a8a49c', PUERTA='#d8c3a3';
var W=7.6, D=10.8, S=3.6, P=2.6;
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
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6,open:[{from:5.5,to:6.8,sill:.95,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e6e2d8'}]},
    /* fondo: ventana de la cocina, puerta negra con vidrios al patio y ventana de la recámara */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[
      {from:.5,to:1.5,sill:1.15,head:2.1,kind:'window',blind:.35,roller:true,blindColor:'#e6e2d8'},
      {from:S-1.15,to:S-.25,head:2.15,kind:'glassdoor'},
      {from:S+.6,to:W-.7,sill:.95,head:2.1,kind:'window',blind:.3,roller:true,blindColor:'#e6e2d8'}]},
    /* recámara 2 al frente */
    {ax:'z',c:S,from:0,to:3.2},
    {ax:'x',c:3.2,from:S,to:W,open:[DOOR(S+.15,S+.9,'from',1.2)]},
    /* baño completo y recámara 3 junto al pasillo */
    {ax:'z',c:4.7,from:3.2,to:7.4,open:[DOOR(3.5,4.2,'to',1.2),DOOR(6.35,7.1,'to',1.2)]},
    {ax:'x',c:5.0,from:4.7,to:W},
    /* recámara principal al fondo, con su baño */
    {ax:'x',c:7.4,from:S,to:W,open:[DOOR(S+.15,S+.9,'from',-1.2)]},
    {ax:'z',c:S,from:7.4,to:D},
    {ax:'z',c:W-1.5,from:7.4,to:9.2,open:[DOOR(8.35,9.05,'to',-1.2)]},
    {ax:'x',c:9.2,from:W-1.5,to:W},
    /* barda de block del patio */
    {ax:'z',c:0,from:D,to:D+P,h:2.2,color:BLOCK,mat:4},{ax:'z',c:W,from:D,to:D+P,h:2.2,color:BLOCK,mat:4},
    {ax:'x',c:D+P,from:0,to:W,h:2.2,color:BLOCK,mat:4}
  ],
  boxes:boxes.concat([
    /* muro gris azulado de la sala y tapiz de rayas en la recámara principal */
    [.1,0,.1,.13,2.6,7.2-.2,GRIS,{mat:14}],
    [S+.03,0,9.3,S+.07,2.6,D-.1,RAYA,{mat:14}],
    /* azulejo de los baños */
    [W-.12,0,3.3,W-.1,2.1,4.4,'#e9e6df',{mat:17}],[4.8,0,4.88,W-.1,2.1,4.9,'#e9e6df',{mat:17}],
    [W-.12,0,7.5,W-.1,2.1,8.5,'#e9e6df',{mat:17}],[W-1.4,0,7.5,W-.1,2.1,7.52,'#e9e6df',{mat:17}]
  ]),
  items:[
    ['arbol',-2.4,-4.2,0,{h:3.4,r:1.2,seed:4}],['arbol',W+2.2,-4.8,0,{h:3.0,r:1.1,seed:9}],['planta',S+.5,-.5,0,{h:.9}],
    /* sala */
    ['sofa',S-.5,2.0,-90,{s:1,w:2.0,color:'#5b6170',color2:'#666c7b'}],['mesaCentro',S-1.45,2.0,90,{s:1,w:.8,d:.5,color:'#2c2c2e'}],
    ['tv',.1,2.0,90,{s:1,w:1.1}],['planta',.4,.45,0,{s:1,h:1.3}],
    /* comedor de madera con sillas negras */
    ['mesa',1.9,5.5,0,{s:1,w:.85,d:1.4,color:'#c08f57'}],
    ['silla',1.9-.55,5.5-.35,90,{s:1,color:'#1f1f22'}],['silla',1.9-.55,5.5+.35,90,{s:1,color:'#1f1f22'}],
    ['silla',1.9+.55,5.5-.35,-90,{s:1,color:'#1f1f22'}],['silla',1.9+.55,5.5+.35,-90,{s:1,color:'#1f1f22'}],
    /* cocina */
    ['barra',.05,8.9,90,{len:2.8,tarja:.5,estufa:-.4,campana:1,color:'#8f8578',mat:6,cubierta:'#bdb6ad',altos:[[-1.1,1.1]],colorAltos:'#f4f4f2'}],
    ['refri',.1,7.2+.1,90,{s:1}],
    /* patio */
    ['lavadero',W-.1,D+1.9,-90],['lavadora',W-.1,D+1.1,-90,{s:1}],['boiler',S+.3,D+.15,0],
    /* recámara principal */
    ['cama',4.85,D-1.05,180,{s:1,w:1.6,manta:'#8fb2d8'}],['buro',3.95,D-.3,180,{s:1}],['silla',W-.45,D-.5,-135,{s:1,color:'#d8352a'}],
    /* recámara 2 */
    ['cama',5.6,1.05,0,{s:1,w:1.4,manta:'#9a9ea3'}],['buro',4.5,.3,0,{s:1}],['buro',6.7,.3,0,{s:1}],
    /* recámara 3 */
    ['cama',W-1.05,6.2,-90,{s:1,w:1.2,manta:'#c9b9a3'}],['buro',W-.3,5.3,-90,{s:1}],
    /* baño 1 */
    ['regadera',W-.1,4.9,180,{w:.95,d:1.0}],['wc',4.8,4.35,90],['lavabo',5.45,3.32,0],
    /* baño 2 */
    ['regadera',W-.1,7.5,-90,{w:.95,d:.95}],['wc',W-1.0,9.1,180],['lavabo',W-.1,8.8,-90],
    ['plafon',1.9,2.0,0],['plafon',1.9,5.5,0],['plafon',1.3,8.9,0],['plafon',5.6,1.7,0],['plafon',6.15,4.1,0],['plafon',6.15,6.2,0],['plafon',4.9,9.6,0],['plafon',W-.75,8.3,0],['plafon',4.15,5.3,0]
  ]
};
var stops=[
  {n:'Departamento',d:'Sala-comedor, cocina, tres recámaras y dos baños completos, en planta baja con patio trasero.',lvl:0,t:[W/2,.2,D/2+.6],yaw:-.6,pitch:.95,dist:19,fov:.62,f:[],v:{dist:24}},
  {n:'Edificio',d:'Edificio de 3 niveles en el residencial, con andadores de losas. El residencial tiene alberca, juegos infantiles y área canina.',lvl:0,t:[W/2,3.0,0],yaw:-.3,pitch:.1,dist:16,fov:.8,f:[8,12,6,7],v:{dist:21}},
  V('Sala y comedor','Sala al frente y comedor junto a la cocina.',0,2.6,7.8,1.3,.8,[11,4],{p:.18}),
  V('Cocina','Cocina con gabinetes de madera, alacenas blancas y salida al patio.',0,3.0,5.4,.4,9.4,[5,9],{p:.26}),
  V('Recámara principal','Recámara al fondo con baño propio y ventana al patio.',0,5.2,7.7,4.6,10.6,[10,2]),
  V('Baño de la recámara','Baño completo dentro de la recámara principal.',0,6.4,7.6,7.2,9.0,[],{p:.32,fov:1.4}),
  V('Recámara 2','Recámara al frente con ventana al andador.',0,5.0,2.9,5.6,.3,[3]),
  V('Recámara 3','Recámara junto al pasillo, con ventana lateral.',0,5.1,5.3,7.2,6.9,[]),
  V('Baño','Baño completo junto al pasillo.',0,6.4,3.35,5.0,4.9,[],{p:.32,fov:1.4}),
  {n:'Patio trasero',d:'Patio trasero con pasto, área de lavado y boiler.',lvl:0,t:[W/2,.5,D+1.3],yaw:.2,pitch:1.0,dist:8,fov:.8,f:[13]}
];
window.TOUR={levels:[
  {n:'Departamento',plan:plan,rooms:[['Sala',1.9,2.0],['Comedor',1.9,5.5],['Cocina',1.1,8.9],['Recámara 2',5.6,1.7],['Baño',6.15,4.1],['Recámara 3',6.15,6.2],['Recámara principal',4.9,9.6],['Baño',W-.75,8.3],['Patio',W/2,D+1.4]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
