# Supabase do htcs

A pessoa entra com e-mail e 6 números. Nenhuma senha ou chave deve ser colocada neste repositório: ele é público.

## Passar a conta de 4 números para o e-mail

`por-email.sql` cria a função `htcs_por_email`, que o app chama para trocar e-mail e senha da conta de uma vez. Não manda e-mail. Depois que todas as contas passarem, apague a função (a última linha do arquivo mostra como).

## Criar conta nova ou trocar números esquecidos (ainda não configurado)

Isso depende de o Supabase mandar um código por e-mail:

1. Authentication → Emails → SMTP Settings: um serviço de envio próprio. O que vem no Supabase só manda para a equipe do projeto, 2 por hora, e projetos novos não podem mudar o texto do e-mail com ele.
2. Authentication → Emails → Templates: `modelo-email.html` em **Magic link or OTP** e **Confirm sign up**.
3. Authentication → Sign In / Providers → Email: código de **6** números.

`verificar.sql` só lê: confere a proteção da tabela e conta quantas contas são antigas.

## Recriar o banco

`banco.sql` cria a tabela, a proteção (cada conta só vê as próprias linhas) e os gatilhos. `excluir-conta.sql` cria a função do botão "Excluir conta". A função de borda `playlist` ainda não está guardada aqui.
