# Portofino

Leer [CLAUDE.md](CLAUDE.md) para las convenciones del repositorio y [docs/DATOS-CLIENTE.md](docs/DATOS-CLIENTE.md) antes de modificar información comercial.

## Estándar responsive

- Conservar la paleta, la tipografía, la composición editorial y las animaciones aprobadas. Ajustar la distribución al espacio y al método de interacción. Mantener completos los datos comerciales, las superficies, las cotas y las descripciones.
- Trabajar con Grid, Flexbox, unidades relativas y contenedores acotados. Elegir los breakpoints por el contenido y comprobar los anchos intermedios. Resolver el elemento que produce un desbordamiento. Evitar recortar todo el documento.
- Probar teléfonos desde 320 px, tablets desde 600 px, iPad en ambas orientaciones, portátiles de poca altura y pantallas de 1920 a 3840 px. Incluir una ventana estrecha o dividida y una rotación en mitad de la interacción.
- Mantener botones accesibles al primer toque, con áreas táctiles de 44 × 44 px cuando sea posible. Comprobar foco visible, navegación por teclado, orden semántico, zoom y contraste con WCAG 2.2 AA como referencia. Usar las capacidades reales del puntero para habilitar efectos de hover. Respetar áreas seguras, barras móviles y teclado virtual.
- Mantener el scroll de la página alrededor del masterplan y el mapa. Verificar que etiquetas, rutas, controles y enlaces sigan accesibles en vertical y horizontal. Las cuatro unidades Logistic se mantienen informativas.
- Cargar el video de portada con la resolución que necesita el viewport, un póster del mismo recurso y reproducción sin sonido, inline y en bucle. Mantener la imagen de respaldo con movimiento reducido y diferir los recursos de las secciones que aún no se ven. Pausar video y trabajo continuo cuando quedan fuera de vista u ocultos.
- Conservar la coreografía de Beneficios y su estado al rotar. Revisar el recorrido del hilo junto a los textos y la aparición editorial. Priorizar opacidad y transformaciones para los efectos que lo permitan.
- Validar el formulario con campos vacíos, claves de teclado apropiadas y datos representativos. Comprobar el mensaje de WhatsApp interceptando el enlace durante los ensayos automatizados.

## Verificación antes de cerrar un cambio

1. Ejecutar `npm run lint`, `npm run typecheck` y `npm run build`. Abrir la página completa en navegador antes de aprobar el cambio.
2. Instalar los motores con `npx playwright install chromium firefox webkit` y ejecutar `npm run qa:responsive`. Incluir escritorio, tablet y teléfono en cada cambio, con tamaños intermedios, orientación vertical y horizontal, toque, teclado y al menos una conexión limitada para auditorías completas.
3. Generar capturas de la sección modificada y sus vecinas con `npm run qa:visual`. En auditorías completas, capturar y revisar todas las secciones y los estados del mapa. Abrir cada captura o su hoja de referencia y comprobar desbordamientos, cortes, superposiciones, foco, contraste, espacio negativo, proporciones de imágenes y encuadre del video. Conservar las capturas aprobadas como referencia de regresión. Cada ejecución guarda la evidencia en un directorio fechado dentro de `artifacts/validacion-final/`.
4. Accionar los controles y recorrer las animaciones con movimiento habilitado y reducido. Comprobar navegación, toque, foco, formulario, rotación y consola. Para grabar el recorrido, usar `PORTOFINO_VISUAL_RECORD=1`. Etiquetar cada evidencia con motor, resolución y orientación.
5. Corregir la causa de cada problema. Repetir las pruebas en el dispositivo afectado y en escritorio, tablet y teléfono. Mantener el ciclo de captura, revisión y prueba hasta cumplir los criterios de aceptación o documentar el fallo pendiente y su impacto.
6. En auditorías completas, incluir iPhone, Android, iPad mini, Air y Pro, tablets Android, MacBook, Windows, 2K y 4K. Probar Safari, Chrome, Edge, Firefox y Samsung Internet en dispositivos reales cuando estén disponibles. Distinguir los dispositivos físicos de los perfiles emulados y los motores automatizados.
7. Medir con condiciones reproducibles y registrar LCP, CLS y actividad del hilo principal en laboratorio. Evaluar los objetivos de campo con tráfico real en el percentil 75 (LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1).
8. Entregar un informe de lo comprobado, las correcciones y pendientes, con capturas, grabaciones y métricas. Usar `PORTOFINO_QA_ENGINES`, `PORTOFINO_QA_CASES` o `PORTOFINO_VISUAL_CASES` para aislar fallos. El ensayo parcial complementa la comprobación de regresión.

Dejar pendiente cualquier sección con desbordamientos, texto cortado, superposiciones que impidan leer o actuar, animaciones entrecortadas, controles inaccesibles, medios deformados o mal encuadrados, espacios desproporcionados, pérdida de información, gestos defectuosos, errores de consola o navegación rota. Registrar los casos que no puedan comprobarse en el equipo disponible.
