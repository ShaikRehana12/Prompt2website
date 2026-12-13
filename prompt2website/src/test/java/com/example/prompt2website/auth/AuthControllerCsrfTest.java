package com.example.prompt2website.auth;

import com.example.prompt2website.config.SecurityConfig;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.http.HttpHeaders;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Optional;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
@EnableWebSecurity
class AuthControllerCsrfTest {
    private static final String CSRF_COOKIE_NAME = "XSRF-TOKEN";
    private static final String CSRF_HEADER_NAME = "X-XSRF-TOKEN";
    private static final String ALLOWED_ORIGIN = "http://localhost:4200";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserRepository users;

    @MockitoBean
    private AuthenticationManager authenticationManager;

    @Test
    void registrationSucceedsWithCookieAndHeaderFromCsrfEndpoint() throws Exception {
        MockHttpSession session = new MockHttpSession();
        MvcResult csrfResult = mockMvc.perform(
                get("/api/auth/csrf").session(session)
            )
            .andExpect(status().isOk())
            .andReturn();

        Cookie csrfCookie =
            csrfResult.getResponse().getCookie(CSRF_COOKIE_NAME);
        assertNotNull(csrfCookie);
        assertEquals(
            csrfCookie.getValue(),
            csrfResult.getResponse().getContentAsString()
        );

        mockMvc.perform(post("/api/auth/register")
                .session(session)
                .cookie(csrfCookie)
                .header(CSRF_HEADER_NAME, csrfCookie.getValue())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Taylor","email":"taylor@example.com","password":"password123"}
                    """))
            .andExpect(status().isAccepted());

        verify(authService).register(any(AuthDtos.RegisterRequest.class));
    }

    @Test
    void generationPreflightAllowsIdempotencyAndCsrfHeaders() throws Exception {
        mockMvc.perform(options("/api/projects/generate")
                .header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(
                    HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS,
                    "content-type, " + CSRF_HEADER_NAME + ", idempotency-key"
                ))
            .andExpect(status().isOk())
            .andExpect(header().string(
                HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                org.hamcrest.Matchers.containsStringIgnoringCase("idempotency-key")
            ));
    }

    @Test
    void registrationIsForbiddenWithoutCsrfToken() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .session(new MockHttpSession())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Taylor","email":"taylor@example.com","password":"password123"}
                    """))
            .andExpect(status().isForbidden());

