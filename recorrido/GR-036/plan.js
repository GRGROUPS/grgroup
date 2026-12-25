/* Casa en La Pradera con 2 plantas independientes (37.58 m² por planta, terreno de 69.8 m²). Cada planta: 2 recámaras,
   baño completo, sala, cocina y comedor; la planta alta tiene su propia entrada por escalera exterior.
   No hay plano y hay pocas fotos: la distribución es aproximada. Metros. x = ancho visto desde la calle, z = fondo. */
(function(){
// fotos: fachada con reja de herrería blanca y escalera metálica exterior a la planta alta, tinaco en la azotea;
// adentro piso de loseta, muros en tono durazno, tarja de cocina sobre ménsula, baño con azulejo gris oscuro
var T='#cfc7b8', EXT='#ece4d2', DARK='#2a2a2c', DUR='#f0dcc4', PUERTA='#6f4a32', HERR='#f3f3f1';
var W=4.5, D=8.35;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function nivel(alta){
  var w=[
    {ax:'x',c:0,from:0,to:W,t:.15,h:2.5,out:alta?0:-1,open:alta?[
      {from:.2,to:1.05,head:2.1,kind:'door',hinge:'from',ang:0,color:PUERTA,mat:6,marco:DARK},
      {from:2.0,to:3.8,sill:1.0,head:2.0,kind:'window',grille:true}]:[
      {from:2.3,to:3.15,head:2.1,kind:'door',hinge:'from',ang:0,color:PUERTA,mat:6,marco:DARK},
      {from:.5,to:1.8,sill:1.0,head:2.0,kind:'window',grille:true}]},
    {ax:'z',c:0,from:0,to:D,t:.15,h:2.5},
    {ax:'z',c:W,from:0,to:D,t:.15,h:2.5},
    {ax:'x',c:D,from:0,to:W,t:.15,h:2.5,open:[{from:.7,to:1.8,sill:1.1,head:2.0,kind:'window'},{from:3.5,to:4.1,sill:1.5,head:2.0,kind:'window',mid:false}]},
    /* recámaras y baño al fondo */
    {ax:'x',c:5.0,from:0,to:W,open:[{from:1.6,to:2.3,head:2.05,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6},{from:2.5,to:3.3,head:2.05,kind:'gap'}]},
    {ax:'z',c:2.5,from:5.0,to:D},
    {ax:'z',c:3.3,from:5.0,to:6.6,open:[{from:5.2,to:5.85,head:2.0,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:6.6,from:2.5,to:W,open:[{from:2.55,to:3.25,head:2.0,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:6}]}
  ];
  return w;
}
var muebles=[
  /* estancia y comedor */
  ['sofa',.1,1.6,90,{s:1,w:1.8,color:'#6d6a66',color2:'#7a7772'}],['mesaCentro',1.1,1.6,0,{s:1,w:.6,d:.5,color:'#5a3d2a'}],
  ['mesa',1.3,3.9,0,{s:1,w:1.0,d:.8,color:'#9a7552'}],['silla',.95,3.4,0,{s:1,color:'#6b5040'}],['silla',1.65,3.4,0,{s:1,color:'#6b5040'}],['silla',1.3,4.4,180,{s:1,color:'#6b5040'}],
  /* cocina: tarja sobre ménsula y estufa junto al muro derecho */
  ['barra',W-.1,3.6,-90,{len:1.9,estufa:-.5,tarja:.4,campana:0,color:'#e9e5dc',mat:0,cubierta:'#8a8c8e'}],['refri',W-.1,2.2,-90,{s:1}],
  /* recámaras */
  ['cama',1.05,6.9,90,{s:1,w:1.35,manta:'#b8a7c6'}],['buro',.3,5.85,90,{s:1}],
  ['cama',W-1.0,7.65,-90,{s:1,w:1.0,l:1.75,manta:'#9fb4c4'}],
  /* baño */
  ['wc',3.57,6.52,180],['lavabo',W-.08,5.4,-90],['regadera',3.77,5.79,0,{w:.65,d:.75}],
  ['plafon',2.2,1.6,0],['plafon',1.25,6.7,0],['plafon',3.5,7.5,0],['plafon',3.9,5.8,0]
];
var baja={
  sky:'#dfeaf6', center:[2.25,0,4.2], frame:DARK, tile:.45, gloss:.75, marble:.3, wallOut:EXT, wallMat:14, wallIn:DUR, zoclo:'#c9b9a0',
  ground:[
    [-10,-0.09,-13,14,18,'#c6c2b9',3],
    [-10,-0.06,-13,14,-7.2,'#6f7174',0],
    [-10,-0.03,-7.2,14,-6.0,'#d3d0c9',3],
    [0,-0.02,-6.0,W,0,'#bdb8ae',3],[-.6,-0.025,-6.0,0,0,'#86ad5c',2],
    [0,-0.015,D,W,D+2.0,'#cbc6bc',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D,2.45]],
  walls:nivel(false).concat([
    /* reja de herrería al frente y barda de la sotehuela */
    {ax:'z',c:0,from:D,to:D+2.0,h:2.4,color:'#d9d2c4'},{ax:'z',c:W,from:D,to:D+2.0,h:2.4,color:'#d9d2c4'},{ax:'x',c:D+2.0,from:0,to:W,h:2.4,color:'#d9d2c4'}
  ]),
  boxes:(function(){var a=[],x;for(x=-.55;x<W;x+=.14)a.push([x,0,-5.03,x+.03,2.0,-4.97,HERR,{mat:16}]);return a;})().concat([
    /* planta alta vista desde la calle, rodapié y tinaco */
    [-.1,2.5,-.1,W+.1,5.0,D+.1,'#e9e1cd',{mat:34}],
    [.2,2.5,-.13,1.05,4.6,-.1,PUERTA,{mat:26}],[2.0,3.5,-.13,3.8,4.5,-.1,'#2e3440',{mat:30}],
    [-.1,2.5,-.25,W+.1,2.6,-.1,'#d8cfbd',{mat:23}],
    /* reja de herrería con barrotes */
    [-.6,1.95,-5.04,W,2.02,-4.96,HERR,{mat:16}],[-.6,.12,-5.04,W,.18,-4.96,HERR,{mat:16}],
    /* descanso de la escalera exterior */
    [-.05,2.45,-1.0,1.25,2.55,-.1,HERR,{mat:16}],[-.05,2.55,-1.02,1.25,3.5,-.98,HERR,{mat:16,a:.5}],
    [-6.8,0,-1,-.7,4.8,D,'#e4dccb',{mat:11}],[W+.1,0,-1,W+6.8,4.8,D,'#d9e0cf',{mat:11}],
    [.6,0,-6.1,4.4,.25,-6.0,'#cfc8b8',{mat:0}]
  ]),
  items:[
    ['camioneta',2.6,-2.6,180,{color:'#9b2f2a',modelo:'suv'}],
    /* escalera metálica exterior a la planta alta */
    ['escalera',.6,-4.4,0,{w:.85,n:10,huella:.34,alto:2.5,color:HERR,mat:16,barandal:1}],
    ['tinaco',3.6,7.2,0,{y0:5.0,r:.55,h:1.1,color:'#1f1f21'}],
    ['lavadero',.6,D+1.92,180]
  ].concat(muebles)
};
var alta={
  sky:'#dfeaf6', center:[2.25,0,4.2], frame:DARK, tile:.45, gloss:.75, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f1ebe0', zoclo:'#c9b9a0',
  ground:[[-10,-0.09,-13,14,18,'#d9dcde',0]],
  floors:[[0,0,W,D,'#d6cfc2',1]],
  ceilings:[[0,0,W,D,2.45]],
  walls:nivel(true),
  boxes:[
    [-6.8,0,-1,-.7,2.6,D,'#e4dccb',{mat:11}],[W+.1,0,-1,W+6.8,2.6,D,'#d9e0cf',{mat:11}],
    /* azotea para lavar y tender, a la que se sube aparte */
    [-.05,-.05,-1.0,1.25,.05,-.1,HERR,{mat:16}]
  ],
  items:muebles.map(function(it){var c=it.slice();if(c[0]==='sofa'){c[2]=2.0;}if(c[0]==='mesaCentro'){c[2]=2.0;}return c;})
};
var stops=[
  {n:'Planta baja',d:'Estancia con cocina, dos recámaras y baño completo. Cada planta tiene la misma distribución y su propia entrada.',lvl:0,t:[2.25,.2,4.0],yaw:-.6,pitch:.9,dist:13,fov:.62,f:[],v:{dist:18}},
  {n:'Fachada',d:'Dos viviendas independientes: la planta baja entra por el frente y la alta por la escalera metálica. Cochera para un auto.',lvl:0,t:[2.25,2.4,-1],yaw:-.35,pitch:.1,dist:12,fov:.75,f:[1],v:{dist:16}},
  V('Estancia y cocina','Estancia con comedor y cocina junto al muro, con piso de loseta.',0,.5,.4,2.6,8.0,[3],{p:.2}),
  V('Recámara','Recámara con ventana al fondo; junto está el baño completo.',0,2.3,5.3,.3,8.2,[4,2]),
  {n:'Planta alta',d:'Segunda vivienda con entrada propia por la escalera exterior: estancia, cocina, dos recámaras y baño. Su regularización está en trámite.',lvl:1,t:[2.25,.2,4.0],yaw:-.6,pitch:.9,dist:13,fov:.62,f:[],v:{dist:18}},
  V('Estancia de la planta alta','Estancia y cocina de la vivienda de arriba.',1,.6,.5,3.0,7.8,[])
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Estancia',1.6,1.6],['Cocina',3.6,3.4],['Recámara',1.25,6.7],['Baño',3.9,5.8],['Recámara',3.5,7.5],['Cochera',2.6,-3.2]]},
  {n:'Planta alta',plan:alta,rooms:[['Estancia',2.8,1.6],['Cocina',3.6,3.4],['Recámara',1.25,6.7],['Baño',3.9,5.8],['Recámara',3.5,7.5]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
