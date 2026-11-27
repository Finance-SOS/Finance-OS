import nodemailer, { type Transporter } from 'nodemailer';

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  previewUrl?: string | false;
  error?: string;
  isTestAccount?: boolean;
  provider?: 'resend' | 'smtp' | 'ethereal';
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPasswordResetHtml(toEmail: string, resetCode: string): string {
  const safeEmail = escapeHtml(toEmail);
  const safeCode = escapeHtml(resetCode);
  return `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recuperação de Senha - Finanças Pro</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #05070d; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f4f4f5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #05070d; padding: 40px 15px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width: 520px; background-color: #0e1322; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);">
            <!-- Header -->
            <tr>
              <td style="padding: 35px 35px 25px 35px; text-align: center; background: linear-gradient(135deg, rgba(99, 102, 241, 0.22), rgba(139, 92, 246, 0.12)); border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
                <div style="display: inline-block; width: 54px; height: 54px; line-height: 54px; background: linear-gradient(135deg, #4f46e5, #7c3aed); border-radius: 18px; margin-bottom: 12px; font-size: 26px;">
                  💰
                </div>
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">Finanças Pro</h1>
                <p style="margin: 6px 0 0 0; font-size: 13px; color: #a1a1aa;">Recuperação Segura de Senha</p>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding: 35px;">
                <h2 style="margin: 0 0 14px 0; font-size: 18px; font-weight: 700; color: #ffffff;">Olá!</h2>
                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #d4d4d8;">
                  Recebemos uma solicitação para redefinir a senha da sua conta vinculada ao e-mail <strong style="color: #ffffff;">${safeEmail}</strong>.
                </p>
                <p style="margin: 0 0 16px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #818cf8; text-align: center;">
                  Seu código de verificação de 6 dígitos:
                </p>

                <!-- Verification Code Box -->
                <div style="background: rgba(79, 70, 229, 0.15); border: 2px dashed #6366f1; border-radius: 16px; padding: 22px; text-align: center; margin-bottom: 25px;">
                  <span style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #ffffff;">
                    ${safeCode}
                  </span>
                </div>

                <p style="margin: 0 0 20px 0; font-size: 13px; color: #fbbf24; background-color: rgba(245, 158, 11, 0.1); border-left: 3px solid #f59e0b; padding: 10px 14px; border-radius: 6px;">
                  ⏳ <strong>Atenção:</strong> Este código é válido por <strong>15 minutos</strong>.
                </p>

                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #71717a;">
                  Se você não solicitou a redefinição da sua senha, ignore este e-mail com segurança. Nenhuma alteração será feita na sua conta.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 20px 35px; background-color: #090d18; border-top: 1px solid rgba(255, 255, 255, 0.06); text-align: center;">
                <p style="margin: 0; font-size: 11px; color: #71717a; line-height: 1.5;">
                  Este é um e-mail automático enviado pelo sistema <strong>Finanças Pro</strong>.<br>
                  Por favor, não responda a esta mensagem.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>
  `;
}

