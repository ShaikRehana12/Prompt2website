package com.example.prompt2website.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.*;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    public AuthController(
        AuthService authService,
        AuthenticationManager authenticationManager,
        SecurityContextRepository securityContextRepository
    ) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    @GetMapping("/csrf")
    public String csrf(CsrfToken token) {
        return token.getToken();
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AuthDtos.MessageResponse register(
        @Valid @RequestBody AuthDtos.RegisterRequest request
    ) {
        authService.register(request);
        return new AuthDtos.MessageResponse("Registration received. Check your email for a verification code.");
    }

    @PostMapping("/verify-email")
    public AuthDtos.MessageResponse verifyEmail(
        @Valid @RequestBody AuthDtos.VerifyEmailRequest request
    ) {
        boolean verified = authService.verifyEmail(request);

        if (!verified) {
            throw new IllegalArgumentException("Invalid or expired code.");
        }

        return new AuthDtos.MessageResponse("Email verified. You can now sign in.");
    }

    @PostMapping("/resend-otp")
    public AuthDtos.MessageResponse resendOtp(
        @Valid @RequestBody AuthDtos.ResendOtpRequest request
    ) {
        authService.resendOtp(request);
        return new AuthDtos.MessageResponse("If verification is available, a new code will be sent.");
    }

    @PostMapping("/login")
    public AuthDtos.UserResponse login(
        @Valid @RequestBody AuthDtos.LoginRequest request,
        HttpServletRequest servletRequest,
        HttpServletResponse servletResponse
    ) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                request.email().trim().toLowerCase(Locale.ROOT),
                request.password()
            )
        );

        SecurityContext context =
            SecurityContextHolder.getContextHolderStrategy().createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.getContextHolderStrategy().setContext(context);
        securityContextRepository.saveContext(context, servletRequest, servletResponse);

        AppUser user = (AppUser) authentication.getPrincipal();
        return AuthDtos.UserResponse.from(user);
    }

    @GetMapping("/me")
    public AuthDtos.UserResponse currentUser(Authentication authentication) {
        AppUser user = (AppUser) authentication.getPrincipal();
        return AuthDtos.UserResponse.from(user);
    }
}