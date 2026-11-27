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

/**
 * Envia a imagem de capa de uma campanha.
 * Usa o mesmo bucket "avatars" (já público) numa pasta separada, para não
 * depender de criar um bucket novo no painel do Supabase.
 */
export async function enviarCapaCampanha(arquivo, usuarioId) {
  const extensao = arquivo.name.split('.').pop();
  const caminho = `capas/${usuarioId}/${crypto.randomUUID()}.${extensao}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(caminho, arquivo, { contentType: arquivo.type });
  if (error) throw error;
  return supabase.storage.from('avatars').getPublicUrl(caminho).data.publicUrl;
}
