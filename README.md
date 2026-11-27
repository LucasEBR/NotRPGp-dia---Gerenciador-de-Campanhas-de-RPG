# NotRPGpédia

Gerenciador de campanhas de RPG de mesa, com foco no problema que mais trava um grupo: **achar um horário em que todo mundo pode jogar**.

- **Aplicação publicada:** https://notrpgpedia.vercel.app
- **API:** https://notrpgp-dia-gerenciador-de-campanhas-de.onrender.com
- **Repositório:** https://github.com/LucasEBR/NotRPGp-dia---Gerenciador-de-Campanhas-de-RPG

---

## Problema e público-alvo

Jogadores de RPG de mesa perdem mais tempo negociando data de sessão no grupo do WhatsApp do que jogando. Cada jogador tem uma restrição diferente — trabalha de manhã, tem aula à noite, não pode numa data específica — e o mestre precisa cruzar tudo isso de cabeça.

A NotRPGpédia resolve isso: cada jogador cadastra só os horários em que **não** pode, e o sistema avisa o mestre quando a sessão que ele quer marcar colide com alguém, além de sugerir as faixas livres do dia.

**Público-alvo:** mestres e jogadores de RPG de mesa que jogam em grupo com agenda irregular.

---

## Funcionalidades

### Contas e perfis
- Cadastro, login e logout (Supabase Auth, senha com hash).
- Login social com Google.
- Recuperação de senha por e-mail, com tela própria para definir a nova senha.
- Escolha de perfil (mestre ou jogador) a cada sessão de uso.
- Edição de conta: nome, foto de perfil e troca de senha.

### Campanhas
- Mestre cria, edita e exclui campanhas, com imagem de capa própria.
- Sistema de RPG definido na criação (D&D 5e, Tormenta20 ou Ordem Paranormal) e imutável depois — as fichas dependem dele.
- Convite de jogadores por QR Code e link, com validade.
- Lista de jogadores da campanha, com contagem de fichas; o mestre pode remover alguém (as fichas do removido passam para ele, nada é apagado).

### Fichas de personagem
- Ficha completa por sistema, com cálculos automáticos (modificadores, perícias, NEX).
- Upload de avatar do personagem.
- O mestre pode criar uma ficha já designada a um jogador da campanha, ou reatribuir o dono depois — útil para NPCs e para quem entra no lugar de alguém.
- Listagem mostra raça, classe e nível de cada personagem, com os termos nativos de cada sistema (Ordem Paranormal mostra Origem e NEX).
- Busca por nome e paginação.
- Exportação da lista de personagens em CSV.

### Agenda e disponibilidade
- Cada jogador cadastra faixas de horário em que **não** pode jogar, toda semana num dia fixo ou numa data específica.
- O mestre marca a sessão informando data, hora de início e de término.
- **Conflito de horário:** o sistema bloqueia a marcação se algum jogador estiver indisponível naquele intervalo, diz quem são, e permite marcar mesmo assim de forma consciente.
- Sugestão de faixas livres: o sistema varre o dia e lista os horários sem conflito para ninguém.
- E-mail automático para os jogadores quando uma sessão é marcada.

---

## Funcionalidade além do CRUD

**Conflito de horário.** Ao marcar uma sessão, o backend cruza data e intervalo com todas as indisponibilidades cadastradas na campanha — tanto as recorrentes (dia da semana) quanto as de data específica. Qualquer sobreposição, mesmo parcial, gera conflito: a API responde `409` com a lista de jogadores impedidos, e o mestre decide se força a marcação. Quando força, o sistema registra quem estava em conflito na tabela `sessao_conflitos`, para histórico.

A mesma lógica alimenta a sugestão de horários: o servidor percorre o dia em blocos de 30 minutos e devolve as faixas em que ninguém está indisponível.

Implementação: `backend/src/routes/sessoes.js` (`buscarConflitos` e `sugerirHorarios`).

---

## Tecnologias e arquitetura

```
Navegador
   │
   ├──► Vercel ......... Frontend React (SPA)
   │       │
   │       ├──► Supabase Auth ....... login, cadastro, Google, reset de senha
   │       └──► Supabase Storage .... avatares e capas de campanha
   │
   └──► Render ......... API REST Node + Express
           │
           ├──► Supabase Postgres ... dados da aplicação
           └──► Brevo .............. e-mail de sessão marcada
```

