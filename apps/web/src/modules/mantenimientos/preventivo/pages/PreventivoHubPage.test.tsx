import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PageResponse } from "@/shared/types/api.types"

import {
  listPlanesMantenimiento,
  type PlanMantenimiento,
} from "../../plan-mantenimiento/api/plan-mantenimiento.service"
import {
  evaluarTodasProgramaciones,
  getProgramaciones,
  type ProgramacionMantenimiento,
} from "../../programacion-mantenimiento/api/programacion-mantenimiento.service"
import {
  generarOrdenTrabajoDesdeProgramacion,
  getConfiguracionPreventiva,
  listPreventivoHistorico,
  updateConfiguracionPreventiva,
  type ConfiguracionPreventiva,
  type PreventivoHistorialItem,
} from "../api/preventivo.service"
import { PreventivoHubPage } from "./PreventivoHubPage"

const { navigateMock, toastSuccess, toastError } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>()
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccess,
    error: toastError,
  },
}))

vi.mock("../../plan-mantenimiento/api/plan-mantenimiento.service", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../plan-mantenimiento/api/plan-mantenimiento.service")
    >()
  return {
    ...actual,
    listPlanesMantenimiento: vi.fn(),
  }
})

vi.mock(
  "../../programacion-mantenimiento/api/programacion-mantenimiento.service",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../programacion-mantenimiento/api/programacion-mantenimiento.service")
      >()
    return {
      ...actual,
      getProgramaciones: vi.fn(),
      evaluarTodasProgramaciones: vi.fn(),
    }
  },
)

vi.mock("../api/preventivo.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/preventivo.service")>()
  return {
    ...actual,
    getConfiguracionPreventiva: vi.fn(),
    updateConfiguracionPreventiva: vi.fn(),
    listPreventivoHistorico: vi.fn(),
    generarOrdenTrabajoDesdeProgramacion: vi.fn(),
  }
})

function buildPage<T>(content: T[]): PageResponse<T> {
  return {
    content,
    page: 0,
    size: content.length || 20,
    totalElements: content.length,
    totalPages: content.length > 0 ? 1 : 0,
    first: true,
    last: true,
    empty: content.length === 0,
  }
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { Wrapper }
}

const PLANES_MOCK: PlanMantenimiento[] = [
  {
    id: "plan-1",
    codigo: "PREV-VEH-5K",
    nombre: "Servicio 5,000 km Camionetas",
    descripcion: "Cambio de aceite, filtros y revisión de frenos",
    tipoActivoId: "ta-1",
    tipoActivoNombre: "Vehículo Liviano",
    totalActividades: 4,
    createdAt: "2026-10-01T10:00:00",
    updatedAt: "2026-11-10T14:30:00",
    createdBy: "admin",
    updatedBy: "admin",
  },
]

const PROGRAMACIONES_MOCK: ProgramacionMantenimiento[] = [
  {
    id: "prog-1",
    planMantenimientoActivoId: "pma-1",
    activo: true,
    planActivo: {
      id: "pma-1",
      planMantenimientoId: "plan-1",
      planCodigo: "PREV-VEH-5K",
      planNombre: "Servicio 5,000 km Camionetas",
      activoId: "act-1",
      activoCodigo: "VEH-101",
      activoNombre: "Hilux Operativa 01",
      tipoActivoNombre: "Vehículo Liviano",
      estadoActivo: true,
    },
    criterios: [
      {
        id: "crit-1",
        programacionMantenimientoId: "prog-1",
        tipoCriterio: "KILOMETRAJE",
        intervaloUso: 5000,
        proximoValorUso: 15000,
        valorActualUso: 15400,
        activo: true,
      },
    ],
  },
]

const HISTORICO_MOCK: PreventivoHistorialItem[] = [
  {
    id: "hist-1",
    programacionMantenimientoId: "prog-1",
    planMantenimientoId: "plan-1",
    planCodigo: "PREV-VEH-5K",
    planNombre: "Servicio 5,000 km Camionetas",
    activoId: "act-1",
    activoCodigo: "VEH-101",
    activoNombre: "Hilux Operativa 01",
    solicitudMantenimientoId: "sol-1",
    solicitudNumero: "SOL-2026-0042",
    ordenTrabajoId: null,
    tipoCriterioDisparador: "KILOMETRAJE",
    valorDisparador: "15,400 km",
    valorLimite: "15,000 km",
    fechaDisparo: "2026-11-20T08:15:00",
    completado: false,
    fechaServicio: null,
    valorUsoServicio: null,
    observacion: "Ciclo automático por odómetro",
  },
]

