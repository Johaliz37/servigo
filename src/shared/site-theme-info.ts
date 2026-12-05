/**
 * Textos de las plantillas para el panel (fase 14). Aparte de `site-theme.ts` para que no
 * viajen en el JS del sitio público (presupuesto de 150 KiB, D27).
 */
import type { SiteTemplate } from './site-theme';

export interface SiteTemplateInfo {
  label: string;
  description: string;
  /** Para qué tipo de negocio encaja mejor (ayuda a elegir en el panel). */
  goodFor: string;
}

export const SITE_TEMPLATE_INFO: Record<SiteTemplate, SiteTemplateInfo> = {
  classic: {
    label: 'Clásica',
    description: 'Limpia y directa: foto grande, títulos con tu color de acento y tarjetas claras.',
    goodFor: 'Cualquier negocio',
  },
  bold: {
    label: 'Impacto',
    description: 'Oscura de principio a fin: portada enmarcada, títulos enormes en mayúsculas y servicios numerados.',
    goodFor: 'Talleres, lavaderos, barberías, gimnasios',
  },
  elegant: {
    label: 'Elegante',
    description:
      'Editorial y serena: serifa, fondo cálido, foto en arco, servicios junto a su título y footer de tu color.',
    goodFor: 'Spas, estética, consultorios, hoteles',
  },
  fresh: {
    label: 'Fresca',
    description: 'Cercana y amable: cabecera flotante, etiquetas y botones tipo píldora y bandas de tu color.',
    goodFor: 'Peluquerías, mascotas, niños, bienestar',
  },
};
