import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheckIcon } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { DEMO_BASE_MAX, DEMO_DAYS, DEMO_MAX_DAILY, demoSlug } from '@shared/demo';
import { slugify } from '@shared/format';
import { demoRequestSchema, type DemoCreated } from '@shared/platform';
import { Button } from '@client/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@client/components/ui/form';
import { Input } from '@client/components/ui/input';
import { messageOf } from '@client/lib/errors';
import { visitorCountry } from '@client/lib/platform';
import { PhoneField } from '@client/features/booking/PhoneField';
import { Turnstile } from '@client/features/booking/Turnstile';
import { createDemo, usePlatformSlug } from './api';
import { ConsentField } from './ConsentField';
import { SlugInput } from './SlugInput';

const schema = demoRequestSchema.omit({ turnstile: true });
type Values = z.input<typeof schema>;

/** «Prueba un demo gratis»: 7 días, plan Pro, `{slug}-demo` (D33). */
export default function DemoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [token, setToken] = useState<string | null>(null);
  // Cada token de Turnstile vale una sola vez: tras un error se pide otro (remontando el widget).
  const [widget, setWidget] = useState(0);
  const [slugTouched, setSlugTouched] = useState(false);
  const [done, setDone] = useState<DemoCreated | null>(null);
  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: '',
      slug: '',
      contact_name: '',
      email: '',
      phone: '',
      country: visitorCountry() ?? undefined,
      privacy_consent: false as unknown as true,
    },
  });
  const slug = useWatch({ control: form.control, name: 'slug' });
  const status = usePlatformSlug(slug.trim());

  async function submit(values: z.output<typeof schema>) {
    if (!token) {
      form.setError('root', { message: 'Espera a que termine la verificación de seguridad' });
      return;
    }
    if (status && status !== 'checking' && (status.base !== 'available' || status.demo !== 'available')) {
      form.setError('slug', { message: 'Ese subdominio no está disponible' });
      return;
    }
    try {
      setDone(await createDemo({ ...values, turnstile: token }));
    } catch (error) {
      form.setError('root', { message: messageOf(error) });
      setToken(null);
      setWidget((w) => w + 1);
    }
  }

  function close(next: boolean) {
    onOpenChange(next);
    if (!next && done) {
      setDone(null);
      form.reset();
      setSlugTouched(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        {done ? (
          <>
            <DialogHeader>
              <MailCheckIcon className="size-10 text-primary" aria-hidden />
              <DialogTitle>Tu demo está listo</DialogTitle>
              <DialogDescription>
                {done.emailSent === 'none'
                  ? 'Creamos tu demo, pero no pudimos enviarte el correo. Escríbenos y te ayudamos a entrar.'
                  : `Te enviamos un correo a ${done.email} para que entres a tu panel. Revisa también la carpeta de spam.`}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm">
              Tu sitio de prueba:{' '}
              <a
                href={done.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-sg-green-text underline"
              >
                {done.url.replace(/^https?:\/\//, '')}
              </a>
            </p>
            <p className="text-sm text-muted-foreground">
              Vence el {new Date(done.expiresAt).toLocaleDateString('es', { day: 'numeric', month: 'long' })}.
            </p>
            <DialogFooter>
              <Button onClick={() => close(false)}>Entendido</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Prueba un demo gratis</DialogTitle>
              <DialogDescription>
                {DEMO_DAYS} días con el plan Pro, sin tarjeta. Admite hasta {DEMO_MAX_DAILY} reservas por día para que
                pruebes el flujo completo.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form id="demo-form" onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
                <FormField
                  control={form.control}
                  name="business_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre de tu negocio</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          autoComplete="organization"
                          onChange={(e) => {
                            field.onChange(e);
                            if (!slugTouched) form.setValue('slug', slugify(e.target.value, DEMO_BASE_MAX));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>Subdominio del demo</FormLabel>
                      <FormControl>
                        <SlugInput
                          value={field.value}
                          onChange={(v) => {
                            setSlugTouched(true);
                            field.onChange(v);
                          }}
                          onBlur={field.onBlur}
                          name={field.name}
                          suffix="-demo"
                          which="demo"
                          status={status}
                          aria-invalid={!!fieldState.error}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Al formalizar, tu sitio queda en {field.value || 'tuempresa'} sin «-demo» (por eso debe estar
                        libre también).
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="contact_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tu nombre</FormLabel>
                        <FormControl>
                          <Input {...field} autoComplete="name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Correo</FormLabel>
                        <FormControl>
                          <Input type="email" autoComplete="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>Teléfono (opcional)</FormLabel>
                      <FormControl>
                        <PhoneField
                          value={field.value || undefined}
                          onChange={(v) => field.onChange(v ?? '')}
                          onBlur={field.onBlur}
                          name={field.name}
                          invalid={!!fieldState.error}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <ConsentField control={form.control} />
                <Turnstile key={widget} action="demo" onToken={setToken} />
                {form.formState.errors.root && (
                  <p role="alert" className="text-sm text-destructive">
                    {form.formState.errors.root.message}
                  </p>
                )}
              </form>
            </Form>
            <DialogFooter>
              <Button variant="outline" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button type="submit" form="demo-form" disabled={form.formState.isSubmitting || !token}>
                {form.formState.isSubmitting ? 'Creando tu demo…' : `Crear ${demoSlug(slug || 'mi')}`}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
