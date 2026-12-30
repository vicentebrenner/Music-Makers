-- Hora de chegar e da passagem de som, no relógio da banda. Só para show, e opcionais.
ALTER TABLE evento ADD COLUMN chegada time, ADD COLUMN passagem time;
