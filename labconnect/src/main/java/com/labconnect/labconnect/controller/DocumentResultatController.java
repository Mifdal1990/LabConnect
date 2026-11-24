
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.DocumentResultat;
import com.labconnect.labconnect.service.DocumentResultatService;

import jakarta.servlet.http.HttpSession;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents-resultats")
@CrossOrigin(origins = "*")
public class DocumentResultatController {

    private final DocumentResultatService documentService;

    public DocumentResultatController(
            DocumentResultatService documentService
    ) {
        this.documentService = documentService;
    }

    // =========================================================
    // CONVERTIR UN DOCUMENT EN DTO JSON
    // =========================================================

    private Map<String, Object> convertirEnDto(
            DocumentResultat document
    ) {
        Map<String, Object> dto = new LinkedHashMap<>();

        dto.put("id", document.getId());
        dto.put(
                "demandeId",
                document.getDemande() != null
                        ? document.getDemande().getId()
                        : null
        );
        dto.put("nomFichierOriginal", document.getNomFichierOriginal());
        dto.put("nomFichier", document.getNomFichierOriginal());
        dto.put("typeMime", document.getTypeMime());
        dto.put("tailleFichier", document.getTailleFichier());
        dto.put("dateImportation", document.getDateImportation());
        dto.put("importePar", document.getImportePar());

        return dto;
    }

    // =========================================================
    // IMPORTER UN NOUVEAU PDF
    // =========================================================

    @PostMapping(
            value = "/demande/{demandeId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, Object>> importerPdf(
            @PathVariable String demandeId,
            @RequestParam("fichier") MultipartFile fichier,
            HttpSession session
    ) {

        DocumentResultat document = documentService.importerPdf(
                demandeId,
                fichier,
                session
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirEnDto(document));
    }

    // =========================================================
    // LISTER LES PDF D'UNE DEMANDE
    // =========================================================

    @GetMapping("/demande/{demandeId}")
    public ResponseEntity<List<Map<String, Object>>> obtenirDocuments(
            @PathVariable String demandeId,
            HttpSession session
    ) {

        List<Map<String, Object>> documents =
                documentService.obtenirDocuments(demandeId, session)
                        .stream()
                        .map(this::convertirEnDto)
                        .toList();

        return ResponseEntity.ok(documents);
    }

    // =========================================================
    // OBTENIR UN DOCUMENT
    // =========================================================

    @GetMapping("/{documentId}")
    public ResponseEntity<Map<String, Object>> obtenirDocument(
            @PathVariable String documentId,
            HttpSession session
    ) {

        DocumentResultat document =
                documentService.obtenirDocument(documentId, session);

        return ResponseEntity.ok(convertirEnDto(document));
    }

    // =========================================================
    // CONSULTER UN PDF
    // =========================================================

    @GetMapping("/{documentId}/pdf")
    public ResponseEntity<Resource> consulterPdf(
            @PathVariable String documentId,
            HttpSession session
    ) {

        DocumentResultat document =
                documentService.obtenirDocumentPourLecture(
                        documentId,
                        session
                );

        Resource resource = new FileSystemResource(
                Paths.get(document.getCheminFichier())
        );

        ContentDisposition disposition = ContentDisposition
                .inline()
                .filename(
                        document.getNomFichierOriginal(),
                        StandardCharsets.UTF_8
                )
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(document.getTailleFichier())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                )
                .body(resource);
    }

    // =========================================================
    // TÉLÉCHARGER UN PDF
    // =========================================================

    @GetMapping("/{documentId}/telecharger")
    public ResponseEntity<Resource> telechargerPdf(
            @PathVariable String documentId,
            HttpSession session
    ) {

        DocumentResultat document =
                documentService.obtenirDocumentPourLecture(
                        documentId,
                        session
                );

        Resource resource = new FileSystemResource(
                Paths.get(document.getCheminFichier())
        );

        ContentDisposition disposition = ContentDisposition
                .attachment()
                .filename(
                        document.getNomFichierOriginal(),
                        StandardCharsets.UTF_8
                )
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(document.getTailleFichier())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                )
                .body(resource);
    }

    // =========================================================
    // SUPPRIMER UN PDF
    // =========================================================

    @DeleteMapping("/{documentId}")
    public ResponseEntity<Void> supprimerPdf(
            @PathVariable String documentId,
            HttpSession session
    ) {

        documentService.supprimerPdf(documentId, session);

        return ResponseEntity.noContent().build();
    }
}
