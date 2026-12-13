package com.example.prompt2website.model;

import com.example.prompt2website.auth.AppUser;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "projects",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_projects_owner_idempotency",
        columnNames = {"owner_id", "idempotency_key"}
    )
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String prompt;

    @Column(nullable = false)
    private String frontend;

    @Column(nullable = false)
    private String backend;

    @Column(nullable = false, name = "database_type")
    private String databaseType;

    @Column(nullable = false)
    private String status = "GENERATED";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private AppUser owner;

    @Column(name = "idempotency_key", length = 36)
    private String idempotencyKey;

    @Column(columnDefinition = "LONGTEXT")
    private String generatedPlan;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}