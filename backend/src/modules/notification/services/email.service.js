// backend/src/modules/notification/services/email.service.js
const nodemailer = require("nodemailer");
const { Resend } = require("resend");
const { env } = require("../../../../config");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { otpEmailTemplate, otpEmailSubject } = require("../templates/otpEmail.template");

const EMAIL_PROVIDER = Object.freeze({
  GMAIL: "gmail",
  RESEND: "resend"
});

let gmailTransporter = null;
let resendClient = null;

const normalizeProvider = () => {
  const provider = env.email.provider;

  if (!Object.values(EMAIL_PROVIDER).includes(provider)) {
    throw ApiError.internal(`Unsupported EMAIL_PROVIDER: ${provider}`);
  }

  return provider;
};

const getGmailTransporter = () => {
  if (!env.email.user || !env.email.pass) {
    throw ApiError.internal("Gmail SMTP is not configured");
  }

  if (!gmailTransporter) {
    const transportConfig = env.email.host
      ? {
          host: env.email.host,
          port: env.email.port || 587,
          secure: env.email.secure,
          auth: {
            user: env.email.user,
            pass: env.email.pass
          },
          connectionTimeout: 10000, // Fail fast if blocked
          socketTimeout: 15000
        }
      : {
          service: "gmail",
          auth: {
            user: env.email.user,
            pass: env.email.pass
          },
          connectionTimeout: 10000,
          socketTimeout: 15000
        };

    gmailTransporter = nodemailer.createTransport(transportConfig);
  }

  return gmailTransporter;
};

const getGmailFromAddress = () => {
  return env.email.fromEmail || `BCET Connect <${env.email.user}>`;
};

const getResendClient = () => {
  if (!env.email.resendApiKey) {
    throw ApiError.internal("RESEND_API_KEY is not configured");
  }

  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }

  return resendClient;
};

const getResendFromAddress = () => {
  const configured = env.email.resendFromEmail;
  const isPlaceholder =
    !configured ||
    configured.includes("your-domain.com") ||
    configured.includes("vercel.app") ||
    configured.includes("<RESEND_FROM_EMAIL>");

  if (!isPlaceholder) {
    return configured;
  }

  if (env.app.nodeEnv === "production") {
    throw ApiError.internal("RESEND_FROM_EMAIL must use a verified Resend domain");
  }

  return "BCET Connect <onboarding@resend.dev>";
};

const sendWithGmail = async ({ to, subject, html }) => {
  const transporter = getGmailTransporter();
  const info = await transporter.sendMail({
    from: getGmailFromAddress(),
    to,
    subject,
    html
  });

  logger.info(`Email sent via Gmail SMTP to ${to} [messageId: ${info.messageId}]`);

  return {
    provider: EMAIL_PROVIDER.GMAIL,
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected
  };
};

const sendWithResend = async ({ to, subject, html }) => {
  const client = getResendClient();
  const { data, error } = await client.emails.send({
    from: getResendFromAddress(),
    to,
    subject,
    html
  });

  if (error) {
    logger.error(`Resend API returned an error sending to ${to}`, error);
    throw ApiError.internal("Failed to send email. Please try again.");
  }

  logger.info(`Email sent via Resend to ${to} [id: ${data?.id}]`);

  return {
    provider: EMAIL_PROVIDER.RESEND,
    id: data?.id
  };
};

const EMAIL_PROVIDER_SENDERS = Object.freeze({
  [EMAIL_PROVIDER.GMAIL]: sendWithGmail,
  [EMAIL_PROVIDER.RESEND]: sendWithResend
});

const sendEmail = async ({ to, subject, html }) => {
  if (!to || !subject || !html) {
    throw ApiError.badRequest("Email requires to, subject, and html");
  }

  const provider = normalizeProvider();
  const send = EMAIL_PROVIDER_SENDERS[provider];

  try {
    return await send({ to, subject, html });
  } catch (error) {
    if (error instanceof ApiError) throw error;

    logger.error(`Unexpected ${provider} email error sending to ${to}`, error);
    throw ApiError.internal("Failed to send email. Please try again.");
  }
};

const sendOtpEmail = async ({ to, otp, purpose, expiryMinutes }) => {
  return sendEmail({
    to,
    subject: otpEmailSubject(purpose),
    html: otpEmailTemplate({ otp, purpose, expiryMinutes })
  });
};

module.exports = {
  sendEmail,
  sendOtpEmail,
  EMAIL_PROVIDER
};
