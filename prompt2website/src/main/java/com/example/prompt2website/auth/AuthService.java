package com.example.prompt2website.auth;

import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.mail.MailException;
import org.springframework.web.util.HtmlUtils;

import jakarta.mail.MessagingException;
import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

@Service
public class AuthService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final UserRepository users;
    private final EmailOtpRepository otps;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromAddress;

    @Value("${app.mail.logo-url}")
    private String logoUrl;

    public AuthService(
        UserRepository users,
        EmailOtpRepository otps,
        PasswordEncoder passwordEncoder,
        JavaMailSender mailSender
    ) {
        this.users = users;
        this.otps = otps;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
    }

    @Transactional
    public void register(AuthDtos.RegisterRequest request) {
        String email = normalizeEmail(request.email());

        if (fromAddress == null || fromAddress.isBlank()) {
            throw new IllegalStateException(
                "Email sending is not configured. Set MAIL_USERNAME and try again."
            );
        }

        if (users.existsByEmail(email)) {
            throw new IllegalArgumentException(
                "An account with that email already exists. Try signing in."
            );
        }

        AppUser user = new AppUser(
            request.name().trim(),
            email,
            passwordEncoder.encode(request.password())
        );

        users.save(user);
        createAndSendOtp(email);
    }

    @Transactional
    public boolean verifyEmail(AuthDtos.VerifyEmailRequest request) {
        String email = normalizeEmail(request.email());

        AppUser user = users.findByEmail(email)
            .orElseThrow(() -> new IllegalArgumentException("Invalid or expired code."));

        if (user.isEmailVerified()) {
            return true;
        }

        EmailOtp otp = otps.findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(email)
            .orElseThrow(() -> new IllegalArgumentException("Invalid or expired code."));

        if (otp.getExpiresAt().isBefore(Instant.now()) ||
            otp.getAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new IllegalArgumentException("Invalid or expired code.");
        }

        otp.incrementAttempts();

        if (!passwordEncoder.matches(request.code(), otp.getCodeHash())) {
            otps.save(otp);
            return false;
        }

        otp.markUsed();
        user.setEmailVerified(true);
        otps.save(otp);
        users.save(user);
        return true;
    }

    @Transactional
    public void resendOtp(AuthDtos.ResendOtpRequest request) {
        String email = normalizeEmail(request.email());

        users.findByEmail(email)
            .filter(user -> !user.isEmailVerified())
            .ifPresent(user -> createAndSendOtp(email));

        // Do not reveal whether the email address is registered.
    }

    private void createAndSendOtp(String email) {
        otps.deleteByEmailAndUsedFalse(email);

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        EmailOtp otp = new EmailOtp(
            email,
            passwordEncoder.encode(code),
            Instant.now().plus(10, ChronoUnit.MINUTES)
        );

        otps.save(otp);
        sendOtpEmail(email, code);
    }

    private void sendOtpEmail(String email, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromAddress, "Prompt2Website");
            helper.setTo(email);
            helper.setSubject("Verify your Prompt2Website email");

            String html = """
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#10233f">
                  <div style="padding:24px;text-align:center;background:#f4f6ff;border-radius:12px">
                    %s
                  </div>
                  <h2>Verify your email</h2>
                  <p>Enter this verification code in Prompt2Website:</p>
                  <p style="font-size:30px;font-weight:bold;letter-spacing:8px">%s</p>
                  <p>This code expires in 10 minutes and can only be used once.</p>
                  <p>If you did not request this, you can ignore this email.</p>
                </div>
                """.formatted(logoMarkup(), code);

            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException | UnsupportedEncodingException | MailException exception) {
            throw new IllegalStateException("Could not send verification email.", exception);
        }
    }

    private String logoMarkup() {
        if (logoUrl == null || logoUrl.isBlank()) {
            return "";
        }

        try {
            URI logoUri = URI.create(logoUrl.trim());
            if (!"https".equalsIgnoreCase(logoUri.getScheme()) || logoUri.getHost() == null) {
                return "";
            }

            return "<img src=\"" + HtmlUtils.htmlEscape(logoUri.toASCIIString())
                + "\" alt=\"Prompt2Website\" style=\"max-width:190px;height:auto\">";
        } catch (IllegalArgumentException exception) {
            return "";
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}