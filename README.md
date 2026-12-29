# Neumáticos Yemi · web (demo para enseñar)

Web de una página para **Neumáticos Yemi**, taller y tienda de neumáticos en Carrer de Mozart, 102, 08224 Terrassa.
Hecha como propuesta: el taller no tiene web propia (su botón de «sitio web» en Google lleva a un directorio, talleresmecanicos.net).

- En línea: https://beltranalvarezz.github.io/neumaticos-yemi/ (abre la versión sobria, `v4/`)
- Versión a todo color de los coches, guardada: https://beltranalvarezz.github.io/neumaticos-yemi/v3/
- Versión de la rueda 3D, guardada: https://beltranalvarezz.github.io/neumaticos-yemi/v2/
- Primera versión, guardada y oculta para Google: https://beltranalvarezz.github.io/neumaticos-yemi/v1.html
- Las tablas de abajo sobre `index.html`, `assets/` y `legal/` son de la primera versión, que ahora es `v1.html`. La actual (`v4/`), la de colores (`v3/`) y la de la rueda (`v2/`) están explicadas al final.
- Estilo: el mismo de la web de Viñas (caja oscura con título enorme, fotos inclinadas, tarjetas blancas, números grandes). Sin 3D.
- Sin dependencias: HTML, CSS y JS a mano. Se abre tal cual en GitHub Pages.

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| WhatsApp, teléfono, horario, email, Google Analytics | `assets/js/main.js`, bloque `CONFIG` al principio |
| Textos, servicios, opiniones, preguntas | `index.html` (cada bloque lleva un comentario `EDITAR`) |
| Colores y tipografía | `assets/css/web.css`, bloque `:root` |
| Datos legales del titular | `legal/*.html` (los huecos están en amarillo: `[RAZÓN SOCIAL]`, `[NIF/CIF]`, `[EMAIL]`) |

## De dónde sale cada dato (comprobado el 15 y 16 de diciembre de 2026)

| Dato | Fuente |
|---|---|
| Nota 4,9 con 239 opiniones; 223 de 5 estrellas | Ficha de Google Maps |
| Dirección, teléfono 937 80 77 11, horario | Ficha de Google Maps |
| Entrada accesible para silla de ruedas | Ficha de Google Maps |
| «Precio» mencionado en 40 opiniones (y económicos 4, confianza 3, honestidad 3, rapidez 2) | Temas de las opiniones en Google Maps |
| Las 3 opiniones de la sección de opiniones, la del equipo y la de Pablo | Opiniones públicas de Google (texto copiado; solo se corrigieron erratas de tecleo) |
| Servicios: venta y montaje de todas las medidas, equilibrado, alineado, pinchazos | Ficha de Subetucoche.es y opiniones de Google |
| Mecánica | Opiniones de Google («rapidez tanto en neumáticos como mecánica») |
| Pablo | Nombre que repiten varias opiniones de Google |

## Pendiente de confirmar con el taller

- [ ] **WhatsApp:** ahora mismo el formulario envía al número de Beltrán (temporal, para la demo). Cambiar `CONFIG.whatsapp` por el del taller.
- [ ] Horario real (Google dice viernes solo mañana; un resumen de Instagram habla de viernes tarde y sábados en la tienda de Sant Cosme).
- [ ] **Segunda tienda:** en Google Maps hay otra ficha «Neumáticos Yemi» en Carrer de Sant Cosme, 40 (08222), sin teléfono ni web, y en la misma dirección «Neumáticos Francis», cerrada temporalmente. Preguntar si es suya y, si lo es, añadirla a la web.
- [ ] Servicios que no están confirmados: frenos, revisión pre-ITV, diagnosis, marcas que trabaja (se citan en resúmenes automáticos, no en fuentes del taller). No están en la web.
- [ ] Cargo de Pablo y si quiere salir con foto (ahora hay una «P» con la etiqueta «Foto pendiente»).
- [ ] Fotos: todas son de Unsplash (licencia libre) y están marcadas como provisionales. Sustituir por fotos del taller.
- [ ] Datos legales: razón social, NIF, email.
- [ ] Si contrata: dominio propio (y cambiar las URL de `canonical`, `og:url`, `sitemap.xml`, `robots.txt` y `404.html`), Search Console y reclamar/limpiar la ficha duplicada de Google.

