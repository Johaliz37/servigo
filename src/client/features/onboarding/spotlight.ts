/** Geometría del recorrido con foco: zona iluminada y posición de la tarjeta. Sin React. */

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Aire alrededor de la zona iluminada, separación con la tarjeta y margen con el borde. */
export const PAD = 8;
export const GAP = 14;
export const MARGIN = 12;

/** Unión de los rectángulos visibles de los elementos con esos `data-tour`. */
export function findTargetRect(root: ParentNode, keys: string[]): Box | null {
  let top = Infinity;
  let left = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const key of keys) {
    for (const el of root.querySelectorAll(`[data-tour~="${key}"]`)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      top = Math.min(top, r.top);
      left = Math.min(left, r.left);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
    }
  }
  if (top === Infinity) return null;
  return { top, left, width: right - left, height: bottom - top };
}

export function sameRect(a: Box | null, b: Box | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    Math.round(a.top) === Math.round(b.top) &&
    Math.round(a.left) === Math.round(b.left) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
}

/** Zona iluminada: el destino con aire alrededor, recortado a la ventana. `null` si está fuera. */
export function spotlightHole(target: Box, viewport: Size): Box | null {
  const top = Math.max(target.top - PAD, 4);
  const left = Math.max(target.left - PAD, 4);
  const bottom = Math.min(target.top + target.height + PAD, viewport.height - 4);
  const right = Math.min(target.left + target.width + PAD, viewport.width - 4);
  if (bottom - top < 8 || right - left < 8) return null;
  return { top, left, width: right - left, height: bottom - top };
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, Math.max(min, max)));

/**
 * Posición de la tarjeta junto a la zona: debajo, encima, a la derecha o a la izquierda, lo primero
 * que quepa. Si no cabe en ningún lado (zona casi a pantalla completa), abajo, sobre la zona.
 */
export function placeCard(hole: Box, card: Size, viewport: Size): { top: number; left: number } {
  const maxTop = viewport.height - card.height - MARGIN;
  const maxLeft = viewport.width - card.width - MARGIN;
  const centeredLeft = clamp(hole.left + hole.width / 2 - card.width / 2, MARGIN, maxLeft);
  const centeredTop = clamp(hole.top + hole.height / 2 - card.height / 2, MARGIN, maxTop);
  const below = hole.top + hole.height + GAP;
  const above = hole.top - GAP - card.height;
  const right = hole.left + hole.width + GAP;
  const left = hole.left - GAP - card.width;

  if (below + card.height <= viewport.height - MARGIN) return { top: below, left: centeredLeft };
  if (above >= MARGIN) return { top: above, left: centeredLeft };
  if (right + card.width <= viewport.width - MARGIN) return { top: centeredTop, left: right };
  if (left >= MARGIN) return { top: centeredTop, left };
  return { top: clamp(maxTop, MARGIN, maxTop), left: clamp((viewport.width - card.width) / 2, MARGIN, maxLeft) };
}
