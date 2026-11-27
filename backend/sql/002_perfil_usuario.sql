-- Foto de perfil do usuário (URL pública do Supabase Storage, bucket "avatars")
alter table usuarios add column if not exists avatar_url text;
