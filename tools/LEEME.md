# Cómo agregar o cambiar una casa

La forma de agregar casas no cambió con el rediseño.

1. Sube las fotos a `fotos/GR-0xx/` (1.jpg, 2.jpg, ...).
2. En `index.html`, dentro de `var DATA = [...]`, agrega la casa (copia una existente y cambia los datos).
   Campos que se muestran en la tarjeta: `op` (Venta o Renta), `precio`, `zona`, `rec`, `banos`, `constr`, `creditos`, `fotos`, `portada`.
   Si falta un dato (por ejemplo `rec` o `constr` en una oficina), esa parte simplemente no se muestra.
3. Desde la raíz del repositorio ejecuta `python3 tools/build.py`. Genera la página `casa/GR-0xx/`, la vista previa para compartir y el `sitemap.xml`.
4. Si la casa tiene recorrido 3D, agrega `recorrido/GR-0xx/plan.js` antes del paso 3.

Las zonas de las listas de búsqueda salen de `ZONAS` en `index.html`. Para que una zona nueva aparezca en el filtro, agrégala a esa lista (se muestra solo si tiene casas).

# Acceso "Ya soy cliente"

- El menú muestra "Ya soy cliente" solo cuando `CLIENTES_API` (en `index.html`) tiene la URL `/exec` del Apps Script de clientes. Vacía, la pestaña no aparece (la vista se puede previsualizar en `grgroups.mx/#cliente`).
- El backend es `tools/clientes-apps-script.gs` (proyecto de Apps Script aparte del de registros). Lee la pestaña "Clientes" de la hoja "Registros GR GROUP", que se queda privada. Cada cliente solo recibe su propia fila; las columnas "Usuario", "Código de acceso", "Activo" y "Notas internas" nunca se mandan.
- Alta de un cliente: una fila nueva en "Clientes" con su correo o teléfono, un código de 8 caracteres o más (el script lo cambia por un hash al instante), Activo = Sí y los datos de su compra. Para quitarle el acceso: Activo = No.
- Cualquier columna nueva que agregues a "Clientes" aparece sola en la página del cliente.
