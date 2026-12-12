export class ChargeService {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }

  async findAll(page, pageSize) {
    return this.apiClient.request('/charge', {
      method: 'PUT',
      body: { page, pageSize },
    });
  }

  async findEntities() {
    const query = new URLSearchParams({ page: '1', pageSize: '1000' });
    return this.apiClient.request(`/entity?${query}`);
  }

  async findCategories() {
    return this.apiClient.request('/categorie', {
      method: 'PUT',
      body: { page: 1, pageSize: 1000 },
    });
  }

  async create(charge) {
    return this.apiClient.request('/charge', { method: 'POST', body: charge });
  }

  async update(charge) {
    return this.apiClient.request('/charge', { method: 'PATCH', body: charge });
  }

  async remove(id) {
    return this.apiClient.request('/charge', { method: 'DELETE', body: { id } });
  }
}
