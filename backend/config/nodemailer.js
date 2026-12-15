import nodemailer from "nodemailer";

// With SMTP settings (e.g. Brevo) mail is sent for real.
// Without them (local development) mail is printed to the server console,
// so OTP codes for verification and password reset can still be used.
const hasSmtp = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const realTransport = hasSmtp
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
      port: Number(process.env.SMTP_PORT || 587),
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

const transporter = {
  isConsole: !hasSmtp,
  async sendMail(options) {
    if (realTransport) return realTransport.sendMail(options);
    console.log(
      `\n[mail:console] To: ${options.to}\n[mail:console] Subject: ${options.subject}\n[mail:console] ${options.text}\n`
    );
    return { console: true };
  },
};

export default transporter;
