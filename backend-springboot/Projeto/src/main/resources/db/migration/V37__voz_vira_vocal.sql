-- "Voz" escrito à mão no site antigo é o "Vocal" da lista. Quem tem os dois fica com um só
UPDATE perfil_musico SET instrumentos_principais = trim(BOTH ', ' FROM regexp_replace(instrumentos_principais, '(^|, )Voz(?=, |$)', '', 'g'))
    WHERE instrumentos_principais ~ '(^|, )Voz(, |$)' AND instrumentos_principais ~ '(^|, )Vocal(, |$)';
UPDATE perfil_musico SET instrumentos_principais = regexp_replace(instrumentos_principais, '(^|, )Voz(?=, |$)', '\1Vocal', 'g')
    WHERE instrumentos_principais ~ '(^|, )Voz(, |$)';
