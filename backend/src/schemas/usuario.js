import { z } from "zod";

export const editarPerfilSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2, "O nome deve ter pelo menos 2 caracteres.")
      .max(40, "O nome deve ter no máximo 40 caracteres."),
    avatar_url: z.string().url("URL da foto inválida.").nullable(),
  })
  .partial();
