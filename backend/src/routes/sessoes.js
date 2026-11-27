import { Router } from "express";
import { query, pool } from "../lib/db.js";
import { validate } from "../middleware/validate.js";
import { requireCampaignMaster, requireCampaignMember } from "../middleware/auth.js";
import {
  criarSessaoSchema,
  definirDisponibilidadeSchema,
} from "../schemas/sessao.js";
import { enviarEmailSessaoMarcada } from "../lib/email.js";

export const sessoesRouter = Router();

// Jogador define sua grade de disponibilidade numa campanha
// (por padrão tudo disponível; aqui ele registra as exceções/indisponibilidades)
sessoesRouter.put(
  "/:campanhaId/disponibilidade",
  requireCampaignMember(),
  validate(definirDisponibilidadeSchema),
  async (req, res) => {
    const { campanhaId } = req.params;
    const { itens } = req.body;

    // Substitui toda a grade do jogador nesta campanha (assim ele também consegue
    // DESMARCAR uma indisponibilidade). Tudo numa transação: ou grava tudo, ou nada.
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(
        "delete from disponibilidades where usuario_id = $1 and campanha_id = $2",
        [req.user.id, campanhaId]
      );
      for (const item of itens) {
        await client.query(
          `insert into disponibilidades
             (usuario_id, campanha_id, dia_semana, data, hora_inicio, hora_fim, disponivel)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [
            req.user.id,
            campanhaId,
            item.dia_semana ?? null,
            item.data ?? null,
            item.hora_inicio,
            item.hora_fim,
            item.disponivel,
          ]
        );
      }
      await client.query("commit");
    } catch (err) {
      await client.query("rollback");
      throw err;
    } finally {
      client.release();
    }
    res.status(204).send();
  }
);

// Mestre vê o calendário de disponibilidade de todos os jogadores da campanha
sessoesRouter.get(
  "/:campanhaId/disponibilidade",
  requireCampaignMember(),
  async (req, res) => {
    const { rows } = await query(
      `select d.id, d.usuario_id, d.campanha_id, d.dia_semana,
              to_char(d.data, 'YYYY-MM-DD') as data,
              d.hora_inicio, d.hora_fim, d.disponivel,
              u.nome as usuario_nome
       from disponibilidades d
       join usuarios u on u.id = d.usuario_id
       where d.campanha_id = $1
       order by d.data nulls first, d.dia_semana, d.hora_inicio`,
      [req.params.campanhaId]
    );
    res.json(rows);
  }
);

/**
 * Regra de negócio "Conflito de Horário":
 * busca jogadores da campanha que marcaram indisponibilidade no dia/horário da sessão.
 */
async function buscarConflitos(campanhaId, data, horaInicio, horaFim) {
  const diaSemana = new Date(`${data}T00:00:00`).getDay();
  // Duas faixas colidem quando uma começa antes de a outra terminar, dos dois lados:
  // qualquer sobreposição, mesmo parcial, já conta como conflito.
  const { rows } = await query(
    `select distinct u.id, u.nome
     from disponibilidades d
     join usuarios u on u.id = d.usuario_id
     where d.campanha_id = $1
       and d.disponivel = false
       and (d.dia_semana = $2 or d.data = $5::date)
       and d.hora_inicio < $4 and d.hora_fim > $3`,
    [campanhaId, diaSemana, horaInicio, horaFim, data]
  );
  return rows;
}

/**
 * Sugere faixas de horário sem nenhum conflito numa data.
 * Varre o dia em blocos de 30 min dentro da janela útil e junta os blocos
 * seguidos em que ninguém está indisponível.
 */
async function sugerirHorarios(campanhaId, data, duracaoMin = 180) {
  const diaSemana = new Date(`${data}T00:00:00`).getDay();
  const { rows: ocupados } = await query(
    `select hora_inicio, hora_fim from disponibilidades
     where campanha_id = $1 and disponivel = false
       and (dia_semana = $2 or data = $3::date)`,
    [campanhaId, diaSemana, data]
  );

  const paraMin = (h) => {
    const [hh, mm] = String(h).split(":");
    return Number(hh) * 60 + Number(mm);
  };
  const paraHora = (m) =>
    `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  const bloqueios = ocupados.map((o) => [paraMin(o.hora_inicio), paraMin(o.hora_fim)]);
  const livre = (ini, fim) => !bloqueios.some(([a, b]) => a < fim && b > ini);

  const JANELA_INICIO = 8 * 60; // 08:00
  const JANELA_FIM = 24 * 60; // 24:00
  const PASSO = 30;

  const faixas = [];
  for (let ini = JANELA_INICIO; ini + duracaoMin <= JANELA_FIM; ini += PASSO) {
    if (livre(ini, ini + duracaoMin)) {
      const anterior = faixas[faixas.length - 1];
      // junta com a faixa anterior quando elas se encostam
      if (anterior && paraMin(anterior.hora_inicio) + duracaoMin >= ini) {
        anterior.hora_fim = paraHora(ini + duracaoMin);
      } else {
        faixas.push({ hora_inicio: paraHora(ini), hora_fim: paraHora(ini + duracaoMin) });
      }
    }
  }
  return faixas;
}

// Mestre consulta os horários livres de uma data antes de marcar
sessoesRouter.get(
  "/:campanhaId/sugestoes",
  requireCampaignMember(),
  async (req, res) => {
    const { data, duracao } = req.query;
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return res.status(400).json({ error: "Informe a data no formato AAAA-MM-DD." });
    }
    const duracaoMin = Math.min(Math.max(parseInt(duracao ?? "180", 10) || 180, 30), 720);
    res.json(await sugerirHorarios(req.params.campanhaId, data, duracaoMin));
  }
);

// Mestre tenta marcar uma sessão: 1ª tentativa bloqueia se houver conflito;
// com forcar_com_conflito=true, marca mesmo assim e registra o aviso.
sessoesRouter.post(
  "/:campanhaId/sessoes",
  requireCampaignMaster(),
  validate(criarSessaoSchema),
  async (req, res) => {
    const { campanhaId } = req.params;
    const { data, hora_inicio, hora_fim, forcar_com_conflito } = req.body;

    const conflitos = await buscarConflitos(campanhaId, data, hora_inicio, hora_fim);

    if (conflitos.length > 0 && !forcar_com_conflito) {
      return res.status(409).json({
        error: "Conflito de horário.",
        jogadores_indisponiveis: conflitos,
        dica: "Envie forcar_com_conflito=true para marcar mesmo assim.",
      });
    }

    const { rows } = await query(
      `insert into sessoes (campanha_id, data, hora_inicio, hora_fim, marcada_com_conflito)
       values ($1, $2, $3, $4, $5)
       returning *`,
      [campanhaId, data, hora_inicio, hora_fim, conflitos.length > 0]
    );
    const sessao = rows[0];

    for (const jogador of conflitos) {
      await query(
        `insert into sessao_conflitos (sessao_id, usuario_id, motivo) values ($1, $2, 'indisponivel')`,
        [sessao.id, jogador.id]
      );
    }

    // notifica por e-mail todos os jogadores da campanha (regra extra: +2 pontos)
    const jogadores = await query(
      `select u.email, u.nome from usuarios u
       join campanha_jogadores cj on cj.jogador_id = u.id
       where cj.campanha_id = $1`,
      [campanhaId]
    );
    await enviarEmailSessaoMarcada(jogadores.rows, sessao);

    res.status(201).json(sessao);
  }
);

sessoesRouter.get(
  "/:campanhaId/sessoes",
  requireCampaignMember(),
  async (req, res) => {
    const { rows } = await query(
      `select id, campanha_id, to_char(data, 'YYYY-MM-DD') as data,
              hora_inicio, hora_fim, marcada_com_conflito, criado_em
       from sessoes where campanha_id = $1 order by sessoes.data, hora_inicio`,
      [req.params.campanhaId]
    );
    res.json(rows);
  }
);

// UPDATE (remarcar) — só o mestre; refaz a checagem de conflito
sessoesRouter.put(
  "/:campanhaId/sessoes/:sessaoId",
  requireCampaignMaster(),
  validate(criarSessaoSchema),
  async (req, res) => {
    const { campanhaId, sessaoId } = req.params;
    const { data, hora_inicio, hora_fim, forcar_com_conflito } = req.body;

    const conflitos = await buscarConflitos(campanhaId, data, hora_inicio, hora_fim);
    if (conflitos.length > 0 && !forcar_com_conflito) {
      return res.status(409).json({
        error: "Conflito de horário.",
        jogadores_indisponiveis: conflitos,
        dica: "Envie forcar_com_conflito=true para marcar mesmo assim.",
      });
    }

    const { rows } = await query(
      `update sessoes
       set data = $1, hora_inicio = $2, hora_fim = $3, marcada_com_conflito = $4
       where id = $5 and campanha_id = $6
       returning *`,
      [data, hora_inicio, hora_fim, conflitos.length > 0, sessaoId, campanhaId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Sessão não encontrada." });
    }

    await query("delete from sessao_conflitos where sessao_id = $1", [sessaoId]);
    for (const jogador of conflitos) {
      await query(
        "insert into sessao_conflitos (sessao_id, usuario_id, motivo) values ($1, $2, 'indisponivel')",
        [sessaoId, jogador.id]
      );
    }
    res.json(rows[0]);
  }
);

// DELETE — só o mestre
sessoesRouter.delete(
  "/:campanhaId/sessoes/:sessaoId",
  requireCampaignMaster(),
  async (req, res) => {
    await query("delete from sessoes where id = $1 and campanha_id = $2", [
      req.params.sessaoId,
      req.params.campanhaId,
    ]);
    res.status(204).send();
  }
);
