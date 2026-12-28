-- Último dia em que alguém lembrou quem não respondeu: só uma vez por dia
ALTER TABLE evento ADD COLUMN cobrado_em DATE;
