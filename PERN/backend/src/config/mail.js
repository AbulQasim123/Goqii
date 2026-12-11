const nodemailer = require('nodemailer');
const { mail } = require('./env');

const transporter = nodemailer.createTransport({
    host: mail.host,
    port: mail.port,
    secure: mail.secure,
    auth: {
        user: mail.user,
        pass: mail.pass,
    },
});

const sendEmail = async ({ to, subject, text, html }) => {
    return transporter.sendMail({
        from: `"${mail.fromName}" <${mail.fromAddress}>`,
        to,
        subject,
        text,
        html,
    });
};

module.exports = {
    transporter,
    sendEmail,
};
