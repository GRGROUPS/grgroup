# Cómo agregar o cambiar una casa

La forma de agregar casas no cambió con el rediseño.

1. Sube las fotos a `fotos/GR-0xx/` (1.jpg, 2.jpg, ...).
2. En `index.html`, dentro de `var DATA = [...]`, agrega la casa (copia una existente y cambia los datos).
   Campos que se muestran en la tarjeta: `op` (Venta o Renta), `precio`, `zona`, `rec`, `banos`, `constr`, `creditos`, `fotos`, `portada`.
   Si falta un dato (por ejemplo `rec` o `constr` en una oficina), esa parte simplemente no se muestra.
3. Desde la raíz del repositorio ejecuta `python3 tools/build.py`. Genera la página `casa/GR-0xx/`, la vista previa para compartir y el `sitemap.xml`.
4. Si la casa tiene recorrido 3D, agrega `recorrido/GR-0xx/plan.js` antes del paso 3.

Las zonas de las listas de búsqueda salen de `ZONAS` en `index.html`. Para que una zona nueva aparezca en el filtro, agrégala a esa lista (se muestra solo si tiene casas).