## Checklist (20 puntos)

Aviso legal, privacidad, cookies y términos · banner de cookies con Rechazar igual de visible que Aceptar · mapa y analítica solo con permiso · título y descripción · Open Graph con imagen · JSON-LD (TireShop) · sitemap y robots · 404 con el mismo diseño · favicon · formulario con campo trampa y tiempo mínimo · validación y mensajes claros · un solo botón principal («Pide presupuesto») · botón flotante y barra de móvil · estado abierto/cerrado en hora de Madrid · accesible (saltar al contenido, foco visible, textos alternativos) · movimiento reducido respetado · probado en ordenador (1440 px) y móvil (375 px) sin desbordes.

## Versión de la rueda: `v2/` (27 de diciembre de 2026, guardada)

Versión pensada para sorprender: una rueda en 3D, dibujada con código, acompaña toda la página. No usa fotos. En local: `http://localhost:5182/v2/`.

| Qué | Dónde |
|---|---|
| WhatsApp, teléfono, horario, Google Analytics | `v2/assets/js/web.js`, bloque `CONFIG` |
| Textos | `v2/index.html` (comentarios `EDITAR`) y, para averías y desgaste, `v2/assets/js/web.js` |
| Colores | `v2/assets/css/yemi.css`, bloque `:root` |
| La rueda 3D | `v2/fuente/rueda.js`. Después de editarla: `sh v2/fuente/genera.sh <carpeta con node_modules de three y esbuild>` |

- Sin 3D disponible se ve una imagen fija (`v2/assets/imagenes/rueda.webp`) y todo lo demás funciona.
- El aviso de cookies solo sale al entrar si se rellena `ga4`. El mapa pide permiso aparte.
- Desgaste: mínimo legal de 1,6 mm (Reglamento General de Vehículos) y recomendación del RACE de no bajar de 3 mm (race.es).
- Tipografías Unbounded y Figtree (licencia OFL). three.js 0.160 (licencia MIT).
- Los datos pendientes de confirmar con el taller son los mismos de arriba.
- Con dominio propio: cambiar `canonical`, `og:url`, `sitemap.xml`, `robots.txt` y las rutas de `404.html`.

## Versión a todo color: `v3/` (27 de diciembre de 2026, guardada)

El cliente elige coche (turismo, SUV o furgoneta) delante de la fachada del taller, le pone ruedas de su medida, ve el desgaste y las averías, y pide precio por WhatsApp. En local: `http://localhost:5182/v3/`.

