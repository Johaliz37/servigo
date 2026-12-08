import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { BadgeCheckIcon, CalendarPlusIcon, ExternalLinkIcon, MoreHorizontalIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { baseSlugFromDemo, demoDaysLeft } from '@shared/demo';
import { companyOrigin, isValidSlug } from '@shared/tenant';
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
import { Input } from '@client/components/ui/input';
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { DataTable } from '@client/components/common/DataTable';
import { DateTimeInSede } from '@client/components/common/DateTimeInSede';
import { PageHeader } from '@client/components/common/PageHeader';
import { messageOf } from '@client/lib/errors';
import { ROOT_DOMAIN } from '@client/lib/platform';
import { useConsoleDemos, useDeleteDemo, useExtendDemo, useFormalizeDemo, type ConsoleDemo } from './api';
import { useCatalog } from './plans/api';

const urlOf = (slug: string) => companyOrigin(window.location.href, ROOT_DOMAIN, slug);
const TZ = 'America/Bogota';

function ExpiryBadge({ expiresAt }: { expiresAt: string }) {
  const left = demoDaysLeft(expiresAt);
  if (left === 0) return <Badge variant="destructive">Vencido</Badge>;
  return (
    <Badge variant={left <= 2 ? 'outline' : 'secondary'}>{left === 1 ? 'Queda 1 día' : `Quedan ${left} días`}</Badge>
  );
}

function ExtendDialog({ demo, onClose }: { demo: ConsoleDemo; onClose: () => void }) {
  const extend = useExtendDemo();
  const [days, setDays] = useState('7');
  const n = Number(days);
  const valid = Number.isInteger(n) && n >= 1 && n <= 90;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ampliar el demo</DialogTitle>
          <DialogDescription>
            {demo.name}: se suman días desde el vencimiento actual (o desde hoy, si ya venció).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="extend-days">Días</Label>
          <Input
            id="extend-days"
            type="number"
            min={1}
            max={90}
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
          <div className="flex gap-2">
            {[3, 7, 14, 30].map((d) => (
              <Button key={d} type="button" size="sm" variant="outline" onClick={() => setDays(String(d))}>
                +{d}
              </Button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!valid || extend.isPending}
            onClick={() =>
              extend.mutate(
                { id: demo.id, days: n },
                {
                  onSuccess: () => {
                    toast.success(`${demo.name}: ${n} días más`);
                    onClose();
                  },
                  onError: (e) => toast.error(messageOf(e)),
                },
              )
            }
          >
            Ampliar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FormalizeDialog({ demo, onClose }: { demo: ConsoleDemo; onClose: () => void }) {
  const formalize = useFormalizeDemo();
  const catalog = useCatalog();
  const plans = (catalog.data?.plans ?? []).filter((p) => p.is_active);
  const [plan, setPlan] = useState<string>('');
  const [slug, setSlug] = useState(baseSlugFromDemo(demo.slug));
  const chosen = plan || plans.find((p) => p.is_featured)?.code || plans[0]?.code || '';
  const valid = !!chosen && isValidSlug(slug);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Formalizar {demo.name}</DialogTitle>
          <DialogDescription>
            La empresa deja de ser demo y conserva todos sus datos. Su sitio pasa a la nueva dirección; el owner vuelve
            a iniciar sesión allí.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="formalize-plan">Plan</Label>
            <Select value={chosen} onValueChange={setPlan}>
              <SelectTrigger id="formalize-plan" className="w-full">
                <SelectValue placeholder={catalog.isPending ? 'Cargando…' : 'Elige un plan'} />
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.code} value={p.code}>
                    {p.name} · sitio {p.site_plan === 'pro' ? 'Pro' : 'Básica'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="formalize-slug">Subdominio</Label>
            <div className="flex items-center gap-1">
              <Input
                id="formalize-slug"
                value={slug}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
              />
              <span className="shrink-0 text-sm text-muted-foreground">.{ROOT_DOMAIN}</span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!valid || formalize.isPending}
            onClick={() =>
              formalize.mutate(
                { id: demo.id, plan: chosen, slug },
                {
                  onSuccess: (r) => {
                    toast.success(`${demo.name} ya es empresa: ${r.url}`);
                    // El owner aún no había aceptado: su enlace apuntaba al subdominio `-demo`.
                    if (r.invite?.emailSent)
                      toast.info(`Reenviamos la invitación a ${r.invite.email} con el subdominio nuevo`);
                    else if (r.invite)
                      toast.warning(`No se pudo reenviar la invitación a ${r.invite.email}: reenvíala desde Empresas`);
                    onClose();
                  },
                  onError: (e) => toast.error(messageOf(e)),
                },
              )
            }
          >
            {formalize.isPending ? 'Formalizando…' : 'Formalizar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ demo, onClose }: { demo: ConsoleDemo; onClose: () => void }) {
  const remove = useDeleteDemo();
  const [typed, setTyped] = useState('');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>¿Eliminar el demo {demo.name}?</DialogTitle>
          <DialogDescription>
            Se borran la empresa, sus reservas, sus imágenes y la cuenta del owner si no tiene otra empresa. No se puede
            deshacer.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="delete-slug">
            Escribe <strong>{demo.slug}</strong> para confirmar
          </Label>
          <Input id="delete-slug" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={typed !== demo.slug || remove.isPending}
            onClick={() =>
              remove.mutate(demo.id, {
                onSuccess: () => {
                  toast.success(`Demo ${demo.slug} eliminado`);
                  onClose();
                },
                onError: (e) => toast.error(messageOf(e)),
              })
            }
          >
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type Action = { kind: 'extend' | 'formalize' | 'delete'; demo: ConsoleDemo } | null;

/** Demos creados desde la landing (fase 15, D33). */
export function Component() {
  const demos = useConsoleDemos();
  const [action, setAction] = useState<Action>(null);
  const close = () => setAction(null);

  const columns: ColumnDef<ConsoleDemo>[] = [
    {
      accessorKey: 'name',
      header: 'Demo',
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.name}</span>
          <a
            href={urlOf(row.original.slug)}
            target="_blank"
            rel="noopener"
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            {row.original.slug}.{ROOT_DOMAIN}
          </a>
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contacto',
      cell: ({ row }) => (
        <div className="flex flex-col text-sm">
          <span>{row.original.contactName ?? '—'}</span>
          <span className="text-xs text-muted-foreground">{row.original.ownerEmail}</span>
          {row.original.phone && <span className="text-xs text-muted-foreground">{row.original.phone}</span>}
        </div>
      ),
    },
    {
      accessorKey: 'ownerJoined',
      header: 'Owner',
      cell: ({ row }) =>
        row.original.ownerJoined ? (
          <Badge variant="secondary">Entró</Badge>
        ) : (
          <Badge variant="outline">Pendiente</Badge>
        ),
    },
    {
      accessorKey: 'expiresAt',
      header: 'Vence',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <ExpiryBadge expiresAt={row.original.expiresAt} />
          <span className="text-xs text-muted-foreground">
            <DateTimeInSede value={row.original.expiresAt} timeZone={TZ} pattern="d MMM, HH:mm" />
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'bookingsCount',
      header: 'Reservas',
      cell: ({ row }) => <span className="tabular-nums">{row.original.bookingsCount}</span>,
    },
    {
      accessorKey: 'createdAt',
      header: 'Creado',
      cell: ({ row }) => <DateTimeInSede value={row.original.createdAt} timeZone={TZ} pattern="d MMM yyyy" />,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const d = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Acciones para ${d.name}`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a href={urlOf(d.slug)} target="_blank" rel="noopener">
                  <ExternalLinkIcon aria-hidden /> Abrir sitio
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setAction({ kind: 'extend', demo: d })}>
                <CalendarPlusIcon aria-hidden /> Ampliar días
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setAction({ kind: 'formalize', demo: d })}>
                <BadgeCheckIcon aria-hidden /> Formalizar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setAction({ kind: 'delete', demo: d })}>
                <Trash2Icon aria-hidden /> Eliminar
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
        title="Demos"
        description="Empresas de prueba creadas desde la landing: 7 días, plan Pro y 3 reservas por día."
      />
      <DataTable
        columns={columns}
        data={demos.data ?? []}
        loading={demos.isPending}
        empty={demos.isError ? messageOf(demos.error) : 'Aún no hay demos.'}
        getRowId={(d) => d.id}
      />
      {action?.kind === 'extend' && <ExtendDialog demo={action.demo} onClose={close} />}
      {action?.kind === 'formalize' && <FormalizeDialog demo={action.demo} onClose={close} />}
      {action?.kind === 'delete' && <DeleteDialog demo={action.demo} onClose={close} />}
    </>
  );
}
