package com.beetector.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.HandlerTypePredicate;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Applies common Spring MVC path configuration to API controllers. */
@Configuration
public class WebConfig implements WebMvcConfigurer {
    /**
     * Adds the {@code /api} prefix to handlers marked with {@link ApiController}.
     * @param c Spring MVC path matching configuration
     */
    @Override
    public void configurePathMatch(PathMatchConfigurer c) {
        c.addPathPrefix("/api",
                HandlerTypePredicate.forAssignableType(ApiController.class));
    }
}
