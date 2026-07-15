// backend/src/modules/notification/templates/otpEmail.template.js
//
// PHASE 0 — pure functions, no side effects, no import of email.service
// (avoids a circular require: email.service -> template -> email.service).
// Purpose-aware copy so the SAME template serves both Phase 1
// (password_reset) and Phase 2 (email_verification) without
// email.service.js needing an if/else per email type — it just passes
// `purpose` through.

const { OTP_PURPOSE } = require("../../otp/models/Otp");

const COPY_BY_PURPOSE = {
  [OTP_PURPOSE.EMAIL_VERIFICATION]: {
    subject: "Verify your BCET Connect email",
    heading: "Verify your email",
    body: "Use the code below to verify your email address and activate your BCET Connect account."
  },
  [OTP_PURPOSE.PASSWORD_RESET]: {
    subject: "Reset your BCET Connect password",
    heading: "Reset your password",
    body: "Use the code below to confirm it's really you before resetting your password."
  }
};

// Fallback so a future purpose added to Otp.js without a matching entry
// here degrades gracefully instead of throwing mid-send.
const DEFAULT_COPY = {
  subject: "Your BCET Connect verification code",
  heading: "Verification code",
  body: "Use the code below to continue."
};

const otpEmailSubject = (purpose) => (COPY_BY_PURPOSE[purpose] || DEFAULT_COPY).subject;

const otpEmailTemplate = ({ otp, purpose, expiryMinutes = 5 }) => {
  const copy = COPY_BY_PURPOSE[purpose] || DEFAULT_COPY;

  return `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#111827;padding:24px 32px;">
                <span style="color:#ffffff;font-size:18px;font-weight:bold;">BCET Connect</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="margin:0 0 12px 0;color:#111827;font-size:20px;">${copy.heading}</h2>
                <p style="margin:0 0 24px 0;color:#4b5563;font-size:14px;line-height:20px;">${copy.body}</p>
                <div style="text-align:center;margin:24px 0;">
                  <span style="display:inline-block;background:#f3f4f6;border-radius:6px;padding:16px 32px;font-size:32px;letter-spacing:8px;font-weight:bold;color:#111827;">${otp}</span>
                </div>
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">This code expires in <strong>${expiryMinutes} minutes</strong>.</p>
                <p style="margin:0;color:#6b7280;font-size:13px;">If you didn't request this, you can safely ignore this email — do not share this code with anyone.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background:#f9fafb;">
                <p style="margin:0;color:#9ca3af;font-size:12px;">Team BCET Connect</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();
};

module.exports = { otpEmailTemplate, otpEmailSubject };