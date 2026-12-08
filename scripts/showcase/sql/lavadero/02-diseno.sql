-- Sitio de muestra «Brillo Car Wash» (fase 16, D34) · 2/4: diseño del sitio.
-- Marca (colores c1/c2 y logo) y `site_config` con todas las secciones Pro (constructor, D32).
-- Uso e idempotencia: como 01-empresa.sql (este script reemplaza el diseño completo).

begin;

update public.companies set
  primary_color = '#0ea5e9',
  secondary_color = '#f97316',
  logo_path = '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000000-e13f06428ebe.webp',
  favicon_path = '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000000-e13f06428ebe.thumb.webp',
  site_config = $json$
{
  "version": 1,
  "theme": null,
  "colors": {"mode": "dark", "accent": "#38bdf8", "background": "#0a0f16", "background2": "#0f1722",
             "card": "#131d2a", "text": "#eef3f8", "muted": "#93a3b5", "line": "#223043"},
  "typography": {"heading": "condensed", "body": "sans", "headingWeight": 800, "headingTracking": 0.01,
                 "uppercaseH2": true, "radiusCard": 10, "radiusButton": 8, "radiusPhoto": 8},
  "header": {"style": "compact", "showCta": true, "ctaLabel": "Pedir cita", "heroAlign": "left",
             "tagline": "Lavado a mano · Sevilla", "showNameWithLogo": true},
  "footer": {"style": "columns", "showLegal": true},
  "sections": [
    {"type": "hero", "enabled": true, "menu": "", "title": "Tu coche, como el primer día",
     "subtitle": "Lavado a mano, detallado y protección cerámica en Sevilla Este. Reserva tu hora en un minuto y no hagas cola.",
     "button": "Reservar lavado", "body": "",
     "image": "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000001-c0efe67865a5.webp", "images": []},
    {"type": "services", "enabled": true, "menu": "Servicios", "title": "Servicios y precios",
     "subtitle": "Precios para turismo con IVA incluido. SUV y monovolumen, +8 €.", "button": "", "body": "", "image": null, "images": []},
    {"type": "featured", "enabled": true, "menu": "", "title": "Los más pedidos",
     "subtitle": "Lo que eligen nuestros clientes cada semana.", "button": "Ver servicio", "body": "", "image": null, "images": []},
    {"type": "about", "enabled": true, "menu": "Nosotros", "title": "Nada de rodillos",
     "subtitle": "", "button": "",
     "body": "En Brillo lavamos a mano, con dos cubos, productos de pH neutro y microfibras que se lavan después de cada coche. Es más lento que un túnel, pero tu pintura lo agradece.\n\nSomos un equipo de cuatro personas que empezó lavando coches de vecinos en 2019. Hoy cuidamos más de 300 coches al mes, desde utilitarios hasta clásicos.",
     "image": "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000002-acd9f454112d.webp", "images": []},
    {"type": "cta", "enabled": true, "menu": "", "title": "5 € menos en el lavado completo",
     "subtitle": "Oferta de lanzamiento: reserva en línea y paga 27 € en vez de 32 €.",
     "button": "Aprovechar la oferta", "body": "",
     "image": "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000003-d57bc994a9fc.webp", "images": []},
    {"type": "products", "enabled": true, "menu": "Tienda", "title": "Extras y tienda",
     "subtitle": "Añádelos a tu reserva o llévatelos al recoger el coche.", "button": "", "body": "", "image": null, "images": []},
    {"type": "gallery", "enabled": true, "menu": "Trabajos", "title": "Antes de entregarlo, así queda", "subtitle": "",
     "button": "", "body": "", "image": null,
     "images": [
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000004-5b5cc483588d.webp",
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000005-3c0e7d241c82.webp",
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000006-a5dd4d1317a9.webp",
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000007-ddc57424cf9c.webp",
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000008-e30a99c468ad.webp",
       "60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000009-68132622d9c7.webp"
     ]},
    {"type": "team", "enabled": true, "menu": "Equipo", "title": "El equipo", "subtitle": "",
     "button": "", "body": "Rafa Domínguez | Fundador y detallista\nMarta Gil | Tratamientos cerámicos\nYoussef Amrani | Lavado e interiores\nCarmen Ruiz | Atención al cliente", "image": null, "images": []},
    {"type": "events", "enabled": true, "menu": "", "title": "Próximas jornadas", "subtitle": "",
     "button": "", "body": "Primer sábado de mes | Taller gratuito | Aprende a lavar tu coche sin rayarlo (10:00, plazas limitadas).\nMarzo | Puesta a punto de primavera | Descontaminado y sellante con un 15 % de descuento.\nJunio | Antes de las vacaciones | Revisión gratuita de escobillas y niveles con cualquier lavado completo.",
     "image": null, "images": []},
    {"type": "hours", "enabled": true, "menu": "Horario", "title": "Horario", "subtitle": "",
     "button": "", "body": "Lunes a viernes | 8:30 – 14:00 y 16:00 – 20:00\nSábado | 9:00 – 14:00\nDomingo | Cerrado", "image": null, "images": []},
    {"type": "booking", "enabled": true, "menu": "Reservar", "title": "Reserva tu hora",
     "subtitle": "Elige el servicio y te enseñamos los huecos libres. Te confirmamos en menos de una hora.", "button": "", "body": "", "image": null, "images": []},
    {"type": "map", "enabled": true, "menu": "", "title": "Cómo llegar", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "contact", "enabled": true, "menu": "Contacto", "title": "Contacto", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "sponsors", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []},
    {"type": "branches", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []}
  ]
}
$json$::jsonb
where id = '60000000-0000-4000-a000-000000000001';

commit;

select slug, jsonb_array_length(site_config -> 'sections') as sections, primary_color, logo_path is not null as logo
from public.companies where id = '60000000-0000-4000-a000-000000000001';
