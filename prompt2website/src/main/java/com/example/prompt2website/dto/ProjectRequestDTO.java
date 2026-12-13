package com.example.prompt2website.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ProjectRequestDTO {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Prompt is required")
    private String prompt;

    @NotBlank(message = "Frontend technology is required")
    private String frontend;

    @NotBlank(message = "Backend technology is required")
    private String backend;

    @NotBlank(message = "Database is required")
    private String database;

    private ColorPaletteDTO colorPalette;

    @Data
    public static class ColorPaletteDTO {
        private String name;
        private String primary;
        private String secondary;
        private String accent;
    }
}