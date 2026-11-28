package com.campus.safety;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Spring Boot application entry point for the Campus Emergency & Safety Management System.
 */
@SpringBootApplication
@EnableAsync
public class CampusSafetyApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusSafetyApplication.class, args);
    }
}
