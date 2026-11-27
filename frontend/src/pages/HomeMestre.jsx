import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { Carregando } from "../components/Carregando";
import { nomeSistema } from "../lib/sistemas";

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

      <div className="grade-cartoes">
        {filtradas.map((c) => (
          <Link key={c.id} to={`/campanhas/${c.id}`} className="cartao cartao--link">
            <span className="etiqueta">{nomeSistema(c.sistema_rpg)}</span>
            <strong className="cartao__titulo">{c.nome}</strong>
            {c.descricao && <p className="cartao__texto">{c.descricao}</p>}
            <span className="cartao__rodape">Abrir campanha →</span>
          </Link>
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
