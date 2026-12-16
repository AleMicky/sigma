import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { getErrorMessage } from "@/shared/api"
import { PageShell } from "@/shared/components/page-shell"

import { planMantenimientoKeys } from "../../plan-mantenimiento/api/plan-mantenimiento.keys"
import { planMantenimientoQueries } from "../../plan-mantenimiento/api/plan-mantenimiento.queries"
import type { PlanMantenimiento } from "../../plan-mantenimiento/api/plan-mantenimiento.service"
import { PlanMantenimientoDetailSheet } from "../../plan-mantenimiento/components/PlanMantenimientoDetailSheet"
import { programacionMantenimientoKeys } from "../../programacion-mantenimiento/api/programacion-mantenimiento.keys"
import { useProgramaciones } from "../../programacion-mantenimiento/api/programacion-mantenimiento.queries"
import { evaluarTodasProgramaciones } from "../../programacion-mantenimiento/api/programacion-mantenimiento.service"
import {
  construirFilasSeguimiento,
  filtrarFilasSeguimiento,
  type FiltroAlertaSeguimiento,
  type FiltroCriterioSeguimiento,
} from "../../programacion-mantenimiento/lib/seguimiento-alertas"
import { preventivoKeys, preventivoQueries } from "../api/preventivo.queries"
import {
  generarOrdenTrabajoDesdeProgramacion,
  updateConfiguracionPreventiva,
  type ConfiguracionPreventivaPayload,
} from "../api/preventivo.service"
import { PreventivoConfiguracionTab } from "../components/PreventivoConfiguracionTab"
import { PreventivoHistoricoTab } from "../components/PreventivoHistoricoTab"
import { PreventivoHubHeader } from "../components/PreventivoHubHeader"
import { PreventivoPlanesTab } from "../components/PreventivoPlanesTab"
import { PreventivoSeguimientoTab } from "../components/PreventivoSeguimientoTab"
import { computePreventivoKpis, type HubTab } from "../lib/preventivo-hub.utils"

