import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [dadosUsuario, setDadosUsuario] = useState(null); // { nome, avatar_url, ... } vindo do backend
  const [perfil, setPerfil] = useState(
    () => sessionStorage.getItem("notrpg_perfil") || null
  ); // "mestre" | "jogador" — escolhido na tela de Seleção de Perfil

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCarregando(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // busca nome e foto do usuário logado; também usado depois de salvar as configurações
  const recarregarUsuario = useCallback(async () => {
    try {
      setDadosUsuario(await api.get("/usuarios/me"));
    } catch {
      setDadosUsuario(null);
    }
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (userId) recarregarUsuario();
    else setDadosUsuario(null);
  }, [userId, recarregarUsuario]);

  function escolherPerfil(novoPerfil) {
    sessionStorage.setItem("notrpg_perfil", novoPerfil);
    setPerfil(novoPerfil);
  }

  async function logout() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("notrpg_perfil");
    setPerfil(null);
    setDadosUsuario(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        usuario: session?.user ?? null,
        dadosUsuario,
        recarregarUsuario,
        carregando,
        perfil,
        escolherPerfil,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
