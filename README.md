# Wasaplit

Web para dividir gastos en grupo, con la identidad de Wasabi. HTML, CSS y JavaScript, sin build ni dependencias.

- Grupos con varias personas y gastos en pesos uruguayos, dólares, pesos argentinos, reales o euros. Cada moneda lleva su propio saldo.
- División en partes iguales, por montos, por porcentaje o por partes.
- Saldos por persona, deudas simplificadas y registro de pagos (la web no mueve dinero).
- Resumen por categoría, búsqueda, resumen para copiar en WhatsApp y descarga en CSV.

## Usarla

Abrí `index.html` en el navegador, o publicá la carpeta en GitHub Pages (Settings → Pages → `main` / root) o Netlify.

## Cómo se guardan los datos

**Sin configurar nada:** cada navegador guarda sus grupos. "Compartir" genera un link con una copia del grupo adentro; al abrirlo, los cambios se unen con los que ya había. Quien tenga el link ve esos gastos.

**Con Google Sheets, para que todos vean lo mismo:**

1. Creá una planilla en Google Drive y abrí **Extensiones → Apps Script**.
2. Pegá el contenido de `apps-script/Code.gs` y guardá.
3. Ejecutá la función `setup` una vez y aceptá los permisos.
4. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Acceso: *Cualquier persona*.
5. Pegá la URL que termina en `/exec` en `config.js`.

No hay usuarios ni contraseñas: el link del grupo es la llave. Quien lo tenga puede ver y editar ese grupo.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `js/core.js` | Cuentas: división, saldos, deudas y unión de copias |
| `js/store.js` | Guardado, links y sincronización |
| `js/app.js` | Pantallas y formularios |
| `css/app.css` | Estilos |
| `apps-script/Code.gs` | Backend opcional en Google Sheets |

## Tests

`npm test` (Node 22, sin instalar nada).
