import { z } from "zod"

export const configuracionPreventivaSchema = z.object({
  diasAnticipacionAlerta: z.coerce
    .number({ error: "Ingresa un número válido de días" })
    .int("Debe ser un número entero de días")
    .min(1, "Debe ser al menos 1 día")
    .max(365, "No puede superar 365 días"),
  kmAnticipacionAlerta: z.coerce
    .number({ error: "Ingresa un número válido de kilómetros" })
    .min(1, "Debe ser al menos 1 km")
    .max(100_000, "No puede superar 100,000 km"),
  horasAnticipacionAlerta: z.coerce
    .number({ error: "Ingresa un número válido de horas" })
    .min(1, "Debe ser al menos 1 hora")
    .max(50_000, "No puede superar 50,000 horas"),
  evaluacionAutomaticaHabilitada: z.boolean(),
  cronEvaluacion: z
    .string()
    .trim()
    .min(5, "La expresión cron es obligatoria")
    .refine((val) => val.split(/\s+/).length >= 5 && val.split(/\s+/).length <= 7, {
      message: "Ingresa una expresión cron válida (5 a 7 campos, ej. 0 0 6 * * *)",
    }),
})

export type ConfiguracionPreventivaFormValues = z.infer<typeof configuracionPreventivaSchema>
