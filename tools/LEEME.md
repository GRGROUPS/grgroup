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
- Portal: al entrar, el cliente ve sus trámites en curso arriba (estatus, pasos, próxima fecha, mensaje y datos) y abajo sus operaciones terminadas. Una fila por operación con el mismo usuario; el código basta en una fila activa. Columna "Operación": Compra o Renta (vacía = Compra).
- Terminada: en compra, estatus con "Entregada", "Terminada", "Concluida" o "Cerrada"; en renta, "Terminada", "Concluida" o "Cerrada". "Cancelada" la marca como cancelada. Lo demás cuenta como en proceso.
- Pasos de compra: Apartado, Firma de contrato, Integrando expediente, Crédito, Firma de escrituras, Entrega. Pasos de renta: Apartado, Firma de contrato, Entrega de llaves, En renta. Se ubican por palabra clave del estatus.
- Comprador adicional: si una compra es de dos o más personas, pon el titular en "Nombre del cliente" y los demás en "Comprador adicional" (separados por coma o "y"). El portal saluda a todos y muestra "Compradores". No hace falta cambiar el script.
- Próxima fecha: la fecha más cercana de hoy en adelante entre las columnas con fecha (requiere la versión del script con varias operaciones).
