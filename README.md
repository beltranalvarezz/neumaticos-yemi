# Neumáticos Yemi · web (demo para enseñar)

Web de una página para **Neumáticos Yemi**, taller y tienda de neumáticos en Carrer de Mozart, 102, 08224 Terrassa.
Hecha como propuesta: el taller no tiene web propia (su botón de «sitio web» en Google lleva a un directorio, talleresmecanicos.net).

- En línea: https://beltranalvarezz.github.io/neumaticos-yemi/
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
