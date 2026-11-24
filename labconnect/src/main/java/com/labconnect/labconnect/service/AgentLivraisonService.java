
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.AgentLivraison;
import com.labconnect.labconnect.repository.AgentLivraisonRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Transactional
public class AgentLivraisonService {

    private final AgentLivraisonRepository repository;

    private static final String PREFIXE_ID = "AGL-";
    private static final Pattern FORMAT_ID =
            Pattern.compile("^AGL-(\\d+)$");

    public AgentLivraisonService(
            AgentLivraisonRepository repository) {
        this.repository = repository;
    }

    // Récupérer tous les agents
    @Transactional(readOnly = true)
    public List<AgentLivraison> getTousLesAgents() {
        return repository.findAll();
    }

    // Récupérer un agent par son identifiant
    @Transactional(readOnly = true)
    public AgentLivraison getAgentParId(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de l'agent est obligatoire."
            );
        }

        return repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Agent de livraison introuvable : " + id
                        )
                );
    }

    // Générer automatiquement un identifiant AGL-001, AGL-002...
    private String genererIdentifiantAutomatique() {
        int maximum = 0;

        for (AgentLivraison agent : repository.findAll()) {
            String id = agent.getId();

            if (id == null) {
                continue;
            }

            Matcher matcher = FORMAT_ID.matcher(id);

            if (matcher.matches()) {
                int numero = Integer.parseInt(matcher.group(1));
                maximum = Math.max(maximum, numero);
            }
        }

        int prochainNumero = maximum + 1;
        String nouvelId;

        do {
            nouvelId = PREFIXE_ID
                    + String.format("%03d", prochainNumero);
            prochainNumero++;
        } while (repository.existsById(nouvelId));

        return nouvelId;
    }

    // Créer un agent avec un identifiant automatique
    public AgentLivraison creerAgent(AgentLivraison agent) {

        if (agent == null) {
            throw new IllegalArgumentException(
                    "Les données de l'agent sont obligatoires."
            );
        }

        if (agent.getNom() == null || agent.getNom().isBlank()) {
            throw new IllegalArgumentException(
                    "Le nom est obligatoire."
            );
        }

        if (agent.getPrenom() == null || agent.getPrenom().isBlank()) {
            throw new IllegalArgumentException(
                    "Le prénom est obligatoire."
            );
        }

        if (agent.getMotDePasseHash() == null
                || agent.getMotDePasseHash().isBlank()) {
            throw new IllegalArgumentException(
                    "Le mot de passe est obligatoire."
            );
        }

        // L'identifiant est généré côté serveur.
        // On ne dépend plus de l'identifiant saisi dans Angular.
        agent.setId(genererIdentifiantAutomatique());

        agent.setRole("AGENT_LIVRAISON");

        if (agent.getIdVehicule() != null
                && agent.getIdVehicule().isBlank()) {
            agent.setIdVehicule(null);
        }

        if (agent.getZoneAffectee() != null
                && agent.getZoneAffectee().isBlank()) {
            agent.setZoneAffectee(null);
        }

        return repository.save(agent);
    }

    // Modifier un agent sans changer son identifiant
    public AgentLivraison modifierAgent(
            String id,
            AgentLivraison donnees) {

        if (donnees == null) {
            throw new IllegalArgumentException(
                    "Les données de modification sont obligatoires."
            );
        }

        AgentLivraison existant = getAgentParId(id);

        if (donnees.getNom() != null
                && !donnees.getNom().isBlank()) {
            existant.setNom(donnees.getNom());
        }

        if (donnees.getPrenom() != null
                && !donnees.getPrenom().isBlank()) {
            existant.setPrenom(donnees.getPrenom());
        }

        existant.setEmail(donnees.getEmail());
        existant.setTelephone(donnees.getTelephone());

        if (donnees.getMotDePasseHash() != null
                && !donnees.getMotDePasseHash().isBlank()) {
            existant.setMotDePasseHash(
                    donnees.getMotDePasseHash()
            );
        }

        existant.setIdVehicule(donnees.getIdVehicule());
        existant.setZoneAffectee(donnees.getZoneAffectee());

        // Conserver le rôle de l'agent
        existant.setRole("AGENT_LIVRAISON");

        return repository.save(existant);
    }

    // Activer un agent
    public AgentLivraison activerAgent(String id) {
        AgentLivraison agent = getAgentParId(id);
        agent.setActif(true);
        return repository.save(agent);
    }

    // Désactiver un agent
    public AgentLivraison desactiverAgent(String id) {
        AgentLivraison agent = getAgentParId(id);
        agent.setActif(false);
        return repository.save(agent);
    }

    // Supprimer un agent
    public void supprimerAgent(String id) {
        AgentLivraison agent = getAgentParId(id);
        repository.delete(agent);
    }
}
