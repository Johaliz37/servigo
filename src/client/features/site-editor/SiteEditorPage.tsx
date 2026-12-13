/**
 * Constructor de sitios (fase 14, D32): `/admin/sitio`. El dueño diseña el portal público de su
 * subdominio y lo ve al instante. Panel de pestañas a la izquierda y, a la derecha, el mismo
 * renderizador del sitio publicado (`SiteFrame` en modo vista previa), en escritorio o en móvil
 * (390 px, por *container queries*, sin iframe).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLinkIcon, MonitorIcon, SmartphoneIcon } from 'lucide-react';
import { useBlocker } from 'react-router';
import { toast } from 'sonner';
import { branchPath, type PublicSite } from '@shared/public-site';
import { buildSitePage } from '@shared/site-builder/page';
import { markdownToPlain } from '@shared/site-builder/markdown';
import { Alert, AlertDescription, AlertTitle } from '@client/components/ui/alert';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/components/ui/tabs';
import { ConfirmDialog } from '@client/components/common/ConfirmDialog';
import { FullPageSpinner } from '@client/components/common/Spinner';
import { useCompany } from '@client/app/tenant-context';
import { messageOf } from '@client/lib/errors';
import { cleanupReplaced, mediaUrl } from '@client/lib/media';
import { supabase } from '@client/lib/supabase';
import { cn } from '@client/lib/utils';
import { RequireAction } from '@client/features/admin/RequireAction';
import { useCompanyRecord, useUpdateCompany, type CompanyRow } from '@client/features/content/api';
import { usePublicBranch, usePublicSite } from '@client/features/public/api';
import { SiteFrame } from '@client/features/site/SiteFrame';
import { publicMedia } from '@client/features/site/outlet';
import { SiteSections } from '@client/features/site/sections';
import {
  draftFromRecord,
  draftImages,
  draftToPatch,
  initialConfig,
  planOf,
  readBackup,
  recordImages,
  sameDraft,
  writeBackup,
  type DraftSource,
  type SiteDraft,
} from './draft';
import { JsonDialog } from './JsonDialog';
import { BrandPanel, FooterPanel, HeaderPanel, ThemePanel, TypographyPanel, type Update } from './panels';
import { SectionsPanel } from './SectionsPanel';

export function Component() {
  return (
    <RequireAction action="company.edit">
      <SiteEditorScreen />
    </RequireAction>
  );
}

function useGeneralAbout() {
  const company = useCompany();
  return useQuery({
    queryKey: ['about-general', company.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('about_sections')
        .select('title, body, is_visible')
        .eq('company_id', company.id)
        .is('branch_id', null)
        .maybeSingle();
      if (error) throw error;
      // Solo la sección visible pasa a «Sobre nosotros» (un borrador oculto no se publica), y como
      // texto plano: la sección del constructor no pinta Markdown.
      if (!data?.is_visible) return null;
      return { title: data.title, body: data.body ? markdownToPlain(data.body) : data.body };
    },
  });
}

function SiteEditorScreen() {
  const record = useCompanyRecord();
  const about = useGeneralAbout();
  const site = usePublicSite();
  if (record.isPending || about.isPending || site.isPending) return <FullPageSpinner />;
  if (record.isError) throw record.error;
  if (about.isError) throw about.error;
  if (site.isError) throw site.error;
  return <SiteEditor source={{ row: record.data, about: about.data }} site={site.data} />;
}

/** Valor del selector de vista previa para el inicio (Radix no admite un valor vacío). */
const HOME = '__inicio';

const TABS = [
  ['brand', 'Marca'],
  ['theme', 'Tema y colores'],
  ['type', 'Tipografía'],
  ['header', 'Encabezado'],
  ['sections', 'Secciones'],
  ['footer', 'Pie de página'],
] as const;

