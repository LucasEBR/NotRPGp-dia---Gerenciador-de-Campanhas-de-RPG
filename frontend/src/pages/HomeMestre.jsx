import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { Carregando } from "../components/Carregando";
import { CampanhaCard } from "../components/CampanhaCard";

export function HomeMestre() {
  const [campanhas, setCampanhas] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    api
      .get("/campanhas")
      .then((lista) => setCampanhas(lista.filter((c) => c.sou_mestre)))
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  const filtradas = campanhas.filter((c) => c.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <Layout
      titulo="Minhas campanhas"
      acoes={<Link to="/mestre/campanhas/nova" className="botao primario">+ Nova campanha</Link>}
    >
      <input
        className="campo-busca"
        placeholder="Buscar campanha pelo nome..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        aria-label="Buscar campanha"
      />

      {carregando && <Carregando />}
      {erro && <p className="mensagem-erro">{erro}</p>}

      <div className="lista-campanhas">
        {filtradas.map((c) => (
          <CampanhaCard
            key={c.id}
            campanha={c}
            acoes={[{ rotulo: "Editar", para: `/campanhas/${c.id}/editar` }]}
          />
        ))}
      </div>

      {!carregando && !erro && filtradas.length === 0 && (
        <div className="estado-vazio">
          <h2>{busca ? "Nenhuma campanha com esse nome" : "Você ainda não mestra nenhuma campanha"}</h2>
          {!busca && (
            <>
              <p>Crie sua primeira mesa e convide os jogadores por QR Code ou link.</p>
              <Link to="/mestre/campanhas/nova" className="botao primario">Criar campanha</Link>
            </>
          )}
        </div>
      )}
    </Layout>
  );
}