export async function sendPasswordResetEmail(toEmail: string, resetCode: string): Promise<SendEmailResult> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const subject = `Código de verificação: ${resetCode} - Finanças Pro`;
  const textContent = `Seu código de verificação para redefinir a senha no Finanças Pro é: ${resetCode}. Ele expira em 15 minutos.\n\nSe você não solicitou, ignore este e-mail.`;
  const htmlContent = buildPasswordResetHtml(toEmail, resetCode);

  if (process.env.NODE_ENV !== 'production') {
    console.log(`🔑 [CÓDIGO DE RECUPERAÇÃO - DEV] Código gerado para ${toEmail}: ${resetCode}`);
  }

  // 1. Prioridade: Integração Oficial com Resend API (RESEND_API_KEY)
  if (resendApiKey) {
    const resendFrom =
      process.env.RESEND_FROM?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      'Finanças Pro <onboarding@resend.dev>';

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [toEmail],
          subject,
          html: htmlContent,
          text: textContent,
        }),
      });

      const data: any = await response.json().catch(() => ({}));

      if (response.ok && data?.id) {
        console.log(`✅ [RESEND EMAIL] Código enviado com sucesso para ${toEmail} (ID: ${data.id})`);
        return {
          success: true,
          messageId: data.id,
          isTestAccount: false,
          provider: 'resend',
        };
      }

      const resendErrorMsg = data?.message || data?.error || `Status HTTP ${response.status}`;
      console.error(`⚠️ [RESEND API ERROR] Não foi possível entregar para ${toEmail} via Resend: ${resendErrorMsg}`);

      // Se não houver SMTP configurado como backup e o Resend estiver em modo sandbox (403 para destinatários externos sem domínio próprio),
      // retornamos o erro detalhado ou usamos o fallback Ethereal para não bloquear o teste.
      const hasSmtpBackup = Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
      if (!hasSmtpBackup) {
        try {
          const testAccount = await nodemailer.createTestAccount();
          const testTransporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: { user: testAccount.user, pass: testAccount.pass },
          });
          const info = await testTransporter.sendMail({
            from: '"Finanças Pro" <noreply@financas.app>',
            to: toEmail,
            subject,
            text: textContent,
            html: htmlContent,
          });
          const previewUrl = nodemailer.getTestMessageUrl(info) || false;
          console.log(`📧 [FALLBACK ETHEREAL] Resend retornou restrição (${resendErrorMsg}). Prévia gerada: ${previewUrl}`);
          return {
            success: true,
            messageId: info.messageId,
            previewUrl,
            isTestAccount: true,
            provider: 'ethereal',
          };
        } catch {
          return {
            success: false,
            error: `Resend API: ${resendErrorMsg}`,
            isTestAccount: false,
            provider: 'resend',
          };
        }
      }
    } catch (err: any) {
      console.error(`❌ [RESEND EXCEPTION] Erro de rede ao conectar ao Resend:`, err?.message || err);
    }
  }

  // 2. Fallback: Servidor SMTP Tradicional (Gmail / Custom SMTP) ou Ethereal
  const host = process.env.SMTP_HOST?.trim();
  const port = parseInt(process.env.SMTP_PORT?.trim() || '587', 10);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  const isGmail = (host && host.toLowerCase().includes('gmail')) || (user && user.toLowerCase().endsWith('@gmail.com'));
  const defaultFrom = user
    ? `"Finanças Pro" <${user}>`
    : `"Finanças Pro" <noreply@${process.env.EMAIL_DOMAIN || 'financas.app'}>`;
  const from = process.env.SMTP_FROM?.trim() || defaultFrom;

  let transporter: Transporter;
  let isTestAccount = false;

  if (host && user && pass) {
    if (isGmail) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
    } else {
      transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465 || process.env.SMTP_SECURE === 'true',
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
    }
  } else {
    isTestAccount = true;
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    } catch {
      if (process.env.NODE_ENV !== 'production') {
        console.log(`📧 [NOREPLY FALLBACK - DEV] Ethereal indisponível. Código para ${toEmail}: ${resetCode}`);
        return { success: true, previewUrl: false, isTestAccount: true, provider: 'ethereal' };
      }
      return { success: false, error: 'Serviço de e-mail não configurado no servidor', isTestAccount: false, provider: 'smtp' };
    }
  }

  try {
    const info = await transporter.sendMail({
      from,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });

    let previewUrl: string | false = false;
    if (isTestAccount) {
      previewUrl = nodemailer.getTestMessageUrl(info) || false;
      if (previewUrl) {
        console.log(`📧 [E-mail Teste Ethereal] Prévia no navegador: ${previewUrl}`);
      }
    }

    console.log(`✅ [SMTP EMAIL] Código enviado para ${toEmail} (MessageId: ${info.messageId})`);
    return {
      success: true,
      messageId: info.messageId,
      previewUrl,
      isTestAccount,
      provider: isTestAccount ? 'ethereal' : 'smtp',
    };
  } catch (error: any) {
    console.error(`❌ [EMAIL ERROR] Falha ao enviar e-mail para ${toEmail}:`, error.message || error);
    return { success: false, error: error.message, isTestAccount, provider: 'smtp' };
  }
}
