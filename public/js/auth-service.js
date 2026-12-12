export class AuthService {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }

  async login(username, password) {
    const result = await this.apiClient.request('/auth/login', {
      method: 'POST',
      body: { username, password },
      authenticated: false,
    });

    if (!result?.access_token) {
      throw new Error('La API no devolvió un token de acceso válido.');
    }

    sessionStorage.setItem('kultura_access_token', result.access_token);
    sessionStorage.setItem('kultura_username', username);
    return result.access_token;
  }

  logout() {
    sessionStorage.removeItem('kultura_access_token');
    sessionStorage.removeItem('kultura_username');
  }

  isAuthenticated() {
    return Boolean(sessionStorage.getItem('kultura_access_token'));
  }
}
