import { describe, expect, it } from 'vitest';
import {
  EMPTY_PLATFORM_LEGAL,
  missingPlatformLegal,
  parsePlatformLegal,
  regimeForTimezone,
  regimeForVisitor,
  taxIdLabel,
  type PlatformLegal,
} from './legal';
import {
  companyLegalNotice,
  contactChannels,
  platformConsentLabel,
  platformLegalNotice,
  platformPrivacyText,
  privacyTemplate,
} from './legal-texts';
import { parsePublicPlans } from './plans';
import { consentLabel } from './privacy';

const LEGAL: PlatformLegal = {
  ...EMPTY_PLATFORM_LEGAL,
  legalName: 'Roquintech S.A.S.',
  taxId: '901234567-8',
  country: 'CO',
  address: 'Calle 1 # 2-3, Bogotá',
  email: 'legal@roquintech.example',
};

describe('ley aplicable (D36)', () => {
  it('empresa: por su zona horaria', () => {
    expect(regimeForTimezone('America/Bogota')).toBe('CO');
    expect(regimeForTimezone('Europe/Madrid')).toBe('ES');
    expect(regimeForTimezone('Atlantic/Canary')).toBe('ES');
    expect(regimeForTimezone('Africa/Ceuta')).toBe('ES');
    expect(regimeForTimezone(null)).toBe('CO');
  });

  it('landing: por el país de la visita, o el del titular', () => {
    expect(regimeForVisitor('co', 'ES')).toBe('CO');
    expect(regimeForVisitor('ES', 'CO')).toBe('ES');
    expect(regimeForVisitor('FR', 'CO')).toBe('ES');
    expect(regimeForVisitor('MX', 'CO')).toBe('CO');
    expect(regimeForVisitor('MX', 'ES')).toBe('ES');
    expect(regimeForVisitor(null, 'ES')).toBe('ES');
  });

  it('NIT o NIF', () => {
    expect(taxIdLabel('CO')).toBe('NIT');
    expect(taxIdLabel('ES')).toBe('NIF');
  });
});

describe('titular de la plataforma', () => {
  it('lectura tolerante y datos que faltan', () => {
    expect(parsePlatformLegal(null)).toBe(EMPTY_PLATFORM_LEGAL);
    expect(parsePlatformLegal([])).toBe(EMPTY_PLATFORM_LEGAL);
    const l = parsePlatformLegal({ legal_name: ' Roquintech S.L. ', country: 'ES', tax_id: 3, updated_at: '' });
    expect(l).toMatchObject({ legalName: 'Roquintech S.L.', country: 'ES', taxId: '', updatedAt: null });
    expect(parsePlatformLegal({ country: 'XX' }).country).toBe('CO');
    expect(missingPlatformLegal(l)).toEqual(['NIF', 'domicilio', 'correo']);
    expect(missingPlatformLegal(LEGAL)).toEqual([]);
    expect(missingPlatformLegal(EMPTY_PLATFORM_LEGAL)).toContain('razón social');
  });

  it('llega con el catálogo de la landing', () => {
    expect(parsePublicPlans({ legal: { legal_name: 'R' } }).legal.legalName).toBe('R');
    expect(parsePublicPlans({}).legal).toBe(EMPTY_PLATFORM_LEGAL);
  });

  it('privacidad de la landing en cada versión', () => {
    const co = platformPrivacyText(LEGAL, 'CO');
    expect(co).toContain('Ley 1581 de 2012');
    expect(co).toContain('Superintendencia de Industria y Comercio');
    expect(co).toContain('**NIT:** 901234567-8');
    expect(co).toContain('legal@roquintech.example');
    expect(co).not.toContain('RGPD');

    const es = platformPrivacyText(LEGAL, 'ES');
    expect(es).toContain('art. 6.1.b RGPD');
    expect(es).toContain('Agencia Española de Protección de Datos');
    expect(es).toContain('plazo de un mes');
    expect(es).toContain('**NIF:** 901234567-8');
    expect(es).not.toContain('Representante en la Unión Europea');
    expect(platformPrivacyText({ ...LEGAL, euRepresentative: 'Rep S.L., Madrid' }, 'ES')).toContain(
      '**Representante en la Unión Europea** (art. 27 RGPD): Rep S.L., Madrid',
    );
    // Un titular español no necesita representante en la UE.
    expect(platformPrivacyText({ ...LEGAL, country: 'ES', euRepresentative: 'X' }, 'ES')).not.toContain(
      'Representante',
    );
    expect(platformPrivacyText(EMPTY_PLATFORM_LEGAL, 'CO')).toContain('el formulario de contacto de esta página');
  });

  it('aviso legal y casilla de la landing', () => {
    expect(platformLegalNotice(LEGAL, 'ES')).toContain('artículo 10 de la Ley 34/2002');
    expect(platformLegalNotice(LEGAL, 'CO')).toContain('Ley 1480 de 2011');
    expect(platformLegalNotice(LEGAL, 'ES')).toContain('se rigen por la ley colombiana');
    expect(platformLegalNotice({ ...LEGAL, country: 'ES' }, 'CO')).toContain('se rigen por la ley española');
    expect(platformLegalNotice(LEGAL, 'CO')).toContain('Roquintech S.A.S. (Roquintech)');
    expect(platformConsentLabel('CO')).toMatch(/^Autorizo a Roquintech/);
    expect(platformConsentLabel('ES')).toMatch(/^He leído la política de privacidad/);
  });
});

