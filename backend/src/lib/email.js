const API_URL = 'https://api.brevo.com/v3/smtp/email';

async function enviarUm(destino, assunto, html) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'NotRPGpédia', email: process.env.EMAIL_REMETENTE },
      to: [{ email: destino }],
      subject: assunto,
      htmlContent: html,
    }),
  });
  if (!res.ok) console.error('[email] falha ao enviar:', res.status, await res.text());
}

export async function enviarEmailSessaoMarcada(jogadores, sessao) {
  const emails = jogadores.map((j) => j.email).filter(Boolean);
  if (emails.length === 0) return;

  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_REMETENTE) {
    console.log('[email] BREVO_API_KEY ou EMAIL_REMETENTE não configurados; e-mail não enviado.');
    return;
  }

  const dataIso = sessao.data instanceof Date
    ? sessao.data.toISOString().slice(0, 10)
    : String(sessao.data).slice(0, 10);
  const [ano, mes, dia] = dataIso.split('-');
  const quando = `${dia}/${mes}/${ano}, das ${String(sessao.hora_inicio).slice(0, 5)} às ${String(sessao.hora_fim).slice(0, 5)}`;
  const html = `<p>O mestre marcou uma sessão para <strong>${quando}</strong>.</p><p>Acesse o NotRPGpédia para ver os detalhes.</p>`;

  // um e-mail por jogador, para ninguém ver o endereço dos outros
  for (const email of emails) {
    try {
      await enviarUm(email, 'Nova sessão de RPG marcada', html);
    } catch (err) {
      console.error('[email] erro ao enviar para', email, err);
    }
  }
}