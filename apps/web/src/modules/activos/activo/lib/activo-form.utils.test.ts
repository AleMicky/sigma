import { describe, expect, it } from "vitest"

import type { ActivoAtributo } from "@/modules/activos/activo-atributo/api/activo-atributo.service"
import type { ActivoAtributoValor } from "@/modules/activos/activo-atributo-valor/api/activo-atributo-valor.service"
import type { TipoDato } from "@/modules/parametros/tipo-dato/api/tipo-dato.service"
import { ApiError } from "@/shared/api"

import type { Activo } from "../api/activo.service"
import type { ActivoDto } from "../schemas/activo.schema"
import {
  buildActivoPayload,
  buildReplaceAtributosPayload,
  collectActivoFormValidationIssues,
  formatAtributoValor,
  formatLocalDateLong,
  mapAtributoValidationErrors,
  resolveActivoSaveTarget,
  validateAtributoField,
  validateAtributos,
} from "./activo-form.utils"

function atributo(
  id: string,
  overrides: Partial<ActivoAtributo> = {},
): ActivoAtributo {
  return {
    id,
    codigo: id.toUpperCase(),
    etiqueta: `Atributo ${id}`,
    requerido: false,
    opciones: null,
    ...overrides,
  } as ActivoAtributo
}

function valor(
  atributoId: string,
  value: string | null,
): ActivoAtributoValor {
  return {
    id: `valor-${atributoId}`,
    activoAtributoId: atributoId,
    valor: value,
  } as ActivoAtributoValor
}

describe("validateAtributos", () => {
  it("marca solo atributos requeridos vacíos o con centinela '[]'", () => {
    const errors = validateAtributos(
      [
        atributo("a1", { requerido: true }),
        atributo("a2", { requerido: true }),
        atributo("a3", { requerido: true }),
        atributo("a4"),
      ],
      { a1: "   ", a2: "[]", a3: "OK" },
    )

    expect(Object.keys(errors)).toEqual(["a1", "a2"])
    expect(errors.a1).toContain("Atributo a1")
    expect(errors.a2).toContain("obligatorio")
  })

  it("valida tipos de dato y devuelve errores por campo con Zod", () => {
    const tiposDatoById = new Map<string, TipoDato>([
      ["td-num", { id: "td-num", codigo: "NUMBER" } as TipoDato],
      ["td-date", { id: "td-date", codigo: "DATE" } as TipoDato],
    ])
    const attrNum = atributo("a1", { tipoDatoId: "td-num" })
    const attrDate = atributo("a2", { tipoDatoId: "td-date" })

    const errors = validateAtributos(
      [attrNum, attrDate],
      { a1: "12.5", a2: "2026-02-31" },
      tiposDatoById,
    )

    expect(errors.a1).toBe("Debe ser un número entero válido")
    expect(errors.a2).toBe("Ingresa una fecha válida (AAAA-MM-DD)")
    expect(validateAtributoField(attrNum, "12", tiposDatoById)).toBeNull()
    expect(validateAtributoField(attrNum, "12.5", tiposDatoById)).toBe(
      "Debe ser un número entero válido",
    )
  })

  it("reúne campos base y atributos dinámicos inválidos en orden visual", () => {
    const issues = collectActivoFormValidationIssues({
      value: {
        codigo: "",
        codigoAlternativo: "",
        nombre: "A",
        descripcion: "",
        tipoActivoId: "",
        ubicacionId: "",
        estadoOperativoId: "",
        fechaAdquisicion: "",
      },
      atributos: [atributo("a1", { etiqueta: "Placa", requerido: true })],
      atributoErrors: { a1: 'El atributo "Placa" es obligatorio' },
    })

    expect(issues.map((i) => i.elementId)).toEqual([
      "tipoActivoId",
      "codigo",
      "nombre",
      "atributo-a1",
    ])
    expect(issues.map((i) => i.label)).toEqual([
      "Tipo de activo",
      "Código",
      "Nombre del activo",
      "Placa",
    ])
  })
})

describe("buildReplaceAtributosPayload", () => {
  it("envía un ítem por atributo, con null para los vacíos", () => {
    const payload = buildReplaceAtributosPayload(
      [atributo("a1"), atributo("a2")],
      { a1: "  Guayaquil  ", a2: "   " },
    )

    expect(payload).toEqual({
      valores: [
        { atributoId: "a1", valor: "Guayaquil" },
        { atributoId: "a2", valor: null },
      ],
    })
  })

  it("conserva valores de atributos no visibles al reemplazar el conjunto", () => {
    const payload = buildReplaceAtributosPayload(
      [atributo("visible")],
      { visible: "Nuevo" },
      new Map([
        ["visible", valor("visible", "Viejo")],
        ["oculto", valor("oculto", "Conservado")],
      ]),
    )

    expect(payload.valores).toEqual([
      { atributoId: "visible", valor: "Nuevo" },
      { atributoId: "oculto", valor: "Conservado" },
    ])
  })

  it("conserva los valores existentes aunque superen una página de 100", () => {
    const existentes = new Map<string, ActivoAtributoValor>()
    for (let index = 0; index < 120; index += 1) {
      const id = `oculto-${String(index).padStart(3, "0")}`
      existentes.set(id, valor(id, `valor-${index}`))
    }

    const payload = buildReplaceAtributosPayload(
      [atributo("visible")],
      { visible: "Nuevo" },
      existentes,
    )

    expect(payload.valores).toHaveLength(121)
    expect(payload.valores[0]).toEqual({
      atributoId: "visible",
      valor: "Nuevo",
    })
    expect(payload.valores[120]).toEqual({
      atributoId: "oculto-119",
      valor: "valor-119",
    })
  })
})

