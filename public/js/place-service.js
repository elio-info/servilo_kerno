export class PlaceService {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }

  async findAll(page, pageSize) {
    const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    return this.apiClient.request(`/place?${query}`);
  }

  async findMunicipalities() {
    const query = new URLSearchParams({ page: '1', pageSize: '500' });
    return this.apiClient.request(`/municipality?${query}`);
  }

  async create(place) {
    return this.apiClient.request('/place', { method: 'POST', body: place });
  }

  async update(place) {
    return this.apiClient.request('/place', { method: 'PATCH', body: place });
  }

  async remove(id) {
    return this.apiClient.request('/place', { method: 'DELETE', body: { id } });
  }
}
