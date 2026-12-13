package com.example.prompt2website.repository;

import com.example.prompt2website.model.GeneratedFile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GeneratedFileRepository extends JpaRepository<GeneratedFile, Long> {
    void deleteByProject_Id(Long projectId);
}