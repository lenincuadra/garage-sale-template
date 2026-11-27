# Venta de Garage · plantilla (garage-sale-template)

Página de catálogo para vender tus cosas: fotos, precios, estado y consulta directa por WhatsApp. Los productos se cargan desde un Google Sheet, así que para cambiar algo no hace falta volver a publicar la página.

## Qué trae

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página. Todo lo que tienes que cambiar está en el bloque `CONFIG`, al principio del `<script>`. |
| `logo.svg` | Ícono de respaldo. La página arma su propio ícono con las iniciales de `CONFIG`. |
| `links.html` | Generador de links personales (`?s=...`) para mostrarle a alguien solo ciertos productos. |
| `plantilla-sheet.csv` | Columnas del Sheet con filas de ejemplo. |
| `apps-script/Codigo.gs` | Opcional. Organiza las fotos de Drive en una carpeta por producto y llena las columnas FOTO y VIDEO solo. |

## Funciones

- Orden por mayor precio, menor precio o mejor estado.
- Selección de varios productos y consulta por WhatsApp con la lista y el total.
- Botón para compartir un producto o una selección: quien recibe el link ve solo esos productos (`?p=`).
- Links personales: en la columna PARA escribes un nombre, y esa persona ve solo sus productos con su link (`?s=`).
- Productos vendidos o reservados se marcan solos.
- Página final de agradecimiento cuando todo está vendido.
- Redirección a otra URL si algún día mudas la página.

## 1. Preparar el Sheet

1. Crea un Google Sheet e importa `plantilla-sheet.csv` (Archivo > Importar).
2. Columnas:
   - **OBJETO**: nombre del producto.
   - **PRECIO**: solo números. Vacío muestra "Consultar".
   - **ESTADO**: Nuevo, Como nuevo, Muy bueno, Bueno o Con detalle. Se usa para ordenar.
   - **DISPONIBILIDAD**: Disponible, Reservado o Vendido.
   - **DETALLE**: descripción. Acepta saltos de línea.
   - **PARA**: opcional. Nombres separados por coma para los links personales.
   - **PORTADA**: opcional. Número de la foto que va primero (1, 2, 3...) o su link.
   - **FOTO**: links de Drive de las fotos, separados por espacio o coma. Las fotos deben estar compartidas como "Cualquier persona con el link".
   - **VIDEO**: opcional. Link de Drive o YouTube.
   - **CARPETA**: la llena el Apps Script si lo usas.
3. Publica la pestaña: Archivo > Compartir > Publicar en la web > elige la pestaña > formato CSV > Publicar. Copia ese link.

## 2. Configurar la página

Abre `index.html` con cualquier editor de texto y cambia el bloque `CONFIG`:

- `sheetCSV`: el link CSV del paso anterior.
- `whatsapp`: tu número con código de país, sin + ni espacios.
- `moneda` e `idioma`: por ejemplo `'ARS'` y `'es-AR'`, o `'CLP'` y `'es-CL'`.
- `sal`: una palabra tuya para los links personales. Pon la misma en `links.html`.
- Textos: `marca`, `iniciales`, `titulo`, `bajada`, `pago`, `pie`, los mensajes de WhatsApp y los de la página final.

Para probar, abre `index.html` en el navegador. Si no carga productos, revisa que el Sheet esté publicado como CSV.

## 3. Publicar

### Opción A: Netlify Drop (la más simple)

1. Entra a https://app.netlify.com/drop e inicia sesión.
2. Arrastra la carpeta con `index.html` y `logo.svg`.
3. Listo. En Site configuration puedes cambiar el nombre del sitio.
4. Para actualizar: en el sitio, pestaña Deploys, arrastra de nuevo la carpeta.

> En el plan gratis de Netlify cada publicación consume créditos. Como los productos vienen del Sheet, solo necesitas volver a publicar cuando cambias el `index.html`.

### Opción B: Cloudflare Pages (opcional)

Sin límite de visitas ni de tráfico en el plan gratis.

1. Entra a https://dash.cloudflare.com e inicia sesión.
2. Workers & Pages > Create > pestaña Pages > Upload assets (o "Drag and drop your files").
3. Ponle un nombre al proyecto (será `nombre.pages.dev`) y arrastra la carpeta.
4. Deploy site.
5. Para actualizar: entra al proyecto > Create deployment > arrastra de nuevo la carpeta.

También puedes conectar un repositorio de GitHub (Create > Pages > Connect to Git) y cada cambio que subas se publica solo. No necesita comando de build: deja "Build command" vacío y "Build output directory" en `/`.

## 4. Links personales

1. En la columna PARA del producto escribe el nombre de la persona (ej: `ana`).
2. Abre `links.html`, escribe el mismo nombre y copia el link.
3. Esa persona verá solo los productos marcados con su nombre.

Puedes subir `links.html` junto al `index.html` (queda en `tusitio/links.html`) o abrirlo desde tu computadora; en ese caso escribe la URL de tu página en la línea `SITE`.

## 5. Filas especiales en el Sheet

- **Página final**: agrega una fila con OBJETO `VENTA TERMINADA`. También aparece sola cuando todos los productos están vendidos.
- **Mudar la página**: agrega una fila con OBJETO `REDIRIGIR A` y la nueva URL en DETALLE. Todos los visitantes pasan a la nueva dirección, con sus links personales intactos. Borra la fila para desactivarlo.

## 6. Fotos con Apps Script (opcional)

Sirve para tener una carpeta por producto en Drive y no copiar links a mano.

1. En Drive crea una carpeta principal y copia su ID (lo que va después de `/folders/` en el link).
2. En el Sheet: Extensiones > Apps Script. Pega `apps-script/Codigo.gs` y cambia `PRINCIPAL_ID`.
3. Si la pestaña no se llama `VENTAS`, cambia `HOJA`.
4. Guarda y recarga el Sheet. Aparece el menú **Venta de Garage**:
   - **Organizar carpetas (una sola vez)**: crea `Productos/<OBJETO>/` y su subcarpeta `Archivado`.
   - **Sincronizar fotos**: llena FOTO y VIDEO con lo que esté fuera de `Archivado`.
   - **Activar sincronización automática**: lo hace cada 10 minutos.
5. Cómo elegir fotos: lo que está en la carpeta del producto se ve en la página; lo que está en `Archivado`, no. El archivo cuyo nombre empieza con `portada` va primero; el resto se ordena por nombre.
6. Comparte la carpeta principal como "Cualquier persona con el link" (lector) para que las fotos se vean.

## Licencia

MIT: puedes usarla, cambiarla y compartirla libremente, manteniendo el aviso de autoría del archivo `LICENSE`.
