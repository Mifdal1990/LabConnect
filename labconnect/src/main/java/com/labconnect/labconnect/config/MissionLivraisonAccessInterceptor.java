
package com.labconnect.labconnect.config;

import com.labconnect.labconnect.entity.MissionLivraison;
import com.labconnect.labconnect.repository.MissionLivraisonRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Optional;

@Component
public class MissionLivraisonAccessInterceptor
        implements HandlerInterceptor {

    private static final String PREFIX =
            "/api/missions-livraison";

    private final MissionLivraisonRepository missionRepository;

    public MissionLivraisonAccessInterceptor(
            MissionLivraisonRepository missionRepository) {
        this.missionRepository = missionRepository;
    }

    @Override
    public boolean preHandle(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler) throws IOException {

        // Autoriser les requêtes préliminaires CORS.
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String uri = request.getRequestURI();
        String contextPath = request.getContextPath();

        String path = uri.substring(contextPath.length());

        // Ne pas intercepter les autres endpoints.
        if (!path.equals(PREFIX)
                && !path.startsWith(PREFIX + "/")) {
            return true;
        }

        // Vérifier la session existante sans en créer une nouvelle.
        HttpSession session = request.getSession(false);

        if (session == null
                || session.getAttribute("AUTH_USER_ID") == null
                || session.getAttribute("AUTH_ROLE") == null) {

            response.sendError(
                    HttpStatus.UNAUTHORIZED.value(),
                    "Session absente ou expirée. Veuillez vous reconnecter."
            );

            return false;
        }

        String role = String.valueOf(
                session.getAttribute("AUTH_ROLE")
        ).trim();

        String agentId = String.valueOf(
                session.getAttribute("AUTH_USER_ID")
        ).trim();

        boolean estAgent =
                "AGENT_LIVRAISON".equalsIgnoreCase(role);

        boolean estAdmin =
                "ADMIN".equalsIgnoreCase(role);

        // Les autres rôles sont contrôlés par le contrôleur.
        if (!estAgent) {
            return true;
        }

        String reste = path.substring(PREFIX.length());

        /*
         * ROUTE GENERALE
         *
         * GET  : le contrôleur retourne uniquement les missions
         *        de l'agent connecté.
         *
         * POST : autorisé à atteindre le contrôleur.
         *        Le contrôleur vérifie le rôle et impose
         *        l'identifiant de l'agent connecté.
         *
         * IMPORTANT :
         * Ne plus bloquer ici la création d'une mission.
         */
        if (reste.isEmpty() || "/".equals(reste)) {
            return true;
        }

        String[] segments = reste.substring(1).split("/");

        if (segments.length == 0 || segments[0].isBlank()) {
            return refuser(response, "Route invalide.");
        }

        // Consultation des missions par agent.
        if ("agent".equals(segments[0])) {

            if (segments.length != 2
                    || !agentId.equals(segments[1])) {

                return refuser(
                        response,
                        "Vous ne pouvez consulter que vos propres missions."
                );
            }

            return true;
        }

        // Consultation par statut.
        if ("statut".equals(segments[0])) {

            if (segments.length != 2) {
                return refuser(response, "Requête invalide.");
            }

            return true;
        }

        Optional<MissionLivraison> mission;

        // Consultation par référence.
        if ("reference".equals(segments[0])) {

            if (segments.length != 2) {
                return refuser(response, "Référence invalide.");
            }

            mission = missionRepository.findByReference(
                    segments[1]
            );

        } else {

            // Les autres routes commencent par l'identifiant mission.
            mission = missionRepository.findById(segments[0]);
        }

        // Laisser le contrôleur/service gérer les missions inexistantes.
        if (mission.isEmpty()) {
            return true;
        }

        MissionLivraison missionTrouvee = mission.get();

        String proprietaireId =
                missionTrouvee.getAgentLivraison() == null
                        ? null
                        : missionTrouvee.getAgentLivraison().getId();

        // Un agent ne peut accéder qu'à ses propres missions.
        if (proprietaireId == null
                || !agentId.equals(proprietaireId)) {

            return refuser(
                    response,
                    "Accès refusé : cette mission ne vous est pas affectée."
            );
        }

        return true;
    }

    private boolean refuser(
            HttpServletResponse response,
            String message) throws IOException {

        response.sendError(
                HttpStatus.FORBIDDEN.value(),
                message
        );

        return false;
    }
}
