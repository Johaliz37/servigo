import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { toast } from 'sonner';
import { companyProfileSchema, type CompanyProfile, type CompanyProfileInput } from '@shared/content';
import { regimeForTimezone } from '@shared/legal';
import { Button } from '@client/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@client/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@client/components/ui/form';
import { Input } from '@client/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Textarea } from '@client/components/ui/textarea';
import { PageHeader } from '@client/components/common/PageHeader';
import { FullPageSpinner } from '@client/components/common/Spinner';
import { TimezoneCombobox } from '@client/components/common/TimezoneCombobox';
import { ImageUploader } from '@client/components/media/ImageUploader';
import { messageOf } from '@client/lib/errors';
import { cleanupReplaced } from '@client/lib/media';
import { RequireAction } from '@client/features/admin/RequireAction';
import { useCompanyRecord, useUpdateCompany, type CompanyRow } from '@client/features/content/api';

const CURRENCIES = ['COP', 'MXN', 'PEN', 'USD', 'CLP', 'ARS', 'EUR'];
const LOCALES: [string, string][] = [
  ['es-CO', 'Español (Colombia)'],
  ['es-MX', 'Español (México)'],
  ['es-PE', 'Español (Perú)'],
  ['es-CL', 'Español (Chile)'],
  ['es-AR', 'Español (Argentina)'],
  ['es-EC', 'Español (Ecuador)'],
  ['es-ES', 'Español (España)'],
  ['en-US', 'English (US)'],
];

const IMAGE_FIELDS = ['favicon_path'] as const;

function toForm(row: CompanyRow): CompanyProfileInput {
  const seo = (row.seo ?? {}) as Record<string, unknown>;
  return {
    name: row.name,
    legal_name: row.legal_name ?? '',
    tax_id: row.tax_id ?? '',
    contact_email: row.contact_email ?? '',
    contact_phone: row.contact_phone ?? '',
    whatsapp: row.whatsapp ?? '',
    timezone: row.timezone,
    currency: row.currency,
    locale: row.locale,
    primary_color: row.primary_color,
    secondary_color: row.secondary_color,
    logo_path: row.logo_path,
    favicon_path: row.favicon_path,
    hero_image_path: row.hero_image_path,
    seo: {
      title: typeof seo.title === 'string' ? seo.title : '',
      description: typeof seo.description === 'string' ? seo.description : '',
      image_path: typeof seo.image_path === 'string' ? seo.image_path : null,
    },
  };
}

export function Component() {
  return (
    <RequireAction action="company.edit">
      <CompanyProfile />
    </RequireAction>
  );
}

function CompanyProfile() {
  const record = useCompanyRecord();
  if (record.isPending) return <FullPageSpinner />;
  if (record.isError) throw record.error;
  return <ProfileForm row={record.data} />;
}

