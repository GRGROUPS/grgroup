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
- Foto del asesor: el script de clientes busca el nombre (o correo) de la columna "Asesor" en la pestaña "Equipo" y le manda al cliente solo el nombre y la foto de perfil de ese asesor (pestaña "Fotos", la llena el portal del equipo). La acción pública `asesor` da solo la foto de `ASESOR_CATALOGO` para el recuadro "Tu asesor" del catálogo; la página la guarda una hora en el navegador. Sin foto, se ven las iniciales.
- Alta de un cliente: una fila nueva en "Clientes" con su correo o teléfono, un código de 8 caracteres o más (el script lo cambia por un hash al instante), Activo = Sí y los datos de su compra. Para quitarle el acceso: Activo = No.
- Cualquier columna nueva que agregues a "Clientes" aparece sola en la página del cliente.
- Portal: al entrar, el cliente ve sus trámites en curso arriba (estatus, pasos, próxima fecha, mensaje y datos) y abajo sus operaciones terminadas. Una fila por operación con el mismo usuario; el código basta en una fila activa. Columna "Operación": Compra o Renta (vacía = Compra).
- Terminada: en compra, estatus con "Entregada", "Terminada", "Concluida" o "Cerrada"; en renta, "Terminada", "Concluida" o "Cerrada". "Cancelada" la marca como cancelada. Lo demás cuenta como en proceso.
- Pasos de compra: Apartado, Firma de contrato, Integrando expediente, Crédito, Firma de escrituras, Entrega. Pasos de renta: Apartado, Firma de contrato, Entrega de llaves, En renta. Se ubican por palabra clave del estatus.
- Comprador adicional: si una compra es de dos o más personas, pon el titular en "Nombre del cliente" y los demás en "Comprador adicional" (separados por coma o "y"). El portal saluda a todos y muestra "Compradores". No hace falta cambiar el script.
- Próxima fecha: la fecha más cercana de hoy en adelante entre las columnas con fecha (requiere la versión del script con varias operaciones).

# Portal del equipo (grgroups.mx/portal)

