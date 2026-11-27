import { Bloco, Calculado, Campo, Selecao, TabelaFixa, Texto, num, sinal, useFicha } from "./Campos";

// posição de cada hexágono no "pentágono" de atributos (em % do quadro)
const ATRIBUTOS = [
  { id: "agi", nome: "Agilidade", sigla: "AGI", x: 50, y: 4 },
  { id: "for", nome: "Força", sigla: "FOR", x: 12, y: 32 },
  { id: "int", nome: "Intelecto", sigla: "INT", x: 88, y: 32 },
  { id: "pre", nome: "Presença", sigla: "PRE", x: 26, y: 72 },
  { id: "vig", nome: "Vigor", sigla: "VIG", x: 74, y: 72 },
];

// [id, nome, atributo, penalidade de carga (✦), só treinada (*)]
const PERICIAS = [
  ["acrobacia", "Acrobacia", "agi", true], ["adestramento", "Adestramento", "pre", false, true],
  ["artes", "Artes", "pre", false, true], ["atletismo", "Atletismo", "for"], ["atualidades", "Atualidades", "int"],
  ["ciencias", "Ciências", "int", false, true], ["crime", "Crime", "agi", true, true], ["diplomacia", "Diplomacia", "pre"],
  ["enganacao", "Enganação", "pre"], ["fortitude", "Fortitude", "vig"], ["furtividade", "Furtividade", "agi", true],
  ["iniciativa", "Iniciativa", "agi"], ["intimidacao", "Intimidação", "pre"], ["intuicao", "Intuição", "pre"],
  ["investigacao", "Investigação", "int"], ["luta", "Luta", "for"], ["medicina", "Medicina", "int"],
  ["ocultismo", "Ocultismo", "int", false, true], ["percepcao", "Percepção", "pre"], ["pilotagem", "Pilotagem", "agi", false, true],
  ["pontaria", "Pontaria", "agi"], ["profissao", "Profissão", "int", false, true], ["reflexos", "Reflexos", "agi"],
  ["religiao", "Religião", "pre", false, true], ["sobrevivencia", "Sobrevivência", "int"], ["tatica", "Tática", "int", false, true],
  ["tecnologia", "Tecnologia", "int", false, true], ["vontade", "Vontade", "pre"],
];

const GRAUS = [
  { valor: "0", rotulo: "Destreinado" },
  { valor: "5", rotulo: "Treinado (+5)" },
  { valor: "10", rotulo: "Veterano (+10)" },
  { valor: "15", rotulo: "Expert (+15)" },
];

function useCalculos() {
  const { valores: v } = useFicha();
  const atr = (a) => num(v[`atr.${a}`]);
  const nex = num(v.nex);
  const peRodada = Math.max(1, Math.floor(nex / 5));
  return {
    atr,
    peRodada,
    bonus: (id) => num(v[`per.${id}.grau`]) + num(v[`per.${id}.outros`]),
    defesa: 10 + atr("agi") + num(v["defesa.equip"]) + num(v["defesa.outros"]),
    dtRituais: 10 + peRodada + atr("pre"),
  };
}

export function CabecalhoOrdem({ jogador }) {
  return (
    <div className="ficha-cabecalho-grade">
      <Calculado valor={jogador} rotulo="Jogador" />
      <Campo k="origem" rotulo="Origem" />
      <Campo k="classe" rotulo="Classe" />
      <Campo k="nex" tipo="number" rotulo="NEX %" placeholder="5" />
    </div>
  );
}

