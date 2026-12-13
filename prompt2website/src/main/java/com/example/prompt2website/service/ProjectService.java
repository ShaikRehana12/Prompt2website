package com.example.prompt2website.service;

import com.example.prompt2website.auth.AppUser;
import com.example.prompt2website.dto.ProjectRequestDTO;
import com.example.prompt2website.dto.ProjectResponseDTO;
import com.example.prompt2website.model.Project;
import com.example.prompt2website.repository.GeneratedFileRepository;
import com.example.prompt2website.repository.ProjectRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final GeneratedFileRepository generatedFileRepository;
    private final AiGenerationService aiGenerationService;

    public ProjectService(
        ProjectRepository projectRepository,
        GeneratedFileRepository generatedFileRepository,
        AiGenerationService aiGenerationService
    ) {
        this.projectRepository = projectRepository;
        this.generatedFileRepository = generatedFileRepository;
        this.aiGenerationService = aiGenerationService;
    }

    public ProjectResponseDTO createProject(ProjectRequestDTO request, AppUser owner, String idempotencyKey) {
        Project existing = projectRepository.findByOwner_IdAndIdempotencyKey(owner.getId(), idempotencyKey)
            .orElse(null);
        if (existing != null) {
            return existingOrConflict(existing);
        }

        Project project = new Project();
        project.setTitle(request.getTitle());
        project.setPrompt(request.getPrompt());
        project.setFrontend(request.getFrontend());
        project.setBackend(request.getBackend());
        project.setDatabaseType(request.getDatabase());
        project.setStatus("GENERATING");
        project.setOwner(owner);
        project.setIdempotencyKey(idempotencyKey);

        try {
            project = projectRepository.saveAndFlush(project);
        } catch (DataIntegrityViolationException duplicateSubmission) {
            Project concurrent = projectRepository
                .findByOwner_IdAndIdempotencyKey(owner.getId(), idempotencyKey)
                .orElseThrow(() -> duplicateSubmission);
            return existingOrConflict(concurrent);
        }

        try {
            project.setGeneratedPlan(aiGenerationService.generateProjectPlan(request));
            project.setStatus("GENERATED");
            return mapToResponse(projectRepository.save(project));
        } catch (RuntimeException generationFailure) {
            projectRepository.delete(project);
            throw generationFailure;
        }
    }

    public List<ProjectResponseDTO> getAllProjects(AppUser owner) {
        return projectRepository.findAllByOwner_IdAndStatusOrderByCreatedAtDesc(owner.getId(), "GENERATED")
            .stream()
            .map(this::mapToResponse)
            .toList();
    }

    public ProjectResponseDTO getProjectById(Long id, AppUser owner) {
        Project project = projectRepository.findByIdAndOwner_Id(id, owner.getId())
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));

        return mapToResponse(project);
    }

    public ProjectResponseDTO duplicateProject(Long id, AppUser owner) {
        Project original = projectRepository.findByIdAndOwner_Id(id, owner.getId())
            .orElseThrow(() -> new RuntimeException("Project not found."));
        Project copy = new Project();
        copy.setTitle(original.getTitle() + " (Copy)");
        copy.setPrompt(original.getPrompt());
        copy.setFrontend(original.getFrontend());
        copy.setBackend(original.getBackend());
        copy.setDatabaseType(original.getDatabaseType());
        copy.setGeneratedPlan(original.getGeneratedPlan());
        copy.setStatus("GENERATED");
        copy.setOwner(owner);
        return mapToResponse(projectRepository.save(copy));
    }

    @Transactional
    public void deleteProject(Long id, AppUser owner) {
        Project project = projectRepository.findByIdAndOwner_Id(id, owner.getId())
            .orElseThrow(() -> new RuntimeException("Project not found."));
        generatedFileRepository.deleteByProject_Id(id);
        projectRepository.delete(project);
    }

    private ProjectResponseDTO existingOrConflict(Project project) {
        if (!"GENERATED".equals(project.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A generation request with this idempotency key is already in progress."
            );
        }
        return mapToResponse(project);
    }

    private ProjectResponseDTO mapToResponse(Project project) {
        ProjectResponseDTO dto = new ProjectResponseDTO();
        dto.setId(project.getId());
        dto.setTitle(project.getTitle());
        dto.setPrompt(project.getPrompt());
        dto.setFrontend(project.getFrontend());
        dto.setBackend(project.getBackend());
        dto.setDatabase(project.getDatabaseType());
        dto.setStatus(project.getStatus());
        dto.setGeneratedPlan(project.getGeneratedPlan());
        dto.setCreatedAt(project.getCreatedAt());
        return dto;
    }
}