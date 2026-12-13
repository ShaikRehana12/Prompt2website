package com.example.prompt2website.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponseDTO {

    private Long id;
    private String title;
    private String prompt;
    private String frontend;
    private String backend;
    private String database;
    private String status;
    private String generatedPlan;
    private LocalDateTime createdAt;
}