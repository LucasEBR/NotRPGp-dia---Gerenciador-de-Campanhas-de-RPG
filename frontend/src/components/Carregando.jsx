/** Indicador de carregamento. Use `tela` para ocupar a página inteira. */
export function Carregando({ texto = "Carregando...", tela = false }) {
  return (
    <div className={`carregando ${tela ? "carregando--tela" : ""}`} role="status">
      <span className="carregando__spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
