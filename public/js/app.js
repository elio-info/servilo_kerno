import { ApiClient } from './api-client.js';
import { AuthService } from './auth-service.js';
import { PlaceService } from './place-service.js';
import { PlacesPage } from './places-page.js';

export class DashboardApp {
  constructor() {
    this.loginView = document.getElementById('login-view');
    this.dashboardView = document.getElementById('dashboard-view');
    this.loginForm = document.getElementById('login-form');
    this.loginButton = document.getElementById('login-button');
    this.apiClient = new ApiClient('/cult', () => this.handleExpiredSession());
    this.authService = new AuthService(this.apiClient);
    this.placeService = new PlaceService(this.apiClient);
    this.placesPage = null;

    this.loginForm.addEventListener('submit', (event) => this.login(event));
  }

  async start() {
    if (this.authService.isAuthenticated()) {
      await this.showDashboard();
    }
  }

  async login(event) {
    event.preventDefault();
    if (!this.loginForm.reportValidity()) {
      return;
    }

    this.setLoginBusy(true);
    this.showLoginMessage('');
    const formData = new FormData(this.loginForm);

    try {
      await this.authService.login(formData.get('username').toString().trim(),
        formData.get('password').toString());
      await this.showDashboard();
    } catch (error) {
      this.authService.logout();
      this.showLoginMessage(error.message);
    } finally {
      this.setLoginBusy(false);
    }
  }

  async showDashboard() {
    this.loginView.classList.add('d-none');
    this.dashboardView.classList.remove('d-none');
    document.getElementById('current-user').textContent =
      `Usuario: ${sessionStorage.getItem('kultura_username') || ''}`;
    this.placesPage = new PlacesPage(this.placeService, () => this.handleExpiredSession(false));
    await this.placesPage.initialize();
  }

  handleExpiredSession(showMessage = true) {
    this.authService.logout();
    this.placesPage = null;
    this.dashboardView.classList.add('d-none');
    this.loginView.classList.remove('d-none');
    if (showMessage) {
      this.showLoginMessage('Tu sesión expiró. Inicia sesión nuevamente.');
    }
  }

  showLoginMessage(message) {
    const alert = document.getElementById('login-alert');
    alert.textContent = message;
    alert.classList.toggle('d-none', !message);
  }

  setLoginBusy(isBusy) {
    this.loginButton.disabled = isBusy;
    this.loginButton.textContent = isBusy ? 'Validando...' : 'Iniciar sesión';
  }
}

const app = new DashboardApp();
app.start();
