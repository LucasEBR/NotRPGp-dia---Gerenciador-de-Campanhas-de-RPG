import { Router } from "express";
import { query } from "../lib/db.js";
import { validate } from "../middleware/validate.js";
import {
  criarPersonagemSchema,
  editarPersonagemSchema,
  definirDonoSchema,
} from "../schemas/personagem.js";
import { comResumo } from "../lib/ficha.js";

/** true se o usuário é o mestre da campanha. */
async function ehMestre(campanhaId, usuarioId) {
  const { rows } = await query(
    "select 1 from campanhas where id = $1 and mestre_id = $2",
    [campanhaId, usuarioId]
  );
  return rows.length > 0;
}

/** true se o usuário participa da campanha (mestre ou jogador). */
async function ehMembro(campanhaId, usuarioId) {
  const { rows } = await query(
    `select 1 from campanhas where id = $1 and mestre_id = $2
     union
     select 1 from campanha_jogadores where campanha_id = $1 and jogador_id = $2`,
    [campanhaId, usuarioId]
  );
  return rows.length > 0;
}

export const personagensRouter = Router();

/** Garante que o usuário é mesmo o dono do personagem antes de editar/excluir. */
async function carregarPersonagemDoUsuario(req, res, next) {
  const { rows } = await query(
    "select * from personagens where id = $1 and jogador_id = $2",
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "Personagem não encontrado." });
  }
  req.personagem = rows[0];
  next();
}

// CREATE
personagensRouter.post("/", validate(criarPersonagemSchema), async (req, res) => {
  const { campanha_id, nome, ficha, avatar_url, jogador_id } = req.body;

  // precisa participar da campanha (como jogador ou mestre) para criar ficha nela;
  // o sistema da ficha é sempre o da campanha
  const membro = await query(
    `select c.sistema_rpg from campanhas c
     where c.id = $1
       and (c.mestre_id = $2
            or exists (select 1 from campanha_jogadores cj where cj.campanha_id = c.id and cj.jogador_id = $2))`,
    [campanha_id, req.user.id]
  );
  if (membro.rows.length === 0) {
    return res.status(403).json({ error: "Você não participa desta campanha." });
  }
  const sistema_rpg = membro.rows[0].sistema_rpg;

  // Por padrão a ficha é de quem está criando. Só o mestre pode designar outra
  // pessoa, e apenas alguém que já participa da campanha.
  let dono = req.user.id;
  if (jogador_id && jogador_id !== req.user.id) {
    if (!(await ehMestre(campanha_id, req.user.id))) {
      return res
        .status(403)
        .json({ error: "Apenas o mestre pode criar ficha para outro jogador." });
    }
    if (!(await ehMembro(campanha_id, jogador_id))) {
      return res
        .status(400)
        .json({ error: "Esse jogador não participa desta campanha." });
    }
    dono = jogador_id;
  }

  const { rows } = await query(
    `insert into personagens (jogador_id, campanha_id, nome, sistema_rpg, ficha, avatar_url)
     values ($1, $2, $3, $4, $5, $6)
     returning *`,
    [dono, campanha_id, nome, sistema_rpg, ficha, avatar_url ?? null]
  );
  res.status(201).json(comResumo(rows[0]));
});

// LIST (do usuário logado, com paginação e filtro por campanha)
personagensRouter.get("/", async (req, res) => {
  const page = Math.max(parseInt(req.query.page ?? "1", 10), 1);
  const pageSize = Math.min(parseInt(req.query.pageSize ?? "10", 10), 50);
  const offset = (page - 1) * pageSize;
  const campanhaId = req.query.campanha_id || null;

  const { rows } = await query(
    `select * from personagens
     where jogador_id = $1 and ($2::uuid is null or campanha_id = $2)
     order by criado_em desc
     limit $3 offset $4`,
    [req.user.id, campanhaId, pageSize, offset]
  );
  const total = await query(
    `select count(*)::int as total from personagens
     where jogador_id = $1 and ($2::uuid is null or campanha_id = $2)`,
    [req.user.id, campanhaId]
  );

  res.json({ dados: rows.map(comResumo), pagina: page, pageSize, total: total.rows[0].total });
});

// READ — o dono vê e edita; o mestre da campanha só vê
personagensRouter.get("/:id", async (req, res) => {
  const { rows } = await query(
    `select p.*, c.nome as campanha_nome, c.mestre_id, u.nome as jogador_nome
       from personagens p
       join campanhas c on c.id = p.campanha_id
       join usuarios u on u.id = p.jogador_id
      where p.id = $1 and (p.jogador_id = $2 or c.mestre_id = $2)`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "Personagem não encontrado." });
  }
  const personagem = rows[0];
  res.json({ ...personagem, pode_editar: personagem.jogador_id === req.user.id });
});

// UPDATE
personagensRouter.put(
  "/:id",
  carregarPersonagemDoUsuario,
  validate(editarPersonagemSchema),
  async (req, res) => {
    const atual = req.personagem;
    const dados = { ...atual, ...req.body };
    const { rows } = await query(
      `update personagens
       set nome = $1, ficha = $2, avatar_url = $3, atualizado_em = now()
       where id = $4
       returning *`,
      [dados.nome, dados.ficha, dados.avatar_url, atual.id]
    );
    res.json(rows[0]);
  }
);

/**
 * Reatribuir o dono da ficha — só o MESTRE da campanha.
 * Fica num endpoint separado porque a edição da ficha continua sendo só do dono:
 * o mestre muda de quem é a ficha, não o conteúdo dela.
 */
personagensRouter.put(
  "/:id/dono",
  validate(definirDonoSchema),
  async (req, res) => {
    const { rows: achados } = await query(
      "select campanha_id from personagens where id = $1",
      [req.params.id]
    );
    if (achados.length === 0) {
      return res.status(404).json({ error: "Personagem não encontrado." });
    }
    const { campanha_id } = achados[0];

    if (!(await ehMestre(campanha_id, req.user.id))) {
      return res
        .status(403)
        .json({ error: "Apenas o mestre da campanha pode mudar o dono da ficha." });
    }
    if (!(await ehMembro(campanha_id, req.body.jogador_id))) {
      return res
        .status(400)
        .json({ error: "Esse jogador não participa desta campanha." });
    }

    const { rows } = await query(
      `update personagens set jogador_id = $1, atualizado_em = now()
       where id = $2 returning *`,
      [req.body.jogador_id, req.params.id]
    );
    res.json(comResumo(rows[0]));
  }
);

// DELETE
personagensRouter.delete("/:id", carregarPersonagemDoUsuario, async (req, res) => {
  await query("delete from personagens where id = $1", [req.personagem.id]);
  res.status(204).send();
});
