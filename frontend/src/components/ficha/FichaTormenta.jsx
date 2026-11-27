import { Bloco, Calculado, Campo, Marcador, Selecao, TabelaFixa, Texto, num, sinal, useFicha } from "./Campos";

// No Tormenta20 Jogo do Ano o atributo JÁ é o modificador (ex.: FOR 2, DES -1)
const ATRIBUTOS = [["for", "FOR"], ["des", "DES"], ["con", "CON"], ["int", "INT"], ["sab", "SAB"], ["car", "CAR"]];

// [id, nome, atributo, penalidade de armadura (✠), só treinada (★)]
const PERICIAS = [
  ["acrobacia", "Acrobacia", "des", true, false], ["adestramento", "Adestramento", "car", false, true],
  ["atletismo", "Atletismo", "for"], ["atuacao", "Atuação", "car"], ["cavalgar", "Cavalgar", "des"],
  ["conhecimento", "Conhecimento", "int", false, true], ["cura", "Cura", "sab"], ["diplomacia", "Diplomacia", "car"],
  ["enganacao", "Enganação", "car"], ["fortitude", "Fortitude", "con"], ["furtividade", "Furtividade", "des", true],
  ["guerra", "Guerra", "int", false, true], ["iniciativa", "Iniciativa", "des"], ["intimidacao", "Intimidação", "car"],
  ["intuicao", "Intuição", "sab"], ["investigacao", "Investigação", "int"], ["jogatina", "Jogatina", "car", false, true],
  ["ladinagem", "Ladinagem", "des", true, true], ["luta", "Luta", "for"], ["misticismo", "Misticismo", "int", false, true],
  ["nobreza", "Nobreza", "int", false, true], ["oficio1", "Ofício", "int", false, true], ["oficio2", "Ofício", "int", false, true],
  ["percepcao", "Percepção", "sab"], ["pilotagem", "Pilotagem", "des", false, true], ["pontaria", "Pontaria", "des"],
  ["reflexos", "Reflexos", "des"], ["religiao", "Religião", "sab", false, true], ["sobrevivencia", "Sobrevivência", "sab"],
  ["vontade", "Vontade", "sab"],
];

function useCalculos() {
  const { valores: v } = useFicha();
  const atr = (a) => num(v[`atr.${a}`]);
  const nivel = Math.max(num(v.nivel), 1);
  const metade = Math.floor(nivel / 2);
  const treino = nivel >= 15 ? 6 : nivel >= 7 ? 4 : 2;
  const penalidade = num(v["defesa.penalidade"]);
  const pericia = (id, a, armadura) =>
    metade + atr(a) + (v[`per.${id}.treinada`] ? treino : 0) + num(v[`per.${id}.outros`]) - (armadura ? Math.abs(penalidade) : 0);
  const defesa = 10 + atr("des") + num(v["defesa.armadura"]) + num(v["defesa.escudo"]) + num(v["defesa.outros"]);
  const chave = v["magia.chave"] || "int";
  return { atr, metade, treino, pericia, defesa, cdMagia: 10 + metade + atr(chave) };
}

export function CabecalhoTormenta({ jogador }) {
  return (
    <div className="ficha-cabecalho-grade">
      <Calculado valor={jogador} rotulo="Jogador(a)" />
      <Campo k="raca" rotulo="Raça" />
      <Campo k="origem" rotulo="Origem" />
      <Campo k="classes" rotulo="Classe(s)" />
      <Campo k="nivel" tipo="number" rotulo="Nível" placeholder="1" />
      <Campo k="divindade" rotulo="Divindade" />
    </div>
  );
}

