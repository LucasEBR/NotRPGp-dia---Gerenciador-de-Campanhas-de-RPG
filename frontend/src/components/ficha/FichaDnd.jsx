import { Bloco, Calculado, Campo, Marcador, Selecao, TabelaFixa, Texto, num, sinal, useFicha } from "./Campos";

const ATRIBUTOS = [
  ["for", "Força"], ["des", "Destreza"], ["con", "Constituição"],
  ["int", "Inteligência"], ["sab", "Sabedoria"], ["car", "Carisma"],
];
const ABREV = { for: "For", des: "Des", con: "Con", int: "Int", sab: "Sab", car: "Car" };

const PERICIAS = [
  ["acrobacia", "Acrobacia", "des"], ["arcanismo", "Arcanismo", "int"], ["atletismo", "Atletismo", "for"],
  ["atuacao", "Atuação", "car"], ["blefar", "Blefar", "car"], ["furtividade", "Furtividade", "des"],
  ["historia", "História", "int"], ["intimidacao", "Intimidação", "car"], ["intuicao", "Intuição", "sab"],
  ["investigacao", "Investigação", "int"], ["animais", "Lidar com Animais", "sab"], ["medicina", "Medicina", "sab"],
  ["natureza", "Natureza", "int"], ["percepcao", "Percepção", "sab"], ["persuasao", "Persuasão", "car"],
  ["prestidigitacao", "Prestidigitação", "des"], ["religiao", "Religião", "int"], ["sobrevivencia", "Sobrevivência", "sab"],
];

// linhas de magia por nível, como na página 3 da ficha (0 = truques)
const LINHAS_MAGIA = [8, 12, 13, 13, 13, 9, 9, 9, 7, 7];

/** valores calculados a partir dos atributos */
function useCalculos() {
  const { valores: v } = useFicha();
  const mod = (a) => Math.floor((num(v[`atr.${a}`] || 10) - 10) / 2);
  const pb = v.proficiencia === undefined || v.proficiencia === "" ? 2 : num(v.proficiencia);
  const resistencia = (a) => mod(a) + (v[`res.${a}`] ? pb : 0);
  const pericia = (id, a) => mod(a) + (v[`per.${id}`] ? pb : 0) + (v[`per.${id}.esp`] ? pb : 0);
  const chave = v["magia.chave"] || "int";
  return {
    mod, pb, resistencia, pericia,
    passiva: 10 + pericia("percepcao", "sab"),
    iniciativa: mod("des") + num(v["iniciativa.outros"]),
    cdMagia: 8 + pb + mod(chave),
    ataqueMagia: pb + mod(chave),
  };
}

export function CabecalhoDnd({ jogador }) {
  return (
    <div className="ficha-cabecalho-grade">
      <Campo k="classe_nivel" rotulo="Classe e nível" />
      <Campo k="antecedente" rotulo="Antecedente" />
      <Calculado valor={jogador} rotulo="Nome do jogador" />
      <Campo k="raca" rotulo="Raça" />
      <Campo k="tendencia" rotulo="Tendência" />
      <Campo k="xp" rotulo="Pontos de experiência" tipo="number" />
    </div>
  );
}

