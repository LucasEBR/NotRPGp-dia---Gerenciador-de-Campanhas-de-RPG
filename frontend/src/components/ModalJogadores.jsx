import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Avatar } from "./Avatar";

/**
 * Lista os jogadores da campanha. O mestre também pode remover alguém:
 * as fichas do removido passam para o mestre, nada é apagado.
 */
export function ModalJogadores({ campanhaId, souMestre, aoFechar, aoMudar }) {
  const [jogadores, setJogadores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  function carregar() {
    setCarregando(true);
    api
      .get(`/campanhas/${campanhaId}/jogadores`)
      .then(setJogadores)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }

  useEffect(carregar, [campanhaId]);

  // fechar com Esc, como se espera de um modal
  useEffect(() => {
    function aoTeclar(e) {
      if (e.key === "Escape") aoFechar();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aoFechar]);

  async function remover(jogador) {
    const aviso =
      jogador.total_fichas > 0
        ? `Remover ${jogador.nome} da campanha?\n\nAs ${jogador.total_fichas} ficha(s) dele passam para você.`
        : `Remover ${jogador.nome} da campanha?`;
    if (!confirm(aviso)) return;
    try {
      await api.del(`/campanhas/${campanhaId}/jogadores/${jogador.id}`);
      carregar();
      aoMudar?.();
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Jogadores da campanha"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__topo">
          <strong>Jogadores da campanha</strong>
          <button type="button" className="secundario botao-pequeno" onClick={aoFechar}>
            Fechar
          </button>
        </div>

        {carregando && <p className="texto-fraco">Carregando...</p>}
        {erro && <p className="mensagem-erro">{erro}</p>}

        <ul className="lista">
          {jogadores.map((j) => (
            <li key={j.id} className="modal__jogador">
              <Avatar url={j.avatar_url} nome={j.nome} tamanho={40} />
              <div className="modal__jogador-dados">
                <strong>
                  {j.nome}
                  {j.eh_mestre && <span className="etiqueta etiqueta--ouro">Mestre</span>}
                </strong>
                <span className="texto-fraco">{j.email}</span>
                <span className="texto-fraco">
                  {j.total_fichas} {j.total_fichas === 1 ? "ficha" : "fichas"}
                </span>
              </div>
              {souMestre && !j.eh_mestre && (
                <button
                  type="button"
                  className="secundario botao-pequeno"
                  onClick={() => remover(j)}
                >
                  Remover
                </button>
              )}
            </li>
          ))}
        </ul>

        {!carregando && jogadores.length === 0 && (
          <p className="texto-fraco">Ninguém entrou nesta campanha ainda.</p>
        )}
      </div>
    </div>
  );
}
