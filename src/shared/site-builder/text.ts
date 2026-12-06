/**
 * Formatos de texto libre de las secciones (espec. §3): una línea por elemento y campos
 * separados por `|`. Devuelven texto plano: el renderizador lo escapa.
 */

export function lines(body: string): string[] {
  return body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export function fields(line: string): string[] {
  return line.split('|').map((x) => x.trim());
}

/** Párrafos separados por una línea en blanco. */
export function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const stripAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Prefijos de los días, domingo = 0 (como `Date.getDay`). */
const DAYS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];

function dayIndex(word: string): number | null {
  const w = stripAccents(word).replace(/[^a-z]/g, '');
  if (w.length < 2) return null;
  const i = DAYS.findIndex((d) => w.startsWith(d) || (w.length >= 3 && d.startsWith(w.slice(0, 3))));
  return i < 0 ? null : i;
}

/**
 * Días que cubre la etiqueta de una línea de horario: «Lunes», «Sáb», «Lunes a viernes»,
 * «Lun - Vie» o «Sábados y domingos». Vacío si no se reconoce.
 */
export function daysOf(label: string): number[] {
  const norm = stripAccents(label);
  const range = /^\s*([a-z]+)\.?\s*(?:a|-|–|al|hasta)\s*([a-z]+)\.?\s*$/.exec(norm);
  if (range) {
    const a = dayIndex(range[1]!);
    const b = dayIndex(range[2]!);
    if (a !== null && b !== null) {
      // Lunes = 1 … domingo = 7, para que «lunes a domingo» sea un rango hacia adelante.
      const from = a === 0 ? 7 : a;
      const to = b === 0 ? 7 : b;
      const out: number[] = [];
      for (let d = from; d <= (to >= from ? to : to + 7); d++) out.push(d % 7);
      return out;
    }
  }
  const out: number[] = [];
  for (const word of norm.split(/[\s,/]+/)) {
    const i = dayIndex(word);
    if (i !== null && !out.includes(i)) out.push(i);
  }
  return out;
}

export interface HoursRow {
  label: string;
  hours: string;
  closed: boolean;
  today: boolean;
}

/** `Día | horas` (o `Cerrado`). `weekday`: día de hoy en la zona de la empresa (domingo = 0). */
export function parseHours(body: string, weekday: number | null): HoursRow[] {
  return lines(body).map((l) => {
    const [label = '', hours = ''] = fields(l);
    return {
      label,
      hours,
      closed: /cerrad/i.test(hours),
      today: weekday !== null && daysOf(label).includes(weekday),
    };
  });
}

/** Día de la semana (domingo = 0) en una zona horaria IANA; `null` si la zona no es válida. */
export function weekdayIn(timeZone: string, date: Date = new Date()): number | null {
  try {
    const name = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(date);
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name);
  } catch {
    return null;
  }
}

export interface EventRow {
  date: string;
  title: string;
  description: string;
}

export function parseEvents(body: string): EventRow[] {
  return lines(body).map((l) => {
    const [date = '', title = '', description = ''] = fields(l);
    return { date, title, description };
  });
}

export interface TeamRow {
  name: string;
  role: string;
  initials: string;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => [...w][0]!.toUpperCase())
    .join('');
}

export function parseTeam(body: string): TeamRow[] {
  return lines(body).map((l) => {
    const [name = '', role = ''] = fields(l);
    return { name, role, initials: initials(name) };
  });
}

/**
 * Markdown (el de «Acerca de», fase 05) a texto plano para «Sobre nosotros», que se pinta como
 * párrafos sin Markdown. Conserva párrafos y líneas; quita énfasis, títulos, código e imágenes, y
 * deja el texto de los enlaces. Las viñetas pasan a «• ».
 */
export function markdownToPlain(markdown: string): string {
  return (
    markdown
      .replace(/\r\n?/g, '\n')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      // Solo espacios y tabuladores: `\s` también come saltos de línea y uniría los párrafos.
      .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, '')
      .replace(/^[ \t]{0,3}>[ \t]?/gm, '')
      .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
      .replace(/(\*\*|__)(.+?)\1/g, '$2')
      .replace(/(\*|_)(.+?)\1/g, '$2')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}
