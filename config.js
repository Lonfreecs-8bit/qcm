// Mode en ligne (facultatif). Laisser vide = l'app reste 100 % hors-ligne, comme avant.
// Pour l'activer : créer un projet Supabase gratuit, exécuter supabase/schema.sql, puis renseigner ici
// l'adresse du projet (Project Settings > API > Project URL) et sa clé PUBLIQUE (« anon » ou « publishable »).
// Cette clé est faite pour figurer dans le code d'un site : elle ne donne accès à rien sans la clé personnelle de chaque appareil.
// Serveur hors de *.supabase.co : ajouter aussi son adresse à « connect-src » dans la balise Content-Security-Policy de index.html, sinon le navigateur bloque les appels.
// Ne jamais y mettre la clé « service_role » ni « secret ».
export const CLOUD = { url: 'https://hqmmhiidbqtzolhxvazj.supabase.co', key: 'sb_publishable_EyHt7B-2ml7FeD59lQEQLw_4dNR5Jyx' };
