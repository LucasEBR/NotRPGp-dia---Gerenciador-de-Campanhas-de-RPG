import { Router } from "express";
import { query } from "../lib/db.js";
import { validate } from "../middleware/validate.js";
import { editarPerfilSchema } from "../schemas/usuario.js";

export const usuariosRouter = Router();

// Perfil do usuário logado
usuariosRouter.get("/me", async (req, res) => {
  const { rows } = await query(
    "select id, nome, email, avatar_url, auth_provider from usuarios where id = $1",
    [req.user.id]
  );
  res.json(rows[0]);
});

// Atualiza nome e/ou foto do usuário logado (só os campos enviados)
usuariosRouter.put("/me", validate(editarPerfilSchema), async (req, res) => {
  const { nome, avatar_url } = req.body;
  const { rows } = await query(
    `update usuarios
        set nome = coalesce($2, nome),
            avatar_url = case when $3::boolean then $4 else avatar_url end
      where id = $1
      returning id, nome, email, avatar_url, auth_provider`,
    [req.user.id, nome ?? null, avatar_url !== undefined, avatar_url ?? null]
  );
  res.json(rows[0]);
});
