import nodemailer from "nodemailer";

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  const {
    CONTACT_SMTP_HOST,
    CONTACT_SMTP_PORT,
    CONTACT_SMTP_USER,
    CONTACT_SMTP_PASS,
  } = process.env;

  if (
    !CONTACT_SMTP_HOST ||
    !CONTACT_SMTP_PORT ||
    !CONTACT_SMTP_USER ||
    !CONTACT_SMTP_PASS
  ) {
    throw new Error("SMTP environment variables are missing.");
  }

  transporter = nodemailer.createTransport({
    host: CONTACT_SMTP_HOST,
    port: Number(CONTACT_SMTP_PORT),
    secure: Number(CONTACT_SMTP_PORT) === 465,
    auth: {
      user: CONTACT_SMTP_USER,
      pass: CONTACT_SMTP_PASS,
    },
  });

  return transporter;
};

export const sendContactEmail = async ({ name, phone, email, message }) => {
  const mailer = getTransporter();

  const to = process.env.CONTACT_TO || process.env.CONTACT_SMTP_USER;
  const from = process.env.CONTACT_FROM || process.env.CONTACT_SMTP_USER;

  await mailer.sendMail({
    from: `"Orzu Stoma Contact" <${from}>`,
    to,
    subject: `Yangi kontakt xabari: ${name}`,
    text: `
Yangi kontakt xabari:

Ism: ${name}
Telefon: ${phone}
Email: ${email || "-"}

Xabar:
${message}
    `,
    replyTo: email || undefined,
  });
};
