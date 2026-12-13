package com.example.prompt2website.controller;

import com.example.prompt2website.auth.AppUser;
import com.example.prompt2website.dto.ProjectRequestDTO;
import com.example.prompt2website.dto.ProjectResponseDTO;
import com.example.prompt2website.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping("/generate")
    public ResponseEntity<ProjectResponseDTO> createProject(
        @Valid @RequestBody ProjectRequestDTO request,
        @RequestHeader("Idempotency-Key") java.util.UUID idempotencyKey,
        Authentication authentication
    ) {
        ProjectResponseDTO response = projectService.createProject(
            request,
            (AppUser) authentication.getPrincipal(),
            idempotencyKey.toString()
        );
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<ProjectResponseDTO>> getAllProjects(Authentication authentication) {
        return ResponseEntity.ok(projectService.getAllProjects((AppUser) authentication.getPrincipal()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectResponseDTO> getProjectById(
        @PathVariable Long id,
        Authentication authentication
    ) {
        return ResponseEntity.ok(projectService.getProjectById(id, (AppUser) authentication.getPrincipal()));
    }

    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ProjectResponseDTO> duplicateProject(
        @PathVariable Long id,
        Authentication authentication
    ) {
        return ResponseEntity.ok(
            projectService.duplicateProject(id, (AppUser) authentication.getPrincipal())
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id, Authentication authentication) {
        projectService.deleteProject(id, (AppUser) authentication.getPrincipal());
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}