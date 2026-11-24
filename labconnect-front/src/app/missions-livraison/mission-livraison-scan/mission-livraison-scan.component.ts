
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Component,
  OnDestroy,
  OnInit
} from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Html5Qrcode } from 'html5-qrcode';

interface Echantillon {
  id: string;
  codeBarreQR: string;
  statut: string;
  datePrelevement?: string;
  datePriseEnCharge?: string;
  dateLivraison?: string;
  demande?: {
    id?: string;
    reference?: string;
  };
  missionLivraison?: {
    id?: string;
  };
}

@Component({
  selector: 'app-mission-livraison-scan',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mission-livraison-scan.component.html',
  styleUrls: ['./mission-livraison-scan.component.css']
})
export class MissionLivraisonScanComponent implements OnInit, OnDestroy {

  private readonly apiBaseUrl =
    `https://${window.location.hostname || 'localhost'}:8084/api`;

  private readonly apiEchantillons =
    `${this.apiBaseUrl}/echantillons`;

  private readonly apiMissions =
    `${this.apiBaseUrl}/missions-livraison`;

  missionId = '';

  codeSaisi = '';
  echantillon: Echantillon | null = null;

  chargement = false;
  cameraActive = false;

  message = '';
  typeMessage: 'success' | 'error' | 'info' = 'info';

  private scanner: Html5Qrcode | null = null;
  private demarrageEnCours = false;
  private traitementEnCours = false;

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.missionId =
      this.route.snapshot.paramMap.get('missionId') || '';