function AbaAtributos() {
  const c = useCalculos();
  return (
    <div className="ficha-colunas ficha-colunas--ordem">
      <Bloco titulo="Atributos">
        <div className="ordem-atributos">
          <span className="ordem-atributos__centro" aria-hidden="true">ATRIBUTOS</span>
          {ATRIBUTOS.map((a) => (
            <div key={a.id} className="ordem-hex" style={{ left: `${a.x}%`, top: `${a.y}%` }}>
              <Campo k={`atr.${a.id}`} tipo="number" centro placeholder="0" aria-label={a.nome} />
              <span className="ordem-hex__nome">{a.nome}</span>
              <strong className="ordem-hex__sigla">{a.sigla}</strong>
            </div>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Perícias">
        <div className="ficha-pericias-ordem">
          <div className="ficha-pericias-ordem__linha ficha-tabela__cabecalho">
            <span>Perícia</span><span>Dados</span><span>Bônus</span><span>Treino</span><span>Outros</span>
          </div>
          {PERICIAS.map(([id, nome, atr, carga, soTreinada]) => (
            <div key={id} className="ficha-pericias-ordem__linha">
              <span>
                {id === "profissao" ? (
                  <>Profissão (<Campo k="per.profissao.nome" className="ficha-campo--inline" aria-label="Qual profissão" />)</>
                ) : nome}
                {carga && <span title="Penalidade de carga"> ✦</span>}
                {soTreinada && <span title="Somente treinada"> *</span>}
              </span>
              <span className="ficha-pericia__valor" title={`Dados = ${atr.toUpperCase()}`}>
                {Math.max(c.atr(atr), 0)}d20 <small className="texto-fraco">{atr.toUpperCase()}</small>
              </span>
              <strong className="ficha-pericia__valor">{sinal(c.bonus(id))}</strong>
              <Selecao k={`per.${id}.grau`} opcoes={GRAUS} />
              <Campo k={`per.${id}.outros`} tipo="number" centro aria-label={`Outros bônus de ${nome}`} />
            </div>
          ))}
        </div>
        <p className="dica">✦ penalidade de carga · * somente treinada · com atributo 0, role 2d20 e fique com o pior.</p>
      </Bloco>
    </div>
  );
}

function AbaStatus() {
  const c = useCalculos();
  return (
    <div className="ficha-pilha">
      <div className="ficha-trio">
        <Calculado valor={c.peRodada} rotulo="PE / rodada" destaque />
        <Campo k="deslocamento" rotulo="Deslocamento" placeholder="9 m" centro />
        <Campo k="nex" tipo="number" rotulo="NEX %" centro />
      </div>
      <div className="ficha-trio">
        {[["pv", "PV · Pontos de vida"], ["pe", "PE · Pontos de esforço"], ["san", "SAN · Sanidade"]].map(([k, r]) => (
          <Bloco key={k} titulo={r} className={`ficha-recurso ficha-recurso--${k}`}>
            <div className="ficha-dupla">
              <Campo k={`${k}.max`} tipo="number" rotulo="Máx." centro />
              <Campo k={`${k}.atual`} tipo="number" rotulo="Atuais" centro />
            </div>
          </Bloco>
        ))}
      </div>
      <Bloco titulo="Defesa">
        <div className="ficha-formula">
          <Calculado valor={c.defesa} rotulo="Defesa" destaque className="ficha-escudo" />
          <span>= 10 +</span>
          <Calculado valor={sinal(c.atr("agi"))} rotulo="AGI" />
          <span>+</span>
          <Campo k="defesa.equip" tipo="number" rotulo="Equip." centro />
          <span>+</span>
          <Campo k="defesa.outros" tipo="number" rotulo="Outros" centro />
        </div>
        <Campo k="protecao" rotulo="Proteção" />
        <Campo k="resistencias" rotulo="Resistências" />
      </Bloco>
    </div>
  );
}

function AbaAtaques() {
  return (
    <Bloco titulo="Ataques">
      <TabelaFixa prefixo="ataque" linhas={5} colunas={[
        { k: "nome", rotulo: "Ataque", largura: "2fr" },
        { k: "teste", rotulo: "Teste", largura: "1fr" },
        { k: "dano", rotulo: "Dano", largura: "1fr" },
        { k: "especial", rotulo: "Crítico / alcance / especial", largura: "2fr" },
      ]} />
    </Bloco>
  );
}

function AbaRituais() {
  const c = useCalculos();
  return (
    <Bloco
      titulo="Habilidades e rituais"
      acao={<Calculado valor={c.dtRituais} rotulo="DT de rituais" destaque className="ficha-titulo-calculo" />}
    >
      <TabelaFixa prefixo="ritual" linhas={19} colunas={[
        { k: "nome", rotulo: "Habilidade / ritual", largura: "2fr" },
        { k: "custo", rotulo: "Custo", largura: "0.7fr" },
        { k: "pagina", rotulo: "Página", largura: "0.7fr" },
        { k: "descricao", rotulo: "Descrição", largura: "3fr" },
      ]} />
    </Bloco>
  );
}

function AbaInventario() {
  const colunas = [
    { k: "item", rotulo: "Item", largura: "3fr" },
    { k: "categoria", rotulo: "Categoria", largura: "1fr" },
    { k: "espacos", rotulo: "Espaços", largura: "1fr" },
  ];
  return (
    <Bloco titulo="Inventário">
      <div className="ficha-cabecalho-grade">
        <Campo k="prestigio" tipo="number" rotulo="Pontos de prestígio" />
        <Campo k="patente" rotulo="Patente" />
        <Campo k="limite_credito" rotulo="Limite de crédito" />
        <div className="ficha-dupla">
          <Campo k="carga.atual" tipo="number" rotulo="Carga atual" centro />
          <Campo k="carga.max" tipo="number" rotulo="Carga máx." centro />
        </div>
      </div>
      <div className="ficha-linha">
        <span className="ficha-rotulo-linha">Limite de itens</span>
        {["I", "II", "III", "IV"].map((cat) => (
          <Campo key={cat} k={`limite.${cat}`} tipo="number" rotulo={cat} centro className="ficha-campo--pequeno" />
        ))}
      </div>
      <div className="ficha-dupla">
        <TabelaFixa prefixo="item.a" linhas={11} colunas={colunas} />
        <TabelaFixa prefixo="item.b" linhas={11} colunas={colunas} />
      </div>
    </Bloco>
  );
}

function AbaDescricao() {
  return (
    <div className="ficha-dupla">
      <Texto k="aparencia" rotulo="Aparência" linhas={6} />
      <Texto k="personalidade" rotulo="Personalidade" linhas={6} />
      <Texto k="historico" rotulo="Histórico" linhas={6} />
      <Texto k="objetivo" rotulo="Objetivo" linhas={6} />
    </div>
  );
}

export const ABAS_ORDEM = [
  { id: "atributos", rotulo: "Atributos e perícias", Componente: AbaAtributos },
  { id: "status", rotulo: "Status e defesa", Componente: AbaStatus },
  { id: "ataques", rotulo: "Ataques", Componente: AbaAtaques },
  { id: "rituais", rotulo: "Habilidades e rituais", Componente: AbaRituais },
  { id: "inventario", rotulo: "Inventário", Componente: AbaInventario },
  { id: "descricao", rotulo: "Descrição", Componente: AbaDescricao },
];
