import { useMemo, useState, type ReactNode } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Building2Icon, EyeIcon, MoreHorizontalIcon, PhoneCallIcon, XCircleIcon } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { LEAD_STATUS_LABELS, LEAD_STATUSES, type LeadStatus } from '@shared/platform';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@client/components/ui/dropdown-menu';
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Textarea } from '@client/components/ui/textarea';
import { DataTable } from '@client/components/common/DataTable';
import { DateTimeInSede } from '@client/components/common/DateTimeInSede';
import { PageHeader } from '@client/components/common/PageHeader';
import { messageOf } from '@client/lib/errors';
import { useConsoleLeads, useSetCompanyPlan, useUpdateLead, type ConsoleLead } from './api';
import { CreateCompanyDialog } from './CreateCompanyDialog';
import { useCatalog } from './plans/api';

const TZ = 'America/Bogota';
const ALL = 'all';

const STATUS_VARIANT: Record<LeadStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  new: 'default',
  contacted: 'secondary',
  converted: 'outline',
  discarded: 'destructive',
};

/** Zona y moneda de la empresa nueva según el país de la solicitud. */
function companyDefaults(lead: ConsoleLead) {
  const co = lead.country === 'CO' || lead.currency === 'COP';
  return {
    name: lead.business_name,
    slug: lead.desired_slug ?? '',
    ownerEmail: lead.email,
    timezone: co ? 'America/Bogota' : 'Europe/Madrid',
    currency: lead.currency ?? (co ? 'COP' : 'EUR'),
  };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children || '—'}</dd>
    </div>
  );
}

