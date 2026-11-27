import { createContext, useContext } from "react";

/**
 * Peças reutilizáveis das fichas. Todos os valores ficam num objeto plano
 * { "chave": valor } que é salvo na coluna personagens.ficha.
 */
export const FichaContext = createContext(null);
export const useFicha = () => useContext(FichaContext);

/** número a partir de texto ("", "-2", "3") */
export const num = (v) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? 0 : n;
};
/** +2 / -1 / 0 */
export const sinal = (n) => (n > 0 ? `+${n}` : `${n}`);

export function Bloco({ titulo, children, className = "", acao }) {
  return (
    <section className={`ficha-bloco ${className}`}>
      {titulo && (
        <h3 className="ficha-bloco__titulo">
          {titulo}
          {acao}
        </h3>
      )}
      {children}
    </section>
  );
}

/** campo de texto/número com rótulo pequeno embaixo, como no papel */
export function Campo({ k, rotulo, tipo = "text", className = "", placeholder, centro = false, ...resto }) {
  const { valores, definir, somenteLeitura } = useFicha();
  return (
    <label className={`ficha-campo ${centro ? "ficha-campo--centro" : ""} ${className}`}>
      <input
        type={tipo}
        inputMode={tipo === "number" ? "numeric" : undefined}
        value={valores[k] ?? ""}
        onChange={(e) => definir(k, e.target.value)}
        readOnly={somenteLeitura}
        placeholder={placeholder}
        {...resto}
      />
      {rotulo && <span className="ficha-campo__rotulo">{rotulo}</span>}
    </label>
  );
}

/** área de texto livre (traços, história, anotações...) */
export function Texto({ k, rotulo, linhas = 5, className = "" }) {
  const { valores, definir, somenteLeitura } = useFicha();
  return (
    <label className={`ficha-texto ${className}`}>
      {rotulo && <span className="ficha-texto__rotulo">{rotulo}</span>}
      <textarea
        rows={linhas}
        value={valores[k] ?? ""}
        onChange={(e) => definir(k, e.target.value)}
        readOnly={somenteLeitura}
      />
    </label>
  );
}

/** valor calculado automaticamente (não editável) */
export function Calculado({ valor, rotulo, destaque = false, className = "" }) {
  return (
    <div className={`ficha-calculado ${destaque ? "ficha-calculado--destaque" : ""} ${className}`} title="Calculado automaticamente">
      <span className="ficha-calculado__valor">{valor}</span>
      {rotulo && <span className="ficha-campo__rotulo">{rotulo}</span>}
    </div>
  );
}

/** bolinha marcável (proficiência, magia preparada, testes contra a morte...) */
export function Marcador({ k, rotulo, titulo }) {
  const { valores, definir, somenteLeitura } = useFicha();
  const marcado = Boolean(valores[k]);
  return (
    <button
      type="button"
      className={`ficha-marcador ${marcado ? "ficha-marcador--ativo" : ""}`}
      aria-pressed={marcado}
      aria-label={titulo || rotulo}
      title={titulo}
      disabled={somenteLeitura}
      onClick={() => definir(k, !marcado)}
    >
      <span className="ficha-marcador__bola" aria-hidden="true" />
      {rotulo && <span>{rotulo}</span>}
    </button>
  );
}

/** lista de opções gravada na ficha */
export function Selecao({ k, opcoes, rotulo, padrao, className = "" }) {
  const { valores, definir, somenteLeitura } = useFicha();
  return (
    <label className={`ficha-campo ${className}`}>
      <select value={valores[k] || padrao || opcoes[0].valor} onChange={(e) => definir(k, e.target.value)} disabled={somenteLeitura}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>{o.rotulo}</option>
        ))}
      </select>
      {rotulo && <span className="ficha-campo__rotulo">{rotulo}</span>}
    </label>
  );
}

/**
 * Tabela com número FIXO de linhas, como na ficha de papel.
 * Chaves salvas: `${prefixo}.${linha}.${coluna}`
 */
export function TabelaFixa({ prefixo, colunas, linhas, marcador }) {
  const { valores, definir, somenteLeitura } = useFicha();
  const modelo = `${marcador ? "2rem " : ""}${colunas.map((c) => c.largura || "1fr").join(" ")}`;
  return (
    <div className="ficha-tabela" role="table">
      <div className="ficha-tabela__linha ficha-tabela__cabecalho" style={{ gridTemplateColumns: modelo }} role="row">
        {marcador && <span role="columnheader" title={marcador}>{marcador.charAt(0)}</span>}
        {colunas.map((c) => (
          <span key={c.k} role="columnheader">{c.rotulo}</span>
        ))}
      </div>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="ficha-tabela__linha" style={{ gridTemplateColumns: modelo }} role="row">
          {marcador && <Marcador k={`${prefixo}.${i}.marcado`} titulo={marcador} />}
          {colunas.map((c) => (
            <input
              key={c.k}
              aria-label={`${c.rotulo} — linha ${i + 1}`}
              value={valores[`${prefixo}.${i}.${c.k}`] ?? ""}
              onChange={(e) => definir(`${prefixo}.${i}.${c.k}`, e.target.value)}
              readOnly={somenteLeitura}
              inputMode={c.numero ? "numeric" : undefined}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
