import { z } from "zod";
import { SISTEMAS_RPG } from "./personagem.js";

export const criarCampanhaSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório.").max(80),
  sistema_rpg: z.enum(SISTEMAS_RPG),
  descricao: z.string().max(2000).optional(),
  // URL pública da imagem de capa (Supabase Storage). null = remover a capa.
  capa_url: z.string().url("Informe uma URL de imagem válida.").max(500).nullable().optional(),
});

export const entrarCampanhaSchema = z.object({
  token: z.string().min(1, "Token do QR Code é obrigatório."),
});

// edição: todos os campos opcionais (envia só o que mudou).
// O sistema de RPG é definido na criação e NÃO pode mudar: .strict() recusa o campo.
export const editarCampanhaSchema = criarCampanhaSchema
  .omit({ sistema_rpg: true })
  .partial()
  .strict({ message: "O sistema de RPG não pode ser alterado depois que a campanha é criada." });
