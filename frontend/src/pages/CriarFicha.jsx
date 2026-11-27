import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext"; // NOVO
import { enviarAvatar } from "../lib/avatar"; // NOVO
import { Layout } from "../components/Layout";

const SISTEMAS = [
  { valor: "dnd5e", rotulo: "D&D 5e" },
  { valor: "tormenta20", rotulo: "Tormenta20 Jogo do Ano" },
  { valor: "ordem_paranormal", rotulo: "Ordem Paranormal RPG" },
];

export function CriarFicha() {
  const [params] = useSearchParams();
  const campanhaId = params.get("campanha_id");
  const { usuario } = useAuth(); // NOVO
  const [nome, setNome] = useState("");
  const [sistema, setSistema] = useState(SISTEMAS[0].valor);
  const [classe, setClasse] = useState("");
  const [nivel, setNivel] = useState(1);
  const [avatarUrl, setAvatarUrl] = useState(""); // NOVO
  const [enviandoImagem, setEnviandoImagem] = useState(false); // NOVO
  const [erro, setErro] = useState(null);
  const navigate = useNavigate();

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

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    if (!campanhaId) return setErro("Acesse esta tela a partir de uma campanha.");
    try {
      const personagem = await api.post("/personagens", {
        campanha_id: campanhaId,
        nome,
        sistema_rpg: sistema,
        ficha: { classe, nivel: Number(nivel) },
        avatar_url: avatarUrl || null, // NOVO
      });
      navigate(`/personagens/${personagem.id}`);
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <Layout>
      <div className="cartao" style={{ maxWidth: 480 }}>
        <h2>Criar Ficha de Personagem</h2>
        <form onSubmit={enviar}>
          <label>Nome do personagem</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />

          <label>Sistema de RPG</label>
          <select value={sistema} onChange={(e) => setSistema(e.target.value)}>
            {SISTEMAS.map((s) => (
              <option key={s.valor} value={s.valor}>{s.rotulo}</option>
            ))}
          </select>

          <label>Classe</label>
          <input value={classe} onChange={(e) => setClasse(e.target.value)} />

          <label>Nível</label>
          <input type="number" min={1} value={nivel} onChange={(e) => setNivel(e.target.value)} />

          {/* NOVO: campo de imagem */}
          <label>Imagem do personagem (opcional)</label>
          <input type="file" accept="image/*" onChange={escolherImagem} />
          {enviandoImagem && <p>Enviando imagem...</p>}
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt="Avatar do personagem"
              style={{ width: 96, height: 96, objectFit: "cover", borderRadius: "50%", marginTop: "0.5rem" }}
            />
          )}

          {erro && <p style={{ color: "var(--cor-perigo)" }}>{erro}</p>}
          <button className="primario" type="submit" disabled={enviandoImagem}>
            Criar personagem
          </button>
        </form>
      </div>
    </Layout>
  );
}