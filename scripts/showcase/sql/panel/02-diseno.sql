-- Demo del panel «Aura Estética» (fase 17, D35) · 2/4: diseño del sitio.
-- La demo no publica su sitio, pero el editor (/admin/sitio) lo muestra en la vista previa: así
-- el visitante ve cuánto puede configurar. Uso e idempotencia: como 01-empresa.sql.

begin;

update public.companies set
  primary_color = '#8a5a44',
  secondary_color = '#f5efe9',
  logo_path = '80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000000-51b7ff8b1a86.webp',
  favicon_path = '80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000000-51b7ff8b1a86.thumb.webp',
  site_config = $json$
{
  "version": 1,
  "theme": null,
  "colors": {"mode": "light", "accent": "#c99a7d", "background": "#fbf8f5", "background2": "#f3ece6",
             "card": "#ffffff", "text": "#2f2420", "muted": "#7b6a62", "line": "#e8ddd5"},
  "typography": {"heading": "transitional", "body": "humanist", "headingWeight": 500, "headingTracking": 0.01,
                 "uppercaseH2": false, "radiusCard": 18, "radiusButton": 999, "radiusPhoto": 18},
  "header": {"style": "centered", "showCta": true, "ctaLabel": "Pedir cita", "heroAlign": "center",
             "tagline": "Estética · Madrid", "showNameWithLogo": true},
  "footer": {"style": "columns", "showLegal": true},
  "sections": [
    {"type": "hero", "enabled": true, "menu": "", "title": "Tu piel, en las mejores manos",
     "subtitle": "Tratamientos faciales, láser, manicura y masajes en Salamanca, Chamberí y Pozuelo.",
     "button": "Reservar cita", "body": "",
     "image": "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000001-faf766fcea3e.webp", "images": []},
    {"type": "featured", "enabled": true, "menu": "Tratamientos", "title": "Los favoritos de nuestras clientas",
     "subtitle": "", "button": "Ver tratamiento", "body": "", "image": null, "images": []},
    {"type": "about", "enabled": true, "menu": "Nosotras", "title": "Diez años cuidando de ti",
     "subtitle": "", "button": "",
     "body": "Aura nació en 2015 en el barrio de Salamanca con una idea: tratamientos eficaces, sin prisas y explicados con claridad. Hoy somos tres centros y un equipo de doce esteticistas.\n\nTrabajamos con aparatología de última generación y cosmética de laboratorio, y te hacemos un diagnóstico de piel gratuito en tu primera visita.",
     "image": "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000002-d82e85f440e6.webp", "images": []},
    {"type": "services", "enabled": true, "menu": "Servicios", "title": "Servicios y precios",
     "subtitle": "Precios con IVA incluido.", "button": "", "body": "", "image": null, "images": []},
    {"type": "cta", "enabled": true, "menu": "", "title": "20 % en tu primera sesión de fototerapia LED",
     "subtitle": "Solo este mes, en las tres sedes.", "button": "Reservar LED", "body": "",
     "image": "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000003-fe5e9254c3af.webp", "images": []},
    {"type": "products", "enabled": true, "menu": "Tienda", "title": "Cosmética para casa",
     "subtitle": "Añádela a tu cita y llévatela.", "button": "", "body": "", "image": null, "images": []},
    {"type": "gallery", "enabled": true, "menu": "Galería", "title": "Nuestros centros", "subtitle": "",
     "button": "", "body": "", "image": null,
     "images": [
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000004-e12ec7f6b141.webp",
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000005-bb4735541722.webp",
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000006-2f7cc90b7753.webp",
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000007-5e6e795f4690.webp",
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000008-dddee429c103.webp",
       "80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000009-5045f2b9eb47.webp"
     ]},
    {"type": "team", "enabled": true, "menu": "Equipo", "title": "El equipo", "subtitle": "",
     "button": "", "body": "Elena Marín | Directora\nCarla Ruiz | Responsable de Salamanca\nNuria Gil | Responsable de Chamberí\nIrene Soto | Responsable de Pozuelo", "image": null, "images": []},
    {"type": "events", "enabled": true, "menu": "", "title": "Próximas jornadas", "subtitle": "",
     "button": "", "body": "Cada jueves | Diagnóstico de piel gratis | Con cita previa en cualquier sede.\nPrimavera | Semana del láser | 2x1 en la primera sesión de zona media.",
     "image": null, "images": []},
    {"type": "hours", "enabled": true, "menu": "Horario", "title": "Horario", "subtitle": "",
     "button": "", "body": "Salamanca y Chamberí | Lunes a viernes 10:00 – 20:00, sábado 10:00 – 14:00\nPozuelo | Martes a sábado 9:30 – 19:00", "image": null, "images": []},
    {"type": "branches", "enabled": true, "menu": "Sedes", "title": "Nuestras sedes", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "booking", "enabled": true, "menu": "Reservar", "title": "Pide tu cita",
     "subtitle": "Elige sede, tratamiento y hora.", "button": "", "body": "", "image": null, "images": []},
    {"type": "map", "enabled": true, "menu": "", "title": "Cómo llegar", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "contact", "enabled": true, "menu": "Contacto", "title": "Contacto", "subtitle": "",
     "button": "", "body": "", "image": null, "images": []},
    {"type": "sponsors", "enabled": false, "menu": "", "title": "", "subtitle": "", "button": "", "body": "", "image": null, "images": []}
  ]
}
$json$::jsonb
where id = '80000000-0000-4000-a000-000000000001';

commit;

select slug, jsonb_array_length(site_config -> 'sections') as sections from public.companies
where id = '80000000-0000-4000-a000-000000000001';
