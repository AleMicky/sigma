import { describe, expect, it } from "vitest"

import type { ActivoAtributo } from "@/modules/activos/activo-atributo/api/activo-atributo.service"
import type { TipoDato } from "@/modules/parametros/tipo-dato/api/tipo-dato.service"

import {
  activoSchema,
  buildAtributosSchema,
  defaultActivoValues,
} from "./activo.schema"

function atributo(
  id: string,
  overrides: Partial<ActivoAtributo> = {},
): ActivoAtributo {
  return {
    id,
    codigo: id.toUpperCase(),
    etiqueta: `Atributo ${id}`,
    tipoDatoId: `td-${id}`,
    requerido: false,
    opciones: null,
    ...overrides,
  } as ActivoAtributo
}

function tipoDato(id: string, codigo: string): TipoDato {
  return {
    id,
    codigo,
    nombre: codigo,
    descripcion: null,
    permiteOpciones: codigo === "SELECT" || codigo === "MULTISELECT",
  } as TipoDato
}

describe("activoSchema", () => {
  it("valida después de recortar espacios, no antes", () => {
    const resultado = activoSchema.safeParse({
      ...defaultActivoValues,
      codigo: " a ",
      nombre: "  b  ",
      tipoActivoId: "tipo-1",
    })

    expect(resultado.success).toBe(false)
    if (resultado.success) return
    expect(resultado.error.issues.map((issue) => issue.path[0])).toEqual([
      "codigo",
      "nombre",
    ])
  })

  it("acepta valores válidos y los devuelve normalizados", () => {
    const resultado = activoSchema.parse({
      ...defaultActivoValues,
      codigo: "  ACT-1  ",
      nombre: "  Transformador  ",
      descripcion: "  Principal  ",
      codigoAlternativo: "  ALT-1  ",
      tipoActivoId: "tipo-1",
      fechaAdquisicion: "2026-05-20",
    })

    expect(resultado).toMatchObject({
      codigo: "ACT-1",
      nombre: "Transformador",
      descripcion: "Principal",
      codigoAlternativo: "ALT-1",
      fechaAdquisicion: "2026-05-20",
    })
  })

  it("rechaza fechas de adquisición con formato o día inválido", () => {
    const invalida = activoSchema.safeParse({
      ...defaultActivoValues,
      codigo: "ACT-1",
      nombre: "Transformador",
      tipoActivoId: "tipo-1",
      fechaAdquisicion: "2026-02-31",
    })

    expect(invalida.success).toBe(false)
    if (invalida.success) return
    expect(invalida.error.issues[0]?.path).toEqual(["fechaAdquisicion"])
  })

  it("rechaza fechas de adquisición futuras como el año 5555", () => {
    const futura = activoSchema.safeParse({
      ...defaultActivoValues,
      codigo: "ACT-1",
      nombre: "Transformador",
      tipoActivoId: "tipo-1",
      fechaAdquisicion: "5555-01-01",
    })

    expect(futura.success).toBe(false)
    if (futura.success) return
    expect(futura.error.issues[0]?.path).toEqual(["fechaAdquisicion"])
    expect(futura.error.issues[0]?.message).toContain("posterior a hoy")
  })

  it("rechaza fechas de adquisición anteriores al año 1900", () => {
    const muyAntigua = activoSchema.safeParse({
      ...defaultActivoValues,
      codigo: "ACT-1",
      nombre: "Transformador",
      tipoActivoId: "tipo-1",
      fechaAdquisicion: "1899-12-31",
    })

    expect(muyAntigua.success).toBe(false)
    if (muyAntigua.success) return
    expect(muyAntigua.error.issues[0]?.path).toEqual(["fechaAdquisicion"])
    expect(muyAntigua.error.issues[0]?.message).toContain("1900")
  })
})

describe("buildAtributosSchema", () => {
  it("valida cada tipo de dato dinámico con Zod", () => {
    const atributos = [
      atributo("num", { tipoDatoId: "td-num" }),
      atributo("dec", { tipoDatoId: "td-dec" }),
      atributo("date", { tipoDatoId: "td-date" }),
      atributo("dt", { tipoDatoId: "td-dt" }),
      atributo("bool", { tipoDatoId: "td-bool" }),
      atributo("sel", {
        tipoDatoId: "td-sel",
        opciones: [{ value: "A", label: "Opción A" }],
      }),
      atributo("multi", {
        tipoDatoId: "td-multi",
        requerido: true,
        opciones: [
          { value: "rojo", label: "Rojo" },
          { value: "azul", label: "Azul" },
        ],
      }),
    ]
    const tiposDatoById = new Map<string, TipoDato>([
      ["td-num", tipoDato("td-num", "NUMBER")],
      ["td-dec", tipoDato("td-dec", "DECIMAL")],
      ["td-date", tipoDato("td-date", "DATE")],
      ["td-dt", tipoDato("td-dt", "DATETIME")],
      ["td-bool", tipoDato("td-bool", "BOOLEAN")],
      ["td-sel", tipoDato("td-sel", "SELECT")],
      ["td-multi", tipoDato("td-multi", "MULTISELECT")],
    ])

    const schema = buildAtributosSchema(atributos, tiposDatoById)

    const valido = schema.safeParse({
      num: "42",
      dec: "3.14",
      date: "2026-08-15",
      dt: "2026-08-15T14:30:00",
      bool: "true",
      sel: "a",
      multi: '["rojo","AZUL"]',
    })
    expect(valido.success).toBe(true)

    const invalido = schema.safeParse({
      num: "3.5",
      dec: "abc",
      date: "2026-02-30",
      dt: "2026-08-15T25:99",
      bool: "talvez",
      sel: "Z",
      multi: '["verde"]',
    })
    expect(invalido.success).toBe(false)
    if (invalido.success) return
    expect(invalido.error.issues.map((issue) => issue.path[0])).toEqual([
      "num",
      "dec",
      "date",
      "dt",
      "bool",
      "sel",
      "multi",
    ])
  })
})
