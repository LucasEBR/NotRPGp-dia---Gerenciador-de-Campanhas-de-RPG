export const SISTEMAS = [
  { valor: "dnd5e", rotulo: "D&D 5e" },
  { valor: "tormenta20", rotulo: "Tormenta20 Jogo do Ano" },
  { valor: "ordem_paranormal", rotulo: "Ordem Paranormal RPG" },
];

export function nomeSistema(valor) {
  return SISTEMAS.find((s) => s.valor === valor)?.rotulo ?? valor;
}
