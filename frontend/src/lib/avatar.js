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
 * Usa o mesmo bucket "avatars" (já público) para não depender de criar um
 * bucket novo no painel do Supabase.
 *
 * O ID do usuário PRECISA ser a primeira pasta do caminho: a política RLS do
 * bucket compara (storage.foldername(name))[1] com auth.uid(). Por isso a
 * subpasta "capas" vem depois, e não antes.
 */
export async function enviarCapaCampanha(arquivo, usuarioId) {
  const extensao = arquivo.name.split('.').pop();
  const caminho = `${usuarioId}/capas/${crypto.randomUUID()}.${extensao}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(caminho, arquivo, { contentType: arquivo.type });
  if (error) throw error;
  return supabase.storage.from('avatars').getPublicUrl(caminho).data.publicUrl;
}
