
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.DocumentResultat;
import com.labconnect.labconnect.repository.DocumentResultatRepository;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class DocumentResultatService {

    private static final long TAILLE_MAXIMALE =
            15L * 1024L * 1024L;

    private final DocumentResultatRepository documentRepository;
    private final DemandeAnalyseService demandeAnalyseService;

    @Value("${labconnect.upload.resultats-dir:uploads/resultats}")
    private String dossierStockage;

    public DocumentResultatService(
            DocumentResultatRepository documentRepository,
            DemandeAnalyseService demandeAnalyseService
    ) {
        this.documentRepository = documentRepository;
        this.demandeAnalyseService = demandeAnalyseService;
    }

    // =========================================================
    // VÉRIFICATION DU PERSONNEL DE LABORATOIRE
    // =========================================================

    private String verifierPersonnelLaboratoire(HttpSession session) {

        if (session == null
                || session.getAttribute("AUTH_USER_ID") == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée. Veuillez vous reconnecter."
            );
        }

        Object roleObject = session.getAttribute("AUTH_ROLE");

        if (roleObject == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Rôle utilisateur introuvable."
            );
        }

        String role = roleObject.toString()
                .trim()
                .toUpperCase();

        if (role.startsWith("ROLE_")) {
            role = role.substring(5);
        }

        if (!role.equals("PERSONNEL_LABORATOIRE")
                && !role.equals("PERSONNEL_LABO")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Seul le personnel de laboratoire peut gérer les PDF."
            );
        }

        return session.getAttribute("AUTH_USER_ID")
                .toString()
                .trim();
    }

    // =========================================================
    // VÉRIFICATION D'ACCÈS À UNE DEMANDE
    // =========================================================

    private DemandeAnalyse verifierDemande(
            String demandeId,
            HttpSession session
    ) {

        if (demandeId == null || demandeId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de demande invalide."
            );
        }

        DemandeAnalyse demande =
                demandeAnalyseService.getDemandeParId(demandeId, session);

        if (demande == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Demande d'analyse introuvable."
            );
        }

        return demande;
    }

    // =========================================================
    // IMPORTER UN NOUVEAU PDF
    // =========================================================

    public DocumentResultat importerPdf(
            String demandeId,
            MultipartFile fichier,
            HttpSession session
    ) {

        String personnelId = verifierPersonnelLaboratoire(session);

        DemandeAnalyse demande =
                verifierDemande(demandeId, session);

        if (fichier == null || fichier.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Veuillez sélectionner un fichier PDF."
            );
        }

        if (fichier.getSize() > TAILLE_MAXIMALE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Le fichier PDF ne doit pas dépasser 15 Mo."
            );
        }

        String nomOriginal = fichier.getOriginalFilename();

        if (nomOriginal == null || nomOriginal.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Nom du fichier invalide."
            );
        }

        String nomNettoye = Paths.get(nomOriginal)
                .getFileName()
                .toString()
                .trim();

        if (!nomNettoye.toLowerCase().endsWith(".pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seuls les fichiers PDF sont autorisés."
            );
        }

        if (demande.getLaboratoire() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cette demande n'est associée à aucun laboratoire."
            );
        }

        // Vérification de la signature réelle du PDF.
        try {
            byte[] signature = new byte[5];

            try (var inputStream = fichier.getInputStream()) {

                int lus = inputStream.read(signature);

                if (lus != 5
                        || signature[0] != '%'
                        || signature[1] != 'P'
                        || signature[2] != 'D'
                        || signature[3] != 'F'
                        || signature[4] != '-') {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Le fichier sélectionné n'est pas un PDF valide."
                    );
                }
            }

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Impossible de lire le fichier PDF."
            );
        }

        Path dossier = Paths.get(dossierStockage)
                .toAbsolutePath()
                .normalize();

        String nomStockage = UUID.randomUUID() + ".pdf";

        Path cheminFichier = dossier.resolve(nomStockage)
                .normalize();

        if (!cheminFichier.startsWith(dossier)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chemin de fichier invalide."
            );
        }

        boolean fichierEnregistre = false;

        try {

            Files.createDirectories(dossier);

            fichier.transferTo(cheminFichier);

            fichierEnregistre = true;

            // Création d'un nouvel enregistrement documentaire.
            // Plusieurs PDF peuvent être associés à une même demande.
            // Aucun document existant n'est remplacé.

            DocumentResultat document = new DocumentResultat();

            document.setId("DOC-" + UUID.randomUUID());
            document.setDemande(demande);
            document.setNomFichierOriginal(nomNettoye);
            document.setNomFichierStockage(nomStockage);
            document.setCheminFichier(cheminFichier.toString());
            document.setTypeMime("application/pdf");
            document.setTailleFichier(fichier.getSize());
            document.setDateImportation(LocalDateTime.now());
            document.setImportePar(personnelId);

            // Enregistrement du document uniquement.
            // Aucune extraction PDF.
            // Aucun ResultatAnalyse n'est créé automatiquement.

            return documentRepository.saveAndFlush(document);

        } catch (IOException | RuntimeException e) {

            if (fichierEnregistre) {
                try {
                    Files.deleteIfExists(cheminFichier);
                } catch (IOException ignored) {
                    // Ne pas masquer l'erreur principale.
                }
            }

            if (e instanceof ResponseStatusException responseException) {
                throw responseException;
            }

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Erreur lors de l'enregistrement du PDF."
            );
        }
    }

    // =========================================================
    // LISTER TOUS LES PDF D'UNE DEMANDE
    // =========================================================

    @Transactional(readOnly = true)
    public List<DocumentResultat> obtenirDocuments(
            String demandeId,
            HttpSession session
    ) {

        verifierDemande(demandeId, session);

        return documentRepository
                .findAllByDemande_IdOrderByDateImportationDesc(demandeId);
    }

    // =========================================================
    // RÉCUPÉRER UN DOCUMENT PAR SON IDENTIFIANT
    // =========================================================

    @Transactional(readOnly = true)
    public DocumentResultat obtenirDocument(
            String documentId,
            HttpSession session
    ) {

        if (documentId == null || documentId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant du document invalide."
            );
        }

        DocumentResultat document = documentRepository
                .findById(documentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Document PDF introuvable."
                ));

        verifierDemande(document.getDemande().getId(), session);

        return document;
    }

    // =========================================================
    // RÉCUPÉRER UN DOCUMENT ET VÉRIFIER SON FICHIER PHYSIQUE
    // =========================================================

    @Transactional(readOnly = true)
    public DocumentResultat obtenirDocumentPourLecture(
            String documentId,
            HttpSession session
    ) {

        DocumentResultat document =
                obtenirDocument(documentId, session);

        Path chemin = Paths.get(document.getCheminFichier())
                .toAbsolutePath()
                .normalize();

        if (!Files.exists(chemin)
                || !Files.isRegularFile(chemin)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Le fichier PDF est introuvable sur le serveur."
            );
        }

        return document;
    }

    // =========================================================
    // SUPPRIMER UN SEUL PDF
    // =========================================================

    public void supprimerPdf(
            String documentId,
            HttpSession session
    ) {

        verifierPersonnelLaboratoire(session);

        DocumentResultat document =
                obtenirDocument(documentId, session);

        Path chemin = Paths.get(document.getCheminFichier())
                .toAbsolutePath()
                .normalize();

        // Suppression du fichier physique.
        try {

            Files.deleteIfExists(chemin);

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Impossible de supprimer le fichier PDF du serveur."
            );
        }

        // Suppression de l'enregistrement documentaire uniquement.
        // Ne pas supprimer de ResultatAnalyse :
        // les résultats sont saisis et gérés séparément.

        documentRepository.delete(document);
        documentRepository.flush();
    }
}