describe("mapAtributoValidationErrors", () => {
  it("traduce errores 422 de la API a errores por atributo", () => {
    const error = new ApiError({
      message: "Atributos requeridos incompletos",
      status: 422,
      validationErrors: [
        {
          field: "valores[0].valor",
          messages: ["El atributo es obligatorio"],
          rejectedValue: "a1",
        },
        { field: "a2", messages: ["Valor inválido"] },
        { field: "nombre", messages: ["No debería mapearse"] },
      ],
    })

    expect(
      mapAtributoValidationErrors(error, [atributo("a1"), atributo("a2")]),
    ).toEqual({
      a1: "El atributo es obligatorio",
      a2: "Valor inválido",
    })
  })

  it("mapea los 422 de la API por código de atributo", () => {
    const atributos = [atributo("a1"), atributo("a2")]

    expect(
      mapAtributoValidationErrors(
        new ApiError({
          message: "El valor es obligatorio para el atributo 'A1'",
          status: 422,
          code: "ACTIVO_ATRIBUTO_VALOR_REQUIRED",
        }),
        atributos,
      ),
    ).toEqual({ a1: "El valor es obligatorio para el atributo 'A1'" })

    expect(
      mapAtributoValidationErrors(
        new ApiError({
          message: "Faltan los atributos requeridos: A1, A2",
          status: 422,
          code: "ATRIBUTOS_REQUERIDOS_FALTANTES",
        }),
        atributos,
      ),
    ).toEqual({
      a1: "Este atributo es obligatorio",
      a2: "Este atributo es obligatorio",
    })
  })

  it("ignora errores que no sean 422", () => {
    const error = new ApiError({ message: "Fallo", status: 500 })

    expect(mapAtributoValidationErrors(error, [atributo("a1")])).toEqual({})
  })
})

describe("formatAtributoValor", () => {
  it("formatea booleanos, multiselect y opciones", () => {
    expect(formatAtributoValor(atributo("b"), "true", "BOOLEAN")).toBe("Sí")
    expect(formatAtributoValor(atributo("b"), "FALSE", "boolean")).toBe("No")
    expect(
      formatAtributoValor(
        atributo("m", {
          opciones: [
            { value: "rojo", label: "Rojo" },
            { value: "azul", label: "Azul" },
          ],
        }),
        '["rojo","verde"]',
        "MULTISELECT",
      ),
    ).toBe("Rojo, verde")
    expect(
      formatAtributoValor(
        atributo("s", { opciones: [{ value: "si", label: "Sí" }] }),
        "SI",
      ),
    ).toBe("Sí")
  })

  it("formatea fechas y devuelve null para valores vacíos", () => {
    expect(formatAtributoValor(atributo("f"), "2026-11-26", "DATE")).toBe(
      "26/11/2026",
    )
    expect(formatAtributoValor(atributo("f"), "   ")).toBeNull()
    expect(formatAtributoValor(atributo("f"), undefined)).toBeNull()
  })

  it("mantiene el texto original si el JSON no es un array", () => {
    expect(formatAtributoValor(atributo("x"), '{"a":1}', "MULTISELECT")).toBe(
      '{"a":1}',
    )
  })
})

describe("formatLocalDateLong", () => {
  it("convierte fechas ISO sin desplazar el día", () => {
    const formatted = formatLocalDateLong("2026-11-26")

    expect(formatted).toContain("2026")
    expect(formatted).toContain("noviembre")
    expect(formatLocalDateLong(null)).toBeNull()
    expect(formatLocalDateLong("no-fecha")).toBe("no-fecha")
  })
})

const valoresFormulario: ActivoDto = {
  codigo: "  ACT-1  ",
  codigoAlternativo: "   ",
  nombre: "  Transformador  ",
  descripcion: "  ",
  tipoActivoId: "tipo-1",
  ubicacionId: "  ubic-1  ",
  estadoOperativoId: "  ",
  fechaAdquisicion: "2026-01-01",
}

describe("buildActivoPayload", () => {
  it("normaliza los campos y da de alta en la creación", () => {
    expect(buildActivoPayload(valoresFormulario)).toEqual({
      codigo: "ACT-1",
      codigoAlternativo: null,
      nombre: "Transformador",
      descripcion: null,
      tipoActivoId: "tipo-1",
      ubicacionId: "ubic-1",
      estadoOperativoId: null,
      fechaAdquisicion: "2026-01-01",
      activo: true,
    })
  })

  it("conserva el flag de baja al editar un activo dado de baja", () => {
    const activo = { id: "activo-1", activo: false } as Activo

    expect(buildActivoPayload(valoresFormulario, activo).activo).toBe(false)
    expect(buildActivoPayload(valoresFormulario, null).activo).toBe(true)
  })
})

describe("resolveActivoSaveTarget", () => {
  it("crea cuando todavía no hay un id persistido", () => {
    expect(resolveActivoSaveTarget({ isEditing: false })).toEqual({
      mode: "create",
    })
  })

  it("actualiza el id guardado si falló la imagen o los atributos", () => {
    expect(
      resolveActivoSaveTarget({
        isEditing: false,
        savedId: "activo-guardado",
      }),
    ).toEqual({ mode: "update", id: "activo-guardado" })
  })

  it("actualiza el activo de la ruta en modo edición", () => {
    expect(
      resolveActivoSaveTarget({ isEditing: true, activoId: "activo-1" }),
    ).toEqual({ mode: "update", id: "activo-1" })
  })

  it("prefiere el id recién guardado sobre el id de la ruta", () => {
    expect(
      resolveActivoSaveTarget({
        isEditing: true,
        activoId: "activo-ruta",
        savedId: "activo-guardado",
      }),
    ).toEqual({ mode: "update", id: "activo-guardado" })
  })
})
