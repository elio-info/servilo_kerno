export class CategorieService {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }

  async findAll(page, pageSize) {
    return this.apiClient.request('/categorie', {
      method: 'PUT',
      body: { page, pageSize },
    });
  }

  async create(categorie) {
    return this.apiClient.request('/categorie', { method: 'POST', body: categorie });
  }

  async update(categorie) {
    return this.apiClient.request('/categorie', { method: 'PATCH', body: categorie });
  }

  async remove(id) {
    return this.apiClient.request('/categorie', { method: 'DELETE', body: { id } });
  }
}
