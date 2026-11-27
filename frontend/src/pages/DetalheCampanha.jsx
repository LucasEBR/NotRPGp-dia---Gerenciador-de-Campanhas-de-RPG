import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, baixarCsv } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { Layout } from "../components/Layout";
import { Carregando } from "../components/Carregando";
import { Avatar } from "../components/Avatar";
import { ResumoFicha } from "../components/ResumoFicha";
import { ModalJogadores } from "../components/ModalJogadores";
import { nomeSistema } from "../lib/sistemas";

const TAM_PAGINA = 10;

export function DetalheCampanha() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [campanha, setCampanha] = useState(null);
  const [personagens, setPersonagens] = useState([]);
  const [mostrarJogadores, setMostrarJogadores] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    api.get(`/campanhas/${id}`).then(setCampanha).catch((e) => setErro(e.message));
    recarregarPersonagens(1);
  }, [id]);

  // busca a página p da lista de personagens, aplicando o filtro de nome atual
  function recarregarPersonagens(p = 1) {
    api
      .get(
        `/campanhas/${id}/personagens?nome=${encodeURIComponent(filtro)}&page=${p}&pageSize=${TAM_PAGINA}`
      )
      .then((r) => {
        setPersonagens(r.dados);
        setTotal(r.total);
        setPagina(p);
      })
      .catch((e) => setErro(e.message));
  }

  async function gerarNovoQrCode() {
    try {
      // devolve a campanha com token, link e QR Code novos
      const resultado = await api.post(`/campanhas/${id}/qrcode`, {});
      setCampanha((c) => ({ ...c, ...resultado }));
      setCopiado(false);
    } catch (e) {
      setErro(e.message);
    }
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(campanha.link_entrada);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  async function excluirCampanha() {
    if (!confirm("Excluir esta campanha? Personagens e sessões dela também serão apagados.")) return;
    try {
      await api.del(`/campanhas/${id}`);
      navigate("/mestre");
    } catch (e) {
      setErro(e.message);
    }
  }

  if (!campanha)
    return (
      <Layout titulo="Campanha">
        {erro ? <p className="mensagem-erro">{erro}</p> : <Carregando />}
      </Layout>
    );

  const souMestre = campanha.mestre_id === usuario?.id;
  const trilha = [souMestre ? { rotulo: "Minhas campanhas", para: "/mestre" } : { rotulo: "Início", para: "/jogador" }];
  const totalPaginas = Math.max(Math.ceil(total / TAM_PAGINA), 1);

  return (
    <Layout
      titulo={campanha.nome}
      trilha={trilha}
      acoes={
        <>
          <Link to={`/campanhas/${id}/calendario`} className="botao primario">Agenda e sessões</Link>
          {souMestre && <Link to={`/campanhas/${id}/editar`} className="botao secundario">Editar</Link>}
        </>
      }
    >
      <span className="etiqueta">{nomeSistema(campanha.sistema_rpg)}</span>
      {campanha.descricao && <p>{campanha.descricao}</p>}

      {souMestre && (
        <div className="cartao">
          <strong>Acesso à campanha</strong>
          <p style={{ color: "var(--cor-texto-fraco)" }}>
            O convite expira em {new Date(campanha.qr_code_expira_em).toLocaleString("pt-BR")}.
          </p>

          {campanha.qr_code_imagem && (
            <img
              src={campanha.qr_code_imagem}
              alt="QR Code de acesso"
              style={{ display: "block", width: 160, marginBottom: "0.75rem" }}
            />
          )}

          {campanha.link_entrada && (
            <>
              <label>Link de convite (para quem está no computador)</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  readOnly
                  value={campanha.link_entrada}
                  onFocus={(e) => e.target.select()}
                />
                <button className="secundario" onClick={copiarLink}>
                  {copiado ? "Copiado!" : "Copiar"}
                </button>
              </div>
            </>
          )}

          <button className="secundario" style={{ marginTop: "0.75rem" }} onClick={gerarNovoQrCode}>
            Gerar novo QR Code e link
          </button>
        </div>
      )}

      <div className="cartao">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <strong>Personagens na campanha</strong>
          <button
            type="button"
            className="secundario botao-pequeno"
            onClick={() => setMostrarJogadores(true)}
          >
            Ver jogadores
          </button>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
          <input placeholder="Filtrar por nome" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          <button className="secundario" onClick={() => recarregarPersonagens(1)}>Filtrar</button>
        </div>

        {/* NOVO: cada linha mostra o avatar do personagem */}
        <ul className="lista" style={{ marginTop: "0.75rem" }}>
          {personagens.map((p) => (
            <li key={p.id}>
              <Link to={`/personagens/${p.id}`} className="lista__item">
                <Avatar url={p.avatar_url} nome={p.nome} tamanho={40} />
                <span style={{ display: "grid", gap: "0.25rem", minWidth: 0 }}>
                  <span>
                    <strong>{p.nome}</strong>
                    <span className="texto-fraco"> · {p.jogador_nome}</span>
                  </span>
                  <ResumoFicha resumo={p.resumo} />
                </span>
                <span className="lista__seta" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
        {personagens.length === 0 && (
          <p style={{ color: "var(--cor-texto-fraco)" }}>Nenhum personagem encontrado.</p>
        )}

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "0.75rem" }}>
          <button
            className="secundario"
            disabled={pagina <= 1}
            onClick={() => recarregarPersonagens(pagina - 1)}
          >
            Anterior
          </button>
          <span>Página {pagina} de {totalPaginas}</span>
          <button
            className="secundario"
            disabled={pagina >= totalPaginas}
            onClick={() => recarregarPersonagens(pagina + 1)}
          >
            Próxima
          </button>
        </div>
      </div>

      {mostrarJogadores && (
        <ModalJogadores
          campanhaId={id}
          souMestre={souMestre}
          aoFechar={() => setMostrarJogadores(false)}
          aoMudar={() => recarregarPersonagens(1)}
        />
      )}

      <div className="cabecalho-pagina__acoes">
        <Link to={`/personagens/novo?campanha_id=${id}`} className="botao primario">+ Criar ficha nesta campanha</Link>
        {souMestre && (
          <>
            <button
              className="secundario"
              onClick={() => baixarCsv(`/campanhas/${id}/relatorio`, "relatorio-campanha.csv").catch((e) => setErro(e.message))}
            >
              Exportar relatório (CSV)
            </button>
            <button className="secundario" onClick={excluirCampanha}>Excluir campanha</button>
          </>
        )}
      </div>

      {erro && <p className="mensagem-erro">{erro}</p>}
    </Layout>
  );
}