function ProfileForm({ row }: { row: CompanyRow }) {
  const update = useUpdateCompany();
  const form = useForm<CompanyProfileInput, unknown, CompanyProfile>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: toForm(row),
  });

  // Si llega una versión nueva de la fila (otra pestaña), se recarga el formulario.
  useEffect(() => form.reset(toForm(row)), [row, form]);
  // NIT en Colombia, NIF en España (D36): lo decide la zona horaria del propio formulario.
  const regime = regimeForTimezone(useWatch({ control: form.control, name: 'timezone' }));

  async function submit(values: CompanyProfile) {
    try {
      // Logo, colores y portada los guarda el constructor (Mi sitio web): aquí no se tocan.
      const patch: Partial<CompanyProfile> = { ...values };
      for (const key of ['logo_path', 'primary_color', 'secondary_color', 'hero_image_path'] as const)
        delete patch[key];
      const saved = await update.mutateAsync({ patch });
      await cleanupReplaced(
        [...IMAGE_FIELDS.map((f) => row[f]), toForm(row).seo.image_path],
        [...IMAGE_FIELDS.map((f) => saved[f]), values.seo.image_path],
      );
      toast.success('Cambios guardados. El sitio público ya los muestra.');
    } catch (error) {
      toast.error(messageOf(error));
    }
  }

  return (
    <>
      <PageHeader title="Empresa" description="Datos de la empresa, ícono y cómo se ve tu sitio al compartirlo." />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="max-w-3xl space-y-6" noValidate>
          <Card data-tour="company-data">
            <CardHeader>
              <CardTitle>Datos</CardTitle>
              <CardDescription>
                Se muestran en el sitio y en las reservas. La razón social y el NIT o NIF salen en el aviso legal de tu
                sitio.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <TextField control={form.control} name="name" label="Nombre comercial" className="sm:col-span-2" />
              <TextField control={form.control} name="legal_name" label="Razón social" />
              <TextField control={form.control} name="tax_id" label={regime === 'ES' ? 'NIF / CIF' : 'NIT'} />
              <TextField control={form.control} name="contact_email" label="Correo de contacto" type="email" />
              <TextField control={form.control} name="contact_phone" label="Teléfono" type="tel" />
              <TextField
                control={form.control}
                name="whatsapp"
                label="WhatsApp"
                type="tel"
                description="Con indicativo, p. ej. +57 300 123 4567"
              />
              <FormField
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zona horaria</FormLabel>
                    <FormControl>
                      <TimezoneCombobox value={field.value} onChange={(z) => field.onChange(z ?? 'America/Bogota')} />
                    </FormControl>
                    <FormDescription>Las sedes la usan salvo que definan la suya.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Moneda</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="locale"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Idioma y formato</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LOCALES.map(([value, text]) => (
                          <SelectItem key={value} value={value}>
                            {text}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>Formato de fechas y precios.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ícono de pestaña</CardTitle>
              <CardDescription>
                El logo, los colores y la portada se diseñan en{' '}
                <Link to="/admin/sitio" className="font-medium text-primary underline-offset-4 hover:underline">
                  Mi sitio web
                </Link>
                .
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ImageField
                control={form.control}
                name="favicon_path"
                label="Ícono de pestaña"
                aspect={1}
                hint="Cuadrado y simple: se ve muy pequeño."
              />
            </CardContent>
          </Card>

          <Card data-tour="company-share">
            <CardHeader>
              <CardTitle>Al compartir</CardTitle>
              <CardDescription>Título, descripción e imagen en buscadores, WhatsApp y redes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TextField control={form.control} name="seo.title" label="Título" description="Hasta 70 caracteres." />
              <FormField
                control={form.control}
                name="seo.description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} />
                    </FormControl>
                    <FormDescription>Hasta 160 caracteres.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <ImageField
                control={form.control}
                name="seo.image_path"
                label="Imagen para compartir"
                aspect={1.91}
                hint="Horizontal (1200 × 630 aprox.)."
              />
            </CardContent>
          </Card>

          <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur">
            <Button
              type="button"
              variant="outline"
              disabled={!form.formState.isDirty || form.formState.isSubmitting}
              onClick={() => form.reset(toForm(row))}
            >
              Descartar
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}

type Ctl = Control<CompanyProfileInput, unknown, CompanyProfile>;
type TextName = 'name' | 'legal_name' | 'tax_id' | 'contact_email' | 'contact_phone' | 'whatsapp' | 'seo.title';

function TextField({
  control,
  name,
  label,
  description,
  type = 'text',
  className,
}: {
  control: Ctl;
  name: TextName;
  label: string;
  description?: string;
  type?: string;
  className?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} {...field} value={field.value ?? ''} />
          </FormControl>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ImageField({
  control,
  name,
  label,
  aspect,
  hint,
}: {
  control: Ctl;
  name: 'favicon_path' | 'seo.image_path';
  label: string;
  aspect?: number;
  hint?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <ImageUploader
            value={field.value ?? null}
            onChange={field.onChange}
            entity="company"
            label={label}
            aspect={aspect}
            hint={hint}
          />
        </FormItem>
      )}
    />
  );
}
