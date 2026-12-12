import { ApiClient } from './api-client.js';
import { AuthService } from './auth-service.js';
import { CategorieService } from './categorie-service.js';
import { CategoriesPage } from './categories-page.js';
import { ChargeService } from './charge-service.js';
import { ChargesPage } from './charges-page.js';
import { PlaceService } from './place-service.js';
import { PlacesPage } from './places-page.js';

export class DashboardApp {
  constructor() {
    this.loginView = document.getElementById('login-view');
    this.dashboardView = document.getElementById('dashboard-view');
    this.loginForm = document.getElementById('login-form');
    this.loginButton = document.getElementById('login-button');
    this.pageTitle = document.getElementById('page-title');
    this.apiClient = new ApiClient('/cult', () => this.handleExpiredSession());
    this.authService = new AuthService(this.apiClient);
    this.placeService = new PlaceService(this.apiClient);
    this.chargeService = new ChargeService(this.apiClient);
    this.categorieService = new CategorieService(this.apiClient);
    this.pages = {
      places: new PlacesPage(this.placeService, () => this.handleExpiredSession(false)),
      charges: new ChargesPage(this.chargeService),
      categories: new CategoriesPage(this.categorieService),
    };
    this.pageViews = {
      places: document.getElementById('places-view'),
      charges: document.getElementById('charges-view'),
      categories: document.getElementById('categories-view'),
    };
    this.pageTitles = {
      places: 'Gestión de lugares',
      charges: 'Gestión de cargos',
      categories: 'Gestión de categorías',
    };
    this.initializedPages = new Set();

    this.loginForm.addEventListener('submit', (event) => this.login(event));
    document.querySelectorAll('[data-page]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        this.activatePage(link.dataset.page);
      });
    });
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
    await this.activatePage('places');
  }

  async activatePage(pageName) {
    if (!this.pageViews[pageName]) {
      return;
    }

    for (const [name, view] of Object.entries(this.pageViews)) {
      view.classList.toggle('d-none', name !== pageName);
    }
    document.querySelectorAll('[data-page]').forEach((link) => {
      link.classList.toggle('active', link.dataset.page === pageName);
    });
    this.pageTitle.textContent = this.pageTitles[pageName];

    if (!this.initializedPages.has(pageName)) {
      this.initializedPages.add(pageName);
      await this.pages[pageName].initialize();
    }
  }

  handleExpiredSession(showMessage = true) {
    this.authService.logout();
    this.initializedPages.clear();
    for (const modalId of ['place-modal', 'charge-modal', 'category-modal']) {
      bootstrap.Modal.getInstance(document.getElementById(modalId))?.hide();
    }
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