    if (!this.missionId) {
      this.afficherMessage(
        'Identifiant de mission introuvable. Revenez à la liste des missions.',
        'error'
      );
    }
  }

  ngOnDestroy(): void {
    void this.arreterCamera();
  }

  /**
   * Démarrer la caméra et le lecteur QR.
   */
  async demarrerCamera(): Promise<void> {

    if (this.cameraActive || this.demarrageEnCours) {
      return;
    }

    if (!this.missionId) {
      this.afficherMessage(
        'Impossible de démarrer le scan sans identifiant de mission.',
        'error'
      );
      return;
    }

    this.message = '';

    if (!navigator.mediaDevices?.getUserMedia) {
      this.afficherMessage(
        'La caméra nécessite HTTPS et une autorisation du navigateur.',
        'error'
      );
      return;
    }

    this.demarrageEnCours = true;

    try {

      if (this.scanner) {
        try {
          if (this.scanner.isScanning) {
            await this.scanner.stop();
          }

          await this.scanner.clear();

        } catch (error) {
          console.warn('Nettoyage ancien scanner :', error);
        }

        this.scanner = null;
      }

      this.scanner = new Html5Qrcode('qr-reader');

      await this.scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: {
            width: 230,
            height: 230
          },
          aspectRatio: 1
        },
        (codeScanne: string) => {
          void this.traiterCodeQR(codeScanne);
        },
        () => {
          // Aucune lecture détectée sur cette image.
        }
      );

      this.cameraActive = true;

      this.afficherMessage(
        'Caméra activée. Placez le QR code du tube dans le cadre.',
        'info'
      );

      setTimeout(() => {
        const video = document.querySelector<HTMLVideoElement>(
          '#qr-reader video'
        );

        if (video) {
          video.setAttribute('playsinline', 'true');
          video.setAttribute('autoplay', 'true');
          video.muted = true;

          void video.play().catch(error => {
            console.warn('Lecture vidéo :', error);
          });
        }
      }, 300);

    } catch (error) {

      console.error('Erreur démarrage caméra :', error);

      this.cameraActive = false;

      this.afficherMessage(
        'Impossible de démarrer la caméra. Vérifiez les autorisations de Chrome et essayez la caméra arrière.',
        'error'
      );

      if (this.scanner) {
        try {
          if (this.scanner.isScanning) {
            await this.scanner.stop();
          }

          await this.scanner.clear();

        } catch (e) {
          console.error('Erreur nettoyage scanner :', e);
        }

        this.scanner = null;
      }

    } finally {
      this.demarrageEnCours = false;
    }
  }

  /**
   * Traiter le QR code détecté.
   */
  private async traiterCodeQR(valeur: string): Promise<void> {

    if (!valeur || this.traitementEnCours || this.chargement) {
      return;
    }

    const code = this.extraireCode(valeur);

    if (!code) {
      return;
    }

    this.traitementEnCours = true;
    this.codeSaisi = code;

    await this.arreterCamera();

    this.afficherMessage(
      'QR code détecté. Recherche de l’échantillon...',
      'info'
    );

    this.rechercherEchantillon();

    this.traitementEnCours = false;
  }

  /**
   * Arrêter le scanner et libérer la caméra.
   */
  async arreterCamera(): Promise<void> {

    const scannerActuel = this.scanner;

    this.cameraActive = false;

    if (!scannerActuel) {
      return;
    }

    try {

      if (scannerActuel.isScanning) {
        await scannerActuel.stop();
      }

      await scannerActuel.clear();

    } catch (error) {
      console.error('Erreur arrêt caméra :', error);
    } finally {
      if (this.scanner === scannerActuel) {
        this.scanner = null;
      }
    }
  }

  /**
   * Extraire le code ECH-... si le QR contient une URL.
   */
  private extraireCode(valeur: string): string {

    const texte = valeur.trim();

    const correspondance = texte.match(
      /ECH-[A-Z0-9-]+/i
    );

    return correspondance
      ? correspondance[0].toUpperCase()
      : texte;
  }

  /**
   * Rechercher un échantillon à partir de son code QR.
   */
  rechercherEchantillon(): void {

    const code = this.extraireCode(this.codeSaisi);

    if (!code) {
      this.afficherMessage(
        'Veuillez scanner ou saisir un code QR.',
        'error'
      );
      return;
    }

    if (!this.missionId) {
      this.afficherMessage(
        'Identifiant de mission introuvable.',
        'error'
      );
      return;
    }

    if (this.chargement) {
      return;
    }

    this.chargement = true;
    this.echantillon = null;
    this.message = '';

    this.http.get<Echantillon>(
      `${this.apiEchantillons}/code/${encodeURIComponent(code)}`,
      { withCredentials: true }
    ).subscribe({

      next: (data) => {

        this.chargement = false;

        if (!data) {
          this.afficherMessage(
            'Aucun échantillon trouvé.',
            'error'
          );
          return;
        }

        this.echantillon = data;

        // Vérifier que l'échantillon appartient à la mission ouverte.
        const missionEchantillon = data.missionLivraison?.id;

        if (
          missionEchantillon &&
          missionEchantillon !== this.missionId
        ) {
          this.afficherMessage(
            'Cet échantillon appartient à une autre mission de livraison.',
            'error'
          );
          return;
        }

        if (data.statut !== 'PRELEVE') {
          this.afficherMessage(
            `Cet échantillon ne peut pas être pris en charge. Statut actuel : ${data.statut}.`,
            'error'
          );
          return;
        }

        this.afficherMessage(
          'Échantillon trouvé. Vérifiez les informations puis confirmez la prise en charge.',
          'success'
        );
      },

      error: (error: HttpErrorResponse) => {

        this.chargement = false;
        this.echantillon = null;

        console.error('Recherche échantillon :', error);

        this.afficherMessage(
          error.status === 404
            ? 'Aucun échantillon ne correspond à ce code QR.'
            : 'Erreur lors de la recherche. Vérifiez le backend et la connexion réseau.',
          'error'
        );
      }
    });
  }

  /**
   * Confirmer la prise en charge de l'échantillon
   * dans le cadre de la mission actuellement ouverte.
   */
  confirmerPriseEnCharge(): void {

    if (!this.echantillon || this.chargement) {
      return;
    }

    if (!this.missionId) {
      this.afficherMessage(
        'Identifiant de mission introuvable.',
        'error'
      );
      return;
    }

    if (this.echantillon.statut !== 'PRELEVE') {
      this.afficherMessage(
        `Prise en charge impossible. Statut actuel : ${this.echantillon.statut}.`,
        'error'
      );
      return;
    }

    const confirmation = window.confirm(
      `Confirmer la prise en charge de l'échantillon ${this.echantillon.codeBarreQR} ?`
    );

    if (!confirmation) {
      return;
    }

    const echantillonId = this.echantillon.id;

    this.chargement = true;
    this.message = '';

    const url =
      `${this.apiMissions}/${encodeURIComponent(this.missionId)}` +
      `/echantillons/${encodeURIComponent(echantillonId)}/prise-en-charge`;

    this.http.put<void>(
      url,
      {},
      { withCredentials: true }
    ).subscribe({

      next: () => {

        // Mise à jour immédiate de l'affichage.
        if (this.echantillon?.id === echantillonId) {
          this.echantillon.statut = 'EN_TRANSIT';
          this.echantillon.datePriseEnCharge =
            new Date().toISOString();
        }

        this.chargement = false;

        this.afficherMessage(
          'Prise en charge confirmée. Le statut de l’échantillon est maintenant EN_TRANSIT.',
          'success'
        );

        // Recharger les informations depuis la base de données.
        this.actualiserEchantillon(echantillonId);
      },

      error: (error: HttpErrorResponse) => {

        this.chargement = false;

        console.error(
          'Confirmation prise en charge :',
          error
        );

        this.afficherMessage(
          error.error?.message ||
          error.error?.error ||
          this.messageErreur(error),
          'error'
        );
      }
    });
  }

  /**
   * Recharger l'échantillon depuis la base après modification.
   */
  private actualiserEchantillon(echantillonId: string): void {

    this.http.get<Echantillon>(
      `${this.apiEchantillons}/${encodeURIComponent(echantillonId)}`,
      { withCredentials: true }
    ).subscribe({

      next: (data) => {

        if (data && this.echantillon?.id === echantillonId) {
          this.echantillon = data;
        }
      },

      error: (error: HttpErrorResponse) => {
        // Le PUT a déjà réussi : conserver le statut mis à jour localement.
        console.warn(
          'Impossible de recharger les informations de l’échantillon :',
          error
        );
      }
    });
  }

  /**
   * Préparer un nouveau scan.
   */
  async nouveauScan(): Promise<void> {

    await this.arreterCamera();

    this.echantillon = null;
    this.codeSaisi = '';
    this.message = '';
    this.typeMessage = 'info';
  }

  private messageErreur(error: HttpErrorResponse): string {

    switch (error.status) {
      case 0:
        return 'Impossible de contacter le serveur. Vérifiez la connexion réseau.';
      case 400:
        return 'La demande est invalide. Vérifiez les informations de l’échantillon.';
      case 401:
        return 'Votre session a expiré. Veuillez vous reconnecter.';
      case 403:
        return 'Vous n’avez pas l’autorisation de prendre en charge cet échantillon.';
      case 404:
        return 'Mission ou échantillon introuvable.';
      case 409:
        return 'Cette opération est impossible dans le statut actuel de l’échantillon.';
      default:
        return error.status >= 500
          ? 'Une erreur interne est survenue sur le serveur.'
          : 'Impossible de confirmer la prise en charge.';
    }
  }

  private afficherMessage(
    texte: string,
    type: 'success' | 'error' | 'info'
  ): void {
    this.message = texte;
    this.typeMessage = type;
  }
}