function AbaAtributos() {
  const c = useCalculos();
  return (
    <div className="ficha-colunas ficha-colunas--dnd">
      <Bloco titulo="Atributos" className="ficha-atributos-dnd">
        {ATRIBUTOS.map(([id, nome]) => (
          <div key={id} className="ficha-atributo">
            <span className="ficha-atributo__nome">{nome}</span>
            <span className="ficha-atributo__mod" title="Modificador (calculado)">{sinal(c.mod(id))}</span>
            <Campo k={`atr.${id}`} tipo="number" centro placeholder="10" aria-label={`Valor de ${nome}`} />
          </div>
        ))}
      </Bloco>

      <div className="ficha-pilha">
        <div className="ficha-linha">
          <Marcador k="inspiracao" rotulo="Inspiração" />
          <Campo k="proficiencia" tipo="number" rotulo="Bônus de proficiência" placeholder="2" centro className="ficha-campo--pequeno" />
        </div>

        <Bloco titulo="Testes de resistência">
          {ATRIBUTOS.map(([id, nome]) => (
            <div key={id} className="ficha-pericia">
              <Marcador k={`res.${id}`} titulo={`Proficiente em ${nome}`} />
              <span className="ficha-pericia__valor">{sinal(c.resistencia(id))}</span>
              <span>{nome}</span>
            </div>
          ))}
        </Bloco>

        <Bloco titulo="Perícias">
          {PERICIAS.map(([id, nome, atr]) => (
            <div key={id} className="ficha-pericia">
              <Marcador k={`per.${id}`} titulo={`Proficiente em ${nome}`} />
              <span className="ficha-pericia__valor">{sinal(c.pericia(id, atr))}</span>
              <span>{nome} <span className="texto-fraco">({ABREV[atr]})</span></span>
              <Marcador k={`per.${id}.esp`} titulo="Especialização (dobra a proficiência)" />
            </div>
          ))}
          <p className="dica">1ª bolinha: proficiência · 2ª: especialização (dobra o bônus).</p>
        </Bloco>

        <Calculado valor={c.passiva} rotulo="Sabedoria passiva (Percepção)" destaque />
      </div>
    </div>
  );
}

function AbaCombate() {
  const c = useCalculos();
  return (
    <div className="ficha-pilha">
      <div className="ficha-trio">
        <Campo k="ca" tipo="number" rotulo="Classe de armadura" centro className="ficha-escudo" />
        <div className="ficha-calculado-editavel">
          <Calculado valor={sinal(c.iniciativa)} rotulo="Iniciativa" destaque />
          <Campo k="iniciativa.outros" tipo="number" rotulo="Outros bônus" centro className="ficha-campo--pequeno" />
        </div>
        <Campo k="deslocamento" rotulo="Deslocamento" centro placeholder="9 m" />
      </div>

      <Bloco titulo="Pontos de vida">
        <div className="ficha-trio">
          <Campo k="pv.max" tipo="number" rotulo="PV totais" centro />
          <Campo k="pv.atual" tipo="number" rotulo="PV atuais" centro />
          <Campo k="pv.temp" tipo="number" rotulo="PV temporários" centro />
        </div>
      </Bloco>

      <div className="ficha-dupla">
        <Bloco titulo="Dados de vida">
          <div className="ficha-dupla">
            <Campo k="dv.total" rotulo="Total" placeholder="1d10" centro />
            <Campo k="dv.atual" rotulo="Restantes" centro />
          </div>
        </Bloco>
        <Bloco titulo="Testes contra a morte">
          <div className="ficha-linha"><span className="ficha-rotulo-linha">Sucessos</span>
            {[0, 1, 2].map((i) => <Marcador key={i} k={`morte.sucesso.${i}`} titulo={`Sucesso ${i + 1}`} />)}
          </div>
          <div className="ficha-linha"><span className="ficha-rotulo-linha">Fracassos</span>
            {[0, 1, 2].map((i) => <Marcador key={i} k={`morte.falha.${i}`} titulo={`Fracasso ${i + 1}`} />)}
          </div>
        </Bloco>
      </div>

      <Bloco titulo="Ataques e magias">
        <TabelaFixa prefixo="ataque" linhas={3} colunas={[
          { k: "nome", rotulo: "Nome", largura: "2fr" },
          { k: "bonus", rotulo: "Bônus", largura: "0.8fr" },
          { k: "dano", rotulo: "Dano / tipo", largura: "1.6fr" },
        ]} />
        <Texto k="ataques.notas" linhas={4} />
      </Bloco>
    </div>
  );
}

function AbaPersonalidade() {
  return (
    <div className="ficha-dupla">
      <div className="ficha-pilha">
        <Texto k="tracos" rotulo="Traços de personalidade" linhas={3} />
        <Texto k="ideais" rotulo="Ideais" linhas={3} />
        <Texto k="ligacoes" rotulo="Ligações" linhas={3} />
        <Texto k="defeitos" rotulo="Defeitos" linhas={3} />
      </div>
      <div className="ficha-pilha">
        <Texto k="caracteristicas" rotulo="Características e habilidades" linhas={10} />
        <Texto k="idiomas" rotulo="Idiomas e outras proficiências" linhas={5} />
      </div>
    </div>
  );
}

