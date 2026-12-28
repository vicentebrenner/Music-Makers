-- E-mails da agenda que a pessoa não quer, separados por vírgula. Os de conta saem sempre
ALTER TABLE usuario ADD COLUMN emails_desligados VARCHAR(30) NOT NULL DEFAULT '';