describe('textos de cada empresa', () => {
  const company = {
    name: 'Spa Luna',
    email: 'hola@spa.example',
    phone: null,
    address: 'Gran Vía 1, Madrid',
    legalName: 'Luna Bienestar S.L.',
    taxId: 'B12345678',
  };

  it('privacidad española (RGPD y LOPDGDD)', () => {
    const text = privacyTemplate(company, 'ES');
    expect(text).toContain('**Spa Luna** (Luna Bienestar S.L., NIF B12345678)');
    expect(text).toContain('art. 9.2.a RGPD');
    expect(text).toContain('art. 32 LOPDGDD');
    expect(text).toContain('menos de 14 años');
    expect(text).toContain('www.aepd.es');
    expect(text).not.toContain('Ley 1581');
  });

  it('privacidad colombiana con NIT y datos sensibles', () => {
    const text = privacyTemplate({ ...company, legalName: 'Spa Luna', taxId: '900' }, 'CO');
    expect(text).toContain('**Spa Luna** (NIT 900)');
    expect(text).toContain('datos sensibles');
    expect(text).toContain('Cookies y almacenamiento local');
  });

  it('casilla de la reserva', () => {
    expect(consentLabel('Spa Luna', 'ES')).toMatch(/^He leído la política de privacidad y acepto que Spa Luna/);
    expect(consentLabel('Spa Luna')).toMatch(/^Autorizo a Spa Luna/);
  });

  it('aviso legal', () => {
    const es = companyLegalNotice(company, 'ES');
    expect(es).toContain('- **NIF:** B12345678');
    expect(es).toContain('- **Domicilio:** Gran Vía 1, Madrid');
    expect(es).toContain('LSSI');
    expect(es).toContain('juzgados de tu domicilio');
    expect(es).not.toContain('Teléfono');
    const co = companyLegalNotice({ name: 'Spa Luna' }, 'CO');
    expect(co).toContain('- **Titular:** Spa Luna');
    expect(co).toContain('Superintendencia de Industria y Comercio');
    expect(co).not.toContain('NIT:');
  });

  it('canales de contacto', () => {
    expect(contactChannels({ email: 'a@b.co', phone: '1', address: null })).toBe('correo a@b.co, teléfono 1');
    expect(contactChannels({})).toBe('los datos de contacto publicados en este sitio');
  });
});
