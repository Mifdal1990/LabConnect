
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  id = '';
  motDePasse = '';
  erreur = '';
  chargement = false;
  afficherMotDePasse = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  seConnecter(): void {
    this.erreur = '';

    if (!this.id.trim() || !this.motDePasse) {
      this.erreur =
        'Veuillez saisir votre identifiant et votre mot de passe.';
      return;
    }

    if (this.chargement) {
      return;
    }

    this.chargement = true;

    this.authService.login(this.id, this.motDePasse).subscribe({
      next: (utilisateur) => {
        const rolesAcceptes = [
          'ADMIN',
          'MEDECIN',
          'INFIRMIER',
          'PERSONNEL_LABORATOIRE',
          'AGENT_LIVRAISON',
          'PATIENT'
        ];

        const role = utilisateur.role.toUpperCase();

        if (!rolesAcceptes.includes(role)) {
          this.authService.nettoyerSession();
          this.erreur = 'Votre rôle ne possède pas d’accès configuré.';
          this.chargement = false;
          return;
        }

        this.router.navigateByUrl('/accueil')
          .then(succes => {
            this.chargement = false;

            if (!succes) {
              this.erreur = 'Impossible d’ouvrir votre espace.';
            }
          })
          .catch(() => {
            this.chargement = false;
            this.erreur = 'Impossible d’ouvrir votre espace.';
          });
      },

      error: (erreurHttp: HttpErrorResponse) => {
        if (erreurHttp.status === 401 || erreurHttp.status === 403) {
          this.erreur =
            erreurHttp.error?.message ??
            'Identifiant ou mot de passe incorrect, ou accès refusé.';
        } else if (erreurHttp.status === 0) {
          this.erreur =
            'Connexion impossible. Vérifiez Spring Boot sur le port 8084 et CORS.';
        } else {
          this.erreur =
            erreurHttp.error?.message ??
            'Une erreur est survenue pendant la connexion.';
        }

        this.chargement = false;
      }
    });
  }

  basculerMotDePasse(): void {
    this.afficherMotDePasse = !this.afficherMotDePasse;
  }
}
