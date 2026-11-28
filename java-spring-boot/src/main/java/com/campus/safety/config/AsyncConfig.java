package com.campus.safety.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Concept 7 (THREADING) & Concept 8 (CONFIG PACKAGE):
 * Configures a fixed thread pool ExecutorService for asynchronous emergency notifications.
 */
@Configuration
public class AsyncConfig {

    @Bean(name = "safetyNotificationExecutor")
    public ExecutorService safetyNotificationExecutor() {
        return Executors.newFixedThreadPool(4);
    }
}
