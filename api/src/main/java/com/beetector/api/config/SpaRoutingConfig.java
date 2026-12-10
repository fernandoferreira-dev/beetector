package com.beetector.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class SpaRoutingConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // Forward root and single-level routes (excluding /api and files with extensions)
        registry.addViewController("/{path:^(?!api$)[^\\.]*}")
            .setViewName("forward:/index.html");

        // Forward nested routes (e.g., /user/settings) while excluding /api/**
        registry.addViewController("/{path:^(?!api$)[^\\.]*}/**/{subpath:[^\\.]*}")
            .setViewName("forward:/index.html");
    }
}
