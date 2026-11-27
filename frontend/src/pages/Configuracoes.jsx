import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import { enviarAvatar } from "../lib/avatar";
import { useAuth } from "../lib/AuthContext";
import { Layout } from "../components/Layout";
import { Avatar } from "../components/Avatar";
import { Carregando } from "../components/Carregando";

const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB

export function Configuracoes() {
  const { usuario, dadosUsuario, recarregarUsuario, perfil } = useAuth();
  const inicio = perfil === "mestre" ? "/mestre" : perfil === "jogador" ? "/jogador" : "/perfil";

  // ----- Perfil (nome e foto) -----
  const [nome, setNome] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [msgPerfil, setMsgPerfil] = useState(null); // { tipo: "sucesso" | "erro", texto }

  useEffect(() => {
    if (dadosUsuario) {
      setNome(dadosUsuario.nome ?? "");
      setAvatarUrl(dadosUsuario.avatar_url ?? null);
    }
  }, [dadosUsuario]);

  async function escolherFoto(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    setMsgPerfil(null);
    if (!arquivo.type.startsWith("image/")) {
      return setMsgPerfil({ tipo: "erro", texto: "Escolha um arquivo de imagem (JPG, PNG ou WEBP)." });
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      return setMsgPerfil({ tipo: "erro", texto: "A imagem deve ter no máximo 2 MB." });
    }
    setEnviandoFoto(true);
    try {
      setAvatarUrl(await enviarAvatar(arquivo, usuario.id));
    } catch {
      setMsgPerfil({ tipo: "erro", texto: "Não foi possível enviar a imagem. Tente novamente." });
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function salvarPerfil(e) {
    e.preventDefault();
    setMsgPerfil(null);
    if (nome.trim().length < 2) {
      return setMsgPerfil({ tipo: "erro", texto: "O nome deve ter pelo menos 2 caracteres." });
    }
    setSalvandoPerfil(true);
    try {
      await api.put("/usuarios/me", { nome: nome.trim(), avatar_url: avatarUrl });
      await recarregarUsuario();
      setMsgPerfil({ tipo: "sucesso", texto: "Perfil atualizado!" });
    } catch (err) {
      const detalhe = err.detalhes?.map((d) => d.mensagem).join(" ");
      setMsgPerfil({ tipo: "erro", texto: detalhe || err.message });
    } finally {
      setSalvandoPerfil(false);
    }
  }

  // ----- Senha -----
  const loginComGoogle = usuario?.app_metadata?.provider === "google";
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [msgSenha, setMsgSenha] = useState(null);

  async function trocarSenha(e) {
    e.preventDefault();
    setMsgSenha(null);
    if (novaSenha.length < 6) return setMsgSenha({ tipo: "erro", texto: "A nova senha deve ter pelo menos 6 caracteres." });
    if (novaSenha !== confirmacao) return setMsgSenha({ tipo: "erro", texto: "As senhas não conferem." });

    setSalvandoSenha(true);
    try {
      // confirma a senha atual antes de trocar (contas criadas com e-mail e senha)
      if (!loginComGoogle) {
        const { error } = await supabase.auth.signInWithPassword({ email: usuario.email, password: senhaAtual });
        if (error) return setMsgSenha({ tipo: "erro", texto: "Senha atual incorreta." });
      }
      const { error } = await supabase.auth.updateUser({ password: novaSenha });
      if (error) {
        const mesma = /different from the old/i.test(error.message);
        return setMsgSenha({
          tipo: "erro",
          texto: mesma ? "A nova senha precisa ser diferente da atual." : "Não foi possível alterar a senha. Tente novamente.",
        });
      }
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
      setMsgSenha({ tipo: "sucesso", texto: "Senha alterada com sucesso!" });
    } finally {
      setSalvandoSenha(false);
    }
  }

  return (
    <Layout titulo="Configurações" trilha={[{ rotulo: "Início", para: inicio }]}>
      {!dadosUsuario ? (
        <Carregando />
      ) : (
        <div className="configuracoes">
          <section className="cartao">
            <h2>Perfil</h2>
            <p className="cartao__texto">É assim que os outros jogadores e mestres veem você.</p>

            <form onSubmit={salvarPerfil} className="form-perfil">
              <div className="form-perfil__foto">
                <Avatar url={avatarUrl} nome={nome || usuario.email} tamanho={96} />
                <div className="form-perfil__botoes-foto">
                  <label className="botao secundario botao-pequeno">
                    {enviandoFoto ? "Enviando..." : avatarUrl ? "Trocar foto" : "Escolher foto"}
                    <input type="file" accept="image/*" onChange={escolherFoto} disabled={enviandoFoto} hidden />
                  </label>
                  {avatarUrl && (
                    <button type="button" className="secundario botao-pequeno" onClick={() => setAvatarUrl(null)}>
                      Remover
                    </button>
                  )}
                  <span className="dica">JPG, PNG ou WEBP, até 2 MB.</span>
                </div>
              </div>

              <label htmlFor="nome">Nome de usuário</label>
              <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} required />

              <label htmlFor="email">E-mail</label>
              <input id="email" value={usuario.email} disabled />

              {msgPerfil && <p className={`mensagem-${msgPerfil.tipo}`}>{msgPerfil.texto}</p>}
              <button className="primario" type="submit" disabled={salvandoPerfil || enviandoFoto}>
                {salvandoPerfil ? "Salvando..." : "Salvar perfil"}
              </button>
            </form>
          </section>

          <section className="cartao">
            <h2>{loginComGoogle ? "Criar senha" : "Alterar senha"}</h2>
            <p className="cartao__texto">
              {loginComGoogle
                ? "Você entra com o Google. Se quiser, defina uma senha para entrar também com e-mail."
                : "Por segurança, confirme a senha atual."}
            </p>

            <form onSubmit={trocarSenha}>
              {!loginComGoogle && (
                <>
                  <label htmlFor="senha-atual">Senha atual</label>
                  <input id="senha-atual" type="password" autoComplete="current-password"
                    value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} required />
                </>
              )}
              <label htmlFor="nova-senha">Nova senha</label>
              <input id="nova-senha" type="password" autoComplete="new-password" minLength={6}
                value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} required />
              <label htmlFor="confirmar-senha">Confirmar nova senha</label>
              <input id="confirmar-senha" type="password" autoComplete="new-password" minLength={6}
                value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required />

              {msgSenha && <p className={`mensagem-${msgSenha.tipo}`}>{msgSenha.texto}</p>}
              <button className="primario" type="submit" disabled={salvandoSenha}>
                {salvandoSenha ? "Salvando..." : loginComGoogle ? "Criar senha" : "Alterar senha"}
              </button>
            </form>
          </section>
        </div>
      )}
    </Layout>
  );
}
