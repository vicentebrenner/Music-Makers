-- O nome do instrumento na lista mudou
UPDATE perfil_musico SET instrumentos_principais = replace(instrumentos_principais, 'Sanfona (Acordeon)', 'Gaita (acordeon)');
UPDATE vaga SET instrumento_necessario = 'Gaita (acordeon)' WHERE instrumento_necessario = 'Sanfona (Acordeon)';
UPDATE arquivo SET instrumento = 'Gaita (acordeon)' WHERE instrumento = 'Sanfona (Acordeon)';
