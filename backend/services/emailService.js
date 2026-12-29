import nodemailer from 'nodemailer'

const isBrevoConfigured = () => Boolean(process.env.BREVO_API_KEY)
const isResendConfigured = () => Boolean(process.env.RESEND_API_KEY)

const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    !process.env.SMTP_USER.includes('your_gmail') &&
    !process.env.SMTP_PASS.includes('your_16_char')
  )
}

const isAnyEmailProviderConfigured = () => {
  return isBrevoConfigured() || isResendConfigured() || isSmtpConfigured()
}

const parseFromAddress = () => {
  const raw = process.env.EMAIL_FROM || `NEXORA STORE <${process.env.SMTP_USER || 'no-reply@nexorastore.id'}>`
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/)
  if (match) {
    return {
      name: match[1].replace(/^"|"$/g, '').trim() || 'NEXORA STORE',
      email: match[2].trim(),
    }
  }
  return { name: 'NEXORA STORE', email: raw.trim() }
}

const sendViaBrevo = async ({ to, subject, html, text }) => {
  const sender = parseFromAddress()
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(12000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || `Brevo API error (${res.status})`)
  }
  return { messageId: data.messageId || 'brevo' }
}

const sendViaResend = async ({ to, subject, html, text }) => {
  const from = process.env.EMAIL_FROM || 'NEXORA STORE <onboarding@resend.dev>'
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
    signal: AbortSignal.timeout(12000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || `Resend API error (${res.status})`)
  }
  return { messageId: data.id || 'resend' }
}

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

const baseTemplate = (title, bodyHtml) => `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f6f6f7;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f6f6f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#f97316;padding:24px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:0.5px;">NEXORA STORE</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:20px 32px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              Email ini dikirim otomatis oleh NEXORA STORE. Jangan bagikan kode verifikasi atau tautan ini kepada siapa pun.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`

export const sendEmail = async ({ to, subject, html, text }) => {
  if (isBrevoConfigured()) {
    return sendViaBrevo({ to, subject, html, text })
  }
  if (isResendConfigured()) {
    return sendViaResend({ to, subject, html, text })
  }
  if (!isSmtpConfigured()) {
    const err = new Error(
      'Konfigurasi email belum diatur pada server (.env: BREVO_API_KEY, RESEND_API_KEY, atau SMTP_USER/SMTP_PASS).'
    )
    err.code = 'SMTP_NOT_CONFIGURED'
    throw err
  }

  const transporter = createTransporter()
  const from = process.env.EMAIL_FROM || `NEXORA STORE <${process.env.SMTP_USER}>`

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
  })
  return info
}

export const sendOtpEmail = async ({ to, name, otp, expiresMinutes = 5 }) => {
  const html = baseTemplate(
    'Kode Verifikasi OTP — NEXORA STORE',
    `
      <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Halo, ${name}!</h2>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
        Terima kasih telah mendaftar di <strong>NEXORA STORE</strong>. Gunakan kode OTP 6 digit di bawah ini untuk memverifikasi alamat email Anda:
      </p>
      <div style="background:#fff7ed;border:1px dashed #fb923c;border-radius:12px;padding:20px;text-align:center;margin:24px 0;">
        <span style="font-size:34px;font-weight:800;letter-spacing:10px;color:#ea580c;">${otp}</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">
        Kode ini hanya berlaku selama <strong>${expiresMinutes} menit</strong>.
      </p>
      <p style="margin:0;font-size:13px;color:#64748b;">
        Jika Anda tidak merasa melakukan pendaftaran ini, abaikan email ini.
      </p>
    `
  )
  return sendEmail({
    to,
    subject: `[NEXORA STORE] Kode Verifikasi OTP Anda: ${otp}`,
    html,
    text: `Halo ${name}, kode OTP verifikasi email NEXORA STORE Anda adalah ${otp}. Berlaku selama ${expiresMinutes} menit.`,
  })
}

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const html = baseTemplate(
    'Reset Password — NEXORA STORE',
    `
      <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Permintaan Reset Password</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Halo ${name}, kami menerima permintaan untuk mengatur ulang password akun <strong>NEXORA STORE</strong> Anda.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:#f97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:10px;">
          Reset Password Sekarang
        </a>
      </div>
      <p style="margin:0 0 10px;font-size:13px;color:#475569;">
        Atau salin/klik tautan berikut di browser Anda:
      </p>
      <p style="margin:0 0 16px;font-size:12px;word-break:break-all;">
        <a href="${resetUrl}" style="color:#ea580c;text-decoration:underline;">${resetUrl}</a>
      </p>
      <p style="margin:0;font-size:13px;color:#64748b;">
        Tautan berlaku selama <strong>30 menit</strong>. Abaikan jika Anda tidak meminta perubahan password.
      </p>
    `
  )
  return sendEmail({
    to,
    subject: '[NEXORA STORE] Tautan Reset Password',
    html,
    text: `Halo ${name}, klik tautan berikut untuk mereset password Anda (berlaku 30 menit): ${resetUrl}`,
  })
}

export const isEmailServiceReady = isAnyEmailProviderConfigured