function LeadDetail({
  lead,
  planName,
  extraName,
  onClose,
  onCreate,
}: {
  lead: ConsoleLead;
  planName: (code: string | null) => string;
  extraName: (code: string) => string;
  onClose: () => void;
  onCreate: () => void;
}) {
  const update = useUpdateLead();
  const [status, setStatus] = useState(lead.status as LeadStatus);
  const [notes, setNotes] = useState(lead.notes ?? '');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{lead.business_name}</DialogTitle>
          <DialogDescription>
            {lead.kind === 'demo' ? 'Demo creado' : 'Solicitud de empresa'} el{' '}
            <DateTimeInSede value={lead.created_at} timeZone={TZ} pattern="d MMM yyyy, HH:mm" />
          </DialogDescription>
        </DialogHeader>
        <dl className="space-y-2">
          <Field label="Contacto">{lead.contact_name}</Field>
          <Field label="Correo">
            <a href={`mailto:${lead.email}`} className="underline">
              {lead.email}
            </a>
          </Field>
          <Field label="Teléfono">
            {lead.phone && (
              <a
                href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {lead.phone}
              </a>
            )}
          </Field>
          <Field label="País / ciudad">{[lead.country, lead.city].filter(Boolean).join(' · ')}</Field>
          <Field label="Sector">{lead.sector}</Field>
          <Field label="Subdominio">{lead.desired_slug}</Field>
          <Field label="Plan">
            {lead.plan_code
              ? `${planName(lead.plan_code)}${lead.billing ? ` · ${lead.billing === 'annual' ? 'anual' : 'mensual'}` : ''}`
              : ''}
          </Field>
          <Field label="Extras">{lead.extras.map(extraName).join(', ')}</Field>
          <Field label="Sedes">{lead.branches_count?.toString()}</Field>
          <Field label="Moneda">{lead.currency}</Field>
          <Field label="Demo">{lead.demo_slug}</Field>
          <Field label="Mensaje">{lead.message && <span className="whitespace-pre-wrap">{lead.message}</span>}</Field>
        </dl>
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <div className="space-y-2">
            <Label htmlFor="lead-status">Estado</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
              <SelectTrigger id="lead-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEAD_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {LEAD_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lead-notes">Notas internas</Label>
            <Textarea id="lead-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {lead.converted_company_id ? (
            <Button variant="outline" asChild>
              {/* Solo un demo sin formalizar sigue en Demos; el resto ya es empresa. */}
              {lead.kind === 'demo' && lead.status !== 'converted' ? (
                <Link to="/console/demos">Ver en Demos</Link>
              ) : (
                <Link to="/console/companies">Ver en Empresas</Link>
              )}
            </Button>
          ) : (
            <Button variant="outline" onClick={onCreate}>
              <Building2Icon aria-hidden /> Crear empresa
            </Button>
          )}
          <Button
            disabled={update.isPending}
            onClick={() =>
              update.mutate(
                { id: lead.id, status, notes: notes.trim() || null },
                {
                  onSuccess: () => {
                    toast.success('Solicitud guardada');
                    onClose();
                  },
                  onError: (e) => toast.error(messageOf(e)),
                },
              )
            }
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Solicitudes de la landing: demos y «Quiero mi empresa con Servigo» (fase 15). */
export function Component() {
  const leads = useConsoleLeads();
  const catalog = useCatalog();
  const update = useUpdateLead();
  const setPlan = useSetCompanyPlan();
  const [filter, setFilter] = useState<LeadStatus | typeof ALL>('new');
  const [viewing, setViewing] = useState<ConsoleLead | null>(null);
  const [creating, setCreating] = useState<ConsoleLead | null>(null);

  const planName = (code: string | null) =>
    (code && catalog.data?.plans.find((p) => p.code === code)?.name) || code || '';
  const extraName = (code: string) => catalog.data?.extras.find((e) => e.code === code)?.name ?? code;

  const data = useMemo(
    () => (leads.data ?? []).filter((l) => filter === ALL || l.status === filter),
    [leads.data, filter],
  );

  const setStatus = (lead: ConsoleLead, status: LeadStatus) =>
    update.mutate(
      { id: lead.id, status },
      {
        onSuccess: () => toast.success(`${lead.business_name}: ${LEAD_STATUS_LABELS[status].toLowerCase()}`),
        onError: (e) => toast.error(messageOf(e)),
      },
    );

  const columns: ColumnDef<ConsoleLead>[] = [
    {
      accessorKey: 'created_at',
      header: 'Fecha',
      cell: ({ row }) => <DateTimeInSede value={row.original.created_at} timeZone={TZ} pattern="d MMM, HH:mm" />,
    },
    {
      accessorKey: 'business_name',
      header: 'Negocio',
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.business_name}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.kind === 'demo' ? 'Demo' : 'Empresa'}
            {row.original.desired_slug ? ` · ${row.original.desired_slug}` : ''}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'contact_name',
      header: 'Contacto',
      cell: ({ row }) => (
        <div className="flex flex-col text-sm">
          <span>{row.original.contact_name}</span>
          <span className="text-xs text-muted-foreground">{row.original.email}</span>
        </div>
      ),
    },
    {
      accessorKey: 'plan_code',
      header: 'Plan',
      cell: ({ row }) => (
        <div className="flex flex-col text-sm">
          <span>{planName(row.original.plan_code) || '—'}</span>
          {row.original.extras.length > 0 && (
            <span className="text-xs text-muted-foreground">+ {row.original.extras.map(extraName).join(', ')}</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Estado',
      cell: ({ row }) => {
        const s = row.original.status as LeadStatus;
        return <Badge variant={STATUS_VARIANT[s]}>{LEAD_STATUS_LABELS[s]}</Badge>;
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const l = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Acciones para ${l.business_name}`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setViewing(l)}>
                <EyeIcon aria-hidden /> Ver detalle
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setStatus(l, 'contacted')}>
                <PhoneCallIcon aria-hidden /> Marcar contactada
              </DropdownMenuItem>
              {!l.converted_company_id && (
                <DropdownMenuItem onSelect={() => setCreating(l)}>
                  <Building2Icon aria-hidden /> Crear empresa
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setStatus(l, 'discarded')}>
                <XCircleIcon aria-hidden /> Descartar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Solicitudes"
        description="Lo que llega desde la landing: demos creados y pedidos de «Quiero mi empresa con Servigo»."
        actions={
          <Select value={filter} onValueChange={(v) => setFilter(v as LeadStatus | typeof ALL)}>
            <SelectTrigger className="w-40" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {LEAD_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {LEAD_STATUS_LABELS[s]}s
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <DataTable
        columns={columns}
        data={data}
        loading={leads.isPending}
        empty={leads.isError ? messageOf(leads.error) : 'No hay solicitudes con este estado.'}
        getRowId={(l) => l.id}
      />
      {viewing && (
        <LeadDetail
          lead={viewing}
          planName={planName}
          extraName={extraName}
          onClose={() => setViewing(null)}
          onCreate={() => {
            setCreating(viewing);
            setViewing(null);
          }}
        />
      )}
      {creating && (
        <CreateCompanyDialog
          key={creating.id}
          open
          onOpenChange={(o) => !o && setCreating(null)}
          initial={companyDefaults(creating)}
          onCreated={(result) => {
            update.mutate({ id: creating.id, status: 'converted', converted_company_id: result.companyId });
            // El plan del sitio sale del plan comercial pedido (Pro y Multisede = sitio Pro).
            const plan = catalog.data?.plans.find((p) => p.code === creating.plan_code);
            if (plan?.site_plan === 'pro') setPlan.mutate({ id: result.companyId, plan: 'pro' });
          }}
        />
      )}
    </>
  );
}
