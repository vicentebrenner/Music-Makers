-- Conta criada pelo Google nasce com uma senha que ninguém conhece. As de antes desta migração ficam como TRUE e também podem confirmar pelo Google
ALTER TABLE usuario ADD COLUMN senha_propria BOOLEAN NOT NULL DEFAULT TRUE;
