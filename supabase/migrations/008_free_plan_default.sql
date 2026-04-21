-- Establece 'free' como plan por defecto para nuevas cocinas.
-- Separado de 007 porque ADD VALUE necesita su propio commit primero.
ALTER TABLE kitchens ALTER COLUMN plan SET DEFAULT 'free';
