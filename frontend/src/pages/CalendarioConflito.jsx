import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { Layout } from "../components/Layout";

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIA_INTEIRO = { hora_inicio: "00:00", hora_fim: "23:59" };
const FAIXA_NOVA = { dia_semana: 1, data: null, hora_inicio: "19:00", hora_fim: "23:00" };

// "2026-11-20" -> "20/11/2026"
function formatarData(iso) {
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

const hhmm = (h) => String(h).slice(0, 5);
const emMinutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

export function CalendarioConflito() {
  const { id: campanhaId } = useParams();
  const { usuario } = useAuth();
  const [campanha, setCampanha] = useState(null);
  const [faixas, setFaixas] = useState([]); // indisponibilidades do próprio jogador
  const [todasDisponibilidades, setTodasDisponibilidades] = useState([]);
  const [sessoes, setSessoes] = useState([]);
  const [remarcandoId, setRemarcandoId] = useState(null);
  const [data, setData] = useState("");
  const [horaInicio, setHoraInicio] = useState("19:00");
  const [horaFim, setHoraFim] = useState("23:00");
  const [sugestoes, setSugestoes] = useState(null);
  const [conflito, setConflito] = useState(null);
  const [mensagem, setMensagem] = useState(null); // { tipo: "sucesso" | "erro", texto }
  const [erro, setErro] = useState(null);

  const souMestre = campanha?.mestre_id === usuario?.id;

  const avisar = (texto) => setMensagem({ tipo: "sucesso", texto });
  const falhar = (texto) => setMensagem({ tipo: "erro", texto });

  function carregarDisponibilidades() {
    api.get(`/campanhas/${campanhaId}/disponibilidade`).then((lista) => {
      setTodasDisponibilidades(lista);
      setFaixas(
        lista
          .filter((d) => d.usuario_id === usuario?.id)
          .map((d) => ({
            dia_semana: d.data ? null : d.dia_semana,
            data: d.data ?? null,
            hora_inicio: hhmm(d.hora_inicio),
            hora_fim: hhmm(d.hora_fim),
          }))
      );
    });
  }

  function carregarSessoes() {
    api.get(`/campanhas/${campanhaId}/sessoes`).then(setSessoes);
  }

  useEffect(() => {
    api.get(`/campanhas/${campanhaId}`).then(setCampanha).catch((e) => setErro(e.message));
    carregarDisponibilidades();
    carregarSessoes();
  }, [campanhaId]);

  // ---------- disponibilidade do jogador ----------

  function adicionarFaixa(base = FAIXA_NOVA) {
    setFaixas((atual) => [...atual, { ...base }]);
    setMensagem(null);
  }

  function alterarFaixa(indice, mudanca) {
    setFaixas((atual) => atual.map((f, i) => (i === indice ? { ...f, ...mudanca } : f)));
  }

  function removerFaixa(indice) {
    setFaixas((atual) => atual.filter((_, i) => i !== indice));
  }

  // alterna entre faixa recorrente (dia da semana) e data pontual
  function alternarTipo(indice, usarData) {
    alterarFaixa(
      indice,
      usarData
        ? { dia_semana: null, data: new Date().toISOString().slice(0, 10) }
        : { dia_semana: 1, data: null }
    );
  }

  async function salvarDisponibilidade() {
    setMensagem(null);
    if (faixas.some((f) => f.hora_fim <= f.hora_inicio)) {
      falhar("Há uma faixa com a hora final antes da inicial.");
      return;
    }
    try {
      await api.put(`/campanhas/${campanhaId}/disponibilidade`, {
        itens: faixas.map((f) => ({
          dia_semana: f.data ? null : f.dia_semana,
          data: f.data || null,
          hora_inicio: f.hora_inicio,
          hora_fim: f.hora_fim,
          disponivel: false,
        })),
      });
      avisar("Disponibilidade salva. Todo horário não listado segue disponível.");
      carregarDisponibilidades();
    } catch (e) {
      falhar(e.message);
    }
  }

  // ---------- sessões (mestre) ----------

  async function buscarSugestoes() {
    setSugestoes(null);
    setMensagem(null);
    if (!data) return falhar("Escolha uma data primeiro.");
    const duracao = Math.max(emMinutos(horaFim) - emMinutos(horaInicio), 30);
    try {
      setSugestoes(
        await api.get(`/campanhas/${campanhaId}/sugestoes?data=${data}&duracao=${duracao}`)
      );
    } catch (e) {
      falhar(e.message);
    }
  }

  async function marcarSessao(forcar = false) {
    setConflito(null);
    setMensagem(null);
    const corpo = { data, hora_inicio: horaInicio, hora_fim: horaFim, forcar_com_conflito: forcar };
    try {
      if (remarcandoId) {
        await api.put(`/campanhas/${campanhaId}/sessoes/${remarcandoId}`, corpo);
        avisar("Sessão remarcada com sucesso!");
      } else {
        await api.post(`/campanhas/${campanhaId}/sessoes`, corpo);
        avisar("Sessão marcada! Os jogadores foram notificados por e-mail.");
      }
      setRemarcandoId(null);
      setData("");
      setSugestoes(null);
      carregarSessoes();
    } catch (e) {
      if (e.status === 409) setConflito(e.body);
      else falhar(e.message);
    }
  }

  function iniciarRemarcacao(sessao) {
    setRemarcandoId(sessao.id);
    setData(sessao.data);
    setHoraInicio(hhmm(sessao.hora_inicio));
    setHoraFim(hhmm(sessao.hora_fim));
    setConflito(null);
    setMensagem(null);
  }

  function cancelarRemarcacao() {
    setRemarcandoId(null);
    setData("");
    setConflito(null);
  }

  async function excluirSessao(sessao) {
    if (!confirm(`Excluir a sessão de ${formatarData(sessao.data)}?`)) return;
    try {
      await api.del(`/campanhas/${campanhaId}/sessoes/${sessao.id}`);
      if (remarcandoId === sessao.id) cancelarRemarcacao();
      carregarSessoes();
    } catch (e) {
      falhar(e.message);
    }
  }

  return (
    <Layout
      titulo="Agenda e disponibilidade"
      trilha={[
        souMestre
          ? { rotulo: "Minhas campanhas", para: "/mestre" }
          : { rotulo: "Início", para: "/jogador" },
        { rotulo: campanha?.nome || "Campanha", para: `/campanhas/${campanhaId}` },
      ]}
    >
      {erro && <p className="mensagem-erro">{erro}</p>}

      <div className="cartao">
        <strong>Quando eu NÃO posso jogar</strong>
        <p className="texto-fraco">
          Por padrão você está disponível. Acrescente só os horários em que não pode — toda
          semana, num dia fixo, ou apenas numa data específica.
        </p>

        {faixas.length === 0 && (
          <p className="texto-fraco">Nenhuma restrição: você está disponível a qualquer hora.</p>
        )}

        <div className="faixas">
          {faixas.map((f, i) => {
            const porData = f.data !== null && f.data !== undefined;
            return (
              <div key={i} className="faixa">
                <select
                  value={porData ? "data" : "semana"}
                  onChange={(e) => alternarTipo(i, e.target.value === "data")}
                  aria-label="Tipo de restrição"
                >
                  <option value="semana">Toda semana</option>
                  <option value="data">Só na data</option>
                </select>

                {porData ? (
                  <input
                    type="date"
                    value={f.data}
                    onChange={(e) => alterarFaixa(i, { data: e.target.value })}
                    aria-label="Data indisponível"
                  />
                ) : (
                  <select
                    value={f.dia_semana}
                    onChange={(e) => alterarFaixa(i, { dia_semana: Number(e.target.value) })}
                    aria-label="Dia da semana"
                  >
                    {DIAS.map((dia, idx) => (
                      <option key={dia} value={idx}>
                        {dia}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="time"
                  value={f.hora_inicio}
                  onChange={(e) => alterarFaixa(i, { hora_inicio: e.target.value })}
                  aria-label="A partir de"
                />
                <span className="texto-fraco">até</span>
                <input
                  type="time"
                  value={f.hora_fim}
                  onChange={(e) => alterarFaixa(i, { hora_fim: e.target.value })}
                  aria-label="Até"
                />
                <button
                  type="button"
                  className="secundario botao-pequeno"
                  onClick={() => removerFaixa(i)}
                >
                  Remover
                </button>
              </div>
            );
          })}
        </div>

        <div className="faixas__acoes">
          <button type="button" className="secundario" onClick={() => adicionarFaixa()}>
            + Adicionar faixa
          </button>
          <button
            type="button"
            className="secundario"
            onClick={() => adicionarFaixa({ dia_semana: 1, data: null, ...DIA_INTEIRO })}
          >
            + Dia inteiro
          </button>
          <button type="button" className="primario" onClick={salvarDisponibilidade}>
            Salvar disponibilidade
          </button>
        </div>
      </div>

      {souMestre && (
        <div className="cartao">
          <strong>{remarcandoId ? "Remarcar sessão" : "Marcar sessão"}</strong>

          <div className="faixa" style={{ marginTop: "0.5rem" }}>
            <input
              type="date"
              value={data}
              onChange={(e) => {
                setData(e.target.value);
                setSugestoes(null);
              }}
              aria-label="Data da sessão"
            />
            <input
              type="time"
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              aria-label="Hora de início"
            />
            <span className="texto-fraco">até</span>
            <input
              type="time"
              value={horaFim}
              onChange={(e) => setHoraFim(e.target.value)}
              aria-label="Hora de término"
            />
          </div>

          <div className="faixas__acoes">
            <button className="primario" onClick={() => marcarSessao(false)} disabled={!data}>
              {remarcandoId ? "Salvar nova data" : "Marcar sessão"}
            </button>
            <button className="secundario" onClick={buscarSugestoes} disabled={!data}>
              Ver horários livres
            </button>
            {remarcandoId && (
              <button className="secundario" onClick={cancelarRemarcacao}>
                Cancelar
              </button>
            )}
          </div>

          {sugestoes && (
            <div style={{ marginTop: "0.75rem" }}>
              {sugestoes.length === 0 ? (
                <p className="texto-fraco">
                  Nenhuma faixa dessa duração está livre para todos em {formatarData(data)}.
                </p>
              ) : (
                <>
                  <p className="texto-fraco">
                    Faixas sem conflito em {formatarData(data)} — clique para usar:
                  </p>
                  <div className="faixas__acoes">
                    {sugestoes.map((s) => (
                      <button
                        key={`${s.hora_inicio}-${s.hora_fim}`}
                        type="button"
                        className="secundario botao-pequeno"
                        onClick={() => {
                          setHoraInicio(s.hora_inicio);
                          setHoraFim(s.hora_fim);
                        }}
                      >
                        {s.hora_inicio}–{s.hora_fim}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {conflito && (
            <div className="aviso-conflito" style={{ marginTop: "0.75rem" }}>
              <strong>⚠ Conflito de horário</strong>
              <p>
                Jogadores indisponíveis:{" "}
                {conflito.jogadores_indisponiveis.map((j) => j.nome).join(", ")}
              </p>
              <button className="secundario" onClick={() => marcarSessao(true)}>
                Marcar mesmo assim
              </button>
            </div>
          )}
        </div>
      )}

      {mensagem && <p className={`mensagem-${mensagem.tipo}`}>{mensagem.texto}</p>}

      <div className="cartao">
        <strong>Sessões marcadas</strong>
        {sessoes.length === 0 && <p className="texto-fraco">Nenhuma sessão marcada ainda.</p>}
        {sessoes.map((s) => (
          <div key={s.id} className="linha-sessao">
            <span>
              {formatarData(s.data)} · {hhmm(s.hora_inicio)}–{hhmm(s.hora_fim)}
              {s.marcada_com_conflito ? " · ⚠ com conflito" : ""}
            </span>
            {souMestre && (
              <span style={{ display: "flex", gap: "0.5rem" }}>
                <button className="secundario botao-pequeno" onClick={() => iniciarRemarcacao(s)}>
                  Remarcar
                </button>
                <button className="secundario botao-pequeno" onClick={() => excluirSessao(s)}>
                  Excluir
                </button>
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="cartao">
        <strong>Indisponibilidade de todos</strong>
        {todasDisponibilidades.length === 0 && (
          <p className="texto-fraco">Ninguém marcou indisponibilidade ainda.</p>
        )}
        {todasDisponibilidades.map((d) => (
          <div key={d.id} className="linha-sessao">
            <span>
              <strong>{d.usuario_nome}</strong>
              {" — "}
              {d.data ? formatarData(d.data) : `${DIAS[d.dia_semana]} (toda semana)`}
              {" · "}
              {hhmm(d.hora_inicio)}–{hhmm(d.hora_fim)}
            </span>
          </div>
        ))}
      </div>
    </Layout>
  );
}
