import { useState } from 'react';
import { CheckIcon, MinusIcon } from 'lucide-react';
import {
  extraPriceLabel,
  featureCell,
  formatPlanPrice,
  freeMonths,
  type Billing,
  type PlanCurrency,
  type PublicPlan,
  type PublicPlans,
} from '@shared/plans';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import { cn } from '@client/lib/utils';
import { SectionHeader } from './SectionHeader';

export interface LeadIntent {
  plan?: string;
  billing?: Billing;
  extras?: string[];
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (b: Billing) => void }) {
  const option = (b: Billing, label: string) => (
    <button
      type="button"
      aria-pressed={value === b}
      onClick={() => onChange(b)}
      className={cn(
        'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
        value === b ? 'bg-background text-foreground shadow-sm' : 'text-foreground/80 hover:text-foreground',
      )}
    >
      {label}
    </button>
  );
  return (
    <div
      role="group"
      aria-label="Forma de pago"
      className="inline-flex rounded-full border border-sg-mint-border bg-sg-mint p-1"
    >
      {option('monthly', 'Mensual')}
      {option('annual', 'Anual · 2 meses gratis')}
    </div>
  );
}

function PlanCard({
  plan,
  currency,
  billing,
  onChoose,
}: {
  plan: PublicPlan;
  currency: PlanCurrency;
  billing: Billing;
  onChoose: () => void;
}) {
  const price = plan.prices[currency.code];
  const annual = billing === 'annual' && price?.annual != null;
  const muted = plan.isFeatured ? 'text-sg-mist' : 'text-muted-foreground';
  return (
    <div
      className={cn(
        'relative flex flex-col rounded-2xl border bg-card p-7',
        plan.isFeatured && 'border-sg-ink bg-sg-ink text-white shadow-2xl shadow-sg-ink/25 md:-my-3 md:py-10',
      )}
    >
      {plan.isFeatured && (
        <Badge className="absolute -top-3 left-7 bg-sg-coral font-bold text-sg-ink">El más elegido</Badge>
      )}
      <h3 className="text-lg font-bold">{plan.name}</h3>
      {plan.tagline && <p className={cn('mt-1 min-h-10 text-sm', muted)}>{plan.tagline}</p>}
      <div className="mt-6 mb-6">
        {price ? (
          <>
            <p className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold tracking-[-0.03em]">
                {formatPlanPrice(annual ? price.annual! : price.monthly, currency)}
              </span>
              <span className={cn('text-sm', muted)}>{annual ? '/año' : '/mes'}</span>
            </p>
            <p className={cn('mt-1 min-h-5 text-sm', muted)}>
              {annual
                ? `Equivale a ${formatPlanPrice(Math.round((price.annual! / 12) * 100) / 100, currency)}/mes${
                    freeMonths(price) > 0 ? ` · ${freeMonths(price)} meses gratis` : ''
                  }`
                : price.extraBranch != null
                  ? `+${formatPlanPrice(price.extraBranch, currency)}/mes por sede adicional`
                  : ''}
            </p>
          </>
        ) : (
          <p className="text-lg font-medium">Consúltanos</p>
        )}
      </div>
      <Button
        className={cn(
          'mt-auto font-semibold',
          plan.isFeatured
            ? 'bg-sg-green-light text-sg-ink hover:bg-sg-green-light/90'
            : 'border-sg-ink/20 hover:border-sg-green hover:bg-sg-mint',
        )}
        variant={plan.isFeatured ? 'default' : 'outline'}
        onClick={onChoose}
      >
        {plan.ctaLabel}
      </Button>
    </div>
  );
}

function Cell({ value }: { value: string | undefined }) {
  const cell = featureCell(value);
  if (cell.kind === 'yes')
    return (
      <>
        <CheckIcon className="mx-auto size-5 text-sg-green-text" aria-hidden />
        <span className="sr-only">Incluido</span>
      </>
    );
  if (cell.kind === 'no')
    return (
      <>
        <MinusIcon className="mx-auto size-5 text-muted-foreground" aria-hidden />
        <span className="sr-only">No incluido</span>
      </>
    );
  return <span className="text-sm">{cell.text}</span>;
}

