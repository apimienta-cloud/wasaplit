# Wasaplit

Web para dividir gastos en grupo, con la identidad de Wasabi. HTML, CSS y JavaScript, sin build ni dependencias.

- Grupos con varias personas y gastos en pesos uruguayos (UYU) o dólares (USD). Cada moneda lleva su propio saldo.
- División en partes iguales, por montos, por porcentaje o por partes.
- Saldos por persona, deudas simplificadas y registro de pagos (la web no mueve dinero).
- Resumen por categoría, búsqueda, resumen para copiar en WhatsApp y descarga en CSV.

## Usarla

**https://apimienta-cloud.github.io/wasaplit/** · se actualiza sola con cada cambio en `main`.

## Cómo se guardan los datos

Los grupos se guardan en una planilla de Google a través de `apps-script/Code.gs`, y una copia queda en cada navegador. Si no hay conexión, los cambios se mandan después. Si dos personas editan lo mismo, gana la edición más nueva.

El link que genera "Compartir" abre ese grupo con los datos al día.

### Pasarla a otra planilla o a otra cuenta

El script corre con la cuenta que lo publicó: si esa cuenta se da de baja, la web deja de sincronizar. Para mudarla:

1. En la cuenta nueva, creá una planilla y abrí **Extensiones → Apps Script**.
2. Pegá `apps-script/Code.gs`, guardá, ejecutá `setup` una vez y aceptá el permiso (solo accede a esa planilla).
3. Copiá la hoja `Datos` de la planilla vieja, si querés conservar los grupos.
4. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Acceso: *Cualquier usuario*.
5. Pegá la URL que termina en `/exec` en `config.js`.

Con `API` vacía en `config.js`, la web funciona sin planilla: cada navegador guarda lo suyo y el link lleva una copia del grupo.

No hay usuarios ni contraseñas: el inicio muestra todos los grupos de la planilla, y cualquiera que entre a la web puede verlos y editarlos. El grupo de ejemplo queda solo en el navegador de quien lo abre.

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
