/**
 * Va en su propio módulo, no en `text.ts`: este solo lo usa el editor, y `text.ts` también lo
 * carga el sitio público. Rolldown no reparte las exportaciones de un módulo entre chunks, así que
 * en `text.ts` viajaría en el JS inicial (Lighthouse lo detectó: 64 bytes sobre 150 KiB).
 */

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