| Camada | Escolha | Por quê |
|---|---|---|
| Frontend | React 18 + Vite + React Router | Build e dev rápidos; roteamento simples para as 13 telas. CSS próprio, sem framework. |
| Backend | Node.js + Express | API REST enxuta; `express-async-errors` para erro assíncrono cair no handler central. |
| Banco | PostgreSQL (Supabase) | Suporta os relacionamentos exigidos; `jsonb` guarda a ficha, que muda de formato conforme o sistema de RPG. |
| Autenticação | Supabase Auth | Entrega hash de senha, login social e reset por e-mail já prontos e testados. |
| Acesso ao banco | `pg` com queries parametrizadas | Protege contra SQL Injection sem o peso de um ORM, dado o tamanho do projeto. |
| Validação | Zod | Schemas no backend com mensagens claras por campo. |
| Upload | Supabase Storage | Mesmo provedor do banco e do auth; políticas de RLS por usuário. |
| E-mail | Brevo (API HTTP) | Plano gratuito suficiente; envio direto do backend. |
| Deploy | Vercel (front) + Render (API) | Planos gratuitos com deploy automático a cada push. |

O frontend nunca fala com o banco: toda escrita passa pela API, que valida e autoriza. O token JWT do Supabase vai no header `Authorization: Bearer` de cada requisição.

### Modelo de dados

```
usuarios ──1:N──► campanhas (mestre)
usuarios ──N:N──► campanhas          (via campanha_jogadores)
usuarios ──1:N──► personagens
campanhas ─1:N──► personagens
campanhas ─1:N──► sessoes
campanhas ─1:N──► disponibilidades
sessoes ───1:N──► sessao_conflitos
```

- **1:N** — um jogador tem vários personagens (`personagens.jogador_id`).
- **N:N** — vários jogadores participam de várias campanhas (`campanha_jogadores`).

Scripts em `backend/sql/`, aplicados em ordem (`001` a `004`).

---

## Como rodar localmente

**Pré-requisitos:** Node.js 18+ e uma conta no Supabase.

```bash
git clone https://github.com/LucasEBR/NotRPGp-dia---Gerenciador-de-Campanhas-de-RPG
cd NotRPGp-dia---Gerenciador-de-Campanhas-de-RPG
```

**1. Banco de dados.** No SQL Editor do Supabase, execute na ordem os arquivos de `backend/sql/`: `001_init.sql`, `002_perfil_usuario.sql`, `003_capa_campanha.sql`, `004_disponibilidade_horarios.sql`.

Crie um bucket público chamado `avatars` no Storage, com política de INSERT exigindo que a primeira pasta do caminho seja o id do usuário.

**2. Backend.**
```bash
cd backend
npm install
cp .env.example .env     # preencha com as credenciais do seu projeto Supabase
npm run dev              # http://localhost:3333
```

**3. Frontend** (em outro terminal):
```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3333/api
npm run dev              # http://localhost:5173
```

As variáveis de cada `.env` estão documentadas nos respectivos `.env.example`. Nenhum segredo real é versionado.

---

## Usuários de teste

> ⚠️ **Preencher antes da entrega** com as contas de demonstração criadas na URL pública.

| Perfil | E-mail | Senha |
|---|---|---|
| Mestre | `_____@_____` | `_____` |
| Jogador | `_____@_____` | `_____` |

Os dois participam da mesma campanha de demonstração, que já tem fichas preenchidas, uma sessão marcada e disponibilidade cadastrada — assim o conflito de horário pode ser demonstrado ao vivo.

---

## Checklist da métrica mínima

### Produto e dados

| Requisito | Mínimo | Entregue | Onde |
|---|---|---|---|
| Telas | 8 | **13** | `frontend/src/pages/` |
| Entidades de negócio | 4 | **6** | campanhas, campanha_jogadores, personagens, sessoes, disponibilidades, sessao_conflitos |
| CRUD completo pela interface | 3 | **3** | campanhas, personagens, sessões |
| Relacionamento 1:N | 1 | ✔ | jogador → personagens |
| Relacionamento N:N | 1 | ✔ | jogadores ↔ campanhas |
| Regra de negócio além do CRUD | 1 | ✔ | conflito de horário |
| Busca/filtro + paginação | 1 listagem | ✔ | personagens da campanha |

As 13 telas: Login, Seleção de Perfil, Home do Mestre, Home do Jogador, Criar/Editar Campanha, Detalhe da Campanha, Criar Ficha, Editar Ficha, Agenda e Disponibilidade, Entrar na Campanha (QR Code), Nova Senha, Configurações da Conta, 404.

### Segurança e engenharia

