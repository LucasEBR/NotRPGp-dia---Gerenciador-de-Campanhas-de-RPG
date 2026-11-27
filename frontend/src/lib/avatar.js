import { supabase } from './supabase';

export async function enviarAvatar(arquivo, usuarioId) {
  const extensao = arquivo.name.split('.').pop();
  const caminho = `${usuarioId}/${crypto.randomUUID()}.${extensao}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(caminho, arquivo, { contentType: arquivo.type });
  if (error) throw error;
  return supabase.storage.from('avatars').getPublicUrl(caminho).data.publicUrl;
}