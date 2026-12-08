-- Demo del panel «Aura Estética» (fase 17, D35) · 0/4: reposición.
-- Borra la empresa entera (cascade: sedes, catálogo, reservas, clientes, miembros…) con todo lo
-- que hayan cambiado los visitantes, y cierra las sesiones de sus usuarios. Después se ejecutan
-- 01 → 04, que la recrean desde cero con las fechas de hoy.
--
-- Lo ejecuta cada noche .github/workflows/panel-demo-reset.yml. Los archivos que hayan subido
-- los visitantes a Storage los borra `upload-images.mjs --site aura-estetica --prune`.
-- Es seguro repetirlo y también ejecutarlo si la demo todavía no existe.

select public.reset_panel_demo('80000000-0000-4000-a000-000000000001');
