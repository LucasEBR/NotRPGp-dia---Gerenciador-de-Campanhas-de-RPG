import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';

export function NovaSenha() {
  const navigate = useNavigate();
  const [pronto, setPronto] = useState(false);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState(null);

  // o Supabase lê o link do e-mail e cria uma sessão temporária de recuperação
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setPronto(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === 'PASSWORD_RECOVERY' || sessao) setPronto(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) return setErro('A senha deve ter pelo menos 6 caracteres.');
    if (senha !== confirmacao) return setErro('As senhas não conferem.');
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) return setErro('Não foi possível alterar a senha. Peça um novo link de recuperação.');
    navigate('/perfil');
  }

  return (
    <Layout>
      <div className="cartao" style={{ maxWidth: 420, margin: '2rem auto' }}>
        <h2>Definir nova senha</h2>
        {!pronto ? (
          <p>Link inválido ou expirado. Volte ao login e peça a recuperação de senha de novo.</p>
        ) : (
          <form onSubmit={salvar}>
            <label>Nova senha</label>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
            <label>Confirmar nova senha</label>
            <input type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required />
            {erro && <p style={{ color: 'var(--cor-perigo)' }}>{erro}</p>}
            <button className="primario" type="submit">Salvar nova senha</button>
          </form>
        )}
      </div>
    </Layout>
  );
}