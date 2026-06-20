package com._th.sem.Zingmate.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Async
    public void sendOtpEmail(String to, String otp, String firstName) {
        sendHtmlMail(
                to,
                "Zingmate – OTP Verification",
                buildOtpHtml(firstName, otp, false)
        );
    }

    @Async
    public void sendForgotPasswordOtp(String to, String otp, String firstName) {
        sendHtmlMail(
                to,
                "Zingmate – Password Reset OTP",
                buildOtpHtml(firstName, otp, true)
        );
    }

    private void sendHtmlMail(String to, String subject, String htmlContent) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "utf-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            mailSender.send(mimeMessage);
        } catch (MessagingException e) {
            throw new RuntimeException("Failed to send email", e);
        }
    }

    private String buildOtpHtml(String firstName, String otp, boolean isReset) {
        String heading = isReset ? "Password Reset OTP" : "OTP Verification";
        String message = isReset ?
                "Use the OTP below to securely reset your password." :
                "Please use the OTP below to verify your account.";

        return """
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>%s</title>
        </head>
        <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">
            <table width="100%%" style="max-width:600px;margin:40px auto;background:#fff;border-radius:12px;">
                <tr>
                    <td style="background:#357abd;padding:30px;text-align:center;color:white;">
                        <h2>Zingmate</h2>
                    </td>
                </tr>

                <tr>
                    <td style="padding:30px;text-align:center;">
                        <h1 style="font-size:22px;margin-bottom:10px;">%s, %s</h1>
                        <p style="font-size:16px;color:#444;">%s</p>

                        <div style="display:inline-block;margin:20px 0;padding:14px 28px;background:#4a90e2;color:white;font-size:28px;font-weight:bold;border-radius:8px;">
                            %s
                        </div>

                        <p style="font-size:14px;color:#777;">
                            If you didn’t request this, please ignore this email.
                        </p>
                    </td>
                </tr>

                <tr>
                    <td style="background:#f1f1f1;padding:20px;text-align:center;font-size:12px;color:#888;">
                        © 2025 Zingmate · All Rights Reserved
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """.formatted(heading, heading, firstName, message, otp);
    }
}
