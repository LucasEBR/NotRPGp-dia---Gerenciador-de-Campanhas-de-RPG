/** Foto do personagem/usuário, ou a inicial do nome quando não há imagem. */
export function Avatar({ url, nome = "?", tamanho = 48 }) {
  const estilo = { width: tamanho, height: tamanho, fontSize: tamanho * 0.4 };
  return url ? (
    <img className="avatar" src={url} alt={`Avatar de ${nome}`} style={estilo} />
  ) : (
    <span className="avatar avatar--inicial" style={estilo} aria-hidden="true">
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}
