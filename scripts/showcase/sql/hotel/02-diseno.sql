-- Sitio de muestra «Hotel Mirador del Turia» (fase 16, D34) · 2/4: diseño del sitio.
-- Marca (colores c1/c2 y logo) y `site_config` con todas las secciones Pro (constructor, D32).
-- Uso e idempotencia: como 01-empresa.sql (este script reemplaza el diseño completo).
-- Las imágenes de `site_config` deben ser `{empresa}/site/{uuid}-{hash}.webp` (parse.ts).

begin;

update public.companies set
  primary_color = '#c8a165',
  secondary_color = '#0f3b4c',
  logo_path = '50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000000-7bd734817e7a.webp',
  favicon_path = '50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000000-7bd734817e7a.thumb.webp',
  site_config = $json$
{
  "version": 1,
  "theme": "marea",
  "colors": {"mode": "dark", "accent": "#e7c98f", "background": "#08202b", "background2": "#0b2a37",
             "card": "#0f3442", "text": "#f2ede4", "muted": "#a9bcc2", "line": "#1f4757"},
  "typography": {"heading": "didone", "body": "humanist", "headingWeight": 400, "headingTracking": 0.02,
                 "uppercaseH2": false, "radiusCard": 18, "radiusButton": 999, "radiusPhoto": 18},
  "header": {"style": "transparent", "showCta": true, "ctaLabel": "Reservar", "heroAlign": "center",
             "tagline": "Hotel boutique · Valencia", "showNameWithLogo": true},
  "footer": {"style": "columns", "showLegal": true},
  "sections": [
    {"type": "hero", "enabled": true, "menu": "", "title": "Despierta frente al jardín del Turia",
     "subtitle": "Hotel boutique de 24 habitaciones a diez minutos a pie del centro de Valencia.",
     "button": "Reservar estancia", "body": "",
     "image": "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000001-dd1bf36390e5.webp", "images": []},
    {"type": "featured", "enabled": true, "menu": "Habitaciones", "title": "Habitaciones y experiencias",
     "subtitle": "Lo que más reservan nuestros huéspedes.", "button": "Ver detalles", "body": "", "image": null, "images": []},
    {"type": "about", "enabled": true, "menu": "El hotel", "title": "Un palacete de 1920, renovado con calma",
     "subtitle": "", "button": "",
     "body": "El Mirador nació en un edificio de principios del siglo XX frente al antiguo cauce del Turia. Lo restauramos conservando los suelos hidráulicos y los techos altos, y añadimos lo que hoy esperas de un hotel: silencio, buenas camas y un spa para terminar el día.\n\nEstamos a diez minutos a pie de la Ciudad de las Artes y las Ciencias y a quince del casco antiguo. En bici, el jardín del Turia te lleva hasta la playa.",
     "image": "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000002-2bbbc28de5f0.webp", "images": []},
    {"type": "services", "enabled": true, "menu": "Reservar", "title": "Reserva tu estancia",
     "subtitle": "Precios por noche con IVA incluido. Añade desayuno, parking o late check-out al reservar.",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "cta", "enabled": true, "menu": "", "title": "Escapada a Valencia: 10 % en la Suite Mirador",
     "subtitle": "Reserva directamente con nosotros y la botella de cava de bienvenida corre de nuestra cuenta.",
     "button": "Reservar la suite", "body": "",
     "image": "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000003-fb8e9da4b8dc.webp", "images": []},
    {"type": "products", "enabled": true, "menu": "", "title": "Complementos para tu estancia",
     "subtitle": "Los puedes añadir al reservar la habitación.", "button": "", "body": "", "image": null, "images": []},
    {"type": "gallery", "enabled": true, "menu": "Galería", "title": "Así es el Mirador", "subtitle": "",
     "button": "", "body": "", "image": null,
     "images": [
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000004-82f65df15576.webp",
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000005-66e29fbfbcf6.webp",
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000006-90f934e72dca.webp",
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000007-68aaee8959e9.webp",
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000008-b03c6fe5d114.webp",
       "50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000009-55d60e42c8c1.webp"
     ]},
    {"type": "events", "enabled": true, "menu": "Agenda", "title": "Agenda del hotel", "subtitle": "Planes para tu visita.",
     "button": "", "body": "Todos los viernes | Jazz en la terraza | Música en directo de 20:00 a 22:00 con la carta de cócteles.\nPrimer sábado de mes | Cena a cuatro manos | Un chef invitado cocina con nuestro equipo.\n19 de marzo | Fallas desde la azotea | Vemos la cremà con una copa de cava (plazas limitadas).",
     "image": null, "images": []},
    {"type": "team", "enabled": true, "menu": "", "title": "Quién te recibe", "subtitle": "",
     "button": "", "body": "Lucía Ferrer | Directora\nMarc Soler | Jefe de cocina\nAna Beltrán | Responsable del spa\nJordi Climent | Recepción", "image": null, "images": []},
    {"type": "hours", "enabled": true, "menu": "Horarios", "title": "Horarios", "subtitle": "",
     "button": "", "body": "Recepción | 24 horas\nCheck-in | Desde las 15:00\nCheck-out | Hasta las 11:00\nSpa | Todos los días, 10:00 – 21:00\nRestaurante | Martes a sábado, 20:00 – 23:00", "image": null, "images": []},
    {"type": "booking", "enabled": true, "menu": "", "title": "Reserva en línea",
     "subtitle": "Elige habitación o experiencia y te mostramos las fechas libres.", "button": "", "body": "", "image": null, "images": []},
    {"type": "map", "enabled": true, "menu": "Cómo llegar", "title": "Dónde estamos", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "contact", "enabled": true, "menu": "Contacto", "title": "Contacto", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "sponsors", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []},
    {"type": "branches", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []}
  ]
}
$json$::jsonb
where id = '50000000-0000-4000-a000-000000000001';

commit;

select slug, jsonb_array_length(site_config -> 'sections') as sections, primary_color, logo_path is not null as logo
from public.companies where id = '50000000-0000-4000-a000-000000000001';
