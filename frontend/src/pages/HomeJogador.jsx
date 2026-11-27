import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { Carregando } from "../components/Carregando";
import { CampanhaCard } from "../components/CampanhaCard";
import { ResumoFicha } from "../components/ResumoFicha";
import { nomeSistema } from "../lib/sistemas";
import { Avatar } from "../components/Avatar";

const TAM_PAGINA = 10;

export function HomeJogador() {
  const navigate = useNavigate();
  const [campanhas, setCampanhas] = useState([]);
  const [personagens, setPersonagens] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [tokenEntrar, setTokenEntrar] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);

  function carregarPersonagens(p = 1) {
    return api
      .get(`/personagens?page=${p}&pageSize=${TAM_PAGINA}`)
      .then((r) => {
        setPersonagens(Array.isArray(r) ? r : r.dados ?? []);
        setTotal(Array.isArray(r) ? r.length : r.total ?? 0);
        setPagina(p);
      });
  }

  useEffect(() => {
    Promise.all([
      api.get("/campanhas").then((lista) => setCampanhas(lista.filter((c) => !c.sou_mestre))),
      carregarPersonagens(1),
    ])
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  const totalPaginas = Math.max(Math.ceil(total / TAM_PAGINA), 1);

  async function entrarNaCampanha(e) {
    e.preventDefault();
    setErro(null);
    setEntrando(true);
    try {
      // aceita tanto o código puro quanto o link de convite inteiro (pega o trecho final)
      const token = tokenEntrar.trim().split("/").filter(Boolean).pop();
      const campanha = await api.post("/campanhas/entrar", { token });
      navigate(`/campanhas/${campanha.id}`);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEntrando(false);
    }
  }

  return (
    <Layout titulo="Início">
      <form onSubmit={entrarNaCampanha} className="cartao cartao--destaque">
        <label htmlFor="convite"><strong>Entrar em uma campanha</strong></label>
        <p className="cartao__texto">Cole o link ou o código que o mestre te enviou.</p>
        <div className="linha-formulario">
          <input
            id="convite"
            placeholder="https://.../entrar/abc123 ou abc123"
            value={tokenEntrar}
            onChange={(e) => setTokenEntrar(e.target.value)}
            required
          />
          <button className="primario" type="submit" disabled={entrando}>
            {entrando ? "Entrando..." : "Entrar"}
          </button>
        </div>
      </form>

      {erro && <p className="mensagem-erro">{erro}</p>}
      {carregando && <Carregando />}

      {!carregando && (
        <>
          <section className="secao">
            <h2>Campanhas em que jogo</h2>
            {campanhas.length === 0 ? (
              <p className="texto-fraco">Você ainda não entrou em nenhuma campanha.</p>
            ) : (
              <div className="lista-campanhas">
                {campanhas.map((c) => (
                  <CampanhaCard
                    key={c.id}
                    campanha={c}
                    acoes={[{ rotulo: "Agenda", para: `/campanhas/${c.id}/calendario` }]}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="secao">
            <h2>Meus personagens</h2>
            {personagens.length === 0 ? (
              <p className="texto-fraco">
                Você ainda não tem personagens. Entre em uma campanha e crie sua ficha por lá.
              </p>
            ) : (
              <ul className="lista">
                {personagens.map((p) => (
                  <li key={p.id}>
                    <Link to={`/personagens/${p.id}`} className="lista__item">
                      <Avatar url={p.avatar_url} nome={p.nome} />
                      <span style={{ display: "grid", gap: "0.25rem", minWidth: 0 }}>
                        <span>
                          <strong>{p.nome}</strong>
                          <span className="texto-fraco"> · {nomeSistema(p.sistema_rpg)}</span>
                        </span>
                        <ResumoFicha resumo={p.resumo} />
                      </span>
                      <span className="lista__seta" aria-hidden="true">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {total > TAM_PAGINA && (
              <div className="paginacao">
                <button className="secundario" disabled={pagina <= 1} onClick={() => carregarPersonagens(pagina - 1)}>
                  Anterior
                </button>
                <span>Página {pagina} de {totalPaginas}</span>
                <button className="secundario" disabled={pagina >= totalPaginas} onClick={() => carregarPersonagens(pagina + 1)}>
                  Próxima
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </Layout>
  );
}
