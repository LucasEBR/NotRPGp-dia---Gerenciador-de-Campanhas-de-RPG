import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { SISTEMAS, nomeSistema } from "../lib/sistemas";



// Serve para CRIAR (rota /mestre/campanhas/nova) e para EDITAR (rota /campanhas/:id/editar)
export function CriarCampanha() {
  const { id } = useParams(); // só existe na rota de edição
  const editando = Boolean(id);

  const [nome, setNome] = useState("");
  const [sistema, setSistema] = useState(SISTEMAS[0].valor);
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState(null);
  const navigate = useNavigate();

  // no modo edição, preenche o formulário com os dados atuais da campanha
  useEffect(() => {
    if (!editando) return;
    api
      .get(`/campanhas/${id}`)
      .then((c) => {
        setNome(c.nome);
        setSistema(c.sistema_rpg);
        setDescricao(c.descricao || "");
      })
      .catch((e) => setErro(e.message));
  }, [id]);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    // o sistema só é enviado na criação: depois disso ele não pode mudar
    const corpo = editando ? { nome, descricao } : { nome, sistema_rpg: sistema, descricao };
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

          {erro && <p style={{ color: "var(--cor-perigo)" }}>{erro}</p>}
          <button className="primario" type="submit">
            {editando ? "Salvar alterações" : "Criar campanha"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
