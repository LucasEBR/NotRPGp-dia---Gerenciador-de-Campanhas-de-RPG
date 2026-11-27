import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext"; // NOVO
import { enviarAvatar } from "../lib/avatar"; // NOVO
import { Layout } from "../components/Layout";

export function EditarFicha() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth(); // NOVO
  const [personagem, setPersonagem] = useState(null);
  const [nome, setNome] = useState("");
  const [classe, setClasse] = useState("");
  const [nivel, setNivel] = useState(1);
  const [avatarUrl, setAvatarUrl] = useState(""); // NOVO
  const [enviandoImagem, setEnviandoImagem] = useState(false); // NOVO
  const [erro, setErro] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    api.get(`/personagens/${id}`).then((p) => {
      setPersonagem(p);
      setNome(p.nome);
      setClasse(p.ficha?.classe || "");
      setNivel(p.ficha?.nivel || 1);
      setAvatarUrl(p.avatar_url || ""); // NOVO
    }).catch((e) => setErro(e.message));
  }, [id]);

  // NOVO: envia a imagem escolhida para o Supabase Storage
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

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      const atualizado = await api.put(`/personagens/${id}`, {
        nome,
        ficha: { ...personagem.ficha, classe, nivel: Number(nivel) },
        avatar_url: avatarUrl || null, // NOVO
      });
      setPersonagem(atualizado);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!confirm("Excluir este personagem? Essa ação não pode ser desfeita.")) return;
    await api.del(`/personagens/${id}`);
    navigate("/jogador");
  }

  if (!personagem) return <Layout><p>{erro || "Carregando..."}</p></Layout>;

  return (
    <Layout>
      <div className="cartao" style={{ maxWidth: 480 }}>
        <h2>Editar Ficha</h2>
        <p style={{ color: "var(--cor-texto-fraco)" }}>Sistema: {personagem.sistema_rpg}</p>
        <form onSubmit={salvar}>
          <label>Nome</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />

          <label>Classe</label>
          <input value={classe} onChange={(e) => setClasse(e.target.value)} />

          <label>Nível</label>
          <input type="number" min={1} value={nivel} onChange={(e) => setNivel(e.target.value)} />

          {/* NOVO: campo de imagem */}
          <label>Imagem do personagem (opcional)</label>
          <input type="file" accept="image/*" onChange={escolherImagem} />
          {enviandoImagem && <p>Enviando imagem...</p>}
          {avatarUrl && (
            <div style={{ marginTop: "0.5rem" }}>
              <img
                src={avatarUrl}
                alt="Avatar do personagem"
                style={{ width: 96, height: 96, objectFit: "cover", borderRadius: "50%" }}
              />
              <div>
                <button type="button" className="secundario" onClick={() => setAvatarUrl("")}>
                  Remover imagem
                </button>
              </div>
            </div>
          )}

          {erro && <p style={{ color: "var(--cor-perigo)" }}>{erro}</p>}

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className="primario" type="submit" disabled={salvando || enviandoImagem}>
              {salvando ? "Salvando..." : "Salvar"}
            </button>
            <button type="button" className="secundario" onClick={excluir}>Excluir</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}