import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { Carregando } from "./Carregando";

export function RotaPrivada({ children, exigePerfil = false }) {
  const { usuario, carregando, perfil } = useAuth();

  if (carregando) return <Carregando tela texto="Abrindo o NotRPGpédia..." />;
  if (!usuario) return <Navigate to="/login" replace />;

  // Se a pessoa abriu um link de convite antes de fazer login, retoma o convite agora
  const convite = localStorage.getItem("notrpg_convite");
  if (convite) return <Navigate to={`/entrar/${convite}`} replace />;

  if (exigePerfil && !perfil) return <Navigate to="/perfil" replace />;

  return children;
}