const CONFIG_MOCK: ConfiguracionPreventiva = {
  id: "cfg-1",
  diasAnticipacionAlerta: 15,
  kmAnticipacionAlerta: 500,
  horasAnticipacionAlerta: 50,
  evaluacionAutomaticaHabilitada: true,
  cronEvaluacion: "0 0 6 * * *",
  createdAt: "2026-01-01T00:00:00",
  updatedAt: "2026-11-01T09:00:00",
  createdBy: "system",
  updatedBy: "admin",
}

describe("PreventivoHubPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(listPlanesMantenimiento).mockResolvedValue(buildPage(PLANES_MOCK))
    vi.mocked(getProgramaciones).mockResolvedValue(
      buildPage(PROGRAMACIONES_MOCK),
    )
    vi.mocked(listPreventivoHistorico).mockResolvedValue(buildPage(HISTORICO_MOCK))
    vi.mocked(getConfiguracionPreventiva).mockResolvedValue(CONFIG_MOCK)
    vi.mocked(updateConfiguracionPreventiva).mockResolvedValue(CONFIG_MOCK)
    vi.mocked(evaluarTodasProgramaciones).mockResolvedValue({
      totalEvaluadas: 1,
      cumplieronCriterio: 1,
      solicitudesGeneradas: 0,
      yaExistiaSolicitudAbierta: 0,
      errores: 0,
      evaluaciones: [],
    })
    vi.mocked(generarOrdenTrabajoDesdeProgramacion).mockResolvedValue({
      id: "ot-1",
      numero: "OT-2026-099",
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("renderiza PageShell sin bloqueo de scroll, muestra planes y permite navegar por teclado entre pestañas", async () => {
    const user = userEvent.setup()
    const { Wrapper } = createWrapper()
    const { container } = render(<PreventivoHubPage />, { wrapper: Wrapper })

    const pageShell = container.firstElementChild as HTMLElement
    expect(pageShell.className).toContain("flex-1")
    expect(pageShell.className).not.toContain("overflow-hidden")

    expect(
      await screen.findByText("Servicio 5,000 km Camionetas"),
    ).toBeInTheDocument()
    expect(screen.getByText("1 equipo")).toBeInTheDocument()

    const tablist = screen.getByRole("tablist")
    const planesTab = within(tablist).getByRole("tab", { name: /1\. planes/i })
    const segTab = within(tablist).getByRole("tab", { name: /2\. seguimiento/i })

    planesTab.focus()
    await user.keyboard("{ArrowRight}")
    expect(segTab).toHaveAttribute("aria-selected", "true")
    expect(document.activeElement).toBe(segTab)

    expect(await screen.findByText("Hilux Operativa 01")).toBeInTheDocument()
    expect(screen.getByText(/rebasado por 400 km/i)).toBeInTheDocument()
  })

  it("permite generar OT desde seguimiento, consultar histórico con trazabilidad y validar/guardar configuración", async () => {
    const user = userEvent.setup()
    const { Wrapper } = createWrapper()
    render(<PreventivoHubPage />, { wrapper: Wrapper })

    // Ir a Seguimiento y generar OT
    await user.click(screen.getByRole("tab", { name: /2\. seguimiento/i }))
    const otButton = await screen.findByRole("button", { name: /generar ot/i })
    await user.click(otButton)

    await waitFor(() => {
      expect(generarOrdenTrabajoDesdeProgramacion).toHaveBeenCalledWith("prog-1")
    })
    expect(toastSuccess).toHaveBeenCalledWith("Orden de Trabajo OT-2026-099 generada")

    // Ir a Histórico y verificar trazabilidad
    await user.click(screen.getByRole("tab", { name: /3\. histórico/i }))
    expect(await screen.findByText("SOL-2026-0042")).toBeInTheDocument()
    expect(screen.getByText("15,400 km")).toBeInTheDocument()

    // Ir a Configurar, validar error inline y guardar cambios válidos
    await user.click(screen.getByRole("tab", { name: /4\. configurar/i }))
    const diasInput = await screen.findByLabelText(/días antes de vencer/i)
    await user.clear(diasInput)
    await user.type(diasInput, "0")
    await user.click(screen.getByRole("button", { name: /guardar configuración/i }))

    expect(await screen.findByText("Debe ser al menos 1 día")).toBeInTheDocument()
    expect(diasInput).toHaveAttribute("aria-invalid", "true")

    await user.click(screen.getByRole("button", { name: "30 d" }))
    expect(screen.queryByText("Debe ser al menos 1 día")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /guardar configuración/i }))
    await waitFor(() => {
      expect(updateConfiguracionPreventiva).toHaveBeenCalledWith({
        diasAnticipacionAlerta: 30,
        kmAnticipacionAlerta: 500,
        horasAnticipacionAlerta: 50,
        evaluacionAutomaticaHabilitada: true,
        cronEvaluacion: "0 0 6 * * *",
      })
    })
  })
})
