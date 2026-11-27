/**
 * Etiquetas de Raça, Classe e Nível na listagem de personagens.
 *
 * O backend já entrega o campo "resumo" resolvido por sistema, com o rótulo
 * nativo de cada um (Ordem Paranormal diz "Origem" e "NEX", não "Raça" e "Nível").
 * Campo que o sistema não tem, ou que a ficha não preencheu, vira um traço.
 */
export function ResumoFicha({ resumo }) {
  if (!resumo) return null;

  const itens = [
    { chave: "raca", dado: resumo.raca, rotuloVazio: "Raça" },
    { chave: "classe", dado: resumo.classe, rotuloVazio: "Classe" },
    { chave: "nivel", dado: resumo.nivel, rotuloVazio: "Nível", ouro: true },
  ];

  return (
    <span className="resumo-ficha">
      {itens.map(({ chave, dado, rotuloVazio, ouro }) => (
        <span
          key={chave}
          className={`etiqueta${ouro ? " etiqueta--ouro" : ""}${dado ? "" : " etiqueta--vazia"}`}
          title={dado ? `${dado.rotulo}: ${dado.valor}` : `${rotuloVazio} não preenchida`}
        >
          {dado ? dado.valor : "—"}
        </span>
      ))}
    </span>
  );
}