function AbaAtributos() {
  const c = useCalculos();
  return (
    <div className="ficha-pilha">
      <Bloco titulo="Atributos" className="ficha-atributos-linha">
        {ATRIBUTOS.map(([id, nome]) => (
          <div key={id} className="ficha-atributo ficha-atributo--t20">
            <span className="ficha-atributo__nome">{nome}</span>
            <Campo k={`atr.${id}`} tipo="number" centro placeholder="0" aria-label={nome} />
          </div>
        ))}
      </Bloco>

      <Bloco titulo="Perícias">
        <div className="ficha-pericias-t20">
          <div className="ficha-pericias-t20__linha ficha-tabela__cabecalho">
            <span>Perícia</span><span>Total</span><span>½ nível</span><span>Atrib.</span><span>Treino</span><span>Outros</span>
          </div>
          {PERICIAS.map(([id, nome, atr, armadura, soTreinada]) => (
            <div key={id} className="ficha-pericias-t20__linha">
              <span className="ficha-pericias-t20__nome">
                {nome.startsWith("Ofício") ? (
                  <>Ofício (<Campo k={`per.${id}.nome`} className="ficha-campo--inline" aria-label="Qual ofício" />)</>
                ) : nome}
                {armadura && <span title="Penalidade de armadura"> ✠</span>}
                {soTreinada && <span title="Somente treinada"> ★</span>}
              </span>
              <strong className="ficha-pericia__valor">{sinal(c.pericia(id, atr, armadura))}</strong>
              <span className="texto-fraco">{c.metade}</span>
              <span className="texto-fraco">{atr.toUpperCase()}</span>
              <Marcador k={`per.${id}.treinada`} titulo={`Treinado em ${nome} (+${c.treino})`} />
              <Campo k={`per.${id}.outros`} tipo="number" centro aria-label={`Outros bônus de ${nome}`} />
            </div>
          ))}
        </div>
        <p className="dica">✠ penalidade de armadura · ★ somente treinada · treino = +{c.treino} no seu nível.</p>
      </Bloco>
    </div>
  );
}

function AbaCombate() {
  const c = useCalculos();
  return (
    <div className="ficha-pilha">
      <div className="ficha-dupla">
        <Bloco titulo="Pontos de vida" className="ficha-recurso ficha-recurso--pv">
          <div className="ficha-dupla">
            <Campo k="pv.max" tipo="number" rotulo="Máx." centro />
            <Campo k="pv.atual" tipo="number" rotulo="Atuais" centro />
          </div>
        </Bloco>
        <Bloco titulo="Pontos de mana" className="ficha-recurso ficha-recurso--pm">
          <div className="ficha-dupla">
            <Campo k="pm.max" tipo="number" rotulo="Máx." centro />
            <Campo k="pm.atual" tipo="number" rotulo="Atuais" centro />
          </div>
        </Bloco>
      </div>

      <Bloco titulo="Ataques">
        <TabelaFixa prefixo="ataque" linhas={5} colunas={[
          { k: "nome", rotulo: "Ataque", largura: "2fr" },
          { k: "bonus", rotulo: "Teste", largura: "0.8fr" },
          { k: "dano", rotulo: "Dano", largura: "1fr" },
          { k: "critico", rotulo: "Crítico", largura: "0.8fr" },
          { k: "tipo", rotulo: "Tipo", largura: "0.8fr" },
          { k: "alcance", rotulo: "Alcance", largura: "0.8fr" },
        ]} />
      </Bloco>

      <Bloco titulo="Defesa">
        <div className="ficha-formula">
          <Calculado valor={c.defesa} rotulo="Defesa" destaque className="ficha-escudo" />
          <span>= 10 +</span>
          <Calculado valor={sinal(c.atr("des"))} rotulo="Destreza" />
          <span>+</span>
          <Campo k="defesa.armadura" tipo="number" rotulo="Armadura" centro />
          <span>+</span>
          <Campo k="defesa.escudo" tipo="number" rotulo="Escudo" centro />
          <span>+</span>
          <Campo k="defesa.outros" tipo="number" rotulo="Outros" centro />
        </div>
        <Campo k="defesa.penalidade" tipo="number" rotulo="Penalidade total de armadura" className="ficha-campo--pequeno" />
        <TabelaFixa prefixo="protecao" linhas={2} colunas={[
          { k: "nome", rotulo: "Armadura / escudo", largura: "3fr" },
          { k: "defesa", rotulo: "Defesa", largura: "1fr" },
          { k: "penalidade", rotulo: "Penalidade", largura: "1fr" },
        ]} />
      </Bloco>

      <div className="ficha-trio">
        <Campo k="xp" tipo="number" rotulo="Pontos de experiência" />
        <Campo k="tamanho" rotulo="Tamanho" />
        <Campo k="deslocamento" rotulo="Deslocamento" placeholder="9 m" />
      </div>
      <Texto k="proficiencias" rotulo="Proficiências e outras características" linhas={5} />
    </div>
  );
}