export function PreventivoHubPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [tab, setTab] = useState<HubTab>("planes")
  const [segSearch, setSegSearch] = useState("")
  const [segAlerta, setSegAlerta] = useState<FiltroAlertaSeguimiento>("TODOS")
  const [segCriterio, setSegCriterio] = useState<FiltroCriterioSeguimiento>("TODOS")

  const [histPage, setHistPage] = useState(0)
  const [histQuery, setHistQuery] = useState("")
  const [histCompletado, setHistCompletado] = useState<
    "todos" | "pendientes" | "completados"
  >("todos")
  const [histCriterio, setHistCriterio] =
    useState<FiltroCriterioSeguimiento>("TODOS")

  const [inspectedPlan, setInspectedPlan] = useState<{
    plan: PlanMantenimiento
    initialTab: "actividades" | "activos"
  } | null>(null)

  const planesQuery = useQuery(
    planMantenimientoQueries.list({
      page: 0,
      size: 50,
      sortBy: "nombre",
      direction: "ASC",
    }),
  )
  const programacionesQuery = useProgramaciones({
    activo: true,
    page: 0,
    size: 50,
    sortBy: "id",
    direction: "ASC",
  })
  const historicoQuery = useQuery(
    preventivoQueries.historico({
      page: histPage,
      size: 20,
      ...(histQuery.trim() ? { q: histQuery.trim() } : {}),
      ...(histCriterio !== "TODOS" ? { tipoCriterio: histCriterio } : {}),
      ...(histCompletado === "todos"
        ? {}
        : { completado: histCompletado === "completados" }),
    }),
  )
  const configQuery = useQuery(preventivoQueries.configuracion())

  const programaciones = useMemo(
    () => programacionesQuery.data?.content ?? [],
    [programacionesQuery.data?.content],
  )

  const equiposPorPlan = useMemo(() => {
    const map = new Map<string, Set<string>>()
    for (const prog of programaciones) {
      const planCodigo = prog.planActivo?.planCodigo
      const activoKey = prog.planActivo?.activoCodigo ?? prog.id
      if (!planCodigo) continue
      const current = map.get(planCodigo) ?? new Set<string>()
      current.add(activoKey)
      map.set(planCodigo, current)
    }
    const counts = new Map<string, number>()
    for (const [codigo, set] of map.entries()) {
      counts.set(codigo, set.size)
    }
    return counts
  }, [programaciones])

  const todasFilas = useMemo(
    () => construirFilasSeguimiento(programaciones),
    [programaciones],
  )

  const kpis = useMemo(() => computePreventivoKpis(todasFilas), [todasFilas])

  const filasSeguimiento = useMemo(
    () =>
      filtrarFilasSeguimiento(todasFilas, {
        q: segSearch,
        filtroAlerta: segAlerta,
        filtroCriterio: segCriterio,
      }),
    [todasFilas, segSearch, segAlerta, segCriterio],
  )

  const saveConfigMutation = useMutation({
    mutationFn: (payload: ConfiguracionPreventivaPayload) =>
      updateConfiguracionPreventiva(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: preventivoKeys.configuracion() })
      toast.success("Configuración preventiva actualizada")
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const evaluarTodasMutation = useMutation({
    mutationFn: evaluarTodasProgramaciones,
    onSuccess: async (res) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: programacionMantenimientoKeys.all }),
        queryClient.invalidateQueries({ queryKey: preventivoKeys.all }),
      ])
      toast.success(
        `Evaluación completada: ${res.totalEvaluadas} revisadas, ${res.cumplieronCriterio} cumplieron criterio`,
      )
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const generarOtMutation = useMutation({
    mutationFn: (programacionId: string) =>
      generarOrdenTrabajoDesdeProgramacion(programacionId),
    onSuccess: async (ot) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: programacionMantenimientoKeys.all }),
        queryClient.invalidateQueries({ queryKey: preventivoKeys.all }),
      ])
      toast.success(`Orden de Trabajo ${ot.numero} generada`)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  async function handleRefreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: planMantenimientoKeys.all }),
      queryClient.invalidateQueries({ queryKey: programacionMantenimientoKeys.all }),
      queryClient.invalidateQueries({ queryKey: preventivoKeys.all }),
    ])
  }

  function goToNuevoPlan() {
    void navigate({ to: "/mantenimientos/planes-mantenimiento/nuevo" })
  }

  function goToEditarPlan(planId: string) {
    void navigate({
      to: "/mantenimientos/planes-mantenimiento/$planId/editar",
      params: { planId },
    })
  }

  const planes = planesQuery.data?.content ?? []
  const isRefreshing =
    planesQuery.isFetching ||
    programacionesQuery.isFetching ||
    historicoQuery.isFetching ||
    configQuery.isFetching

  return (
    <PageShell size="full" padding="compact" layout="auto" className="space-y-5 pb-10">
      <PreventivoHubHeader
        activeTab={tab}
        onTabChange={setTab}
        planesCount={planesQuery.data?.totalElements ?? planes.length}
        seguimientoCount={todasFilas.length}
        historicoCount={historicoQuery.data?.totalElements}
        criticosCount={kpis.criticos}
        porcentajeSalud={kpis.porcentajeSalud}
        autoEvalHabilitada={configQuery.data?.evaluacionAutomaticaHabilitada}
        isRefreshing={isRefreshing}
        onRefreshAll={() => void handleRefreshAll()}
        onCreatePlan={goToNuevoPlan}
      />

      {tab === "planes" && (
        <section
          id="preventivo-panel-planes"
          role="tabpanel"
          aria-labelledby="preventivo-tab-planes"
        >
          <PreventivoPlanesTab
            planes={planes}
            equiposPorPlan={equiposPorPlan}
            isLoading={planesQuery.isLoading}
            isError={planesQuery.isError}
            errorMessage={
              planesQuery.isError ? getErrorMessage(planesQuery.error) : undefined
            }
            onRetry={() => void planesQuery.refetch()}
            onCreatePlan={goToNuevoPlan}
            onEditPlan={goToEditarPlan}
            onInspectPlan={(plan, initialTab = "actividades") =>
              setInspectedPlan({ plan, initialTab })
            }
          />
        </section>
      )}

      {tab === "seguimiento" && (
        <section
          id="preventivo-panel-seguimiento"
          role="tabpanel"
          aria-labelledby="preventivo-tab-seguimiento"
        >
          <PreventivoSeguimientoTab
            todasFilasCount={todasFilas.length}
            filasSeguimiento={filasSeguimiento}
            kpis={kpis}
            segSearch={segSearch}
            onSegSearchChange={setSegSearch}
            segAlerta={segAlerta}
            onSegAlertaChange={setSegAlerta}
            segCriterio={segCriterio}
            onSegCriterioChange={setSegCriterio}
            isLoading={programacionesQuery.isLoading}
            isError={programacionesQuery.isError}
            errorMessage={
              programacionesQuery.isError
                ? getErrorMessage(programacionesQuery.error)
                : undefined
            }
            onRetry={() => void programacionesQuery.refetch()}
            isEvaluatingAll={evaluarTodasMutation.isPending}
            onEvaluarTodas={() => evaluarTodasMutation.mutate()}
            pendingOtProgramacionId={
              generarOtMutation.isPending ? (generarOtMutation.variables ?? null) : null
            }
            onGenerarOt={(programacionId) => generarOtMutation.mutate(programacionId)}
          />
        </section>
      )}

      {tab === "historico" && (
        <section
          id="preventivo-panel-historico"
          role="tabpanel"
          aria-labelledby="preventivo-tab-historico"
        >
          <PreventivoHistoricoTab
            historicoPage={historicoQuery.data}
            histQuery={histQuery}
            onHistQueryChange={(v) => {
              setHistQuery(v)
              setHistPage(0)
            }}
            histCompletado={histCompletado}
            onHistCompletadoChange={(v) => {
              setHistCompletado(v)
              setHistPage(0)
            }}
            histCriterio={histCriterio}
            onHistCriterioChange={(v) => {
              setHistCriterio(v)
              setHistPage(0)
            }}
            onPageChange={setHistPage}
            isLoading={historicoQuery.isLoading}
            isError={historicoQuery.isError}
            errorMessage={
              historicoQuery.isError
                ? getErrorMessage(historicoQuery.error)
                : undefined
            }
            onRetry={() => void historicoQuery.refetch()}
          />
        </section>
      )}

      {tab === "configurar" && (
        <section
          id="preventivo-panel-configurar"
          role="tabpanel"
          aria-labelledby="preventivo-tab-configurar"
        >
          <PreventivoConfiguracionTab
            config={configQuery.data}
            isLoading={configQuery.isLoading}
            isError={configQuery.isError}
            errorMessage={
              configQuery.isError ? getErrorMessage(configQuery.error) : undefined
            }
            onRetry={() => void configQuery.refetch()}
            isSaving={saveConfigMutation.isPending}
            onSave={async (payload) => {
              await saveConfigMutation.mutateAsync(payload)
            }}
          />
        </section>
      )}

      <PlanMantenimientoDetailSheet
        open={inspectedPlan !== null}
        onOpenChange={(open) => {
          if (!open) setInspectedPlan(null)
        }}
        plan={inspectedPlan?.plan ?? null}
        initialTab={inspectedPlan?.initialTab}
        onEditPlan={(plan) => {
          setInspectedPlan(null)
          goToEditarPlan(plan.id)
        }}
      />
    </PageShell>
  )
}
