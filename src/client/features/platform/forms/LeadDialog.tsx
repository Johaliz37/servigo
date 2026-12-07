import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { SendIcon } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { slugify } from '@shared/format';
import { leadRequestSchema } from '@shared/platform';
import { extraPriceLabel, type PlanCurrency, type PublicPlans } from '@shared/plans';
import { Button } from '@client/components/ui/button';
import { Checkbox } from '@client/components/ui/checkbox';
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
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Textarea } from '@client/components/ui/textarea';
import { messageOf } from '@client/lib/errors';
import { visitorCountry } from '@client/lib/platform';
import { PhoneField } from '@client/features/booking/PhoneField';
import { Turnstile } from '@client/features/booking/Turnstile';
import type { LeadIntent } from '../Pricing';
import { createLead, usePlatformSlug } from './api';
import { ConsentField } from './ConsentField';
import { SlugInput } from './SlugInput';

const schema = leadRequestSchema.omit({ turnstile: true });
type Values = z.input<typeof schema>;

const NO_PLAN = '__none__';

/** «Quiero mi empresa con Servigo»: la solicitud se revisa en la consola (D33). */
export default function LeadDialog({
  open,
  onOpenChange,
  plans,
  currency,
  intent,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plans: PublicPlans | null;
  currency: PlanCurrency | null;
  intent: LeadIntent;
}) {
  const [token, setToken] = useState<string | null>(null);
  // Cada token de Turnstile vale una sola vez: tras un error se pide otro (remontando el widget).
  const [widget, setWidget] = useState(0);
  const [slugTouched, setSlugTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: '',
      desired_slug: '',
      contact_name: '',
      email: '',
      phone: '',
      city: '',
      sector: '',
      country: visitorCountry() ?? undefined,
      plan_code: intent.plan ?? plans?.plans.find((p) => p.isFeatured)?.code,
      billing: intent.billing ?? 'monthly',
      extras: intent.extras ?? [],
      currency: currency?.code,
      message: '',
      demo_slug: new URLSearchParams(window.location.search).get('demo') ?? '',
      privacy_consent: false as unknown as true,
    },
  });
  const slug = useWatch({ control: form.control, name: 'desired_slug' }) ?? '';
  const status = usePlatformSlug(slug.trim());

  async function submit(values: z.output<typeof schema>) {
    if (!token) {
      form.setError('root', { message: 'Espera a que termine la verificación de seguridad' });
      return;
    }
    try {
      await createLead({ ...values, turnstile: token });
      setSent(true);
    } catch (error) {
      form.setError('root', { message: messageOf(error) });
      setToken(null);
      setWidget((w) => w + 1);
    }
  }

  function close(next: boolean) {
    onOpenChange(next);
    if (!next && sent) {
      setSent(false);
      form.reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        {sent ? (
          <>
            <DialogHeader>
              <SendIcon className="size-10 text-primary" aria-hidden />
              <DialogTitle>¡Recibimos tu solicitud!</DialogTitle>
              <DialogDescription>
                Revisamos tus datos y te escribimos en menos de 1 día hábil para dejar tu empresa lista.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => close(false)}>Entendido</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Quiero mi empresa con Servigo</DialogTitle>
              <DialogDescription>
                Cuéntanos de tu negocio. Validamos los datos y te contactamos para activar tu empresa.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form id="lead-form" onSubmit={form.handleSubmit(submit)} className="space-y-5" noValidate>
                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="mb-2 text-sm font-semibold">Tu negocio</legend>
                  <FormField
                    control={form.control}
                    name="business_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del negocio</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            autoComplete="organization"
                            onChange={(e) => {
                              field.onChange(e);
                              if (!slugTouched) form.setValue('desired_slug', slugify(e.target.value));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sector"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sector (opcional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Peluquería, taller, fisioterapia…" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="desired_slug"
                    render={({ field, fieldState }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Subdominio que te gustaría</FormLabel>
                        <FormControl>
                          <SlugInput
                            value={field.value ?? ''}
                            onChange={(v) => {
                              setSlugTouched(true);
                              field.onChange(v);
                            }}
                            onBlur={field.onBlur}
                            name={field.name}
                            which="base"
                            status={status}
                            aria-invalid={!!fieldState.error}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ciudad (opcional)</FormLabel>
                        <FormControl>
                          <Input {...field} autoComplete="address-level2" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="branches_count"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Número de sedes</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            {...field}
                            value={(field.value as number | string | undefined) ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="mb-2 text-sm font-semibold">Tus datos</legend>
                  <FormField
                    control={form.control}
                    name="contact_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre</FormLabel>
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
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field, fieldState }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Teléfono o WhatsApp</FormLabel>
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
                </fieldset>

                {plans && plans.plans.length > 0 && (
                  <fieldset className="grid gap-4 sm:grid-cols-2">
                    <legend className="mb-2 text-sm font-semibold">Plan</legend>
                    <FormField
                      control={form.control}
                      name="plan_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Plan</FormLabel>
                          <Select
                            value={field.value ?? NO_PLAN}
                            onValueChange={(v) => field.onChange(v === NO_PLAN ? undefined : v)}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {plans.plans.map((p) => (
                                <SelectItem key={p.code} value={p.code}>
                                  {p.name}
                                </SelectItem>
                              ))}
                              <SelectItem value={NO_PLAN}>Aún no lo sé</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="billing"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Forma de pago</FormLabel>
                          <Select value={field.value ?? 'monthly'} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="monthly">Mensual</SelectItem>
                              <SelectItem value="annual">Anual (2 meses gratis)</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    {plans.extras.length > 0 && (
                      <FormField
                        control={form.control}
                        name="extras"
                        render={({ field }) => (
                          <FormItem className="sm:col-span-2">
                            <FormLabel>Servicios opcionales</FormLabel>
                            <div className="space-y-2">
                              {plans.extras.map((extra) => {
                                const checked = (field.value ?? []).includes(extra.code);
                                const id = `extra-${extra.code}`;
                                return (
                                  <div key={extra.code} className="flex items-start gap-3">
                                    <Checkbox
                                      id={id}
                                      checked={checked}
                                      onCheckedChange={(v) =>
                                        field.onChange(
                                          v === true
                                            ? [...(field.value ?? []), extra.code]
                                            : (field.value ?? []).filter((c) => c !== extra.code),
                                        )
                                      }
                                    />
                                    <Label htmlFor={id} className="leading-snug font-normal">
                                      {extra.name}
                                      {currency && (
                                        <span className="text-muted-foreground">
                                          {' '}
                                          · {extraPriceLabel(extra, currency)}
                                        </span>
                                      )}
                                    </Label>
                                  </div>
                                );
                              })}
                            </div>
                          </FormItem>
                        )}
                      />
                    )}
                  </fieldset>
                )}

                <FormField
                  control={form.control}
                  name="demo_slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>¿Ya tienes un demo? (opcional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="miempresa-demo" autoCapitalize="none" spellCheck={false} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>¿Algo más que debamos saber? (opcional)</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <ConsentField control={form.control} />
                <Turnstile key={widget} action="lead" onToken={setToken} />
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
              <Button type="submit" form="lead-form" disabled={form.formState.isSubmitting || !token}>
                {form.formState.isSubmitting ? 'Enviando…' : 'Enviar solicitud'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
