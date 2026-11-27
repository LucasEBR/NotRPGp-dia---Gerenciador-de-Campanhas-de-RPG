import { z } from "zod";

export const SISTEMAS_RPG = ["dnd5e", "tormenta20", "ordem_paranormal"];

// A ficha é um objeto plano { "campo": valor }. O modelo de cada sistema fica no frontend;
// aqui só garantimos o formato e um tamanho razoável.
const fichaSchema = z
  .record(z.union([z.string().max(5000), z.number(), z.boolean(), z.null()]))
  .refine((f) => Object.keys(f).length <= 1500, "Ficha com campos demais.");

// O sistema NÃO vem do cliente: o personagem herda o sistema da campanha.
export const criarPersonagemSchema = z.object({
  campanha_id: z.string().uuid({ message: "campanha_id inválido." }),
  nome: z.string().trim().min(1, "Nome é obrigatório.").max(80),
  ficha: fichaSchema.default({}),
  avatar_url: z.string().url().optional().nullable(),
  // só o mestre pode informar: designa a ficha a outro jogador da campanha
  jogador_id: z.string().uuid({ message: "jogador_id inválido." }).optional(),
});

export const editarPersonagemSchema = criarPersonagemSchema
  .omit({ campanha_id: true, jogador_id: true })
  .partial();

// reatribuição de dono: endpoint separado, só para o mestre
export const definirDonoSchema = z.object({
  jogador_id: z.string().uuid({ message: "jogador_id inválido." }),
});