function AbaEquipamento() {
  return (
    <div className="ficha-colunas ficha-colunas--equip">
      <Bloco titulo="Moedas" className="ficha-moedas">
        {["PC", "PP", "PE", "PO", "PL"].map((m) => (
          <Campo key={m} k={`moeda.${m.toLowerCase()}`} tipo="number" rotulo={m} centro />
        ))}
      </Bloco>
      <Texto k="equipamento" rotulo="Equipamento" linhas={16} />
    </div>
  );
}

function AbaDetalhes() {
  return (
    <div className="ficha-pilha">
      <div className="ficha-cabecalho-grade">
        {[["idade", "Idade"], ["altura", "Altura"], ["peso", "Peso"], ["olhos", "Olhos"], ["pele", "Pele"], ["cabelos", "Cabelos"]].map(
          ([k, r]) => <Campo key={k} k={k} rotulo={r} />
        )}
      </div>
      <div className="ficha-dupla">
        <Texto k="aparencia" rotulo="Aparência do personagem" linhas={8} />
        <div className="ficha-pilha">
          <Texto k="aliados" rotulo="Aliados e organizações" linhas={5} />
          <Campo k="simbolo" rotulo="Nome / símbolo da organização" />
        </div>
      </div>
      <div className="ficha-dupla">
        <Texto k="historia" rotulo="História do personagem" linhas={12} />
        <div className="ficha-pilha">
          <Texto k="outras_caracteristicas" rotulo="Outras características e habilidades" linhas={6} />
          <Texto k="tesouro" rotulo="Tesouro" linhas={5} />
        </div>
      </div>
    </div>
  );
}

function AbaMagias() {
  const c = useCalculos();
  return (
    <div className="ficha-pilha">
      <div className="ficha-cabecalho-grade">
        <Campo k="magia.classe" rotulo="Classe de conjurador" />
        <Selecao k="magia.chave" padrao="int" rotulo="Habilidade-chave" opcoes={ATRIBUTOS.map(([v, r]) => ({ valor: v, rotulo: r }))} />
        <Calculado valor={c.cdMagia} rotulo="CD do teste de resistência" destaque />
        <Calculado valor={sinal(c.ataqueMagia)} rotulo="Bônus de ataque" destaque />
      </div>
      <div className="ficha-grade-magias">
        {LINHAS_MAGIA.map((qtd, nivel) => (
          <Bloco
            key={nivel}
            titulo={nivel === 0 ? "0 · Truques" : `Nível ${nivel}`}
            className="ficha-nivel-magia"
            acao={nivel > 0 && (
              <span className="ficha-espacos">
                <Campo k={`magia.${nivel}.total`} tipo="number" rotulo="Espaços" centro />
                <Campo k={`magia.${nivel}.usados`} tipo="number" rotulo="Usados" centro />
              </span>
            )}
          >
            <TabelaFixa
              prefixo={`magia.${nivel}`}
              linhas={qtd}
              marcador={nivel > 0 ? "Preparada" : undefined}
              colunas={[{ k: "nome", rotulo: "Nome da magia" }]}
            />
          </Bloco>
        ))}
      </div>
    </div>
  );
}

export const ABAS_DND = [
  { id: "atributos", rotulo: "Atributos e perícias", Componente: AbaAtributos },
  { id: "combate", rotulo: "Combate", Componente: AbaCombate },
  { id: "personalidade", rotulo: "Personalidade", Componente: AbaPersonalidade },
  { id: "equipamento", rotulo: "Equipamento", Componente: AbaEquipamento },
  { id: "detalhes", rotulo: "Detalhes e história", Componente: AbaDetalhes },
  { id: "magias", rotulo: "Magias", Componente: AbaMagias },
];
