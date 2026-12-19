/* Casa nueva en Capital Sur (174 m² de construcción en terreno de 166 m², dos plantas, 3 recámaras, 2.5 baños).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde la calle, z = fondo. La calle queda en z negativo. */
(function(){
// fotos: fachada con volumen café y volumen blanco en la planta alta, panel de madera en la entrada, cochera de adoquín;
// cocina con alacenas negras y nogal, cubierta de granito negro e isla larga de madera; corredizos al jardín;
// pasillo alto con domos y escalera de muro blanco; recámara principal con balcón y vestidor de nogal hacia el baño
var T='#d9cdb9', EXT='#f1efea', CAFE='#86674f', DARK='#1f2022', NOG='#8a5a35', NEG='#232325', GRAN='#202124', PUERTA='#f4f3ef';
var W=7.6, D=11.4;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var baja={
  sky:'#e3edf6', center:[3.8,0,5.7], frame:DARK, tile:.6, gloss:.85, marble:.35, wallOut:EXT, wallMat:14, wallIn:'#f7f6f3', zoclo:'#d8d0c2',
  ground:[
    [-10,-0.09,-16,18,24,'#cfcac0',3],
    [-10,-0.06,-16,18,-8,'#6f7174',0],
    [-10,-0.03,-8,18,-6.6,'#d3d0c9',3],
    /* cochera de adoquín y jardín trasero con andador */
    [0,-0.02,-6.6,W,0,'#8e8f91',15],
    [0,-0.015,D,W,D+3.2,'#86ad5c',2],[0,-0.012,D,W,D+.9,'#d6d1c6',1]
  ],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada: puerta de madera con panel de nogal y ventanal de la sala */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.8,out:-1,open:[
      {from:1.3,to:2.4,head:2.45,kind:'door',hinge:'from',ang:0,color:NOG,mat:6,marco:DARK},
      {from:4.3,to:7.0,sill:.45,head:2.3,kind:'window'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.8},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.8},
    /* fondo: dos ventanales corredizos al jardín */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.8,open:[
      {from:.5,to:3.5,head:2.5,kind:'glassdoor'},
      {from:4.1,to:7.1,head:2.5,kind:'glassdoor'}]},
    /* medio baño junto al recibidor */
    {ax:'x',c:2.4,from:0,to:2.4},{ax:'x',c:4.4,from:0,to:2.4},
    {ax:'z',c:2.4,from:2.4,to:4.4,open:[{from:2.6,to:3.35,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    /* barda del jardín */
    {ax:'z',c:0,from:D,to:D+3.2,h:2.6,color:'#e6e2d9'},{ax:'z',c:W,from:D,to:D+3.2,h:2.6,color:'#e6e2d9'},{ax:'x',c:D+3.2,from:0,to:W,h:2.6,color:'#e6e2d9'}
  ],
  boxes:[
    /* planta alta vista desde la calle: volumen café a la izquierda con dos ventanas y volumen blanco con ventanitas cuadradas */
    [-.1,2.8,-.25,3.8,6.0,D+.1,CAFE,{mat:34}],
    [.7,4.0,-.27,1.4,4.7,-.24,'#3b4652',{mat:30}],[2.0,4.0,-.27,2.7,4.7,-.24,'#3b4652',{mat:30}],
    [3.8,2.8,-.1,W+.1,6.3,D+.1,EXT,{mat:34}],
    [4.9,4.6,-.12,5.3,5.0,-.08,'#3b4652',{mat:30}],[5.5,4.6,-.12,5.9,5.0,-.08,'#3b4652',{mat:30}],[6.1,4.6,-.12,6.5,5.0,-.08,'#3b4652',{mat:30}],
    /* panel de madera junto a la puerta y casas vecinas */
    [.2,0,-.27,1.3,2.8,-.2,NOG,{mat:6}],[2.4,0,-.27,3.6,2.8,-.2,NOG,{mat:6}],
    [-6.8,0,-1.5,-.1,5.8,D,'#e7e5e0',{mat:11}],[W+.1,0,-1.5,W+6.8,5.8,D,'#ecebe6',{mat:11}],
    /* alacena alta negra de piso a techo en la cocina */
    [.1,0,5.2,.75,2.45,6.5,NEG,{mat:6}]
  ],
  items:[
    ['camioneta',3.8,-3.4,180,{color:'#3f4246'}],
    ['arbol',6.9,D+2.6,0,{h:3.2,r:1.0,seed:5}],['planta',.4,D+2.7,0,{h:1.4}],
    /* escalera junto al muro derecho, sube hacia el frente */
    ['escalera',W-.55,8.4,180,{w:1.0,n:15,huella:.25,alto:3.0,color:'#e4ddd0',mat:1,barandal:1}],
    /* sala al frente */
    ['sofa',5.6,3.9,180,{s:1,w:2.4,color:'#c9c1b3',color2:'#d6cfc2'}],['tapete',5.6,2.4,0,{s:1,w:2.6,d:1.9,color:'#a9a091',color2:'#9b9283'}],
    ['mesaCentro',5.6,2.4,0,{s:1,w:1.0,d:.6,color:'#6b4a30'}],['planta',3.0,.5,0,{s:1,h:1.6}],['tv',2.45,2.3,-180,{s:1,w:1.3}],
    /* cocina: alacenas negras y nogal con granito negro, isla larga de nogal */
    ['refri',.1,7.1,90,{}],
    ['barra',.1,9.4,90,{len:3.4,estufa:.5,tarja:-.9,campana:1,color:NOG,mat:6,cubierta:GRAN,altos:[[.2,2.6]],colorAltos:NOG}],
    ['barra',2.55,8.9,90,{len:3.6,copete:false,color:NOG,mat:6,cubierta:'#7c4f2d'}],
    ['silla',3.3,8.1,-90,{s:1,color:'#2c2c2e'}],['silla',3.3,8.9,-90,{s:1,color:'#2c2c2e'}],['silla',3.3,9.7,-90,{s:1,color:'#2c2c2e'}],
    /* comedor junto a los corredizos */
    ['mesa',5.3,9.9,0,{s:1,w:1.8,d:1.0,color:'#b48a5e'}],['silla',4.7,9.15,0,{s:1,color:'#e8e3da'}],['silla',5.9,9.15,0,{s:1,color:'#e8e3da'}],
    ['silla',4.7,10.65,180,{s:1,color:'#e8e3da'}],['silla',5.9,10.65,180,{s:1,color:'#e8e3da'}],
    /* medio baño */
    ['wc',.08,3.3,90],['lavabo',1.2,2.48,0],
    ['plafon',5.6,2.4,0],['plafon',5.3,9.9,0],['plafon',1.6,8.9,0],['plafon',1.2,1.2,0],['plafon',1.2,3.4,0]
  ]
};
var alta={
  sky:'#e3edf6', center:[3.8,0,5.7], frame:DARK, tile:.6, gloss:.7, marble:.35, wallOut:EXT, wallMat:14, wallIn:'#f7f6f3', zoclo:'#d8d0c2',
  ground:[[-10,-0.09,-16,18,24,'#d9dcde',0]],
  floors:[[0,0,W,D,T]],
  ceilings:[[0,0,W,D]],
  walls:[
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.7,open:[
      {from:.7,to:1.4,sill:1.1,head:1.8,kind:'window',mid:false},{from:2.0,to:2.7,sill:1.1,head:1.8,kind:'window',mid:false},
      {from:4.9,to:5.3,sill:1.6,head:2.0,kind:'window',mid:false},{from:5.5,to:5.9,sill:1.6,head:2.0,kind:'window',mid:false},{from:6.1,to:6.5,sill:1.6,head:2.0,kind:'window',mid:false}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.7},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.7},
    /* fondo: puerta de vidrio al balcón y ventana */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.7,open:[
      {from:5.3,to:6.9,head:2.3,kind:'glassdoor'},
      {from:.6,to:1.6,sill:1.6,head:2.1,kind:'window',mid:false},
      {from:2.4,to:4.4,sill:.9,head:2.2,kind:'window'}]},
    /* recámaras al frente */
    {ax:'x',c:3.8,from:0,to:W,open:[
      {from:2.75,to:3.5,head:2.1,kind:'door',hinge:'to',ang:1.2,color:PUERTA,mat:6},
      {from:3.95,to:4.7,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'z',c:3.6,from:0,to:3.8},
    /* baño de recámaras y pasillo */
    {ax:'z',c:2.6,from:3.8,to:6.4,open:[{from:4.5,to:5.25,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:6.4,from:0,to:3.6},
    /* vestidor y baño principal */
    {ax:'z',c:3.6,from:6.4,to:8.5},
    {ax:'z',c:1.7,from:6.4,to:8.5,open:[{from:6.7,to:7.45,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    /* recámara principal al fondo */
    {ax:'x',c:8.5,from:0,to:W,open:[
      {from:2.0,to:3.4,head:2.2,kind:'gap'},
      {from:4.3,to:5.05,head:2.1,kind:'door',hinge:'to',ang:-1.2,color:PUERTA,mat:6}]}
  ],
  boxes:[
    [-6.8,0,-1.5,-.1,3.0,D,'#e7e5e0',{mat:11}],[W+.1,0,-1.5,W+6.8,3.0,D,'#ecebe6',{mat:11}],
    /* domos del pasillo */
    [4.3,2.66,5.0,5.5,2.7,5.9,'#f4f8fb',{mat:10}],[4.3,2.66,6.6,5.5,2.7,7.5,'#f4f8fb',{mat:10}],
    /* barandal de muro blanco junto a la escalera */
    [6.45,0,4.65,6.6,1.0,8.5,'#f3f1ec',{mat:14}],
    /* balcón */
    [5.1,-.05,D,7.1,.1,D+1.1,'#cfc8bb',{mat:3}],[5.1,.1,D+1.05,7.1,1.05,D+1.1,'#9fb3c2',{mat:0,a:.35}]
  ],
  items:[
    ['hueco',W-.55,4.65,0,{w:1.0,l:3.75,lados:[],color:'#e4ddd0'}],
    /* recámara 3 (frente izquierda) */
    ['cama',1.6,1.05,0,{s:1,w:1.4,manta:'#a7b9c6'}],['buro',.5,.3,0,{s:1}],['closet',3.5,2.45,-90,{s:1,w:1.6}],
    /* recámara 2 (frente derecha) */
    ['cama',5.7,1.05,0,{s:1,w:1.4,manta:'#d8bb93'}],['buro',4.6,.3,0,{s:1}],['buro',6.8,.3,0,{s:1}],['closet',3.7,2.6,90,{s:1,w:1.3}],
    /* baño de recámaras */
    ['regadera',.55,6.32,180,{w:1.0,d:.9}],['wc',.08,4.4,90],['tocadorF',2.5,5.65,-90,{w:.9,color:NOG,cubierta:'#e6e2dc'}],
    /* recámara principal */
    ['cama',4.05,10.2,-180,{s:1,w:1.8,manta:'#7d8a95'}],['buro',W-.3,8.85,-90,{s:1}],['buro',W-.3,11.05,-90,{s:1}],
    ['tapete',5.6,9.95,0,{s:1,w:2.4,d:2.0,color:'#d6cfc2',color2:'#c8c0b1'}],['planta',.45,11.0,0,{s:1,h:1.5}],
    /* vestidor de nogal y baño principal */
    ['vestidor',2.65,6.45,0,{w:1.8,color:NOG}],['closet',3.55,7.5,-90,{w:1.0,ropa:1}],
    ['regadera',0.2,6.52,0,{w:.9,d:1.0}],['wc',.08,7.9,90],['lavabo',1.0,8.42,180],
    ['plafon',1.6,1.8,0],['plafon',5.7,1.9,0],['plafon',1.3,5.1,0],['plafon',5.0,9.95,0],['plafon',2.65,7.5,0],['plafon',.85,7.5,0]
  ]
};
var stops=[
  {n:'Planta baja',d:'Sala al frente, cocina con isla larga, comedor junto a los corredizos, medio baño y jardín.',lvl:0,t:[3.8,.2,5.8],yaw:-.6,pitch:.9,dist:19,fov:.62,f:[],v:{dist:25}},
  {n:'Fachada',d:'Casa nueva de dos plantas en privada, con cochera de adoquín para 2 autos.',lvl:0,t:[3.8,2.6,0],yaw:-.3,pitch:.09,dist:13,fov:.75,f:[1],v:{dist:17.5}},
  V('Cocina','Cocina con alacenas negras y de nogal, cubierta de granito negro e isla larga de madera.',0,5.4,5.6,1.0,10.6,[2,3],{p:.28}),
  V('Sala','Sala al frente, con ventanal a la calle.',0,4.3,8.2,5.9,.6,[]),
  V('Comedor','Comedor frente a los ventanales corredizos que dan al jardín.',0,6.3,5.4,3.2,11.2,[4],{p:.22}),
  {n:'Jardín',d:'Jardín trasero con andador; los dos ventanales corredizos abren la planta baja hacia afuera.',lvl:0,t:[3.8,1.0,12.8],yaw:3.14,pitch:.8,dist:9,fov:.8,f:[4]},
  {n:'Planta alta',d:'Recámara principal con balcón, vestidor y baño; dos recámaras con clóset y baño completo.',lvl:1,t:[3.8,.2,5.8],yaw:-.6,pitch:.9,dist:18,fov:.62,f:[],v:{dist:24}},
  V('Pasillo','Pasillo con domos y llegada de la escalera.',1,4.6,7.9,6.9,3.0,[5],{p:.25,fov:1.3}),
  V('Recámara principal','Recámara principal al fondo, con puerta de vidrio al balcón.',1,4.0,11.1,6.6,9.2,[6],{p:.3,fov:1.35}),
  V('Vestidor','Vestidor de nogal que lleva al baño de la recámara principal.',1,2.7,10.6,2.4,6.5,[7],{p:.2}),
  V('Recámara 2','Recámara al frente con clóset.',1,7.2,3.5,4.0,.4,[]),
  V('Recámara 3','Recámara al frente con clóset.',1,.3,3.5,3.4,.4,[]),
  V('Baño completo','Baño de las recámaras, con regadera.',1,2.3,6.2,.2,4.2,[],{p:.42,fov:1.45})
];
window.TOUR={levels:[
  {n:'Planta baja',plan:baja,rooms:[['Recibidor',1.2,1.2],['Medio baño',1.2,3.4],['Sala',5.6,2.2],['Cocina',1.6,8.9],['Comedor',5.3,9.9],['Jardín',3.8,12.8],['Cochera',3.8,-3.4]]},
  {n:'Planta alta',plan:alta,rooms:[['Recámara 3',1.8,1.9],['Recámara 2',5.6,1.9],['Baño',1.3,5.1],['Vestidor',2.65,7.5],['Baño',.85,7.4],['Recámara principal',4.2,10.0]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
