import { Link } from "react-router-dom";
import { nomeSistema } from "../lib/sistemas";

/**
 * Card de campanha da lista vertical.
 *
 * O card em si NÃO é clicável: só os botões navegam. O card apenas reage ao
 * hover (borda destacada) para indicar que é um item interativo.
 * Sem capa definida pelo mestre, o fundo cai no gradiente do sistema de RPG.
 */
export function CampanhaCard({ campanha, acoes = [] }) {
  const { id, nome, sistema_rpg, descricao, capa_url } = campanha;

  return (
    <article className="campanha-card">
      <div
        className={`campanha-card__fundo campanha-card__fundo--${sistema_rpg}`}
        style={capa_url ? { backgroundImage: `url(${capa_url})` } : undefined}
        aria-hidden="true"
      />

      <h3 className="campanha-card__nome">{nome}</h3>
      <p className="campanha-card__sistema">{nomeSistema(sistema_rpg)}</p>
      {descricao && <p className="campanha-card__descricao">{descricao}</p>}

      <div className="campanha-card__acoes">
        <Link to={`/campanhas/${id}`} className="botao primario">Abrir campanha</Link>
        {acoes.map((a) => (
          <Link key={a.para} to={a.para} className="botao secundario">{a.rotulo}</Link>
        ))}
      </div>
    </article>
  );
}