| Requisito | Entregue | Onde |
|---|---|---|
| Cadastro, login, logout; senha com hash | ✔ | Supabase Auth (bcrypt) |
| 2 perfis com permissões diferentes, verificadas no backend | ✔ | `requireCampaignMaster` / `requireCampaignMember` em `backend/src/middleware/auth.js` |
| Telas e endpoints privados bloqueados | ✔ | `RotaPrivada` no front; `app.use("/api", requireAuth)` no back |
| Validação no backend com mensagens claras | ✔ | Zod em `backend/src/schemas/`, via `middleware/validate.js` |
| Queries parametrizadas (anti SQL Injection) | ✔ | `pg` com `$1, $2…` em todas as rotas |
| Segredos no `.env`, fora do Git | ✔ | `.gitignore`; `.env.example` só com placeholders |
| Repositório com commits de todos os membros + README | ✔ | este arquivo |
| Deploy em URL pública | ✔ | Vercel + Render |

O papel de mestre não é um campo fixo no usuário: é **relativo a cada campanha**. Quem é mestre numa mesa é jogador em outra, e a autorização é verificada no backend a cada requisição.

### Pontos de complexidade — 8 de 8

| Item | Pontos | Onde |
|---|---:|---|
| Login social (Google) | 2 | `frontend/src/pages/Login.jsx` |
| Notificações por e-mail | 2 | `backend/src/lib/email.js` (Brevo) |
| Layout responsivo | 1 | media queries em `frontend/src/index.css` |
| Upload de imagens | 1 | avatar de usuário, de personagem e capa de campanha |
| Recuperação de senha por e-mail | 1 | `frontend/src/pages/NovaSenha.jsx` |
| Exportação de relatório (CSV) | 1 | `GET /api/campanhas/:id/relatorio` |
| **Total** | **8** | |

---

## Uso de IA

> ⚠️ **Revisar e ajustar** — esta seção descreve o uso de IA no projeto e cada integrante precisa conseguir defendê-la. Completem com as ferramentas que vocês usaram além do Claude Code.

### Ferramentas e para quê

- **Claude Code** — usado em pares com a equipe para: diagnóstico de deploy e de integração (Render, Vercel, Supabase, Brevo), refatoração da listagem de campanhas, implementação da designação de fichas, da listagem de jogadores e da reformulação da agenda por faixas de horário, além do tratamento de erros e da limpeza dos `.env.example`.

### O que funcionou bem

- **Diagnóstico de erros de integração.** Vários problemas foram resolvidos lendo a mensagem de erro com atenção em vez de tentar soluções no escuro: o `401 Key not found` do Brevo era chave SMTP no lugar de chave de API; o `new row violates row-level security policy` no upload era a ordem das pastas no caminho do arquivo, que precisava começar pelo id do usuário por causa da política do bucket.
- **Trabalho repetitivo com consistência.** Aplicar o mesmo padrão em várias telas (etiquetas de ficha, componentes reusados entre mestre e jogador) saiu rápido e uniforme.
- **Explicar o código existente** antes de alterá-lo, o que ajudou a equipe a entender partes escritas por outros integrantes.

### Onde a IA errou

- **Sugeriu um caminho de upload que a política de RLS do bucket recusava** (`capas/<uid>/...` em vez de `<uid>/capas/...`). Só apareceu no teste real; a hipótese inicial estava errada e foi corrigida depois de consultar `pg_policies`.
- **Insistiu em diagnósticos sobre o código local enquanto os testes eram feitos na URL pública**, que ainda rodava a versão antiga. Levou algumas rodadas até ficar claro que o problema era o deploy, não o código.
- **Escreveu código que nunca foi executado.** Em vários momentos o ambiente não permitia rodar o build, e o próprio agente avisou disso — a validação ficou por conta dos testes manuais da equipe.

### Como validamos

- Nenhuma entrega foi aceita sem teste manual na aplicação: cada funcionalidade foi exercitada pelos dois perfis (mestre e jogador) antes de ser considerada pronta.
- Erros foram confirmados na fonte, não na suposição: logs do Render, console do navegador e consultas diretas ao Postgres (`pg_policies`) para checar as políticas de segurança.
- Mudanças de banco foram escritas como migrations versionadas (`backend/sql/`), aplicadas manualmente e conferidas antes de publicar.
- A responsabilidade pelo código é da equipe: cada integrante consegue explicar as partes do sistema sob sua responsabilidade.

---

## Equipe

| Responsabilidade | Integrante |
|---|---|
| Product Owner | Mikael |
| Front-end | Gustavo |
| Back-end | Lucas |
| Banco de dados / Deploy | Vinícius |

---

## Próximos passos

- Indisponibilidade recorrente com data de validade (ex.: "não posso às terças até o fim do semestre").
- Notificação de lembrete na véspera da sessão.
- Compartilhamento da ficha em modo somente leitura por link público.
