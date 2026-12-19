/* Departamento en Kaoba Juriquilla (un nivel, 3 recámaras, 2 baños). No hay plano: la distribución se armó con las fotos
   y la ficha; medidas aproximadas. Metros. x = ancho, z = fondo; el balcón queda en z negativo y la entrada al fondo. */
(function(){
// fotos: piso laminado de madera oscura, sala-comedor con canceles corredizos al balcón con barandal de vidrio,
// cocina en U con alacenas de madera, cubierta blanca y barra; recámaras con clóset de madera, vestidor y baño con cancel de vidrio
var LAM='#6f4329', TIL='#dcd8d1', EXT='#ecebe7', DARK='#2a2a2c', MAD='#7b5232', CUB='#eeece8', PUERTA='#7b5232';
var W=10, D=12;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.24,dist:.01,fov:o.fov||1.2,f:f,badge:o.b};}
var plan={
  sky:'#dfe8f1', center:[5,0,5.5], frame:DARK, tile:.6, gloss:.9, marble:.3, wallOut:EXT, wallMat:14, wallIn:'#f2efea', zoclo:'#5f3a25',
  ground:[[-12,-0.09,-14,22,26,'#c4c7c9',0]],
  floors:[
    [0,0,W,4.6,LAM,13],[1.9,4.6,W,5.0,LAM,13],[1.9,5.0,5.6,6.6,LAM,13],[0,6.6,5.6,9.2,LAM,13],[0,9.2,W,D,LAM,13],
    [5.6,5.0,W,7.4,TIL,1],[5.6,7.4,7.8,9.2,TIL,1],[0,4.6,1.9,6.6,TIL,1],[7.8,7.4,W,9.2,TIL,1]
  ],
  ceilings:[[0,0,W,D]],
  walls:[
    /* fachada al balcón: canceles corredizos */
    {ax:'x',c:0,from:0,to:W,t:.2,h:2.6,open:[
      {from:.6,to:3.2,head:2.3,kind:'glassdoor'},
      {from:4.2,to:9.4,head:2.3,kind:'glassdoor'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.6,open:[{from:8.6,to:10.6,sill:.9,head:2.2,kind:'window'}]},
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.6,open:[
      {from:7.6,to:8.4,sill:1.3,head:2.1,kind:'window',mid:false},
      {from:10.0,to:11.4,sill:.9,head:2.2,kind:'window'}]},
    /* fondo: puerta de entrada desde el pasillo del edificio */
    {ax:'x',c:D,from:0,to:W,t:.2,h:2.6,open:[{from:4.2,to:5.2,head:2.2,kind:'door',hinge:'from',ang:0,color:PUERTA,mat:6,marco:DARK}]},
    /* recámara principal, vestidor y baño */
    {ax:'z',c:3.8,from:0,to:6.6,open:[{from:3.6,to:4.4,head:2.2,kind:'door',hinge:'to',ang:-1.3,color:PUERTA,mat:6}]},
    {ax:'x',c:4.6,from:0,to:3.8,open:[{from:2.1,to:3.5,head:2.2,kind:'gap'}]},
    {ax:'z',c:1.9,from:4.6,to:6.6,open:[{from:5.0,to:5.75,head:2.1,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    /* recámara 2 */
    {ax:'x',c:6.6,from:0,to:3.8},
    {ax:'z',c:3.8,from:6.6,to:D,open:[{from:7.0,to:7.8,head:2.2,kind:'door',hinge:'from',ang:1.2,color:PUERTA,mat:6}]},
    /* cocina, baño 2, patio de servicio y recámara 3 */
    {ax:'z',c:5.6,from:7.4,to:D,open:[
      {from:7.7,to:8.45,head:2.1,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6},
      {from:9.6,to:10.4,head:2.2,kind:'door',hinge:'from',ang:-1.2,color:PUERTA,mat:6}]},
    {ax:'x',c:7.4,from:5.6,to:W,open:[{from:8.0,to:8.8,head:2.2,kind:'door',hinge:'to',ang:1.2,color:'#f1f0ec',mat:0}]},
    {ax:'z',c:7.8,from:7.4,to:9.2},
    {ax:'x',c:9.2,from:5.6,to:W},
    /* barandal de vidrio del balcón */
    {ax:'z',c:0,from:-1.5,to:0,h:1.05,t:.1,color:'#9fb6c4'},{ax:'z',c:W,from:-1.5,to:0,h:1.05,t:.1,color:'#9fb6c4'}
  ],
  boxes:[
    [0,0,-1.55,W,1.05,-1.5,'#a9c2cf',{mat:0,a:.35}],[0,1.0,-1.57,W,1.05,-1.48,DARK,{mat:16}],
    [0,-.25,-1.55,W,-.01,0,'#cfcbc4',{mat:1}],
    /* torres vecinas a lo lejos */
    [-9,0,-26,-2,22,-19,'#d5d4cf',{mat:0}],[3,0,-30,12,26,-23,'#dcdad4',{mat:0}],[15,0,-25,22,18,-18,'#d2d0ca',{mat:0}],
    /* alacena alta con horno junto a la cocina */
    [W-.7,0,5.05,W-.1,2.3,6.0,MAD,{mat:6}]
  ],
  items:[
    /* sala y comedor */
    ['sofa',6.6,3.4,180,{s:1,w:2.4,color:'#9c9890',color2:'#aba79f'}],['tapete',6.6,2.0,0,{s:1,w:2.6,d:1.8,color:'#cfc7b8',color2:'#bdb4a4'}],
    ['mesaCentro',6.6,2.0,0,{s:1,w:1.0,d:.6,color:'#2e2b28'}],['tv',3.95,2,90,{s:1,w:1.3}],['planta',9.54,0.85,0,{s:1,h:1.6}],
    ['mesa',5,4.82,0,{s:1,w:1.6,d:.9,color:'#c9b79c'}],['silla',4.5,3.6,0,{s:1,color:'#3a3a3c'}],['silla',5.3,3.6,0,{s:1,color:'#3a3a3c'}],
    ['silla',4.5,4.8,180,{s:1,color:'#3a3a3c'}],['silla',5.3,4.8,180,{s:1,color:'#3a3a3c'}],
    /* balcón */
    ['planta',.4,-1.1,0,{s:1,h:1.0}],['silla',8.6,-.8,0,{s:1,color:'#d8d3c8'}],
    /* cocina en U con barra */
    ['barra',6.75,7.3,180,{len:2.1,estufa:.45,tarja:-.5,campana:1,color:MAD,mat:6,cubierta:CUB,altos:[[-1.05,.1]],colorAltos:MAD}],
    ['barra',W-.1,6.55,-90,{len:1.1,copete:true,color:MAD,mat:6,cubierta:CUB}],
    ['barra',7.0,5.35,0,{len:2.4,copete:false,color:'#c9b8a0',mat:0,cubierta:CUB}],
    ['silla',6.4,4.75,0,{s:1,color:'#3a3a3c'}],['silla',7.2,4.75,0,{s:1,color:'#3a3a3c'}],
    /* patio de servicio */
    ['lavadora',9.5,9.1,-180],['lavadero',8.4,9.1,-180],['boiler',W-.3,7.75,0],
    /* recámara principal */
    ['cama',1.05,2.2,90,{s:1,w:1.6,manta:'#b8c4cc'}],['buro',.3,1.0,90,{s:1}],['buro',.3,3.4,90,{s:1}],
    /* vestidor y baño */
    ['closet',3.7,5.6,-90,{w:1.8,ropa:1,color:MAD}],['closet',2.5,6.49,-180,{w:1.0,ropa:1,color:MAD}],
    ['regadera',0.3,4.68,0,{w:1.0,d:.9}],['wc',.08,5.9,90],['tocadorF',1.0,6.52,180,{w:.9,color:MAD,cubierta:CUB}],
    /* recámara 2 */
    ['cama',1.05,9.6,90,{s:1,w:1.4,manta:'#d6c2a5'}],['buro',.3,8.4,90,{s:1}],['closet',1.9,11.9,180,{s:1,w:1.8,ropa:1,color:MAD}],
    /* baño 2 */
    ['regadera',7.25,7.48,0,{w:1.0,d:.9}],['wc',5.68,8.9,90],['tocadorF',6.4,9.12,180,{w:.8,color:MAD,cubierta:CUB}],
    /* recámara 3 */
    ['cama',W-1.05,10.6,-90,{s:1,w:1.4,manta:'#a9b9a5'}],['buro',W-.3,9.5,-90,{s:1}],['closet',6.6,11.9,180,{s:1,w:1.6,ropa:1,color:MAD}],
    /* recibidor */
    ['planta',4.24,11.2,0,{s:1,h:1.3}],
    ['plafon',6.6,2.0,0],['plafon',4.9,4.2,0],['plafon',8.0,6.3,0],['plafon',1.9,2.3,0],['plafon',2.8,5.6,0],['plafon',1.0,5.6,0],
    ['plafon',1.9,9.3,0],['plafon',4.7,8.5,0],['plafon',6.7,8.3,0],['plafon',7.8,10.6,0],['plafon',8.9,8.3,0]
  ]
};
var stops=[
  {n:'Departamento',d:'Sala-comedor con balcón, cocina con barra, tres recámaras, dos baños y patio de servicio. El conjunto tiene alberca, gimnasio y coworking.',lvl:0,t:[5,.2,5.6],yaw:-.6,pitch:.95,dist:21,fov:.62,f:[3],v:{dist:27}},
  V('Sala','Sala-comedor con piso laminado y canceles corredizos al balcón.',0,9.5,4.5,4.0,.4,[10,18,4]),
  V('Balcón','Balcón con barandal de vidrio y vista abierta.',0,5.2,1.4,9.6,-1.4,[9],{p:.15}),
  V('Cocina','Cocina en U con alacenas de madera, cubierta blanca y barra hacia el comedor.',0,5.0,1.8,9.2,7.0,[15,19,6],{p:.28}),
  V('Recámara principal','Recámara principal con cancel corredizo, vestidor y baño completo.',0,3.5,4.3,.5,.3,[5,8,14]),
  V('Vestidor','Vestidor de madera camino al baño principal.',0,3.0,3.6,2.7,6.5,[7,11,16,22,23],{p:.2}),
  V('Recámara 2','Recámara con clóset de madera y ventana.',0,3.5,6.9,.4,11.6,[12,2]),
  V('Recámara 3','Recámara con clóset de madera.',0,5.9,9.5,9.6,11.6,[1,13,21])
];
window.TOUR={levels:[
  {n:'Departamento',plan:plan,rooms:[['Sala',6.6,2.0],['Comedor',4.9,4.2],['Cocina',8.0,6.3],['Balcón',5,-.8],['Recámara principal',1.9,2.3],['Vestidor',2.8,5.6],['Baño',1.0,5.6],['Recámara 2',1.9,9.3],['Baño',6.7,8.3],['Recámara 3',7.8,10.6],['Patio de servicio',8.9,8.3]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
