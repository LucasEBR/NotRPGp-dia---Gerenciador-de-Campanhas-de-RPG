import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { SISTEMAS, nomeSistema } from "../lib/sistemas";
import { enviarCapaCampanha } from "../lib/avatar";
import { useAuth } from "../lib/AuthContext";



// Serve para CRIAR (rota /mestre/campanhas/nova) e para EDITAR (rota /campanhas/:id/editar)
export function CriarCampanha() {
  const { id } = useParams(); // só existe na rota de edição
  const editando = Boolean(id);

  const [nome, setNome] = useState("");
  const [sistema, setSistema] = useState(SISTEMAS[0].valor);
  const [descricao, setDescricao] = useState("");
  const [capaUrl, setCapaUrl] = useState(null);
  const [enviandoCapa, setEnviandoCapa] = useState(false);
  const [erro, setErro] = useState(null);
  const navigate = useNavigate();
  const { usuario } = useAuth();

  // Faz o upload na hora em que o mestre escolhe o arquivo e guarda só a URL.
  async function escolherCapa(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) {
      setErro("O arquivo precisa ser uma imagem.");
      return;
    }
    if (arquivo.size > 3 * 1024 * 1024) {
      setErro("A imagem precisa ter no máximo 3 MB.");
      return;
    }
    setErro(null);
    setEnviandoCapa(true);
    try {
      setCapaUrl(await enviarCapaCampanha(arquivo, usuario.id));
    } catch (err) {
      setErro("Não foi possível enviar a imagem: " + err.message);
    } finally {
      setEnviandoCapa(false);
    }
  }

  // no modo edição, preenche o formulário com os dados atuais da campanha
  useEffect(() => {
    if (!editando) return;
    api
      .get(`/campanhas/${id}`)
      .then((c) => {
        setNome(c.nome);
        setSistema(c.sistema_rpg);
        setDescricao(c.descricao || "");
        setCapaUrl(c.capa_url || null);
      })
      .catch((e) => setErro(e.message));
  }, [id]);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    // o sistema só é enviado na criação: depois disso ele não pode mudar
    const corpo = editando
      ? { nome, descricao, capa_url: capaUrl }
      : { nome, sistema_rpg: sistema, descricao, capa_url: capaUrl };
    try {
      const campanha = editando
        ? await api.put(`/campanhas/${id}`, corpo)
        : await api.post("/campanhas", corpo);
      navigate(`/campanhas/${campanha.id}`);
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <Layout
      titulo={editando ? "Editar campanha" : "Nova campanha"}
      trilha={
        editando
          ? [{ rotulo: "Minhas campanhas", para: "/mestre" }, { rotulo: nome || "Campanha", para: `/campanhas/${id}` }]
          : [{ rotulo: "Minhas campanhas", para: "/mestre" }]
      }
    >
      <div className="cartao" style={{ maxWidth: 560 }}>
        <form onSubmit={enviar}>
          <label>Nome</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />

          <label>Sistema de RPG</label>
          {editando ? (
            <>
              <input value={nomeSistema(sistema)} disabled />
              <p className="dica">O sistema é definido na criação e não pode ser alterado.</p>
            </>
          ) : (
            <>
              <select value={sistema} onChange={(e) => setSistema(e.target.value)}>
                {SISTEMAS.map((s) => (
                  <option key={s.valor} value={s.valor}>{s.rotulo}</option>
                ))}
              </select>
              <p className="dica">Atenção: o sistema não poderá ser trocado depois. As fichas seguem o modelo dele.</p>
            </>
          )}

          <label>Descrição (opcional)</label>
          <textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} />

          <label>Imagem de capa (opcional)</label>
          <div
            className="capa-previa"
            style={capaUrl ? { backgroundImage: `url(${capaUrl})` } : undefined}
          >
            {!capaUrl && "Sem imagem — o card usa a cor do sistema"}
          </div>
          <input type="file" accept="image/*" onChange={escolherCapa} disabled={enviandoCapa} />
          {enviandoCapa && <p className="dica">Enviando imagem...</p>}
          {capaUrl && !enviandoCapa && (
            <button type="button" className="secundario" onClick={() => setCapaUrl(null)}>
              Remover imagem
            </button>
          )}

          {erro && <p style={{ color: "var(--cor-perigo)" }}>{erro}</p>}
          <button className="primario" type="submit" disabled={enviandoCapa}>
            {editando ? "Salvar alterações" : "Criar campanha"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
