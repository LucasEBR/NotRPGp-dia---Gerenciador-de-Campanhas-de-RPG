import { z } from "zod";

export const criarSessaoSchema = z
  .object({
    data: z.string().date(),
    hora_inicio: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Formato HH:MM."),
    hora_fim: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Formato HH:MM."),
    forcar_com_conflito: z.boolean().default(false),
  })
  .refine((v) => v.hora_fim > v.hora_inicio, {
    message: "hora_fim deve ser depois de hora_inicio.",
    path: ["hora_fim"],
  });

const HORA = /^\d{2}:\d{2}(:\d{2})?$/;

export const definirDisponibilidadeSchema = z.object({
  itens: z.array(
    z
      .object({
        // recorrente semanal (0=domingo) OU data pontual — um dos dois, nunca os dois
        dia_semana: z.number().int().min(0).max(6).nullable().optional(),
        data: z.string().date().nullable().optional(),
        hora_inicio: z.string().regex(HORA, "Formato HH:MM."),
        hora_fim: z.string().regex(HORA, "Formato HH:MM."),
        disponivel: z.boolean().default(false),
      })
      .refine(
        (v) => (v.dia_semana ?? null) !== null || (v.data ?? null) !== null,
        { message: "Informe o dia da semana ou uma data." }
      )
      .refine(
        (v) => !((v.dia_semana ?? null) !== null && (v.data ?? null) !== null),
        { message: "Use dia da semana OU data, não os dois." }
      )
      .refine((v) => v.hora_fim > v.hora_inicio, {
        message: "A hora final deve ser depois da inicial.",
        path: ["hora_fim"],
      })
  ),
  // lista vazia é permitida: significa "não tenho nenhuma indisponibilidade"
});
