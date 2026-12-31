# La libreta de consultas de Portofino

Cada vez que alguien llena el formulario de la página, sus datos se apuntan en
una hoja de cálculo de Google. Así, **aunque esa persona cierre WhatsApp sin
enviar el mensaje, la consulta no se pierde.**

No cuesta nada, no hay servidor y no hace falta crear cuentas nuevas: la hoja
vive en el correo del parque, `parquesindustrialesportofino@gmail.com`.

---

## Parte 1 — Crear la libreta (una sola vez, ~5 minutos)

Hay que hacerlo desde el correo del parque, para que la hoja quede a su nombre.

1. Entra a <https://sheets.google.com> con el correo del parque y crea una hoja
   nueva. Ponle de nombre **Consultas Portofino**.
2. En el menú de arriba: **Extensiones → Apps Script**. Se abre una pestaña
   nueva con un editor de código.
3. Borra todo lo que haya en ese editor y pega el contenido completo del
   archivo `scripts/apps-script-consultas.gs` de este proyecto.
4. Pulsa el icono del disquete (Guardar).
5. Arriba a la derecha, botón azul **Implementar → Nueva implementación**.
6. Donde dice «Seleccionar tipo» (el engranaje), elige **Aplicación web**.
7. Rellena así:
   - **Descripción:** Consultas del sitio
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** **Cualquier usuario** ← importante, si no, la
     página no puede escribir en la hoja.
8. Pulsa **Implementar**. Google pedirá permisos: acepta. Si aparece un aviso
   de «Google no ha verificado esta aplicación», entra en **Configuración
   avanzada → Ir a Consultas Portofino (no seguro)**. Es seguro: el código es
   el que acabas de pegar tú.
9. Te da una **URL de la aplicación web**, que empieza por
   `https://script.google.com/macros/s/...` y termina en `/exec`. **Cópiala.**

## Parte 2 — Conectarla al sitio

Pega esa URL en `src/data/site-content.js`, en el bloque `leadsInbox`:

```js
export const leadsInbox = {
  endpoint: 'https://script.google.com/macros/s/AQUI_VA_TU_URL/exec',
};
```

Hasta que esa dirección esté puesta, el formulario sigue funcionando y abriendo
WhatsApp con normalidad, pero **no apunta nada**. Nunca se le dice a la persona
que su consulta quedó registrada si no es cierto.

## Parte 3 — La respuesta automática de WhatsApp (gratis)

Esto **no se programa en la página**: se configura en el teléfono del parque.

1. Descarga la app **WhatsApp Business** (es gratuita y reemplaza al WhatsApp
   normal en ese teléfono; conserva el mismo número y las conversaciones).
2. Dentro de la app: **Ajustes → Herramientas para la empresa → Mensaje de
   bienvenida**.
3. Actívalo y escribe el mensaje. Propuesta:

   > Gracias por escribir a Parque Industrial Portofino. Hemos recibido su
   > consulta y un asesor le atenderá en breve, de lunes a viernes de 8:00 a
   > 17:00 horas. Mientras tanto, puede conocer nuestras bodegas en
   > portofino.gt

4. En **Destinatarios**, deja «Todos» para que lo reciba cualquiera que escriba
   por primera vez.

**Por qué es gratis:** WhatsApp solo cobra cuando la empresa escribe primero a
alguien que no la ha contactado. Aquí el cliente escribe primero y la empresa
solo responde, y eso nunca se cobra.

---

## Qué se guarda en la hoja

| Fecha | Nombre | Teléfono | Correo | Mensaje | Página de origen |
| ----- | ------ | -------- | ------ | ------- | ---------------- |

El teléfono **no** aparece en el mensaje de WhatsApp (ahí ya se ve el número de
quien escribe), pero sí se guarda en la hoja, para poder devolver la llamada a
quien nunca llegó a enviar el mensaje.

## Aviso de datos

Bajo el botón del formulario se lee: _«Tus datos se utilizan únicamente para
atender esta consulta.»_ Si algún día se usan para otra cosa (boletines,
publicidad), hay que cambiar ese texto en `src/data/site-content.js`.
