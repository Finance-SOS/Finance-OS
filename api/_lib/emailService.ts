import type { Transporter } from 'nodemailer';
import { maskEmail, safeLogError, safeLogInfo } from './logger.js';

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  provider?: 'resend' | 'smtp';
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
            <tr>
              <td style="padding: 35px 35px 25px 35px; text-align: center; background: linear-gradient(135deg, rgba(99, 102, 241, 0.22), rgba(139, 92, 246, 0.12)); border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
                <div style="display: inline-block; width: 54px; height: 54px; line-height: 54px; background: linear-gradient(135deg, #4f46e5, #7c3aed); border-radius: 18px; margin-bottom: 12px; font-size: 26px;">
                  💰
                </div>
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">Finanças Pro</h1>
                <p style="margin: 6px 0 0 0; font-size: 13px; color: #a1a1aa;">Recuperação Segura de Senha</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 35px;">
                <h2 style="margin: 0 0 14px 0; font-size: 18px; font-weight: 700; color: #ffffff;">Olá!</h2>
                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #d4d4d8;">
                  Recebemos uma solicitação para redefinir a senha da sua conta vinculada ao e-mail <strong style="color: #ffffff;">${safeEmail}</strong>.
                </p>
                <p style="margin: 0 0 16px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #818cf8; text-align: center;">
                  Seu código de verificação de 6 dígitos:
                </p>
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
  // Nunca incluir o código OTP no assunto (evita vazamento em notificações de tela bloqueada e logs de relay)
  const subject = 'Código de recuperação de senha - Finanças Pro';
  const textContent = `Seu código de verificação para redefinir a senha no Finanças Pro é: ${resetCode}. Ele expira em 15 minutos.\n\nSe você não solicitou, ignore este e-mail.`;
  const htmlContent = buildPasswordResetHtml(toEmail, resetCode);

  if (process.env.NODE_ENV !== 'production' && process.env.LOCAL_DEV_SHOW_OTP === 'true') {
    safeLogInfo('DEV-OTP', `Código de recuperação gerado para ${maskEmail(toEmail)}: ${resetCode}`);
  }

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const hasSmtpBackup = Boolean(host && user && pass);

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
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [toEmail],
          subject,
          html: htmlContent,
          text: textContent,
        }),
        signal: AbortSignal.timeout(15000),
      });

      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        error?: string;
      };

      if (response.ok && data?.id) {
        safeLogInfo('RESEND EMAIL', `Código enviado para ${maskEmail(toEmail)} (ID: ${data.id})`);
        return {
          success: true,
          messageId: data.id,
          provider: 'resend',
        };
      }

      const resendErrorMsg = data?.message || data?.error || `Status HTTP ${response.status}`;
      safeLogError('RESEND API ERROR', resendErrorMsg, { recipient: maskEmail(toEmail) });

      if (!hasSmtpBackup) {
        return {
          success: false,
          error: `Resend API: ${resendErrorMsg}`,
          provider: 'resend',
        };
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('❌ [RESEND EXCEPTION] Erro de rede ao conectar ao Resend:', errMsg);
      if (!hasSmtpBackup) {
        return {
          success: false,
          error: `Falha de rede no serviço de e-mail: ${errMsg}`,
          provider: 'resend',
        };
      }
    }
  }

  // 2. Fallback: Servidor SMTP Tradicional (Gmail / Custom SMTP)
  const parsedPort = parseInt(process.env.SMTP_PORT?.trim() || '587', 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;

  if (!host || !user || !pass) {
    return {
      success: false,
      error: 'Serviço de e-mail (RESEND_API_KEY ou SMTP) não configurado no servidor.',
      provider: 'smtp',
    };
  }

  const isGmail = host.toLowerCase().includes('gmail');
  const defaultFrom = `"Finanças Pro" <${user}>`;
  const from = process.env.SMTP_FROM?.trim() || defaultFrom;

  // Carrega nodemailer sob demanda apenas quando o fallback SMTP é realmente acionado
  const { default: nodemailer } = await import('nodemailer');

  const transporter: Transporter = isGmail
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      })
    : nodemailer.createTransport({
        host,
        port,
        secure: port === 465 || process.env.SMTP_SECURE === 'true',
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

  try {
    const info = await transporter.sendMail({
      from,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });

    safeLogInfo('SMTP EMAIL', `Código enviado para ${maskEmail(toEmail)} (MessageId: ${info.messageId})`);
    return {
      success: true,
      messageId: info.messageId,
      provider: 'smtp',
    };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    safeLogError('EMAIL ERROR', error, { recipient: maskEmail(toEmail) });
    return { success: false, error: errMsg, provider: 'smtp' };
  }
}
