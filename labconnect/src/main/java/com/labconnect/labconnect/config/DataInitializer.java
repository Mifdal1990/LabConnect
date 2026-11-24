
package com.labconnect.labconnect.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.boot.CommandLineRunner;

@Component
@ConditionalOnProperty(
        name = "labconnect.initialisation.active",
        havingValue = "true",
        matchIfMissing = false
)
public class DataInitializer implements CommandLineRunner {

    @Override
    public void run(String... args) {
        // Initialisation automatique désactivée.
        // Les données seront créées manuellement depuis l'application.
    }
}
