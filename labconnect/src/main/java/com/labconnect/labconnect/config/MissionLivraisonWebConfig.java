
package com.labconnect.labconnect.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class MissionLivraisonWebConfig
        implements WebMvcConfigurer {

    private final MissionLivraisonAccessInterceptor missionInterceptor;

    public MissionLivraisonWebConfig(
            MissionLivraisonAccessInterceptor missionInterceptor) {
        this.missionInterceptor = missionInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {

        registry.addInterceptor(missionInterceptor)
                .addPathPatterns("/api/missions-livraison/**");
    }
}
