const nodemailer = require("nodemailer");


const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 25,
    secure: false, // Use true for port 465, false for port 587
    auth: {
        user: "3bf587214ca310",
        pass: "ca913997b48204",
    },
});

module.exports = {
    sendMail: async (to, url) => {
        const info = await transporter.sendMail({
            from: 'Admin@hahah.com',
            to: to,
            subject: "request resetpassword email",
            text: "click vao day de reset", // Plain-text version of the message
            html: "click vao <a href=" + url + ">day</a> de reset", // HTML version of the message
        });

        console.log("Message sent:", info.messageId);
    },
    sendPasswordMail: async (to, password) => {
        const info = await transporter.sendMail({
            from: 'Admin@hahah.com',
            to: to,
            subject: "User Account Credentials",
            text: `Your new password is: ${password}`, // Plain-text version of the message
            html: `<h3>Your new account has been created!</h3><p>Username is your email: ${to}</p><p>Password: <strong>${password}</strong></p><p>Please change your password after logging in.</p>`,
        });

        console.log("Password email sent:", info.messageId);
    }
}