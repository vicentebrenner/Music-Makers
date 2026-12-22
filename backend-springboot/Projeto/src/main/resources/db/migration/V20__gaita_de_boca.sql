-- No Sul, "gaita" sozinha também é a sanfona. O nome completo evita a confusão.
UPDATE perfil_musico SET instrumentos_principais = regexp_replace(instrumentos_principais, '(^|, )Gaita(?=, |$)', '\1Gaita de Boca', 'g')
WHERE instrumentos_principais ~ '(^|, )Gaita(, |$)' AND length(instrumentos_principais) <= 247;
UPDATE vaga SET instrumento_necessario = 'Gaita de Boca' WHERE instrumento_necessario = 'Gaita';
UPDATE arquivo SET instrumento = 'Gaita de Boca' WHERE instrumento = 'Gaita';
