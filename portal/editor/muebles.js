/* GR GROUP · catálogo del editor de recorridos 3D.
   Cada tipo existe en recorrido/visor.js (LIB / KITLIB). n = nombre, c = categoría, o = opciones al agregarlo,
   m = 1 si su espalda va contra el muro, f = campos que se pueden cambiar:
   [clave, nombre, 'm' metros | 'n' entero | 'c' color | 'b' sí/no | 'o' lista, valor normal, mínimo o lista, máximo] */
(function () {
  window.GRM = {
    cats: ['Sala y comedor', 'Recámara', 'Cocina y lavado', 'Baño', 'Plantas y exterior', 'Escaleras'],
    tipos: {
      sofa: { n: 'Sofá', c: 0, m: 1, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Con cojines'], [1, 'Curvo'], [2, 'Recto'], [3, 'Azul'], [4, 'En L'], [5, 'Sillón de tela'], [6, 'Sillón de piel']]], ['w', 'Ancho', 'm', 2, 1.2, 3.6], ['color', 'Tela', 'c', '#7f8c99']] },
      mesaCentro: { n: 'Mesa de centro', c: 0, s: 1, o: { v: 0 }, f: [['w', 'Ancho', 'm', .95, .4, 1.8], ['d', 'Fondo', 'm', .55, .3, 1.4], ['v', 'Modelo', 'o', 0, [[0, 'Moderna'], [1, 'Con repisa'], [2, 'Madera y metal'], [3, 'Ligera']]], ['color', 'Madera', 'c', '#8a6142']] },
      tapete: { n: 'Tapete', c: 0, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Rombos'], [1, 'Desgastado'], [2, 'Floral']]], ['w', 'Ancho', 'm', 2, .5, 5], ['d', 'Fondo', 'm', 1.4, .4, 5]] },
      tv: { n: 'Tele con mueble', c: 0, m: 1, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Blanco'], [1, 'Madera y metal'], [2, 'Oscuro']]], ['w', 'Ancho', 'm', 1.6, .9, 3], ['color', 'Mueble', 'c', '#f4f4f1']] },
      mesa: { n: 'Mesa de comedor', c: 0, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Clara'], [1, 'Rústica'], [2, 'Cálida'], [3, 'Redonda']]], ['w', 'Ancho', 'm', .9, .6, 3.2], ['d', 'Fondo', 'm', .9, .5, 1.8], ['color', 'Madera', 'c', '#9b6f48']] },
      silla: { n: 'Silla', c: 0, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Alta'], [1, 'Abierta'], [2, 'Envolvente'], [3, 'Banco alto']]], ['color', 'Tela', 'c', '#e4ded2']] },
      plafon: { n: 'Lámpara de techo', c: 0, f: [['y', 'Altura', 'm', 2.5, 1.8, 6]], luz: 1 },
      cama: { n: 'Cama', c: 1, m: 1, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Azul'], [1, 'Madera y tela'], [2, 'Madera oscura'], [3, 'Gris'], [4, 'Beige']]], ['w', 'Ancho', 'm', 1.4, .8, 2.2], ['l', 'Largo', 'm', 1.9, 1.5, 2.3], ['color', 'Edredón', 'c', '#e7e1d4'], ['manta', 'Manta', 'c', '#b9703f'], ['cojin', 'Cojín', 'c', '#b9703f']] },
      buro: { n: 'Buró', c: 1, m: 1, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Madera'], [1, 'Blanco'], [2, 'Madera y metal'], [3, 'Cómoda']]], ['lampara', 'Lámpara', 'b', true]], luz: 1 },
      closet: { n: 'Clóset abierto', c: 1, m: 1, s: 1, f: [['w', 'Ancho', 'm', 1.5, .8, 3], ['ropa', 'Con ropa', 'b', true]] },
      closetM: { n: 'Clóset de madera', c: 1, m: 1, f: [['w', 'Ancho', 'm', 2.2, 1.1, 4], ['color', 'Madera', 'c', '#5a2a22']] },
      vestidor: { n: 'Vestidor', c: 1, m: 1, f: [['w', 'Ancho', 'm', 2.2, 1, 4], ['alto', 'Alto', 'm', 2.3, 1.8, 3], ['color', 'Madera', 'c', '#d9c6a5']] },
      barra: { n: 'Cocina integral', c: 2, m: 1, o: { len: 2.4, tarja: -.6, estufa: .55, altos: [[-1.2, .2]] }, f: [['len', 'Largo', 'm', 2.4, .6, 6], ['color', 'Gabinetes', 'c', '#f4f4f1'], ['cubierta', 'Cubierta', 'c', '#c9c7c2'], ['mat', 'Acabado', 'o', 0, [[0, 'Liso'], [6, 'Madera'], [17, 'Azulejo'], [3, 'Concreto']]], ['copete', 'Copete en el muro', 'b', true]], cocina: 1 },
      refri: { n: 'Refrigerador', c: 2, m: 1, s: 1, f: [] },
      lavadora: { n: 'Lavadora', c: 2, m: 1, s: 1, f: [] },
      lavadero: { n: 'Lavadero', c: 2, m: 1, f: [] },
      boiler: { n: 'Boiler', c: 2, m: 1, f: [] },
      wc: { n: 'Taza', c: 3, m: 1, f: [] },
      lavabo: { n: 'Lavabo', c: 3, m: 1, f: [] },
      tocadorF: { n: 'Mueble con lavabo', c: 3, m: 1, f: [['w', 'Ancho', 'm', 1, .5, 3], ['n', 'Ovalines', 'n', 1, 1, 3], ['color', 'Madera', 'c', '#d9c6a5'], ['cubierta', 'Cubierta', 'c', '#d8d1c1']] },
      tocador: { n: 'Tocador doble', c: 3, m: 1, f: [['w', 'Ancho', 'm', 1.6, 1.2, 3], ['color', 'Madera', 'c', '#4a1f1c']] },
      regadera: { n: 'Regadera', c: 3, m: 1, f: [['w', 'Ancho', 'm', .9, .6, 2.4], ['d', 'Fondo', 'm', 1.2, .6, 2.4]] },
      planta: { n: 'Planta', c: 4, s: 1, o: { h: 1.3, tipo: 'ficus' }, f: [['tipo', 'Tipo', 'o', 'ficus', [['ficus', 'Ficus'], ['palma', 'Palma'], ['sans', 'Lengua de suegra']]], ['h', 'Alto', 'm', 1.2, .5, 2.2], ['maceta', 'Maceta', 'c', '#d9d3c8']] },
      arbol: { n: 'Árbol', c: 4, f: [['h', 'Alto', 'm', 3.2, 1.6, 8], ['r', 'Copa', 'm', 1.3, .5, 3.5], ['seed', 'Forma', 'n', 3, 1, 20], ['copa', 'Hojas', 'c', '#2f4a28'], ['tronco', 'Tronco', 'c', '#7d7367']] },
      camioneta: { n: 'Coche', c: 4, o: { modelo: 'suv', color: '#b9bdc2' }, f: [['modelo', 'Modelo', 'o', 'sedan', [['sedan', 'Sedán (Sentra)'], ['suv', 'Camioneta (Mazda CX-5)'], ['hatch', 'Grande (Sienna)'], ['pickup', 'Pickup (Raptor)']]], ['color', 'Color', 'c', '#3a3f45']] },
      pergola: { n: 'Pérgola', c: 4, m: 1, f: [['w', 'Ancho', 'm', 3, 1, 9], ['d', 'Fondo', 'm', 3.5, .8, 9], ['alto', 'Alto', 'm', 2.4, 2, 5], ['slats', 'Separación de duelas', 'm', 0, 0, .8], ['color', 'Techo', 'c', '#b5563c'], ['poste', 'Postes', 'c', '#5a4636']] },
      tinaco: { n: 'Tinaco', c: 4, f: [['y0', 'Altura de la azotea', 'm', 2.7, 0, 9], ['r', 'Radio', 'm', .45, .25, .9], ['h', 'Alto', 'm', .75, .4, 2], ['color', 'Color', 'c', '#202020']] },
      escalera: { n: 'Escalera', c: 5, f: [['w', 'Ancho', 'm', .9, .5, 3], ['n', 'Escalones', 'n', 14, 2, 24], ['alto', 'Altura que sube', 'm', 2.7, .3, 6], ['huella', 'Huella', 'm', .26, .15, .45], ['y0', 'Desde la altura', 'm', 0, 0, 6], ['barandal', 'Barandal', 'o', 0, [[0, 'Sin barandal'], [1, 'Lado derecho'], [-1, 'Lado izquierdo']]], ['abierta', 'Abierta por debajo', 'b', false], ['mat', 'Escalón', 'o', 6, [[6, 'Madera'], [3, 'Concreto'], [1, 'Loseta'], [18, 'Mármol'], [16, 'Acero']]], ['color', 'Color', 'c', '#d9c8ae']] },
      hueco: { n: 'Bajada de escalera', c: 5, f: [['w', 'Ancho', 'm', .9, .5, 3], ['l', 'Largo', 'm', 2.6, .8, 5], ['color', 'Escalones', 'c', '#d9c8ae']] },
      deco: { n: 'Lámpara o cuadro', c: 0, m: 1, s: 1, o: { v: 0 }, f: [['v', 'Modelo', 'o', 0, [[0, 'Lámpara de pie'], [1, 'Cuadro']]], ['w', 'Ancho del cuadro', 'm', .8, .4, 1.6], ['y', 'Altura del cuadro', 'm', 1.55, .8, 2.4]] },
      luz: { n: 'Punto de luz', c: -1, o: { luz: 1, y: 2.1 }, f: [['y', 'Altura', 'm', 2.1, .1, 6]], luz: 1 }
    },
    mats: { 0: 'Liso', 1: 'Loseta', 2: 'Pasto', 3: 'Concreto', 4: 'Muro pintado', 6: 'Madera', 7: 'Tela', 8: 'Granito', 9: 'Color plano', 12: 'Piedra', 13: 'Duela', 14: 'Estuco', 15: 'Adoquín', 16: 'Acero', 17: 'Azulejo', 18: 'Mármol', 19: 'Cantera' }
  };
})();