- Página: `portal/index.html` (no se indexa: `robots.txt` y `noindex`). Funciona solo cuando `PORTAL_API` tiene la URL `/exec` del Apps Script del portal. Vacía, muestra "El portal se está activando".
- Backend: `tools/portal-apps-script.gs`, un proyecto de Apps Script aparte (Ejecutar como: Yo; Quién tiene acceso: Cualquier usuario). La seguridad la pone el script: solo entran correos `@grgroups.mx` o de Gmail que estén en la pestaña "Equipo" con Activo = Sí. Se entra con un código de 6 dígitos que llega al correo (o con el botón de Google si `GOOGLE_CLIENT_ID` está lleno en el script y en la página).
- La primera vez: pega el script, ejecuta `configurar` y autoriza. Crea las pestañas Equipo, Seguimiento, Comisiones y Vistas en "Registros GR GROUP".
- En Gmail los puntos y lo que va después de "+" no cuentan (juan.perez@gmail.com = juanperez@gmail.com).
- Equipo: Correo, Nombre, Rol (Dirección, Empleado o Asesor), Activo, Teléfono, % comisión del asesor. Dirección puede dar de alta, editar y quitar el acceso desde la pestaña Equipo del portal (nadie puede quitarse a sí mismo el acceso ni el rol de Dirección). Activo = No aplica al instante.
- Roles: Dirección ve todo (también el % de comisión de cada casa y las comisiones de todos). Empleado ve agenda, prospectos e inventario, sin comisiones. Asesor ve sus prospectos y los que no tienen asesor, y solo sus comisiones.
- Perfiles: la pestaña Equipo del portal la ven todos, con foto, puesto, teléfono, correo, fecha de ingreso y "Sobre mí". Cada quien edita su perfil desde "Mi perfil" (teléfono, sobre mí y foto); Dirección edita el de cualquiera, también puesto y fecha de ingreso. Al dar de alta a alguien se le crea su perfil. Las fotos se achican en el navegador (JPEG de unos 20 KB) y se guardan en la pestaña Fotos de la hoja, no en el sitio. Las columnas Puesto, Fecha de ingreso y Sobre mí se agregan solas a Equipo.
- Búsquedas: clientes a los que no les queda ninguna casa. Cada uno es un ticket con folio (B-0001…) en la pestaña "Búsquedas" de la hoja (se crea sola): qué busca (compra o renta, zonas, presupuesto, recámaras, crédito), quién lo atiende y su estado (Abierto, Buscando, Opciones enviadas, Encontró casa, Cerrado sin casa). El portal cruza cada ticket abierto con el inventario disponible (misma operación, precio hasta 5 % arriba, recámaras, zona y el crédito que acepta cada casa según la columna Crédito del Excel; las que no dicen claro si aceptan su crédito salen aparte como "falta confirmarlo") y avisa cuántas casas ya le quedan. Se abre desde la pestaña Búsquedas o desde un prospecto; el prospecto queda marcado con su folio. Un asesor ve y edita solo las suyas y las que nadie atiende. Cada ticket tiene botón Eliminar (con confirmación); un asesor solo borra los suyos. El folio nunca se repite aunque se borre un ticket.
- Prospectos compartidos: un prospecto puede llevarlo un asesor y compartirse con otro (columna "Asesor compartido" en Seguimiento, se crea sola). Los dos lo ven y lo trabajan; quien lo lleva elige con quién compartirlo y el compartido puede dejar de verlo. Si el principal lo suelta, el compartido queda como principal.
- Comisiones: un cierre puede ser de hasta 4 asesores ("Agregar otro asesor"). Lo que les toca a los asesores se reparte entre ellos, mitad y mitad por omisión y editable; en la hoja, "Asesor (correo)" lleva los correos separados por coma y la columna "Reparto entre asesores" (se crea sola) la parte de cada uno. Cada asesor ve solo su parte.
- Comisiones: Dirección registra cierres y puede eliminarlos desde el portal (botón Eliminar en cada fila, con confirmación; solo borra si la fila sigue igual a como se vio). Si el mismo cierre llega dos veces en menos de 2 minutos (doble clic), se guarda una sola vez.
- Prospectos: salen de "Hoja 1" (formulario del sitio) más los que el equipo agrega. Lo que cambia el equipo (asesor, etapa, cita, notas) se guarda en "Seguimiento"; "Hoja 1" no se toca.
- Inventario: se lee de `inventario-gr-group.xlsx` en Drive (pestaña con "Inventario" y fila de encabezado con "Código"). Se guarda en caché, pero cada minuto se revisa la fecha de modificación del Excel: una casa nueva (por ejemplo, dada de alta con la skill) aparece en el portal en un minuto. `portal/catalogo.json` lo genera `tools/build.py` para los enlaces a ficha y recorrido 3D; una casa que aún no está en el catálogo web sale en el portal sin esos enlaces.
- Casas más vistas: `invita.js` manda una visita por casa y por sesión a `VISTAS_API` (la misma URL `/exec`). Se suman por día en "Vistas".
- Citas de proceso (Expediente, Firma de contrato, Cierre, Escrituración, Entrega, Otro): se guardan en la pestaña "Citas" (el script la crea sola la primera vez) y salen en la Agenda junto con las visitas. Un asesor ve y edita las suyas y las que no tienen asesor.
- Clientes: Dirección y Empleado ven la pestaña "Clientes" del portal, registran clientes nuevos y cambian lo que el cliente ve en "Ya soy cliente". Usa la misma pestaña "Clientes" de la hoja y el mismo formato de código (`h1$sal$hash`) que `tools/clientes-apps-script.gs`, así que ese script no cambia. El código de 10 caracteres se muestra una sola vez; si el usuario ya tiene otra operación, la fila nueva va sin código y entra con el de siempre.