        verifyNoInteractions(authService);
    }

    @Test
    void verificationSucceedsWithCsrfTokenAndReturnsMessage() throws Exception {
        MockHttpSession session = new MockHttpSession();
        Cookie csrfCookie = loadCsrfCookie(session);
        when(authService.verifyEmail(any())).thenReturn(true);

        mockMvc.perform(post("/api/auth/verify-email")
                .session(session)
                .cookie(csrfCookie)
                .header(CSRF_HEADER_NAME, csrfCookie.getValue())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"taylor@example.com","code":"123456"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.message").value("Email verified. You can now sign in."));

        verify(authService).verifyEmail(
            new AuthDtos.VerifyEmailRequest("taylor@example.com", "123456")
        );
    }

    @Test
    void verificationIsForbiddenWithoutCsrfToken() throws Exception {
        mockMvc.perform(post("/api/auth/verify-email")
                .session(new MockHttpSession())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"taylor@example.com","code":"123456"}
                    """))
            .andExpect(status().isForbidden());

        verifyNoInteractions(authService);
    }

    @Test
    void invalidVerificationCodeReturnsVisibleBadRequest() throws Exception {
        MockHttpSession session = new MockHttpSession();
        Cookie csrfCookie = loadCsrfCookie(session);
        when(authService.verifyEmail(any())).thenReturn(false);

        mockMvc.perform(post("/api/auth/verify-email")
                .session(session)
                .cookie(csrfCookie)
                .header(CSRF_HEADER_NAME, csrfCookie.getValue())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"taylor@example.com","code":"123456"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Invalid or expired code."));
    }

    @Test
    void validStoredOtpMarksTheUserVerifiedAndPersistsBothEntities() {
        String email = "taylor@example.com";
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        AppUser user = new AppUser("Taylor", email, "password-hash");
        EmailOtp otp = new EmailOtp(
            email,
            encoder.encode("123456"),
            Instant.now().plus(10, ChronoUnit.MINUTES)
        );
        EmailOtpRepository otpRepository = mock(EmailOtpRepository.class);
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
        when(otpRepository.findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(email))
            .thenReturn(Optional.of(otp));
        AuthService service = new AuthService(
            users,
            otpRepository,
            encoder,
            mock(JavaMailSender.class)
        );

        assertTrue(service.verifyEmail(new AuthDtos.VerifyEmailRequest(
            email.toUpperCase(Locale.ROOT),
            "123456"
        )));

        assertTrue(user.isEmailVerified());
        assertTrue(otp.isUsed());
        verify(users).save(user);
        verify(otpRepository).save(otp);
    }

    @Test
    void invalidStoredOtpIsRejectedWithoutVerifyingTheUser() {
        String email = "taylor@example.com";
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        AppUser user = new AppUser("Taylor", email, "password-hash");
        EmailOtp otp = new EmailOtp(
            email,
            encoder.encode("123456"),
            Instant.now().plus(10, ChronoUnit.MINUTES)
        );
        EmailOtpRepository otpRepository = mock(EmailOtpRepository.class);
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
        when(otpRepository.findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(email))
            .thenReturn(Optional.of(otp));
        AuthService service = new AuthService(
            users,
            otpRepository,
            encoder,
            mock(JavaMailSender.class)
        );

        assertFalse(service.verifyEmail(
            new AuthDtos.VerifyEmailRequest(email, "654321")
        ));

        assertFalse(user.isEmailVerified());
        assertFalse(otp.isUsed());
        assertEquals(1, otp.getAttempts());
        verify(otpRepository).save(otp);
        verify(users, never()).save(user);
    }

    @Test
    void expiredStoredOtpIsRejectedWithoutPersistingVerification() {
        String email = "taylor@example.com";
        AppUser user = new AppUser("Taylor", email, "password-hash");
        EmailOtp otp = new EmailOtp(
            email,
            "unused-hash",
            Instant.now().minus(1, ChronoUnit.SECONDS)
        );
        EmailOtpRepository otpRepository = mock(EmailOtpRepository.class);
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
        when(otpRepository.findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(email))
            .thenReturn(Optional.of(otp));
        AuthService service = new AuthService(
            users,
            otpRepository,
            new BCryptPasswordEncoder(),
            mock(JavaMailSender.class)
        );

        assertThrows(IllegalArgumentException.class, () -> service.verifyEmail(
            new AuthDtos.VerifyEmailRequest(email, "123456")
        ));

        assertFalse(user.isEmailVerified());
        assertFalse(otp.isUsed());
        verify(otpRepository, never()).save(otp);
        verify(users, never()).save(user);
    }

    @Test
    void loginRejectsAnUnverifiedAccount() throws Exception {
        MockHttpSession session = new MockHttpSession();
        Cookie csrfCookie = loadCsrfCookie(session);
        when(authenticationManager.authenticate(any(Authentication.class)))
            .thenThrow(new DisabledException("Account is not verified."));

        mockMvc.perform(post("/api/auth/login")
                .session(session)
                .cookie(csrfCookie)
                .header(CSRF_HEADER_NAME, csrfCookie.getValue())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"taylor@example.com","password":"password123"}
                    """))
            .andExpect(status().isUnauthorized());

        verify(authenticationManager).authenticate(any(Authentication.class));
    }

    @Test
    void currentUserEndpointRejectsAnonymousRequests() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isForbidden());
    }

    private Cookie loadCsrfCookie(MockHttpSession session) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf").session(session))
            .andExpect(status().isOk())
            .andReturn();

        Cookie cookie = result.getResponse().getCookie(CSRF_COOKIE_NAME);
        assertNotNull(cookie);
        assertEquals(cookie.getValue(), result.getResponse().getContentAsString());
        return cookie;
    }
}
