package com.example.prompt2website.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {
    Optional<EmailOtp> findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(String email);
    void deleteByEmailAndUsedFalse(String email);
}