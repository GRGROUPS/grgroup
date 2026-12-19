/* Oficina en renta en Torre Momentum Milenio III (38.88 m², 5.º piso, edificio con elevador y recepción).
   No hay plano: la distribución se armó con las fotos y la ficha; medidas aproximadas. Metros.
   x = ancho visto desde el pasillo, z = fondo. El pasillo del piso queda en z negativo.
   La oficina se entrega vacía: los muebles son una sugerencia. */
(function(){
// fotos: oficina vacía con loseta beige de junta gris, muros blancos, ventanal de piso a techo con persiana,
// una columna en el muro, frente de cancel de aluminio y vidrio al pasillo, clóset con puerta de madera oscura;
// pasillo con piso blanco brillante y muro de mármol rojizo con el elevador
var T='#d9c4a4', BL='#f6f5f2', ALU='#c9ccce', MARM='#a8634c', PAS='#eeece8';
var W=6.0, D=6.48;
function V(n,d,l,ex,ez,tx,tz,f,o){o=o||{};return {n:n,d:d,lvl:l,t:[ex,1.55,ez],yaw:Math.atan2(tx-ex,tz-ez),pitch:o.p||.2,dist:.01,fov:o.fov||1.25,f:f,badge:o.b};}
var piso={
  sky:'#cfe1f3', center:[3.0,0,2.6], frame:ALU, tile:.4, gloss:.75, marble:.15, wallOut:BL, wallMat:0, wallIn:BL, zoclo:'#c9b28f',
  ground:[
    [-60,-0.06,-60,60,80,'#c3c6c8',3],
    [-4.5,-0.02,-3.2,W+4.5,0,PAS,1]
  ],
  floors:[[0,0,W,D,T,1]],
  ceilings:[[0,0,W,D],[-4.5,-3.2,W+4.5,0]],
  walls:[
    /* frente de cancel de aluminio y vidrio al pasillo, con puerta */
    {ax:'x',c:0,from:0,to:W,t:.12,h:2.7,color:ALU,open:[
      {from:.15,to:2.2,sill:.0,head:2.55,kind:'glassdoor'},
      {from:2.35,to:3.35,head:2.4,kind:'door',hinge:'from',ang:1.2,color:'#dfe6e8',mat:16,marco:ALU},
      {from:3.5,to:5.85,sill:.0,head:2.55,kind:'glassdoor'}]},
    {ax:'z',c:0,from:0,to:D,t:.2,h:2.7},
    /* ventanal lateral junto al clóset */
    {ax:'z',c:W,from:0,to:D,t:.2,h:2.7,open:[{from:3.4,to:5.2,sill:.0,head:2.55,kind:'glassdoor',blind:.2,roller:true,blindColor:'#e9e6df'}]},
    /* ventanal de piso a techo al fondo */
    {ax:'x',c:D,from:0,to:W,t:.25,h:2.7,open:[
      {from:.2,to:2.4,sill:.0,head:2.55,kind:'glassdoor',blind:.25,roller:true,blindColor:'#e9e6df'},
      {from:2.75,to:4.8,sill:.0,head:2.55,kind:'glassdoor',blind:.25,roller:true,blindColor:'#e9e6df'}]},
    /* clóset en la esquina del ventanal */
    {ax:'x',c:D-1.0,from:W-1.0,to:W,t:.1,h:2.7},
    {ax:'z',c:W-1.0,from:D-1.0,to:D,t:.1,h:2.7,open:[{from:D-.9,to:D-.1,head:2.2,kind:'door',hinge:'to',ang:1.1,color:'#2a211d',mat:6,marco:'#2a211d'}]},
    /* muros del pasillo */
    {ax:'z',c:-4.5,from:-3.2,to:0,t:.2,h:2.7},{ax:'z',c:W+4.5,from:-3.2,to:0,t:.2,h:2.7},
    {ax:'x',c:-3.2,from:-4.5,to:W+4.5,t:.2,h:2.7}
  ],
  boxes:[
    /* columna entre los ventanales */
    [2.4,0,D-.45,2.75,2.7,D,BL,{mat:0}],
    /* muro de mármol del elevador en el pasillo */
    [1.4,0,-3.1,4.6,2.7,-2.95,MARM,{mat:8}],[2.45,0,-2.95,3.55,2.15,-2.93,'#b8bcbf',{mat:16}],[2.995,0,-2.93,3.005,2.15,-2.92,'#8e9295',{mat:16}],
    [2.6,2.3,-2.94,2.85,2.42,-2.92,'#1d2a1f',{mat:0}],
    /* tira de cancel de las oficinas vecinas */
    [-4.4,0,-.02,-.1,2.7,.02,'#cfe0e6',{a:.35}],[W+.1,0,-.02,W+4.4,2.7,.02,'#cfe0e6',{a:.35}]
  ],
  items:[
    /* sugerencia: dos escritorios, sala de juntas chica y espera */
    ['mesa',1.3,D-1.4,0,{s:1,w:1.4,d:.7,color:'#ece9e3'}],['silla',1.3,D-.85,180,{s:1,color:'#2b2b2d',patas:'#777'}],
    ['mesa',3.7,D-1.4,0,{s:1,w:1.4,d:.7,color:'#ece9e3'}],['silla',3.7,D-.85,180,{s:1,color:'#2b2b2d',patas:'#777'}],
    ['mesa',3.3,2.6,90,{s:1,w:1.6,d:.9,color:'#7a5a3e'}],
    ['silla',2.6,2.3,90,{s:1,color:'#3a3b3e'}],['silla',2.6,2.9,90,{s:1,color:'#3a3b3e'}],['silla',4.0,2.3,-90,{s:1,color:'#3a3b3e'}],['silla',4.0,2.9,-90,{s:1,color:'#3a3b3e'}],
    ['sofa',.55,2.2,90,{s:1,w:1.8,color:'#4c5257',color2:'#575d62'}],
    ['planta',0.43,0.95,0,{s:1,h:1.4}],['planta',5.7,0.75,0,{s:1,h:1.2}],['planta',-3.8,-2.7,0,{h:1.5}],['planta',W+3.8,-2.7,0,{h:1.5}],
    ['plafon',1.5,1.6,0],['plafon',4.5,1.6,0],['plafon',1.5,4.6,0],['plafon',4.5,4.6,0],['plafon',3.0,-1.6,0],['plafon',-2.5,-1.6,0],['plafon',W+2.5,-1.6,0]
  ]
};
var stops=[
  {n:'Oficina',d:'Oficina de 38.88 m² en el 5.º piso, con ventanal y clóset. Se entrega vacía; los muebles son una sugerencia.',lvl:0,t:[3.0,.2,2.4],yaw:-.6,pitch:.9,dist:13,fov:.62,f:[2,3],v:{dist:17}},
  {n:'Edificio',d:'Torre de oficinas con recepción, lobby y elevador.',lvl:0,t:[3.0,.2,2.4],yaw:2.6,pitch:.5,dist:15,fov:.62,f:[1,10,11,7],v:{dist:18}},
  V('Pasillo del piso','Pasillo del 5.º piso, frente al elevador.',0,5.2,-.5,2.6,-3.0,[12,9,8],{p:.12}),
  V('Entrada','Frente de cancel de vidrio con puerta al pasillo.',0,2.85,0.25,2.9,5.0,[5],{p:.15,fov:1.3}),
  V('Ventanal','Ventanal de piso a techo con persiana.',0,1.0,1.0,3.6,6.2,[2,3],{p:.12}),
  V('Clóset','Clóset con puerta de madera junto al ventanal.',0,4.6,3.6,5.1,6.0,[6,4],{p:.15})
];
window.TOUR={levels:[
  {n:'Oficina',plan:piso,rooms:[['Oficina',3.0,3.6],['Clóset',5.5,6.0],['Pasillo',3.0,-1.6],['Elevador',3.0,-2.5]]}
],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
