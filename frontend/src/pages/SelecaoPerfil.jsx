import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { Layout } from "../components/Layout";

const OPCOES = [
  {
    perfil: "mestre",
    titulo: "Mestre",
    icone: "♛",
    texto: "Crie campanhas, convide jogadores e marque sessões sem conflito de horário.",
  },
  {
    perfil: "jogador",
    titulo: "Jogador",
    icone: "⚔",
    texto: "Entre em campanhas, crie suas fichas e informe quando não pode jogar.",
  },
];

export function SelecaoPerfil() {
  const { escolherPerfil } = useAuth();
  const navigate = useNavigate();

  function escolher(perfil) {
    escolherPerfil(perfil);
    navigate(perfil === "mestre" ? "/mestre" : "/jogador");
  }

  return (
    <Layout>
      <div className="selecao-perfil">
        <h1>Como você quer jogar hoje?</h1>
        <p className="texto-fraco">
          Você pode ser mestre em uma campanha e jogador em outra. Dá para trocar a qualquer momento no topo da tela.
        </p>
        <div className="selecao-perfil__opcoes">
          {OPCOES.map((o) => (
            <button key={o.perfil} className="cartao cartao--opcao" onClick={() => escolher(o.perfil)}>
              <span className="cartao--opcao__icone" aria-hidden="true">{o.icone}</span>
              <strong className="cartao__titulo">{o.titulo}</strong>
              <span className="cartao__texto">{o.texto}</span>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  );
}
