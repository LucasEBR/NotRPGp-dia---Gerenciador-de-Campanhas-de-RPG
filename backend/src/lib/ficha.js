/**
 * Extrai raça, classe e nível de uma ficha.
 *
 * Cada sistema guarda isso com nomes diferentes, e nem todos têm os três:
 *   D&D 5e      raca   | classe_nivel (texto único: "Guerreiro 3") | —
 *   Tormenta20  raca   | classes                                   | nivel
 *   Ordem       origem | classe                                    | nex (%)
 *
 * Por isso cada campo vem com o rótulo nativo do sistema: Ordem Paranormal
 * mostra "Origem" e "NEX", não "Raça" e "Nível".
 */
const MAPA = {
  dnd5e: {
    raca: { chave: "raca", rotulo: "Raça" },
    classe: { chave: "classe_nivel", rotulo: "Classe" },
    nivel: null, // no D&D o nível está junto da classe, no mesmo campo
  },
  tormenta20: {
    raca: { chave: "raca", rotulo: "Raça" },
    classe: { chave: "classes", rotulo: "Classe" },
    nivel: { chave: "nivel", rotulo: "Nível", prefixo: "Nv " },
  },
  ordem_paranormal: {
    raca: { chave: "origem", rotulo: "Origem" },
    classe: { chave: "classe", rotulo: "Classe" },
    nivel: { chave: "nex", rotulo: "NEX", sufixo: "%" },
  },
};

function ler(ficha, def) {
  if (!def) return null;
  const bruto = ficha?.[def.chave];
  if (bruto === undefined || bruto === null || String(bruto).trim() === "") return null;
  const texto = `${def.prefixo ?? ""}${String(bruto).trim()}${def.sufixo ?? ""}`;
  return { rotulo: def.rotulo, valor: texto };
}

/**
 * Devolve { raca, classe, nivel }, cada um como { rotulo, valor } ou null
 * quando o sistema não tem o campo ou a ficha não o preencheu.
 */
export function resumoFicha(sistema_rpg, ficha) {
  const mapa = MAPA[sistema_rpg];
  if (!mapa) return { raca: null, classe: null, nivel: null };
  return {
    raca: ler(ficha, mapa.raca),
    classe: ler(ficha, mapa.classe),
    nivel: ler(ficha, mapa.nivel),
  };
}

/** Acrescenta o campo "resumo" a um personagem vindo do banco. */
export function comResumo(personagem) {
  return { ...personagem, resumo: resumoFicha(personagem.sistema_rpg, personagem.ficha) };
}
