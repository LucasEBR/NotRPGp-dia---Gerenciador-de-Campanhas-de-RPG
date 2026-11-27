import "dotenv/config";
import express from "express";
import cors from "cors";
import "express-async-errors"; // permite que erros em handlers async caiam no error handler abaixo

import { requireAuth } from "./middleware/auth.js";
import { personagensRouter } from "./routes/personagens.js";
import { campanhasRouter } from "./routes/campanhas.js";
import { sessoesRouter } from "./routes/sessoes.js";
import { usuariosRouter } from "./routes/usuarios.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

// único endpoint público — usado pelo serviço de deploy para healthcheck
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// tudo abaixo exige usuário autenticado (Supabase Auth)
app.use("/api", requireAuth);
app.use("/api/campanhas", campanhasRouter);
app.use("/api/personagens", personagensRouter);
app.use("/api/usuarios", usuariosRouter);
app.use("/api/campanhas", sessoesRouter); // /api/campanhas/:campanhaId/sessoes e /disponibilidade

// rota de API inexistente — responde JSON, nunca o HTML padrão do Express
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint não encontrado." });
});

// handler de erro genérico — nunca deixa stacktrace vazar pro cliente
app.use((err, _req, res, _next) => {
  // body malformado: o express.json() lança SyntaxError antes de chegar nas rotas
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "JSON inválido no corpo da requisição." });
  }

  // payload acima do limite configurado no express.json()
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Corpo da requisição grande demais." });
  }

  console.error(err);
  res.status(500).json({ error: "Erro interno do servidor." });
});

const port = process.env.PORT || 3333;
app.listen(port, () => console.log(`API rodando na porta ${port}`));