/** Planes, comparativa y servicios opcionales (todo sale de la BD, D33). */
export function Pricing({
  plans,
  currency,
  onChoose,
}: {
  plans: PublicPlans;
  currency: PlanCurrency;
  onChoose: (intent: LeadIntent) => void;
}) {
  const [billing, setBilling] = useState<Billing>('monthly');
  if (!plans.plans.length) return null;

  return (
    <section id="planes" aria-labelledby="planes-title" className="scroll-mt-16 border-t py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center">
          <SectionHeader
            id="planes-title"
            eyebrow="Planes"
            title="Planes y precios"
            text="Sin permanencia y sin comisiones por reserva."
          />
          <div className="mt-8">
            <BillingToggle value={billing} onChange={setBilling} />
          </div>
        </div>

        <div
          className={cn(
            'mt-10 grid gap-6',
            plans.plans.length >= 3 ? 'md:grid-cols-3' : plans.plans.length === 2 ? 'md:grid-cols-2' : '',
          )}
        >
          {plans.plans.map((plan) => (
            <PlanCard
              key={plan.code}
              plan={plan}
              currency={currency}
              billing={billing}
              onChoose={() => onChoose({ plan: plan.code, billing })}
            />
          ))}
        </div>
        {currency.taxNote && <p className="mt-8 text-center text-sm text-muted-foreground">{currency.taxNote}</p>}

        {plans.features.length > 0 && (
          <div className="mt-16">
            <h3 className="text-center text-2xl font-extrabold tracking-[-0.02em]">Compara los planes</h3>
            <p className="mt-2 text-center text-sm text-muted-foreground sm:hidden">
              Desliza la tabla para ver todos los planes →
            </p>
            {/* En móvil la tabla se desplaza en horizontal: el contenedor debe poder enfocarse (axe). */}
            <div
              role="region"
              aria-label="Comparativa de planes"
              // Una región con scroll debe poder enfocarse para desplazarla con el teclado (WCAG 2.1.1).
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
              className="relative mt-6 overflow-x-auto rounded-xl border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <table className="w-full min-w-[34rem] table-fixed text-left">
                <caption className="sr-only">Qué incluye cada plan</caption>
                <thead>
                  <tr className="border-b">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 w-[36%] bg-card p-3 text-sm font-medium text-muted-foreground shadow-[6px_0_8px_-6px_rgb(14_26_43/0.2)] sm:w-2/5 sm:p-4 sm:shadow-none"
                    >
                      Incluye
                    </th>
                    {plans.plans.map((p) => (
                      <th
                        key={p.code}
                        scope="col"
                        className={cn(
                          'p-3 text-center font-semibold sm:p-4',
                          p.isFeatured && 'bg-sg-mint text-sg-green-text',
                        )}
                      >
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plans.features.map((f) => (
                    <tr key={f.label} className="border-b last:border-0">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-card p-3 text-sm font-normal shadow-[6px_0_8px_-6px_rgb(14_26_43/0.2)] sm:p-4 sm:shadow-none"
                      >
                        {f.label}
                      </th>
                      {plans.plans.map((p) => (
                        <td key={p.code} className={cn('p-3 text-center sm:p-4', p.isFeatured && 'bg-sg-mint/50')}>
                          <Cell value={f.values[p.code]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {plans.extras.length > 0 && (
          <div className="mt-16">
            <h3 className="text-center text-2xl font-extrabold tracking-[-0.02em]">Servicios opcionales</h3>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Te ayudamos a arrancar. Se contratan una sola vez, con cualquier plan.
            </p>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {plans.extras.map((extra) => (
                <div
                  key={extra.code}
                  className="flex flex-col rounded-2xl border bg-card p-6 transition-colors hover:border-sg-green/50"
                >
                  <h4 className="font-bold">{extra.name}</h4>
                  <p className="mt-1 text-lg font-extrabold text-sg-green-text">{extraPriceLabel(extra, currency)}</p>
                  {extra.description && (
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{extra.description}</p>
                  )}
                  {extra.note && <p className="mt-2 text-sm font-semibold text-sg-green-text">{extra.note}</p>}
                  <Button
                    variant="outline"
                    className="mt-4 border-sg-ink/20 font-semibold hover:border-sg-green hover:bg-sg-mint"
                    onClick={() => onChoose({ extras: [extra.code] })}
                  >
                    Lo quiero
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
