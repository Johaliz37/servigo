-- Sitio de muestra «Dulce Arte Pastelería» (fase 16, D34) · 2/4: diseño del sitio.
-- Marca (colores c1/c2 y logo) y `site_config` con todas las secciones Pro (constructor, D32).
-- Uso e idempotencia: como 01-empresa.sql (este script reemplaza el diseño completo).

begin;

update public.companies set
  primary_color = '#9d174d',
  secondary_color = '#f9d5dc',
  logo_path = '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000000-2e0f5a64d8ab.webp',
  favicon_path = '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000000-2e0f5a64d8ab.thumb.webp',
  site_config = $json$
{
  "version": 1,
  "theme": null,
  "colors": {"mode": "light", "accent": "#f4a6b8", "background": "#fff8f5", "background2": "#fdeef0",
             "card": "#ffffff", "text": "#3b1f2b", "muted": "#7a5c66", "line": "#f1dde2"},
  "typography": {"heading": "didone", "body": "rounded", "headingWeight": 600, "headingTracking": 0,
                 "uppercaseH2": false, "radiusCard": 20, "radiusButton": 999, "radiusPhoto": 20},
  "header": {"style": "centered", "showCta": true, "ctaLabel": "Encargar", "heroAlign": "center",
             "tagline": "Pastelería · Medellín", "showNameWithLogo": true},
  "footer": {"style": "simple", "showLegal": true},
  "sections": [
    {"type": "hero", "enabled": true, "menu": "", "title": "Tortas que se recuerdan",
     "subtitle": "Pastelería artesanal en Laureles: encarga tu torta en línea, elige la hora y pasa a recogerla.",
     "button": "Encargar mi torta", "body": "",
     "image": "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000001-0c655e0a9e33.webp", "images": []},
    {"type": "featured", "enabled": true, "menu": "Favoritos", "title": "Lo más pedido",
     "subtitle": "Para cumpleaños, bodas o un martes cualquiera.", "button": "Ver más", "body": "", "image": null, "images": []},
    {"type": "about", "enabled": true, "menu": "Nosotras", "title": "Hecho a mano, desde 2016",
     "subtitle": "", "button": "",
     "body": "Dulce Arte empezó en la cocina de Valentina, horneando tortas para los cumpleaños del barrio. Hoy somos un taller de seis pasteleras en Laureles, pero seguimos igual: mantequilla de verdad, frutas de la plaza y nada de premezclas.\n\nCada torta personalizada la diseñamos contigo. Si tienes una idea, tráela; si no, te ayudamos a encontrarla.",
     "image": "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000002-7521a469b6cc.webp", "images": []},
    {"type": "services", "enabled": true, "menu": "Encargos", "title": "Encargos, talleres y degustaciones",
     "subtitle": "Reserva la hora de recogida o tu cupo en el taller.", "button": "", "body": "", "image": null, "images": []},
    {"type": "products", "enabled": true, "menu": "Postres", "title": "Para acompañar",
     "subtitle": "Agrégalos a tu encargo.", "button": "", "body": "", "image": null, "images": []},
    {"type": "cta", "enabled": true, "menu": "", "title": "¿Te casas? Prueba antes de decidir",
     "subtitle": "Degustación de 4 sabores para bodas y eventos. Si haces el pedido, te la descontamos.",
     "button": "Agendar degustación", "body": "",
     "image": "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000003-06e83768df23.webp", "images": []},
    {"type": "gallery", "enabled": true, "menu": "Galería", "title": "Del horno a tu mesa", "subtitle": "",
     "button": "", "body": "", "image": null,
     "images": [
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000004-f39149aa26fd.webp",
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000005-a74dce027929.webp",
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000006-aa81d9a39520.webp",
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000007-d70a1e82010b.webp",
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000008-8dbd9efdfd65.webp",
       "70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000009-93b18b34ca7c.webp"
     ]},
    {"type": "events", "enabled": true, "menu": "Talleres", "title": "Próximos talleres", "subtitle": "Cupo máximo de 8 personas.",
     "button": "", "body": "Sábados | Cupcakes decorados | De 10:00 a 12:00, ideal para empezar.\nMiércoles | Macarons sin miedo | De 18:00 a 20:00, para quien ya ha horneado.\nDiciembre | Galletas navideñas en familia | Taller especial para niños desde 6 años con un adulto.",
     "image": null, "images": []},
    {"type": "team", "enabled": true, "menu": "", "title": "Las manos detrás de cada torta", "subtitle": "",
     "button": "", "body": "Valentina Restrepo | Fundadora y jefa de pastelería\nMariana Gómez | Decoración\nCamila Arango | Talleres\nDaniela Ospina | Pedidos y atención", "image": null, "images": []},
    {"type": "hours", "enabled": true, "menu": "Horario", "title": "Horario", "subtitle": "",
     "button": "", "body": "Lunes | Cerrado\nMartes a sábado | 10:00 – 19:00\nDomingo | 10:00 – 14:00", "image": null, "images": []},
    {"type": "booking", "enabled": true, "menu": "", "title": "Encarga en línea",
     "subtitle": "Elige qué quieres y te mostramos las horas disponibles. Las tortas personalizadas, con 48 horas.", "button": "", "body": "", "image": null, "images": []},
    {"type": "map", "enabled": true, "menu": "", "title": "Visítanos en Laureles", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "contact", "enabled": true, "menu": "Contacto", "title": "Contacto", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "sponsors", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []},
    {"type": "branches", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []}
  ]
}
$json$::jsonb
where id = '70000000-0000-4000-a000-000000000001';

commit;

select slug, jsonb_array_length(site_config -> 'sections') as sections, primary_color, logo_path is not null as logo
from public.companies where id = '70000000-0000-4000-a000-000000000001';
