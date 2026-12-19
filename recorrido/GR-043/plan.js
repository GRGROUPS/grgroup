/* Casa en Real Solare, en privada (dos plantas, 2 recámaras cada una con baño completo, medio baño,
   cocina equipada, patio trasero y cochera para 1 auto).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada crema con remates verde olivo, herrería negra en ventanas y puerta, balcón chico arriba y
// ventana de block de vidrio en la escalera; adentro loseta beige grande, muros crema, escalera con barandal negro
// y clóset de madera bajo la escalera, cocina en L de madera chocolate con cubierta clara y campana,
// cancel corredizo al patio con muro de piedra, clósets de nogal con entrepaños de herrería en las recámaras
var T='#ddd4c4', EXT='#f1e9d4', VERDE='#879b3c', DARK='#1d1c1b', NOG='#5c3b25', CHOC='#46322a', CUB='#dccbb0', CREMA='#f3ecdf';
var W=5.4, D=9.2;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
function DOOR(a,b,h,ang,c){return {from:a,to:b,head:2.1,kind:'door',hinge:h,ang:ang,color:c||'#eceae4',mat:0,marco:'#e4dfd4'};}
/* herrería negra por fuera de una ventana de fachada (z = -.1) */
function reja(b,x0,x1,y0,y1,sobre){
  var n=Math.max(3,Math.round((x1-x0)/.12)),i,x;
  for(i=0;i<=n;i++){x=x0+(x1-x0)*i/n;b.push([x-.012,y0,-.17,x+.012,y1,-.145,DARK,{mat:sobre?36:16}]);}
  b.push([x0,y0,-.17,x1,y0+.03,-.14,DARK,{mat:sobre?36:16}],[x0,y1-.03,-.17,x1,y1,-.14,DARK,{mat:sobre?36:16}],[x0,(y0+y1)/2-.012,-.17,x1,(y0+y1)/2+.012,-.145,DARK,{mat:sobre?36:16}]);
}
var up=[
  [-.1,2.6,-.1,W+.1,5.4,D+.1,EXT,{mat:34}],
  /* volado verde sobre la planta baja, repisas verdes y pecho del balcón */
  [-.1,2.55,-.4,3.9,2.7,-.1,VERDE,{mat:34}],[-.1,2.1,-.32,.35,2.55,-.1,VERDE,{mat:34}],[3.55,2.1,-.32,3.9,2.55,-.1,VERDE,{mat:34}],
  [.45,.78,-.18,1.95,.86,-.1,VERDE,{mat:34}],
  /* ventana con balcón de herrería arriba */
  [1.0,3.1,-.13,2.6,4.6,-.1,'#38414a',{mat:30}],[1.75,3.1,-.15,1.85,4.6,-.12,'#f1efe9',{mat:34}],
  [.9,2.95,-.55,2.7,3.05,-.1,VERDE,{mat:34}],
  [.9,3.05,-.55,.93,3.85,-.5,DARK,{mat:36}],[2.67,3.05,-.55,2.7,3.85,-.5,DARK,{mat:36}],[.9,3.82,-.55,2.7,3.86,-.5,DARK,{mat:36}],
  /* ventana de block de vidrio de la escalera */
  [4.45,3.0,-.13,5.0,5.0,-.1,'#bcd3de',{mat:30}],[4.37,2.92,-.18,5.08,3.0,-.1,VERDE,{mat:34}],
  /* casas vecinas de la privada */
  [-6.0,0,-.15,-.1,5.4,D,'#efe2c6',{mat:11}],[W+.1,0,-.15,W+6.0,5.4,D,'#e9e4d6',{mat:11}],
  [-5.6,2.55,-.4,-1.6,2.7,-.15,'#a9743f',{mat:31}],[-4.4,3.1,-.18,-2.8,4.6,-.15,'#38414a',{mat:31}],[-1.4,3.0,-.18,-.85,5.0,-.15,'#bcd3de',{mat:31}],
  [-4.9,.9,-.18,-3.6,2.0,-.15,'#38414a',{mat:31}],[-2.4,0,-.18,-1.6,2.05,-.15,'#3a2a20',{mat:31}],
  [W+1.5,2.55,-.4,W+5.6,2.7,-.15,'#5d7e9a',{mat:31}],[W+2.8,3.1,-.18,W+4.4,4.6,-.15,'#38414a',{mat:31}],[W+.85,3.0,-.18,W+1.4,5.0,-.15,'#bcd3de',{mat:31}],
  [W+3.6,.9,-.18,W+4.9,2.0,-.15,'#38414a',{mat:31}],[W+1.6,0,-.18,W+2.4,2.05,-.15,'#3a2a20',{mat:31}]
];
/* juntas de los blocks de vidrio (cuadros de ~19 cm) */
function blockv(x0,x1,y0,y1,z){
  for(var x=x0+.18;x<x1-.05;x+=.18) up.push([x-.008,y0,z-.006,x+.008,y1,z,'#e9ecea',{mat:31}]);
  for(var y=y0+.19;y<y1-.05;y+=.19) up.push([x0,y-.008,z-.006,x1,y+.008,z,'#e9ecea',{mat:31}]);
}
blockv(4.45,5.0,3.0,5.0,-.13); blockv(-1.4,-.85,3.0,5.0,-.18); blockv(W+.85,W+1.4,3.0,5.0,-.18);
reja(up,1.05,2.55,3.12,3.8,1);
var fach=[];
reja(fach,.55,1.85,.9,2.0);
/* puerta de herrería negra */
for(var i=0;i<=6;i++) fach.push([3.12+i*.12,.05,-.2,3.135+i*.12,2.05,-.17,DARK,{mat:16}]);
fach.push([3.1,.05,-.21,3.86,.12,-.17,DARK,{mat:16}],[3.1,1.98,-.21,3.86,2.05,-.17,DARK,{mat:16}],[3.1,1.05,-.21,3.86,1.1,-.17,DARK,{mat:16}]);
var baja={
  sky:'#cfe2f2', center:[2.7,0,4.6], frame:'#f0efea', tile:.6, gloss:.8, marble:.25, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdbf9f',
  ground:[
    [-12,-0.09,-16,W+12,22,'#cdc9c0',3],
    [-12,-0.07,-12,W+12,-7.0,'#3e3f42',3],
    [-12,-0.05,-7.0,W+12,-5.8,'#c9c3b8',3],
    [-.1,-0.03,-5.8,W+.1,0,'#c6c0b4',3],
    [-.1,-0.025,-1.2,2.6,0,'#7f9a4c',2],
    [0,-0.02,D,W,D+2.2,'#c2bcb0',3]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: dos ventanas con herrería y la puerta */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,out:-1,open:[
      {from:.55,to:1.85,sill:.9,head:2.0,kind:'window',blind:.5,blindColor:'#e9e3d6'},
      {from:3.1,to:3.86,head:2.05,kind:'door',hinge:'to',ang:1.25,color:'#2b2622',mat:16,marco:DARK}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    /* cancel corredizo al patio y ventana de la cocina */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.3,to:2.3,head:2.25,kind:'glassdoor',blind:.35,roller:true,blindColor:'#ece6d8'},{from:3.2,to:4.5,sill:1.05,head:2.1,kind:'window'}]},
    /* medio baño junto a la cocina */
    {ax:'x',c:5.4,from:4.0,to:W,open:[DOOR(4.15,4.85,'from',1.2)]},
    {ax:'z',c:4.0,from:4.15,to:5.4},
    {ax:'x',c:4.15,from:4.0,to:W},
    /* patio */
    {ax:'z',c:0,from:D,to:D+2.2,h:2.4,color:'#efe7d4'},{ax:'z',c:W,from:D,to:D+2.2,h:2.4,color:'#efe7d4'},
    {ax:'x',c:D+2.2,from:0,to:W,h:2.4,color:'#6f6658',mat:12}
  ],
  boxes:up.concat(fach,[
    /* clóset bajo la escalera */
    [4.36,0,2.9,4.41,1.72,4.1,NOG,{mat:6}],[4.355,.9,3.48,4.36,1.2,3.5,'#c9c3ba',{mat:16}],
    /* alacena alta de la cocina */
    [W-.38,1.55,5.9,W-.05,2.3,8.3,CHOC,{mat:6}],
    /* muro de piedra del patio */
    [-.05,0,D+2.05,W+.05,2.4,D+2.2,'#6f6658',{mat:12}]
  ]),
  items:[
    ['camioneta',1.7,-3.0,180,{color:'#9aa3ab'}],['arbol',-1.3,-5.2,0,{h:4.5}],
    /* escalera con barandal negro */
    ['escalera',4.9,.6,0,{w:1.0,n:14,huella:.25,alto:2.6,color:'#e3dbcd',mat:1,barandal:-1}],
    /* sala y comedor */
    ['sofa',2.5,2.1,-90,{s:1,w:2.0,color:'#8a8278',color2:'#978f85'}],['tv',.12,2.1,90,{s:1,w:1.5,color:NOG}],
    ['tapete',1.3,2.1,90,{s:1,w:2.0,d:1.5,color:'#d9d1c3',color2:'#cbc2b2'}],['mesaCentro',1.35,2.1,90,{s:1,w:.9,d:.5,color:'#6e4a30'}],
    ['mesa',1.6,5.6,0,{s:1,w:1.2,d:.8,color:'#6e4a30'}],
    ['silla',1.3,5.0,0,{s:1,color:'#cfc6b6'}],['silla',1.9,5.0,0,{s:1,color:'#cfc6b6'}],['silla',1.3,6.2,180,{s:1,color:'#cfc6b6'}],['silla',1.9,6.2,180,{s:1,color:'#cfc6b6'}],
    /* cocina en L */
    ['barra',W-.05,7.45,-90,{len:3.2,estufa:.4,campana:1,color:CHOC,mat:6,cubierta:CUB}],
    ['barra',3.85,D-.05,180,{len:1.9,tarja:-.1,color:CHOC,mat:6,cubierta:CUB}],
    ['refri',2.6,D-.1,180,{s:1}],
    /* medio baño */
    ['wc',W-.1,4.75,-90],['lavabo',4.35,4.2,0],
    /* patio */
    ['lavadero',W-.5,D+1.95,180],['planta',.4,D+1.8,0,{h:1.2}],
    ['plafon',2.0,2.0,0],['plafon',1.6,5.6,0],['plafon',3.9,7.6,0],['plafon',4.8,4.7,0],['plafon',4.9,1.5,0]
  ]
};
var alta={
  sky:'#cfe2f2', center:[2.7,0,4.6], frame:'#f0efea', tile:.6, gloss:.8, marble:.25, wallOut:EXT, wallMat:14, wallIn:CREMA, zoclo:'#cdbf9f',
  ground:[[-12,-0.09,-16,W+12,22,'#d6d4cf',0]],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[{from:1.0,to:2.6,head:2.1,kind:'glassdoor',blind:.3,roller:true,blindColor:'#ece6d8'},{from:4.45,to:5.0,sill:.4,head:2.4,kind:'window',mid:false}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6},
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:.7,to:2.3,sill:.95,head:2.1,kind:'window',blind:.4,blindColor:'#e9e3d6'},{from:4.4,to:5.0,sill:1.5,head:2.0,kind:'window',mid:false}]},
    /* recámara 2 al frente con su baño */
    {ax:'z',c:4.3,from:0,to:4.2},
    {ax:'x',c:4.2,from:0,to:4.3,open:[DOOR(.35,1.05,'from',1.2),DOOR(3.4,4.1,'to',-1.2)]},
    {ax:'z',c:1.6,from:4.2,to:6.0},
    {ax:'x',c:6.0,from:0,to:4.15,open:[DOOR(2.2,2.9,'from',1.2)]},
    /* baño de la recámara principal */
    {ax:'z',c:4.15,from:6.0,to:D,open:[DOOR(6.2,6.9,'from',-1.2)]},
    {ax:'x',c:6.0,from:4.15,to:W}
  ],
  boxes:[[-6.0,0,-.15,-.1,2.8,D,'#efe2c6',{mat:11}],[W+.1,0,-.15,W+6.0,2.8,D,'#e9e4d6',{mat:11}]],
  items:[
    ['hueco',4.85,.6,0,{w:1.0,l:3.5,lados:[-1],color:'#e3dbcd'}],
    /* recámara 2 al frente */
    ['cama',2.2,3.15,180,{s:1,w:1.4,manta:'#a9b2b8'}],['buro',1.15,3.95,180,{s:1}],['buro',3.25,3.95,180,{s:1}],
    ['closetM',4.2,1.5,-90,{w:1.6,color:NOG}],
    /* baño 2 */
    ['regadera',1.5,5.9,180,{w:.9,d:.95}],['wc',.35,5.92,180],['tocadorF',1.52,4.6,-90,{w:.7,color:NOG,cubierta:CUB}],
    /* recámara principal */
    ['cama',2.1,D-1.05,180,{s:1,w:1.4,manta:'#c7b9a3'}],['buro',1.05,D-.3,180,{s:1}],['buro',3.15,D-.3,180,{s:1}],
    ['closetM',4.05,8.0,-90,{w:1.8,color:NOG}],
    /* baño de la principal */
    ['regadera',W-.1,D-.1,180,{w:.95,d:1.0}],['wc',W-.1,7.0,-90],['tocadorF',4.25,7.6,90,{w:.8,color:NOG,cubierta:CUB}],
    ['plafon',2.2,1.8,0],['plafon',.8,5.1,0],['plafon',2.1,7.8,0],['plafon',4.8,7.6,0],['plafon',3.2,5.1,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala, comedor, cocina en L, medio baño y patio trasero; cochera para 1 auto al frente.',lvl:0,t:[2.7,.2,4.6],yaw:-.6,pitch:.9,dist:16,fov:.62,f:[],v:{dist:20}},
  {n:'Fachada',d:'Casa dentro de privada, con herrería en puerta y ventanas y balcón en la recámara del frente.',lvl:0,t:[2.7,2.4,0],yaw:-.25,pitch:.08,dist:11,fov:.75,f:[1],v:{dist:14}},
  V('Sala','Sala al frente con la escalera y su clóset de madera.',0,3.4,6.4,1.0,.8,[5,7,6],{p:.18}),
  V('Comedor y cocina','Comedor con cancel al patio y cocina al fondo.',0,3.4,1.2,2.4,8.4,[10,9],{p:.2}),
  V('Cocina','Cocina en L con alacena, campana y cubierta clara.',0,2.7,5.2,4.9,8.6,[8],{p:.25}),
  {n:'Patio trasero',d:'Patio con muro de piedra y lavadero.',lvl:0,t:[2.7,.5,D+1.1],yaw:.15,pitch:1.0,dist:7,fov:.8,f:[]},
  {n:'Planta alta',d:'Dos recámaras, cada una con baño completo y clóset.',lvl:1,t:[2.7,.2,4.6],yaw:-.6,pitch:.9,dist:15,fov:.62,f:[],v:{dist:19}},
  V('Recámara principal','Recámara al fondo con clóset de nogal y baño propio.',1,3.4,6.6,1.6,8.6,[3,11]),
  V('Recámara 2','Recámara al frente con balcón, clóset y baño propio.',1,.5,.5,3.4,3.4,[2,4]),
  V('Baño principal','Baño completo de la recámara principal.',1,4.5,6.4,4.8,8.8,[],{p:.3})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Sala',2.0,2.0],['Comedor',1.6,5.6],['Cocina',3.9,7.6],['Medio baño',4.8,4.7],['Patio',2.7,D+1.1],['Cochera',1.7,-3.0]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara 2',2.2,1.8],['Baño',.8,5.1],['Recámara principal',2.1,7.8],['Baño',4.8,7.6]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
