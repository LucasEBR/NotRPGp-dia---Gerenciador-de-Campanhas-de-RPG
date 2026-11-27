import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { Avatar } from "./Avatar";

// Links do menu principal, de acordo com o modo escolhido (mestre ou jogador)
const MENU = {
  mestre: [
    { para: "/mestre", rotulo: "Minhas campanhas", fim: true },
    { para: "/mestre/campanhas/nova", rotulo: "Nova campanha" },
  ],
  jogador: [
    { para: "/jogador", rotulo: "Início", fim: true },
  ],
};

/**
 * Estrutura comum de todas as telas.
 * - titulo: título grande da página
 * - trilha: [{ rotulo, para }] — caminho até a página atual (ex.: Campanhas › Mesa X)
 * - acoes: botões exibidos à direita do título
 */
export function Layout({ children, titulo, trilha = [], acoes }) {
  const { usuario, dadosUsuario, perfil, escolherPerfil, logout } = useAuth();
  const nomeExibido = dadosUsuario?.nome || usuario?.email || "";
  const navigate = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);

  const inicio = perfil === "mestre" ? "/mestre" : perfil === "jogador" ? "/jogador" : "/perfil";
  const voltarPara = trilha.length > 0 ? trilha[trilha.length - 1].para : null;

  function trocarPerfil(novo) {
    if (novo === perfil) return;
    escolherPerfil(novo);
    setMenuAberto(false);
    navigate(novo === "mestre" ? "/mestre" : "/jogador");
  }

  async function sair() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <Link to={usuario ? inicio : "/login"} className="logo" onClick={() => setMenuAberto(false)}>
            <img className="logo__icone" src="/favicon.svg" alt="" aria-hidden="true" />
            NotRPGpédia
          </Link>

          {usuario && (
            <>
              <button
                className="menu-toggle"
                aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                aria-expanded={menuAberto}
                onClick={() => setMenuAberto((v) => !v)}
              >
                <span /><span /><span />
              </button>

              <nav className={`nav ${menuAberto ? "nav--aberto" : ""}`} aria-label="Navegação principal">
                {perfil && (
                  <ul className="nav__links">
                    {MENU[perfil].map((item) => (
                      <li key={item.para}>
                        <NavLink
                          to={item.para}
                          end={item.fim}
                          className={({ isActive }) => `nav__link ${isActive ? "nav__link--ativo" : ""}`}
                          onClick={() => setMenuAberto(false)}
                        >
                          {item.rotulo}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="seletor-perfil" role="group" aria-label="Modo de uso">
                  {["mestre", "jogador"].map((p) => (
                    <button
                      key={p}
                      className={`seletor-perfil__opcao ${perfil === p ? "seletor-perfil__opcao--ativa" : ""}`}
                      aria-pressed={perfil === p}
                      onClick={() => trocarPerfil(p)}
                    >
                      {p === "mestre" ? "Mestre" : "Jogador"}
                    </button>
                  ))}
                </div>

                <div className="usuario">
                  <NavLink
                    to="/configuracoes"
                    className={({ isActive }) => `usuario__link ${isActive ? "usuario__link--ativo" : ""}`}
                    title="Configurações da conta"
                    onClick={() => setMenuAberto(false)}
                  >
                    <Avatar url={dadosUsuario?.avatar_url} nome={nomeExibido} tamanho={32} />
                    <span className="usuario__email">{nomeExibido}</span>
                    <span className="usuario__engrenagem" aria-hidden="true">⚙</span>
                    <span className="sr-only">Configurações</span>
                  </NavLink>
                  <button className="secundario botao-pequeno" onClick={sair}>Sair</button>
                </div>
              </nav>
            </>
          )}
        </div>
      </header>

      <main className="app-content">
        {(trilha.length > 0 || titulo) && (
          <div className="cabecalho-pagina">
            {trilha.length > 0 && (
              <nav className="trilha" aria-label="Você está em">
                <Link to={voltarPara} className="trilha__voltar" aria-label="Voltar">←</Link>
                <ol>
                  {trilha.map((item) => (
                    <li key={item.para}><Link to={item.para}>{item.rotulo}</Link></li>
                  ))}
                  {titulo && <li aria-current="page">{titulo}</li>}
                </ol>
              </nav>
            )}
            {titulo && (
              <div className="cabecalho-pagina__linha">
                <h1>{titulo}</h1>
                {acoes && <div className="cabecalho-pagina__acoes">{acoes}</div>}
              </div>
            )}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
