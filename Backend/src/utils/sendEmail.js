const nodemailer = require("nodemailer");
const handlebars = require("handlebars");
const fs = require("fs");
const path = require("path");

module.exports = class Email {
  constructor(user, url, model) {
    this.to = user.email;
    this.firstName = user.firstName;
    this.lastName = user.lastName;
    this.url = url;
    this.model = model;
    this.from = `Stock Haven <${process.env.EMAIL_FROM}>`;
  }

  newTransport() {
    if (process.env.NODE_ENV === "production") {
      return nodemailer.createTransport({
        service: "SendGrid",
        auth: {
          user: process.env.SENDGRID_USERNAME,
          pass: process.env.SENDGRID_PASSWORD,
        },
      });
    }

    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  renderTemplate(templateName, data) {
    const filePath = path.join(__dirname, `../emails/${templateName}.hbs`);
    const source = fs.readFileSync(filePath, "utf-8");
    const compiledTemplate = handlebars.compile(source);
    return compiledTemplate(data);
  }

  async send(template, subject) {
    const plainModel = JSON.parse(JSON.stringify(this.model || {})); // converts to plain object
    const now = new Date();
    const html = this.renderTemplate(template, {
      firstName: this.firstName,
      secondName: this.secondName,
      url: this.url,
      model: plainModel,
      subject,
      date: now.toLocaleString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      }),
      year: now.getFullYear(),
    });

    const mailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
    };

    await this.newTransport().sendMail(mailOptions);
  }

  async sendWelcome() {
    await this.send("welcome", "Welcome to Stock Haven");
  }

  async sendNewdeviceEmail() {
    await this.send("newdeviceEmail", "New Device Login");
  }

  async sendPasswordReset() {
    await this.send(
      "resetPassword",
      "Your password reset token (valid for 10 minutes)"
    );
  }

  async sendPasswordUpdated() {
    await this.send("passwordUpdated", "Password Changed");
  }

  async sendConfirmEmail() {
    await this.send("confirmEmail", "Verify your Account");
  }

  async sendOtpLogin() {
    await this.send("otpLogin", "Your OTP code for login");
  }
};
