import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADMIN_NAV_ITEMS } from '@client/features/admin/nav';
import { guideKeyFor, SCREEN_GUIDES } from './guides';
import { GAP, MARGIN, PAD, placeCard, sameRect, spotlightHole } from './spotlight';
import { autoGuide, EMPTY_STATE, markSeen, parseState } from './state';

describe('guías del panel', () => {
  it('cada pantalla del menú tiene su guía, y no sobran guías', () => {
    const paths = ADMIN_NAV_ITEMS.map((i) => i.path).sort();
    expect(Object.keys(SCREEN_GUIDES).sort()).toEqual(paths);
    for (const g of Object.values(SCREEN_GUIDES)) {
      expect(g.summary).not.toBe('');
      expect(g.steps.length).toBeGreaterThanOrEqual(2);
      // Los títulos son la clave del indicador de pasos.
      expect(new Set(g.steps.map((s) => s.title)).size).toBe(g.steps.length);
    }
  });

  it('solo las pantallas del menú tienen guía (no sus subrutas)', () => {
    expect(guideKeyFor('/admin')).toBe('');
    expect(guideKeyFor('/admin/')).toBe('');
    expect(guideKeyFor('/admin/reservas')).toBe('reservas');
    expect(guideKeyFor('/admin/configuracion/reservas/')).toBe('configuracion/reservas');
    expect(guideKeyFor('/admin/reservas/nueva')).toBeNull();
    expect(guideKeyFor('/admin/catalogo/servicios/123')).toBeNull();
    expect(guideKeyFor('/admin/cuenta')).toBeNull();
    expect(guideKeyFor('/admin/login')).toBeNull();
    expect(guideKeyFor('/')).toBeNull();
  });
});

describe('progreso de la bienvenida', () => {
  it('tolera valores corruptos o de otra forma', () => {
    expect(parseState(null)).toEqual(EMPTY_STATE);
    expect(parseState('no es json')).toEqual(EMPTY_STATE);
    expect(parseState('null')).toEqual(EMPTY_STATE);
    expect(parseState('{"welcomed":true,"seen":["", 3, "sedes"],"muted":"sí"}')).toEqual({
      welcomed: true,
      seen: ['', 'sedes'],
      muted: false,
    });
  });

  it('la guía de una pantalla se abre sola una vez, después de la bienvenida', () => {
    expect(autoGuide(EMPTY_STATE, 'sedes')).toBeNull();
    const welcomed = { ...EMPTY_STATE, welcomed: true };
    expect(autoGuide(welcomed, 'sedes')).toBe('sedes');
    expect(autoGuide(welcomed, '')).toBe('');
    expect(autoGuide(welcomed, null)).toBeNull();
    const seen = markSeen(welcomed, 'sedes');
    expect(autoGuide(seen, 'sedes')).toBeNull();
    expect(markSeen(seen, 'sedes')).toBe(seen);
    expect(autoGuide({ ...welcomed, muted: true }, 'sedes')).toBeNull();
  });
});

describe('zonas iluminadas', () => {
  it('cada zona de las guías existe como data-tour en el código del panel', () => {
    const root = path.resolve(__dirname, '../..');
    const files = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
    const declared = new Set<string>();
    for (const f of files) {
      for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/data-tour="([^"]+)"/g)) {
        for (const k of m[1]!.split(' ')) declared.add(k);
      }
    }
    const used = Object.values(SCREEN_GUIDES).flatMap((g) =>
      g.steps.flatMap((s) => (s.target ? [s.target].flat() : [])),
    );
    const missing = [...new Set([...used, 'admin-menu'])].filter((k) => !declared.has(k));
    expect(missing).toEqual([]);
  });

  const viewport = { width: 1280, height: 720 };
  const card = { width: 380, height: 240 };

  it('el hueco lleva aire alrededor y se recorta a la ventana', () => {
    expect(spotlightHole({ top: 100, left: 300, width: 200, height: 50 }, viewport)).toEqual({
      top: 100 - PAD,
      left: 300 - PAD,
      width: 200 + 2 * PAD,
      height: 50 + 2 * PAD,
    });
    expect(spotlightHole({ top: 600, left: 0, width: 1280, height: 900 }, viewport)).toMatchObject({
      top: 600 - PAD,
      left: 4,
      height: 720 - 4 - (600 - PAD),
    });
    expect(spotlightHole({ top: 900, left: 0, width: 100, height: 50 }, viewport)).toBeNull();
  });

  it('la tarjeta va debajo, encima, al lado o, si no cabe, abajo sobre la zona', () => {
    // Debajo, centrada horizontalmente con la zona.
    expect(placeCard({ top: 100, left: 400, width: 200, height: 60 }, card, viewport)).toEqual({
      top: 160 + GAP,
      left: 310,
    });
    // Encima, si abajo no cabe.
    expect(placeCard({ top: 500, left: 400, width: 200, height: 60 }, card, viewport).top).toBe(500 - GAP - 240);
    // A la derecha de una zona alta y angosta (el menú lateral).
    expect(placeCard({ top: 4, left: 4, width: 250, height: 712 }, card, viewport)).toMatchObject({ left: 254 + GAP });
    // Zona a pantalla completa: abajo, dentro de la ventana.
    const full = placeCard({ top: 4, left: 4, width: 1272, height: 712 }, card, viewport);
    expect(full.top).toBe(720 - 240 - MARGIN);
    expect(full.left).toBe((1280 - 380) / 2);
  });

  it('nunca se sale por los bordes', () => {
    const p = placeCard({ top: 100, left: 1200, width: 70, height: 40 }, card, viewport);
    expect(p.left).toBe(1280 - 380 - MARGIN);
    expect(sameRect({ top: 1.2, left: 2, width: 3, height: 4 }, { top: 1.4, left: 2, width: 3, height: 4 })).toBe(true);
    expect(sameRect(null, null)).toBe(true);
  });
});
