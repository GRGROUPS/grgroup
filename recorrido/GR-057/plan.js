/* Casa en Villas de Santiago (una planta, 70 m² de construcción en terreno de 98.5 m²). Plano deducido de las fotos; medidas aproximadas.
   Metros. x = ancho visto desde la calle, z = fondo. */
(function(){
// fotos: muros de estuco blanco, muro de tabique rojo en la cochera, piso de loseta clara grande,
// puertas de madera color miel, cocina de madera con cubierta negra, patio de servicio con pérgola negra
var T='#e7e1d6', WOOD='#c27a3e', EST='#eeebe4', BLOCK='#a9aaa5';
var boxes=[], i;
for(i=0;i<=39;i++) boxes.push([i*.151-.015,0,-.02,i*.151+.015,2.1,.01,'#232323']);   // portón y reja del frente
boxes.push([0,2.06,-.03,6,2.1,.02,'#232323'],[0,.1,-.03,6,.14,.02,'#232323']);
boxes.push([5.85,0,0,6,2.6,3,'#b05a3c',{mat:32}],[0,2.6,2.9,6,3.15,3.08,'#b05a3c',{mat:32}]);   // muro y pretil de tabique de la cochera
var plan={
  sky:'#e9eef1', center:[3,0,8.2], tile:.45, gloss:.35, indoor:[[0,3,6,14.7]], wallOut:EST, wallMat:14, wallIn:'#f4f2ed', zoclo:'#e2dbcf',
  ground:[
    [-10,-0.09,-12,16,28,'#9aa07a',2],
    [-10,-0.06,-12,16,-1.6,'#7b7d80',0],
    [-10,-0.03,-1.6,16,0,'#cfccc5',3],
    [0,-0.02,0,6,3,'#b3aea4',3],
    [0,-0.02,14.7,6,16.4,'#bdb8ae',3]
  ],
  floors:[[0,3,3.6,11.4,T],[3.6,3,6,6.4,T],[3.6,6.4,6,8.4,'#e9e5dd'],[3.6,8.4,6,11.4,T],[0,11.4,2.8,14.7,T],[2.8,11.4,6,14.7,T]],
  ceilings:[[0,3,3.6,11.4],[3.6,3,6,6.4],[3.6,6.4,6,8.4],[3.6,8.4,6,11.4],[0,11.4,2.8,14.7],[2.8,11.4,6,14.7]],
  walls:[
    {ax:'x',c:3,from:0,to:6,t:.15,h:2.6,open:[
      {from:.7,to:1.6,head:2.1,kind:'door',hinge:'from',ang:0,color:'#f2f0ea',mat:6,marco:'#d8d4cc'},
      {from:2.1,to:3.2,sill:1.0,head:2.1,kind:'window'},
      {from:4.2,to:5.4,sill:1.0,head:2.1,kind:'window'}]},
    {ax:'z',c:0,from:3,to:14.7,t:.15,h:2.6},
    {ax:'z',c:6,from:3,to:14.7,t:.15,h:2.6},
    {ax:'x',c:14.7,from:0,to:6,t:.15,h:2.6,open:[
      {from:.5,to:1.5,sill:1.1,head:2.1,kind:'window'},
      {from:1.95,to:2.65,head:2.1,kind:'door',hinge:'to',ang:0,color:WOOD,mat:6,marco:'#9a5c2e'},
      {from:3.9,to:5.1,sill:1.0,head:2.1,kind:'window'}]},
    {ax:'z',c:3.6,from:3,to:11.4,open:[
      {from:5.5,to:6.3,head:2.1,kind:'door',hinge:'to',ang:75,color:WOOD,mat:6,marco:'#9a5c2e'},
      {from:7.55,to:8.25,head:2.1,kind:'door',hinge:'to',ang:75,color:WOOD,mat:6,marco:'#9a5c2e'},
      {from:10.5,to:11.25,head:2.1,kind:'door',hinge:'to',ang:75,color:WOOD,mat:6,marco:'#9a5c2e'}]},
    {ax:'x',c:6.4,from:3.6,to:6},
    {ax:'x',c:8.4,from:3.6,to:6},
    {ax:'x',c:11.4,from:0,to:6,open:[
      {from:.6,to:1.5,head:2.1,kind:'gap'},
      {from:2.9,to:3.55,head:2.1,kind:'door',hinge:'from',ang:75,color:WOOD,mat:6,marco:'#9a5c2e'}]},
    {ax:'z',c:2.8,from:11.4,to:14.7},
    {ax:'x',c:16.4,from:0,to:6,h:2.6,color:BLOCK,mat:3},{ax:'z',c:0,from:14.7,to:16.4,h:2.6,color:BLOCK,mat:3},{ax:'z',c:6,from:14.7,to:16.4,h:2.6,color:BLOCK,mat:3}
  ],
  boxes:boxes,
  items:[
    ['camioneta',3,-2.85,270,{color:'#5c6f82'}],
    ['arbol',1.2,-.85,0,{maceta:'#ecebe6',h:3.1,r:1.4,tronco:'#9a948c',seed:3}],
    /* sala y comedor */
    ['sofa',.56,5.0,90,{s:1,w:1.8,color:'#cfc6b4',color2:'#ddd5c4'}],['tapete',1.7,5.0,0,{s:1,w:1.3,d:1.0,color:'#b98a5a',color2:'#caa076'}],['tv',3.52,4.9,-90,{s:1}],
    ['planta',.4,3.4,0,{s:1,h:1.1}],
    ['mesa',1.7,9.3,0,{s:1,w:.9,d:1.5,color:'#7a4626'}],['silla',1.05,8.95,90,{s:1,color:'#7a4626'}],['silla',1.05,9.65,90,{s:1,color:'#7a4626'}],['silla',2.35,8.95,-90,{s:1,color:'#7a4626'}],['silla',2.35,9.65,-90,{s:1,color:'#7a4626'}],
    ['lavabo',3.52,6.9,-90],
    /* baño */
    ['regadera',6,6.4,-90,{w:.9,d:1.2}],['wc',5.97,7.85,-90],
    /* cocina */
    ['barra',.08,13.05,90,{len:2.4,estufa:.45,tarja:-.55,cubierta:'#1f1f22',color:'#c27a3e',mat:17,copete:false}],
    ['barra',1.2,14.62,180,{len:1.2,cubierta:'#1f1f22',color:'#c27a3e',mat:17,copete:false}],
    ['refri',2.45,12.0,-90,{s:1}],
    /* recámaras */
    ['cama',4.95,4.45,-90,{s:1,w:1.4,manta:'#e9e6df'}],['buro',5.7,3.35,-90,{s:1}],['closet',4.95,6.33,180,{s:1,w:1.5}],
    ['cama',4.95,9.7,-90,{s:1,w:1.2,manta:'#6f7f95'}],['buro',5.7,8.75,-90,{s:1}],
    ['cama',4.95,13.1,-90,{s:1,w:1.4,manta:'#f1efe9'}],['buro',5.7,14.3,-90,{s:1}],['mesa',3.25,13.9,90,{s:1,w:.6,d:1.0,color:'#b8946a'}],
    /* patio de servicio */
    ['lavadero',5.3,16.32,180],['lavadora',4.4,16.32,180,{s:1}],
    ['pergola',3,16.4,180,{w:6,d:1.7,alto:2.6,color:'#2b2b2b',poste:'#2b2b2b',slats:.22}],
    ['plafon',1.8,5.0,0],['plafon',1.8,9.3,0],['plafon',4.8,4.7,0],['plafon',4.8,7.4,0],['plafon',4.8,9.9,0],['plafon',1.4,13.05,0],['plafon',4.4,13.05,0]
  ]
};
var stops=[
  {n:'Vista general',d:'Casa de una planta con 3 recámaras, 1 baño, cochera al frente y patio de servicio.',t:[3,.2,8.2],yaw:-.6,pitch:.9,dist:28,fov:.62,f:[],v:{dist:36}},
  {n:'Fachada',d:'Frente con portón de reja y cochera.',t:[3,1.3,0],yaw:-.5,pitch:.1,dist:12,fov:.72,f:[1],v:{dist:15}},
  {n:'Cochera y entrada',d:'Cochera techada al frente con la puerta de entrada.',t:[5.4,1.55,.5],yaw:-.75,pitch:.12,dist:.01,fov:1.2,f:[1]},
  {n:'Sala y comedor',d:'Sala al entrar y comedor al fondo, con paso a la cocina.',t:[3.3,1.55,3.4],yaw:-.28,pitch:.2,dist:.01,fov:1.2,f:[2]},
  {n:'Cocina',d:'Cocina integral con cubierta negra y ventana al patio.',t:[1.1,1.55,11.0],yaw:-.25,pitch:.28,dist:.01,fov:1.25,f:[3]},
  {n:'Lavabo',d:'Lavabo afuera del baño, con luz natural.',t:[2.4,1.6,6.9],yaw:1.57,pitch:.25,dist:.01,fov:1.2,f:[4]},
  {n:'Baño',d:'Baño completo con regadera.',t:[3.75,1.6,7.9],yaw:1.95,pitch:.3,dist:.01,fov:1.4,f:[5]},
  {n:'Recámara 1',d:'Recámara del frente con ventana a la calle.',t:[3.8,1.55,6.2],yaw:2.4,pitch:.25,dist:.01,fov:1.2,f:[]},
  {n:'Recámara 2',d:'Segunda recámara.',t:[3.8,1.55,11.1],yaw:2.4,pitch:.25,dist:.01,fov:1.2,f:[]},
  {n:'Recámara 3',d:'Recámara del fondo con ventana al patio.',t:[3.2,1.55,11.65],yaw:.75,pitch:.25,dist:.01,fov:1.2,f:[7]},
  {n:'Patio de servicio',d:'Patio de servicio con pérgola y lavadero.',t:[2.3,1.55,14.95],yaw:1.4,pitch:.2,dist:.01,fov:1.2,f:[6]}
];
var rooms=[['Cochera',3,1.5],['Sala',1.8,5],['Comedor',1.8,9.3],['Baño',4.8,7.4],['Recámara 1',4.8,4.7],['Recámara 2',4.8,9.9],['Cocina',1.4,13.05],['Recámara 3',4.4,13.05],['Patio',3,15.55]];
window.TOUR={levels:[{n:'Casa',plan:plan,rooms:rooms}],stops:stops};
window.TOUR.levels.forEach(function(l){l.plan.hq=true});   // muebles modelados en Blender (recorrido/muebles)
})();
