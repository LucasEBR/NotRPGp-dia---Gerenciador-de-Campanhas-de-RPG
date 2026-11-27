import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { enviarAvatar } from "../lib/avatar";
import { nomeSistema } from "../lib/sistemas";
import { Layout } from "../components/Layout";
import { Carregando } from "../components/Carregando";
import { Avatar } from "../components/Avatar";
import { FichaContext } from "../components/ficha/Campos";
import { ABAS_DND, CabecalhoDnd } from "../components/ficha/FichaDnd";
import { ABAS_TORMENTA, CabecalhoTormenta } from "../components/ficha/FichaTormenta";
import { ABAS_ORDEM, CabecalhoOrdem } from "../components/ficha/FichaOrdem";

// cada sistema tem seu modelo de ficha
const MODELOS = {
  dnd5e: { abas: ABAS_DND, Cabecalho: CabecalhoDnd, tema: "dnd" },
  tormenta20: { abas: ABAS_TORMENTA, Cabecalho: CabecalhoTormenta, tema: "t20" },
  ordem_paranormal: { abas: ABAS_ORDEM, Cabecalho: CabecalhoOrdem, tema: "ordem" },
};

export function EditarFicha() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario, perfil } = useAuth();

  const [personagem, setPersonagem] = useState(null);
  const [jogadores, setJogadores] = useState([]);
  const [trocandoDono, setTrocandoDono] = useState(false);
  const [valores, setValores] = useState({});
  const [nome, setNome] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [alterado, setAlterado] = useState(false);
  const [aba, setAba] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  const [mensagem, setMensagem] = useState(null); // { tipo, texto }
  const [erro, setErro] = useState(null);

  // o mestre da campanha não edita a ficha, mas pode reatribuí-la a outro jogador
  const souMestre = personagem?.mestre_id === usuario?.id;

  useEffect(() => {
    api
      .get(`/personagens/${id}`)
      .then((p) => {
        setPersonagem(p);
        setValores(p.ficha ?? {});
        setNome(p.nome);
        setAvatarUrl(p.avatar_url);
      })
      .catch((e) => setErro(e.message));
  }, [id]);

  // a lista de donos possíveis só interessa ao mestre da campanha
  useEffect(() => {
    if (!souMestre || !personagem?.campanha_id) return;
    api
      .get(`/campanhas/${personagem.campanha_id}/jogadores`)
      .then(setJogadores)
      .catch(() => setJogadores([]));
  }, [souMestre, personagem?.campanha_id]);

  // avisa antes de fechar a aba com alterações não salvas
  useEffect(() => {
    if (!alterado) return;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [alterado]);

  const podeEditar = Boolean(personagem?.pode_editar);
  const modelo = MODELOS[personagem?.sistema_rpg] ?? MODELOS.dnd5e;
  const abaAtual = aba ?? modelo.abas[0].id;

  const contexto = useMemo(
    () => ({
      valores,
      somenteLeitura: !podeEditar,
      definir: (chave, valor) => {
        setValores((v) => ({ ...v, [chave]: valor }));
        setAlterado(true);
        setMensagem(null);
      },
    }),
    [valores, podeEditar]
  );

  const trilha = personagem
    ? [
        perfil === "mestre" ? { rotulo: "Minhas campanhas", para: "/mestre" } : { rotulo: "Início", para: "/jogador" },
        { rotulo: personagem.campanha_nome, para: `/campanhas/${personagem.campanha_id}` },
      ]
    : [];

  if (!personagem) {
    return (
      <Layout titulo="Ficha">
        {erro ? <p className="mensagem-erro">{erro}</p> : <Carregando />}
      </Layout>
    );
  }

  /** Mestre reatribui a ficha a outro jogador da campanha. */
  async function trocarDono(novoDonoId) {
    if (novoDonoId === personagem.jogador_id) return;
    setTrocandoDono(true);
    setMensagem(null);
    try {
      await api.put(`/personagens/${id}/dono`, { jogador_id: novoDonoId });
      // recarrega: mudar o dono muda também quem pode editar
      const atualizado = await api.get(`/personagens/${id}`);
      setPersonagem(atualizado);
      setMensagem({ tipo: "sucesso", texto: "Dono da ficha atualizado." });
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e.message });
    } finally {
      setTrocandoDono(false);
    }
  }

  async function escolherImagem(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return setMensagem({ tipo: "erro", texto: "Escolha um arquivo de imagem." });
    if (arquivo.size > 2 * 1024 * 1024) return setMensagem({ tipo: "erro", texto: "A imagem deve ter no máximo 2 MB." });
    setEnviandoImagem(true);
    try {
      setAvatarUrl(await enviarAvatar(arquivo, usuario.id));
      setAlterado(true);
    } catch {
      setMensagem({ tipo: "erro", texto: "Não foi possível enviar a imagem." });
    } finally {
      setEnviandoImagem(false);
    }
  }

  async function salvar() {
    if (!nome.trim()) return setMensagem({ tipo: "erro", texto: "O personagem precisa de um nome." });
    setSalvando(true);
    setMensagem(null);
    try {
      const salvo = await api.put(`/personagens/${id}`, { nome: nome.trim(), ficha: valores, avatar_url: avatarUrl || null });
      setPersonagem((p) => ({ ...p, ...salvo }));
      setAlterado(false);
      setMensagem({ tipo: "sucesso", texto: "Ficha salva!" });
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e.message });
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!confirm(`Excluir ${personagem.nome}? Essa ação não pode ser desfeita.`)) return;
    try {
      await api.del(`/personagens/${id}`);
      navigate(`/campanhas/${personagem.campanha_id}`);
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e.message });
    }
  }

  const { Cabecalho } = modelo;

  return (
    <Layout
      titulo={personagem.nome}
      trilha={trilha}
      acoes={
        <>
          <button className="secundario" onClick={() => window.print()}>Imprimir</button>
          {podeEditar && (
            <button className="primario" onClick={salvar} disabled={salvando || enviandoImagem || !alterado}>
              {salvando ? "Salvando..." : alterado ? "Salvar" : "Salvo"}
            </button>
          )}
        </>
      }
    >
      <FichaContext.Provider value={contexto}>
        <div className={`ficha ficha--${modelo.tema}`}>
          {!podeEditar && (
            <p className="ficha-aviso">Você está vendo a ficha de {personagem.jogador_nome}. Só o dono pode editar.</p>
          )}

          {souMestre && (
            <div className="ficha-aviso" style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
              <label htmlFor="trocar-dono" style={{ margin: 0 }}>Dono da ficha:</label>
              <select
                id="trocar-dono"
                value={personagem.jogador_id}
                disabled={trocandoDono}
                onChange={(e) => trocarDono(e.target.value)}
                style={{ margin: 0, width: "auto" }}
              >
                {jogadores.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.id === usuario.id ? `${j.nome} (você)` : j.nome}
                  </option>
                ))}
              </select>
              {trocandoDono && <span className="texto-fraco">Salvando...</span>}
            </div>
          )}
          {mensagem && <p className={`mensagem-${mensagem.tipo}`}>{mensagem.texto}</p>}

          <header className="ficha-topo">
            <div className="ficha-topo__identidade">
              <Avatar url={avatarUrl} nome={nome || "?"} tamanho={88} />
              <div className="ficha-topo__nome">
                <label className="ficha-campo">
                  <input
                    className="ficha-topo__input-nome"
                    value={nome}
                    onChange={(e) => { setNome(e.target.value); setAlterado(true); }}
                    readOnly={!podeEditar}
                    maxLength={80}
                    aria-label="Nome do personagem"
                  />
                  <span className="ficha-campo__rotulo">Nome do personagem · {nomeSistema(personagem.sistema_rpg)}</span>
                </label>
                {podeEditar && (
                  <label className="botao secundario botao-pequeno nao-imprimir">
                    {enviandoImagem ? "Enviando..." : "Trocar imagem"}
                    <input type="file" accept="image/*" onChange={escolherImagem} hidden disabled={enviandoImagem} />
                  </label>
                )}
              </div>
            </div>
            <Cabecalho jogador={personagem.jogador_nome} />
          </header>

          <nav className="ficha-abas nao-imprimir" role="tablist" aria-label="Partes da ficha">
            {modelo.abas.map((a) => (
              <button
                key={a.id}
                role="tab"
                aria-selected={abaAtual === a.id}
                className={`ficha-abas__aba ${abaAtual === a.id ? "ficha-abas__aba--ativa" : ""}`}
                onClick={() => setAba(a.id)}
              >
                {a.rotulo}
              </button>
            ))}
          </nav>

          {/* todas as abas ficam no HTML: na tela só a ativa aparece; na impressão, todas */}
          {modelo.abas.map(({ id: abaId, rotulo, Componente }) => (
            <div key={abaId} role="tabpanel" className={`ficha-painel ${abaAtual === abaId ? "ficha-painel--ativo" : ""}`}>
              <h2 className="ficha-painel__titulo-impressao">{rotulo}</h2>
              <Componente />
            </div>
          ))}

          {podeEditar && (
            <div className="ficha-rodape nao-imprimir">
              <button className="secundario" onClick={excluir}>Excluir personagem</button>
              <button className="primario" onClick={salvar} disabled={salvando || enviandoImagem || !alterado}>
                {salvando ? "Salvando..." : alterado ? "Salvar alterações" : "Tudo salvo"}
              </button>
            </div>
          )}
        </div>
      </FichaContext.Provider>
    </Layout>
  );
}
