# Invitación Patricia & César · 30 de enero de 2027

    npm install
    npm run dev      # ver en tu computadora
    npm run build    # generar dist/

## Personalizar
Todo está en `src/config.ts`: horarios, lugares, textos, fotos, regalos y confirmación.
Portada: reemplaza `src/assets/portada.jpg`. Fotos de lugares: `public/fotos/` (menos de 300 KB).

## Publicar en GitHub Pages
1. Sube esta carpeta a un repositorio (rama `main`).
2. Settings → Pages → Source: **GitHub Actions**.
3. Si el repositorio no es `cesarprmz01/boda-cesar-patricia`, cambia las URL `og:` en `index.html`.
En una cuenta gratuita el repositorio debe ser público: fotos y datos serán visibles.

## Confirmaciones
1. Crea una Google Sheet con las hojas `Familias` (token, familia, cupos) y `Respuestas`
   (fecha, clave, familia, nombre, correo, asiste), con encabezados en la fila 1.
2. Extensiones → Apps Script, pega `apps-script/Code.gs`.
3. Implementar → Nueva implementación → Aplicación web. Ejecutar como: tú. Acceso: cualquier persona.
4. Copia la URL que termina en `/exec` en `confirmacion.servicio` (`src/config.ts`).

5. Panel de los novios: en Apps Script → Configuración del proyecto → Propiedades del script,
   crea `CLAVE` (12 caracteres o más, elegida por ti). Abre la web con `?admin`.

Sin enlace personal cualquiera puede confirmar hasta 6 personas. Con
`?f=TOKEN` (aleatorio, registrado en `Familias`) el límite son los cupos de esa familia.
No subas la lista de invitados ni las respuestas al repositorio.
