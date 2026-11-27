import React from "react";

/**
 * Captura erros de renderização em qualquer tela filha e mostra uma mensagem
 * amigável no lugar da tela branca. Erros de eventos assíncronos (fetch) não
 * passam por aqui — esses são tratados nas próprias telas.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    console.error("[ErrorBoundary]", erro, info?.componentStack);
  }

  render() {
    if (!this.state.erro) return this.props.children;

    return (
      <div className="estado-vazio" style={{ minHeight: "100vh", justifyContent: "center" }}>
        <span className="estado-vazio__icone" aria-hidden="true">!</span>
        <h1>Algo deu errado</h1>
        <p>
          Encontramos um erro inesperado nesta tela. Tente recarregar a página;
          se continuar, volte ao início.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" className="botao primario" onClick={() => window.location.reload()}>
            Recarregar
          </button>
          <a className="botao" href="/">Voltar ao início</a>
        </div>
      </div>
    );
  }
}
