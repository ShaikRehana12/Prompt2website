package com.example.prompt2website.repository;

import com.example.prompt2website.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findAllByOwner_IdAndStatusOrderByCreatedAtDesc(Long ownerId, String status);
    Optional<Project> findByIdAndOwner_Id(Long id, Long ownerId);
    Optional<Project> findByOwner_IdAndIdempotencyKey(Long ownerId, String idempotencyKey);
}