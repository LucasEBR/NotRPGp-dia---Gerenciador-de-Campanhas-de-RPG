-- Imagem de capa da campanha, definida pelo mestre.
-- Guarda só a URL pública do arquivo no Supabase Storage; o binário não vai para o banco.
alter table campanhas add column if not exists capa_url text;
