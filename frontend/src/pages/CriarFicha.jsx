import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { enviarAvatar } from "../lib/avatar";
import { nomeSistema } from "../lib/sistemas";
import { Layout } from "../components/Layout";
import { Avatar } from "../components/Avatar";

export function CriarFicha() {
  const [params] = useSearchParams();
  const campanhaId = params.get("campanha_id");
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [campanha, setCampanha] = useState(null);
  const [nome, setNome] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!campanhaId) return setErro("Acesse esta tela a partir de uma campanha.");
    api.get(`/campanhas/${campanhaId}`).then(setCampanha).catch((e) => setErro(e.message));
  }, [campanhaId]);

  async function escolherImagem(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setErro(null);
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha um arquivo de imagem.");
    if (arquivo.size > 2 * 1024 * 1024) return setErro("A imagem deve ter no máximo 2 MB.");
    try {
      setEnviandoImagem(true);
      setAvatarUrl(await enviarAvatar(arquivo, usuario.id));
    } catch {
      setErro("Não foi possível enviar a imagem. Tente novamente.");
    } finally {
      setEnviandoImagem(false);
    }
  }

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim()) return setErro("Dê um nome ao personagem.");
    setSalvando(true);
    try {
      const personagem = await api.post("/personagens", {
        campanha_id: campanhaId,
        nome: nome.trim(),
        avatar_url: avatarUrl || null,
      });
      navigate(`/personagens/${personagem.id}`);
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }

  return (
    <Layout
      titulo="Nova ficha de personagem"
      trilha={campanhaId ? [{ rotulo: campanha?.nome || "Campanha", para: `/campanhas/${campanhaId}` }] : []}
    >
      <div className="cartao" style={{ maxWidth: 560 }}>
        {campanha && (
          <p className="cartao__texto">
            Sistema da campanha: <span className="etiqueta">{nomeSistema(campanha.sistema_rpg)}</span>
            <br />
            Só o nome é obrigatório agora. O resto da ficha você preenche na próxima tela.
          </p>
        )}
        <form onSubmit={enviar} style={{ marginTop: "1rem" }}>
          <div className="form-perfil__foto">
            <Avatar url={avatarUrl} nome={nome || "?"} tamanho={80} />
            <label className="botao secundario botao-pequeno">
              {enviandoImagem ? "Enviando..." : avatarUrl ? "Trocar imagem" : "Escolher imagem (opcional)"}
              <input type="file" accept="image/*" onChange={escolherImagem} hidden disabled={enviandoImagem} />
            </label>
          </div>

          <label htmlFor="nome-personagem">Nome do personagem</label>
          <input id="nome-personagem" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} required />

          {erro && <p className="mensagem-erro">{erro}</p>}
          <button className="primario" type="submit" disabled={!campanha || salvando || enviandoImagem}>
            {salvando ? "Criando..." : "Criar e abrir ficha"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
