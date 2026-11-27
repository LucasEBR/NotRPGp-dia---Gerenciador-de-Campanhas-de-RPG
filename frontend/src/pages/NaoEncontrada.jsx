import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { useAuth } from "../lib/AuthContext";

export function NaoEncontrada() {
  const { usuario, perfil } = useAuth();
  const inicio = !usuario ? "/login" : perfil === "mestre" ? "/mestre" : perfil === "jogador" ? "/jogador" : "/perfil";

  return (
    <Layout>
      <div className="estado-vazio">
        <span className="estado-vazio__icone" aria-hidden="true">404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço que você abriu não existe ou foi removido.</p>
        <Link to={inicio} className="botao primario">Voltar ao início</Link>
      </div>
    </Layout>
  );
}