function AbaEquipamento() {
  const colunas = [
    { k: "item", rotulo: "Item", largura: "3fr" },
    { k: "qtd", rotulo: "Qtd", largura: "0.7fr" },
    { k: "slots", rotulo: "Slots", largura: "0.7fr" },
  ];
  return (
    <Bloco titulo="Equipamento">
      <div className="ficha-dupla">
        <TabelaFixa prefixo="equip.a" linhas={9} colunas={colunas} />
        <TabelaFixa prefixo="equip.b" linhas={9} colunas={colunas} />
      </div>
      <div className="ficha-dupla">
        <Campo k="tibares" rotulo="T$ (tibares)" />
        <Campo k="limite_carga" rotulo="Limite de carga" />
      </div>
    </Bloco>
  );
}

function AbaDescricao() {
  return (
    <div className="ficha-dupla">
      <div className="ficha-pilha">
        <Texto k="descricao" rotulo="Descrição" linhas={6} />
        <Texto k="hab_raca_origem" rotulo="Habilidades de raça e origem" linhas={6} />
      </div>
      <div className="ficha-pilha">
        <Texto k="hab_classe" rotulo="Habilidades de classe e poderes" linhas={10} />
        <Texto k="anotacoes" rotulo="Anotações (histórico, aliados, tesouros etc.)" linhas={6} />
      </div>
    </div>
  );
}

function AbaMagias() {
  const c = useCalculos();
  return (
    <Bloco titulo="Magias">
      <div className="ficha-cabecalho-grade">
        <Selecao k="magia.chave" padrao="int" rotulo="Atributo-chave" opcoes={ATRIBUTOS.map(([v, r]) => ({ valor: v, rotulo: r }))} />
        <Calculado valor={sinal(c.atr(useFicha().valores["magia.chave"] || "int"))} rotulo="Modificador" />
        <Calculado valor={c.cdMagia} rotulo="Teste de resistência (10 + ½ nível + mod.)" destaque />
      </div>
      <TabelaFixa prefixo="magia" linhas={12} colunas={[
        { k: "nome", rotulo: "Magia", largura: "1.6fr" },
        { k: "escola", rotulo: "Escola" },
        { k: "execucao", rotulo: "Execução" },
        { k: "alcance", rotulo: "Alcance" },
        { k: "area", rotulo: "Área" },
        { k: "duracao", rotulo: "Duração" },
        { k: "resistencia", rotulo: "Resist." },
        { k: "efeito", rotulo: "Efeito", largura: "1.6fr" },
      ]} />
    </Bloco>
  );
}

export const ABAS_TORMENTA = [
  { id: "atributos", rotulo: "Atributos e perícias", Componente: AbaAtributos },
  { id: "combate", rotulo: "Combate", Componente: AbaCombate },
  { id: "equipamento", rotulo: "Equipamento", Componente: AbaEquipamento },
  { id: "descricao", rotulo: "Descrição e habilidades", Componente: AbaDescricao },
  { id: "magias", rotulo: "Magias", Componente: AbaMagias },
];