function SiteEditor({ source, site }: { source: DraftSource; site: PublicSite }) {
  const company = useCompany();
  const queryClient = useQueryClient();
  const save = useUpdateCompany();
  const [row, setRow] = useState<CompanyRow>(source.row);
  const baseline = useMemo(() => draftFromRecord({ row, about: source.about }), [row, source.about]);
  const [draft, setDraft] = useState<SiteDraft>(baseline);
  const [backup, setBackup] = useState(() => {
    const b = readBackup(company.id);
    return b && !sameDraft(b, baseline) ? b : null;
  });
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [jsonOpen, setJsonOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const plan = planOf(row);
  // Sin diseño publicado, el sitio usa la configuración genérica: «Guardar» publica la inicial.
  const unpublished = row.site_config === null;
  const changed = !sameDraft(draft, baseline);
  const dirty = unpublished || changed;
  const update: Update = (fn) => setDraft(fn);

  // Imágenes subidas en esta sesión: las que no queden en el sitio se borran del Storage.
  const uploaded = useRef(new Set<string>());
  useEffect(() => {
    const saved = new Set(recordImages(row));
    for (const p of draftImages(draft)) if (!saved.has(p)) uploaded.current.add(p);
  }, [draft, row]);

  // Respaldo local: si se cierra la pestaña sin guardar, se ofrece recuperar el borrador.
  useEffect(() => {
    if (backup) return;
    writeBackup(company.id, changed ? draft : null);
  }, [draft, changed, backup, company.id]);

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      changed && !save.isPending && currentLocation.pathname !== nextLocation.pathname,
  );

  // Vista previa: inicio o una sede (con una sola sede, esa).
  const branches = site.branches;
  const [previewSlug, setPreviewSlug] = useState<string | null>(branches.length === 1 ? branches[0]!.slug : null);
  const branch = usePublicBranch(previewSlug);
  const page = buildSitePage({
    site: {
      ...site,
      config: draft.config,
      plan,
      company: {
        ...site.company,
        name: draft.name,
        logo_path: draft.logoPath,
        hero_image_path: draft.legacyHeroPath,
        primary_color: draft.primary,
        secondary_color: draft.secondary,
        footer: draft.footer,
        contact: { email: draft.email || null, phone: draft.phone || null, whatsapp: draft.whatsapp || null },
      },
    },
    branch: branch.data ?? null,
    landingPath: previewSlug && branches.length > 1 ? branchPath(previewSlug) : '/',
    onLanding: true,
  });

  async function publish() {
    const check = draftToPatch(draft);
    if (!check.ok) {
      toast.error(check.message);
      return;
    }
    try {
      const before = [...recordImages(row), ...uploaded.current];
      const saved = await save.mutateAsync({ patch: check.patch });
      await cleanupReplaced(before, draftImages(draft)).catch(() => undefined);
      uploaded.current.clear();
      writeBackup(company.id, null);
      setRow(saved);
      setDraft(draftFromRecord({ row: saved, about: source.about }));
      await queryClient.invalidateQueries({ queryKey: ['public', company.id] });
      toast.success('Sitio guardado. Tus clientes ya ven los cambios.');
    } catch (error) {
      toast.error(messageOf(error));
    }
  }

  async function discard() {
    await cleanupReplaced([...uploaded.current], recordImages(row)).catch(() => undefined);
    uploaded.current.clear();
    writeBackup(company.id, null);
    setDraft(baseline);
  }

  return (
    <div className="-m-4 flex flex-col md:-m-6 lg:h-[calc(100svh-3.5rem)]">
      <div className="flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3">
        <div className="mr-auto flex items-center gap-2">
          <h1 className="text-lg font-semibold">Mi sitio web</h1>
          <Badge variant={plan === 'pro' ? 'default' : 'secondary'} title="El plan lo define Servigo">
            Plan {plan === 'pro' ? 'Pro' : 'Básica'}
          </Badge>
        </div>
        <div className="flex rounded-lg bg-muted p-0.5 lg:hidden" role="group" aria-label="Vista">
          {(['edit', 'preview'] as const).map((v) => (
            <Button
              key={v}
              size="sm"
              variant={view === v ? 'default' : 'ghost'}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v === 'edit' ? 'Editar' : 'Ver'}
            </Button>
          ))}
        </div>
        <div className="flex rounded-lg bg-muted p-0.5" role="group" aria-label="Dispositivo" data-tour="site-device">
          <Button
            size="sm"
            variant={device === 'desktop' ? 'default' : 'ghost'}
            aria-pressed={device === 'desktop'}
            onClick={() => setDevice('desktop')}
          >
            <MonitorIcon aria-hidden /> Escritorio
          </Button>
          <Button
            size="sm"
            variant={device === 'mobile' ? 'default' : 'ghost'}
            aria-pressed={device === 'mobile'}
            onClick={() => setDevice('mobile')}
          >
            <SmartphoneIcon aria-hidden /> Móvil
          </Button>
        </div>
        <Button size="sm" variant="outline" onClick={() => setJsonOpen(true)}>
          Configuración JSON
        </Button>
        <Button size="sm" variant="outline" onClick={() => setResetOpen(true)}>
          Restablecer
        </Button>
        {/* La demo del panel no tiene sitio público (fase 17, D35): solo la vista previa. */}
        {!company.isPanelDemo && (
          <Button size="sm" variant="outline" asChild>
            <a href="/" target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon aria-hidden /> Ver mi sitio<span className="sr-only"> (pestaña nueva)</span>
            </a>
          </Button>
        )}
        <Button size="sm" variant="outline" disabled={!changed || save.isPending} onClick={() => setDiscardOpen(true)}>
          Descartar
        </Button>
        <Button size="sm" data-tour="site-save" disabled={!dirty || save.isPending} onClick={() => void publish()}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>

      {unpublished && !backup && (
        <Alert className="m-4 mb-0 w-auto">
          <AlertTitle>Tu diseño aún no está publicado</AlertTitle>
          <AlertDescription>
            Partimos de un diseño con tus colores, tu descripción y tu texto de «Acerca de». Ajústalo y pulsa Guardar
            para publicarlo.
          </AlertDescription>
        </Alert>
      )}

      {backup && (
        <Alert className="m-4 mb-0 w-auto">
          <AlertTitle>Tienes cambios sin guardar de una sesión anterior</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            <span className="mr-auto">Puedes recuperarlos para seguir editando o descartarlos.</span>
            <Button
              size="sm"
              onClick={() => {
                setDraft(backup);
                setBackup(null);
              }}
            >
              Recuperar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                // Las imágenes que subió esa sesión y no están publicadas se borran del Storage (D22).
                void cleanupReplaced(draftImages(backup), recordImages(row)).catch(() => undefined);
                writeBackup(company.id, null);
                setBackup(null);
              }}
            >
              Descartar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <aside
          data-tour="site-panel"
          className={cn('flex min-h-0 flex-col border-r bg-background', view === 'preview' && 'max-lg:hidden')}
        >
          <Tabs defaultValue="brand" className="min-h-0 flex-1 gap-0">
            <TabsList
              variant="line"
              className="w-full shrink-0 justify-start overflow-x-auto border-b px-2 group-data-[orientation=horizontal]/tabs:h-11"
            >
              {TABS.map(([value, label]) => (
                <TabsTrigger key={value} value={value} className="flex-none">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-12">
              <TabsContent value="brand">
                <BrandPanel draft={draft} update={update} />
              </TabsContent>
              <TabsContent value="theme">
                <ThemePanel draft={draft} update={update} />
              </TabsContent>
              <TabsContent value="type">
                <TypographyPanel draft={draft} update={update} />
              </TabsContent>
              <TabsContent value="header">
                <HeaderPanel draft={draft} update={update} />
              </TabsContent>
              <TabsContent value="sections">
                <SectionsPanel draft={draft} update={update} plan={plan} />
              </TabsContent>
              <TabsContent value="footer">
                <FooterPanel draft={draft} update={update} />
              </TabsContent>
            </div>
          </Tabs>
        </aside>

        <section
          data-tour="site-preview"
          aria-label="Vista previa"
          className={cn('flex min-h-0 flex-col gap-2 bg-muted/40 p-3 md:p-4', view === 'edit' && 'max-lg:hidden')}
        >
          {branches.length > 1 && (
            <Select value={previewSlug ?? HOME} onValueChange={(v) => setPreviewSlug(v === HOME ? null : v)}>
              <SelectTrigger className="w-64 bg-background" aria-label="Página de la vista previa">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={HOME}>Inicio</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.slug} value={b.slug}>
                    Sede: {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div
            className={cn(
              'mx-auto flex min-h-[70svh] w-full flex-1 flex-col overflow-hidden rounded-xl border bg-background shadow-lg transition-[width] lg:min-h-0',
              device === 'mobile' && 'max-w-[390px]',
            )}
          >
            <div
              className="flex h-8 shrink-0 items-center gap-1.5 bg-neutral-800 px-3 text-xs text-neutral-300"
              aria-hidden
            >
              <i className="size-2.5 rounded-full bg-neutral-600" />
              <i className="size-2.5 rounded-full bg-neutral-600" />
              <i className="size-2.5 rounded-full bg-neutral-600" />
              <span className="ml-2 truncate rounded bg-neutral-900 px-3 py-0.5">{company.slug}.roquintech.com</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto" data-testid="site-preview">
              <SiteFrame
                page={page}
                logoUrl={mediaUrl(draft.logoPath)}
                landingPath={page.branch && branches.length > 1 ? branchPath(page.branch.branch.slug) : '/'}
                footer={draft.footer}
                mode="preview"
                className="min-h-full"
              >
                <SiteSections page={page} media={publicMedia} branches={branches} />
              </SiteFrame>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Vista previa: los enlaces no navegan. Guarda para publicar los cambios.
          </p>
        </section>
      </div>

      <JsonDialog open={jsonOpen} onOpenChange={setJsonOpen} draft={draft} companyId={company.id} onApply={setDraft} />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="¿Restablecer el diseño?"
        description="Vuelve al tema Clásico claro y a las secciones por defecto, con textos de ejemplo. Tus colores y datos de contacto se conservan. No se publica hasta que guardes."
        confirmLabel="Restablecer"
        destructive
        onConfirm={() => setDraft((d) => ({ ...d, config: initialConfig({ row, about: source.about }) }))}
      />
      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="¿Descartar los cambios?"
        description="El editor vuelve a lo que está publicado."
        confirmLabel="Descartar"
        destructive
        onConfirm={discard}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.state === 'blocked' && blocker.reset()}
        title="¿Salir sin guardar?"
        description="Tu borrador queda guardado en este navegador y podrás recuperarlo al volver."
        confirmLabel="Salir sin guardar"
        destructive
        onConfirm={() => {
          if (blocker.state === 'blocked') blocker.proceed();
        }}
      />
    </div>
  );
}
