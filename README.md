# 🧪 LabConnect

### Application web de gestion d'un laboratoire d'analyses médicales

LabConnect est une application web conçue pour digitaliser et centraliser la gestion des activités d'un laboratoire d'analyses médicales. Elle facilite la coordination entre les patients, les médecins, les infirmiers, le personnel de laboratoire et les agents de livraison.

---

## 🎯 Objectifs du projet

- Centraliser les informations et les activités du laboratoire.
- Simplifier la gestion des demandes d'analyses médicales.
- Améliorer le suivi des prélèvements et des échantillons.
- Faciliter la gestion et la consultation des résultats.
- Assurer une meilleure coordination entre les différents intervenants.
- Optimiser le suivi des missions de livraison grâce à la cartographie.

## 🚀 Fonctionnalités principales

### Gestion des utilisateurs
- Authentification sécurisée.
- Gestion des comptes utilisateurs.
- Gestion des rôles et des autorisations.
- Accès aux fonctionnalités selon le profil utilisateur.

### Gestion médicale
- Gestion des patients.
- Gestion des médecins.
- Gestion des infirmiers.
- Gestion des cabinets médicaux.
- Gestion des laboratoires.

### Gestion des analyses
- Gestion des demandes d'analyses.
- Gestion des types de tests.
- Gestion des prélèvements et des échantillons.
- Suivi des demandes et de leurs statuts.
- Saisie et consultation des résultats d'analyses.
- Importation et consultation des documents PDF associés aux résultats.

### Gestion des livraisons
- Gestion des agents de livraison.
- Gestion des missions de livraison.
- Suivi des prélèvements et des échantillons.
- Visualisation des emplacements sur une carte.
- Calcul et affichage des itinéraires.

### Cartographie
- Localisation des cabinets médicaux.
- Localisation des laboratoires.
- Visualisation géographique avec OpenStreetMap.
- Calcul des itinéraires avec OSRM.

## 🛠️ Technologies utilisées

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- PostgreSQL
- Maven
- API REST

### Frontend
- Angular
- TypeScript
- HTML5
- CSS3
- RxJS

### Cartographie
- Leaflet
- OpenStreetMap
- OSRM

### Outils de développement
- IntelliJ IDEA
- Visual Studio Code
- PostgreSQL
- Git
- GitHub

## 🏗️ Architecture du projet

Le projet est organisé en deux parties principales :

```text
LabConnect/
│
├── labconnect/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/labconnect/labconnect/
│   │   │   │       ├── config/
│   │   │   │       ├── controller/
│   │   │   │       ├── entity/
│   │   │   │       ├── repository/
│   │   │   │       └── service/
│   │   │   └── resources/
│   │   └── test/
│   ├── pom.xml
│   └── mvnw
│
├── labconnect-front/
│   ├── src/
│   │   └── app/
│   ├── public/
│   ├── angular.json
│   └── package.json
│
└── .gitignore
```

## ⚙️ Installation et configuration

### Prérequis

- Java JDK 21
- PostgreSQL
- Node.js et npm
- Angular CLI
- Git

### 1. Cloner le projet

```bash
git clone https://github.com/Mifdal1990/LabConnect.git
cd LabConnect
```

### 2. Configurer PostgreSQL

Créer une base de données :

```sql
CREATE DATABASE labconnect;
```

Configurer les paramètres de connexion dans le fichier local :

`labconnect/src/main/resources/application.properties`

Le fichier `application.example.properties` fournit un modèle de configuration.

### 3. Configurer HTTPS

Le backend utilise HTTPS sur le port 8084.

Configurer le chemin du certificat PKCS12 et les paramètres de sécurité dans la configuration locale.

Les certificats et les clés privées ne sont pas inclus dans le dépôt GitHub.

### 4. Démarrer le Backend

Ouvrir un terminal dans le dossier `labconnect` :

```powershell
.\mvnw.cmd spring-boot:run
```

Adresse du backend :

```text
https://localhost:8084
```

### 5. Démarrer le Frontend

Ouvrir un deuxième terminal dans `labconnect-front` :

```bash
npm install
```

Puis démarrer Angular avec le script de lancement configuré dans `package.json` :

```bash
npm start
```

## 🔐 Sécurité

LabConnect intègre plusieurs mécanismes de sécurité :

- Authentification des utilisateurs.
- Gestion des rôles et des autorisations.
- Protection des sessions.
- Communication HTTPS.
- Protection des informations sensibles.
- Gestion sécurisée des documents PDF.

Les mots de passe, certificats HTTPS, clés privées et configurations locales ne sont pas publiés dans le dépôt.

## 👨‍💻 Auteur

**Mifdal Haytam**

Projet : LabConnect

Développement Backend et Frontend.

## 📂 Dépôt GitHub

[https://github.com/Mifdal1990/LabConnect](https://github.com/Mifdal1990/LabConnect)

---

*LabConnect – Digitalisation et modernisation de la gestion des laboratoires d'analyses médicales.*
