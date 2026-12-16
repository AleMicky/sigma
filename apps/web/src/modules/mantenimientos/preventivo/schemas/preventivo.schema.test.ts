import { describe, expect, it } from "vitest"

import {
  computePreventivoKpis,
  describeCronExpression,
} from "../lib/preventivo-hub.utils"
import { configuracionPreventivaSchema } from "./preventivo.schema"

describe("configuracionPreventivaSchema", () => {
  it("acepta umbrales válidos", () => {
    const res = configuracionPreventivaSchema.safeParse({
      diasAnticipacionAlerta: 15,
      kmAnticipacionAlerta: 500,
      horasAnticipacionAlerta: 50,
      evaluacionAutomaticaHabilitada: true,
      cronEvaluacion: "0 0 6 * * *",
    })
    expect(res.success).toBe(true)
  })

  it("rechaza días menores a 1 o decimales con mensajes en español", () => {
    const zeroRes = configuracionPreventivaSchema.safeParse({
      diasAnticipacionAlerta: 0,
      kmAnticipacionAlerta: 500,
      horasAnticipacionAlerta: 50,
      evaluacionAutomaticaHabilitada: true,
      cronEvaluacion: "0 0 6 * * *",
    })
    expect(zeroRes.success).toBe(false)
    if (!zeroRes.success) {
      expect(zeroRes.error.issues[0]?.message).toBe("Debe ser al menos 1 día")
    }

    const decimalRes = configuracionPreventivaSchema.safeParse({
      diasAnticipacionAlerta: 7.5,
      kmAnticipacionAlerta: 500,
      horasAnticipacionAlerta: 50,
      evaluacionAutomaticaHabilitada: true,
      cronEvaluacion: "0 0 6 * * *",
    })
    expect(decimalRes.success).toBe(false)
    if (!decimalRes.success) {
      expect(decimalRes.error.issues[0]?.message).toBe("Debe ser un número entero de días")
    }
  })

  it("rechaza expresiones cron incompletas", () => {
    const res = configuracionPreventivaSchema.safeParse({
      diasAnticipacionAlerta: 15,
      kmAnticipacionAlerta: 500,
      horasAnticipacionAlerta: 50,
      evaluacionAutomaticaHabilitada: true,
      cronEvaluacion: "0 0 6",
    })
    expect(res.success).toBe(false)
  })
})

describe("preventivo-hub.utils", () => {
  it("calcula KPIs y porcentaje de salud excluyendo inactivos", () => {
    const kpis = computePreventivoKpis([
      { estadoAlerta: "AL_DIA" },
      { estadoAlerta: "AL_DIA" },
      { estadoAlerta: "PROXIMO" },
      { estadoAlerta: "CRITICO" },
      { estadoAlerta: "INACTIVO" },
    ])

    expect(kpis).toEqual({
      total: 5,
      monitoreados: 4,
      criticos: 1,
      proximos: 1,
      alDia: 2,
      inactivos: 1,
      porcentajeSalud: 50,
    })
  })

  it("describe expresiones cron comunes en español", () => {
    expect(describeCronExpression("0 0 6 * * *")).toBe("Todos los días a las 06:00 AM")
    expect(describeCronExpression("0 30 8 * * *")).toBe("Todos los días a las 08:30")
  })
})
