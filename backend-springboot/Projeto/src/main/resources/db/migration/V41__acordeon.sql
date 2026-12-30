-- "Gaita (acordeon)" vira "Acordeon". A gaita de boca continua com o nome dela.
UPDATE perfil_musico SET instrumentos_principais = replace(instrumentos_principais, 'Gaita (acordeon)', 'Acordeon');
UPDATE vaga SET instrumento_necessario = 'Acordeon' WHERE instrumento_necessario = 'Gaita (acordeon)';
UPDATE arquivo SET instrumento = 'Acordeon' WHERE instrumento = 'Gaita (acordeon)';
