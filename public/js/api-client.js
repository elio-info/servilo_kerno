export class ApiClient {
  constructor(baseUrl = '/cult', onUnauthorized = () => {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.onUnauthorized = onUnauthorized;
  }

  async request(path, options = {}) {
    const { method = 'GET', body, authenticated = true } = options;
    const headers = { Accept: 'application/json' };
    const token = sessionStorage.getItem('kultura_access_token');

    if (authenticated && token) {
      headers.Authorization = `Bearer ${token}`;
    } else if (authenticated) {
      throw new Error('Inicia sesión para continuar.');
    }

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`No se pudo conectar con la API: ${error.message}`);
    }

    const responseText = await response.text();
    let result = null;
    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        result = responseText;
      }
    }

    if (response.status === 401 && token) {
      this.onUnauthorized();
    }

    if (!response.ok) {
      const message = Array.isArray(result?.message)
        ? result.message.join(', ')
        : result?.message || result?.error || result;
      throw new Error(typeof message === 'string' ? message : `Error HTTP ${response.status}`);
    }

    if (typeof result === 'string') {
      throw new Error(result);
    }

    return result;
  }
}
