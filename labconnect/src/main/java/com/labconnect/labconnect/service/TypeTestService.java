package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.TypeTest;
import com.labconnect.labconnect.repository.TypeTestRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TypeTestService {

    private final TypeTestRepository typeTestRepository;

    public TypeTestService(TypeTestRepository typeTestRepository) {
        this.typeTestRepository = typeTestRepository;
    }

    /**
     * Récupérer tous les types de tests
     */
    public List<TypeTest> getTousLesTypesTests() {

        return typeTestRepository.findAll();
    }

    /**
     * Récupérer un type de test par son identifiant
     */
    public TypeTest getTypeTestParId(String id) {

        return typeTestRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Type de test introuvable : " + id
                        )
                );
    }

    /**
     * Récupérer un type de test par son code
     */
    public TypeTest getTypeTestParCode(String code) {

        return typeTestRepository.findByCode(code)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Type de test introuvable avec le code : "
                                        + code
                        )
                );
    }

    /**
     * Créer un type de test
     */
    public TypeTest creerTypeTest(TypeTest typeTest) {

        if (typeTest.getId() == null ||
                typeTest.getId().isBlank()) {

            throw new RuntimeException(
                    "L'identifiant du type de test est obligatoire."
            );
        }

        if (typeTest.getCode() == null ||
                typeTest.getCode().isBlank()) {

            throw new RuntimeException(
                    "Le code du type de test est obligatoire."
            );
        }

        if (typeTest.getIntitule() == null ||
                typeTest.getIntitule().isBlank()) {

            throw new RuntimeException(
                    "L'intitulé du type de test est obligatoire."
            );
        }

        if (typeTestRepository.existsById(typeTest.getId())) {

            throw new RuntimeException(
                    "Le type de test existe déjà avec l'identifiant : "
                            + typeTest.getId()
            );
        }

        if (typeTestRepository.existsByCode(typeTest.getCode())) {

            throw new RuntimeException(
                    "Le code du type de test existe déjà : "
                            + typeTest.getCode()
            );
        }

        return typeTestRepository.save(typeTest);
    }

    /**
     * Modifier un type de test
     */
    public TypeTest modifierTypeTest(
            String id,
            TypeTest typeTest
    ) {

        TypeTest typeTestExistant =
                getTypeTestParId(id);

        if (typeTest.getCode() == null ||
                typeTest.getCode().isBlank()) {

            throw new RuntimeException(
                    "Le code du type de test est obligatoire."
            );
        }

        if (typeTest.getIntitule() == null ||
                typeTest.getIntitule().isBlank()) {

            throw new RuntimeException(
                    "L'intitulé du type de test est obligatoire."
            );
        }

        /*
         * Vérifier que le nouveau code
         * n'appartient pas à un autre type de test.
         */
        typeTestRepository.findByCode(typeTest.getCode())
                .ifPresent(testAvecMemeCode -> {

                    if (!testAvecMemeCode.getId().equals(id)) {

                        throw new RuntimeException(
                                "Le code du type de test existe déjà : "
                                        + typeTest.getCode()
                        );
                    }
                });

        typeTestExistant.setCode(
                typeTest.getCode()
        );

        typeTestExistant.setIntitule(
                typeTest.getIntitule()
        );

        typeTestExistant.setDescription(
                typeTest.getDescription()
        );

        typeTestExistant.setDelaiExecutionHeures(
                typeTest.getDelaiExecutionHeures()
        );

        typeTestExistant.setInstructionsPrelevement(
                typeTest.getInstructionsPrelevement()
        );

        return typeTestRepository.save(
                typeTestExistant
        );
    }

    /**
     * Supprimer un type de test
     */
    public void supprimerTypeTest(String id) {

        TypeTest typeTest =
                getTypeTestParId(id);

        /*
         * On vérifie si le test est encore utilisé
         * dans des demandes d'analyse.
         */
        if (typeTest.getDemandes() != null &&
                !typeTest.getDemandes().isEmpty()) {

            throw new RuntimeException(
                    "Impossible de supprimer le type de test "
                            + id
                            + " car il est utilisé dans "
                            + typeTest.getDemandes().size()
                            + " demande(s) d'analyse."
            );
        }

        typeTestRepository.delete(typeTest);
    }
}