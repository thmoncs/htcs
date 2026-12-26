# Supabase: preparar a entrada por e-mail

A pessoa entra com e-mail e 6 números. O app só manda e-mail para criar a conta, para trocar os números esquecidos e para passar uma conta antiga para o e-mail.

Faça nesta ordem. Nenhuma senha ou chave deve ser colocada neste repositório: ele é público.
Os nomes dos menus podem mudar um pouco no painel.

## 1. Configurar (antes de publicar)

1. **Conferir o banco.** SQL Editor: rode as consultas de `verificar.sql`, uma por vez. Se a RLS estiver desligada, pare e corrija antes de continuar.
2. **Envio de e-mails (SMTP próprio).** Authentication → Emails → SMTP Settings. Preencha servidor, porta, usuário, senha e remetente do serviço escolhido (Resend, Brevo, Amazon SES…). Sem isso, o Supabase só envia para membros da equipe do projeto e no máximo 2 e-mails por hora.
3. **Código.** Authentication → Sign In / Providers → Email:
   - Email OTP Length: **6** (o app só aceita 6 números);
   - Email OTP Expiration: **600** segundos (o padrão é 1 hora);
   - Confirm email: **ligado**, para ninguém usar um e-mail que não é seu;
   - Secure email change: **desligado durante a passagem**. Ligado, ele exige confirmar também pelo endereço antigo, e os endereços `@htcs.app` não recebem e-mail.
4. **Modelos.** Authentication → Emails → Templates: cole `modelo-email.html` em **Magic link or OTP**, **Confirm sign up** e **Change email address**. Assunto sugerido: `Seu código do htcs`. Os três são necessários: conta nova usa "Confirm sign up", conta existente usa "Magic link or OTP" e a passagem usa "Change email address".
5. **Limites.** Authentication → Rate Limits. Com SMTP próprio ligado pelo painel, o limite inicial é de 30 e-mails por hora no projeto todo; aumente se houver muita gente. Mantenha o intervalo de 60 segundos por pessoa e o limite de conferência de códigos (30 a cada 5 minutos por IP).

## 2. Publicar

Publique o app logo depois de configurar. Com "Confirm email" ligado, a versão antiga do app não cria mais contas novas; quem já tem conta continua entrando.

## 3. O dono passa primeiro

1. Baixe um backup do diário em Opções.
2. Entre com o código antigo, informe o e-mail, digite o código recebido e escolha os 6 números.
3. Confira se o número de reproduções é o mesmo e se outro aparelho entra pelo e-mail.
4. Só então avise as outras pessoas.

## 4. Depois

1. Acompanhe `contas_antigas` com a consulta 4 de `verificar.sql`.
2. Quando chegar a zero, ou no prazo que você avisar, bloqueie as contas antigas que sobrarem. Bloqueie, não apague, porque apagar a conta pode apagar o diário. Faça um backup do banco antes.
3. Ligue de novo **Secure email change**.

Documentação: [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [código por e-mail](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [modelos](https://supabase.com/docs/guides/auth/auth-email-templates) · [limites](https://supabase.com/docs/guides/auth/rate-limits)