| Qué | Dónde |
|---|---|
| WhatsApp, teléfono, horario, Google Analytics | `v3/assets/js/web.js`, bloque `CONFIG` |
| Textos | `v3/index.html` y, para averías y desgaste, `v3/assets/js/web.js` |
| Colores | `v3/assets/css/yemi.css`, bloque `:root` |
| La escena 3D | `v3/fuente/taller.js` (cámara, averías, montaje), `horno.js` (luz ya calculada de la fachada), `coche.js` (coches) y `rueda.js` (ruedas). Después de editarlos: `sh v3/fuente/genera.sh <carpeta con node_modules de three y esbuild>`. Al publicar, subir el número `?v=` en `v3/index.html` y en `v3/assets/js/web.js`. Si en un móvil no sale el 3D, abrir el enlace con `?prueba` al final: un cuadro dice en qué paso se queda. Probar también sin tarjeta gráfica: ahí es donde iba a tirones |
| Fotos sin 3D | `v3/assets/imagenes/sin3d/<coche>-<color>-<vista>.webp`: 144 fotos de la propia escena para los móviles donde el 3D no arranca (3 coches × 6 colores × 8 vistas). Si cambia la escena, hay que rehacerlas. La etiqueta «Fotos · …» de la esquina dice en qué paso se quedó el 3D |
| Probar en iPhone | Con `?movil` en el enlace sale en la esquina la versión y si se ve el 3D o las fotos (subir ese número en `web.js` al publicar). Para probar en un Safari de iPhone simulado: copiar `v3/` a la rama `prueba-iphone` y subirla; GitHub la abre, la toca, y deja las pantallas en la rama `resultado-<número>` |
| Nitidez | Es la misma parado y bajando (`tope()` en `taller.js`), para que el coche y las ruedas no se emborronen. Si se toca algo y el 3D no se mueve, `web.js` lo quita y pone las fotos |
| Fluidez | Antes de empezar se dibuja todo una vez (`calientaTodo()`), y los otros coches se cargan solo con la página quieta. En equipos sin tarjeta gráfica, `pelicula.js` guarda fotos del recorrido y al bajar cambia de foto en vez de dibujar el 3D |
| Giro | Los topes están en `TOPE` (`taller.js`): la cámara no puede pasar por detrás de la fachada |
| Los tres coches | `v3/assets/coches/*.glb`. Se preparan con Blender (`v3/fuente/coches/prepara.py`) y se comprimen con `comprime.mjs` |

- **Créditos obligatorios:** los coches son modelos de Sketchfab con licencia CC BY 4.0, modificados. Los autores (Comrade1280, 1d_inc y memoov) están citados en `v3/legal/aviso-legal.html`. No quitar esa línea.
- Sin 3D disponible se ve una imagen fija y todo lo demás funciona.
- `index.html` de la raíz solo redirige a `v3/`. La página de error es `404.html`, en la raíz.

## Web actual: `v4/` (29 de diciembre de 2026)

Mismo recorrido y mismas interacciones que `v3/`, con otra imagen: el taller al anochecer, grafito y gris piedra, letra fina y trato de usted. Es una copia independiente: los cambios de `v3/` no llegan solos a `v4/`, ni al revés.

| Qué | Dónde |
|---|---|
| Colores de la página | `v4/assets/css/yemi.css`, bloque `:root`. El rojo (`--senal`) solo marca desgaste, avería y hora actual |
| Luz de la escena | `v4/fuente/horno.js`: `FRIO` es la calle y `CALIDO` el interior del taller. Apliques, charco de luz y rótulo, en `v4/fuente/taller.js` |
| Compilar | `sh v4/fuente/genera.sh <carpeta con node_modules de three y esbuild>`, y subir `?v=` en `v4/index.html` y `v4/assets/js/web.js` |
| El gancho | Portada con pregunta y, al bajar, la prueba de la moneda de 1 euro (`moneda` en `v4/fuente/taller.js`, a la misma escala que el dibujo). El borde dorado mide unos 3 mm y el RACE recomienda no bajar de 3 mm (race.es/multa-ruedas-gastadas). Fesvial avisa de que no sirve para medir el límite legal de 1,6 mm (autofacil.es), por eso la web dice que es orientativa. Si el cliente mueve la barra, el dato va en el WhatsApp |
| Velocidad de la escena al bajar | `MUEVE` en `v4/fuente/taller.js` (más alto, más despacio) y, en ordenador, el hueco entre pasos (`.paso:not(:last-child)` en `yemi.css`) |
| Luces al entrar | `alumbra()` en `v4/fuente/taller.js`. La primera imagen es el taller a oscuras (`taller-noche*.webp`); si no hay 3D, se cambia por la encendida |
| Fotos sin 3D | Mismos nombres que en `v3/`, hechas con esta escena. Colores: plata, blanco, grafito, negro, burdeos y azul noche |

- WhatsApp, horario y datos por confirmar: los mismos que en `v3/`. Si se cambian, cambiarlos en las dos.
- El `canonical` de `v2/` y `v3/` apunta a `v4/`, para que Google no vea dos webs iguales.
