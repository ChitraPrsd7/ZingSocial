package com._th.sem.Zingmate.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class FileConfig {

    private static final Logger log = LoggerFactory.getLogger(FileConfig.class);

    @Value("${app.filepath.windows:D:/galleryZ/}")
    private String windowsFilePath;

    @Value("${app.filepath.linux:/home/ubuntu/galleryZ/}")
    private String linuxFilePath;

    @Value("${app.filepath.mac:/Users/chitra/galleryZ/}")
    private String macFilePath;

    @Bean
    public String getFilePath() {
        String os = System.getProperty("os.name").toLowerCase();
        String path;
        if (os.contains("win")) {
            path = windowsFilePath;
        } else if (os.contains("nix") || os.contains("nux") || os.contains("aix")) {
            path = linuxFilePath;
        } else if (os.contains("mac")) {
            path = macFilePath;
        } else {
            path = macFilePath; // Fallback to mac path
        }
        log.info("Selected file path for OS '{}': {}", os, path);
        if (path == null) {
            throw new IllegalStateException("No valid file path configured for OS: " + os);
        }

        // Validate the path
        try {
            Path uploadDir = Paths.get(path);
            if (!Files.exists(uploadDir)) {
                log.info("Directory {} does not exist, attempting to create", uploadDir);
                Files.createDirectories(uploadDir);
                log.info("Directory {} created successfully", uploadDir);
            }
            if (!Files.isWritable(uploadDir)) {
                log.error("Directory {} is not writable", uploadDir);
                throw new IllegalStateException("Directory is not writable: " + uploadDir);
            }
        } catch (Exception e) {
            log.error("Failed to validate file path: {}", path, e);
            throw new IllegalStateException("Invalid file path configuration: " + path, e);
        }
        return path;
    }
}