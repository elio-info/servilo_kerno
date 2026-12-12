export class PlacesPage {
  static PAGE_SIZE = 15;

  constructor(placeService, onLogout) {
    this.placeService = placeService;
    this.onLogout = onLogout;
    this.page = 1;
    this.places = [];
    this.municipalities = [];
    this.municipalitiesLoadError = '';
    this.editingPlace = null;
    this.modal = new bootstrap.Modal(document.getElementById('place-modal'));
    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('new-place-button').addEventListener('click', () => {
      this.openForm();
    });
    document.getElementById('refresh-button').addEventListener('click', () => {
      this.loadPlaces();
    });
    document.getElementById('place-filter').addEventListener('input', () => {
      this.renderPlaces();
    });
    document.getElementById('previous-page').addEventListener('click', () => {
      this.changePage(-1);
    });
    document.getElementById('next-page').addEventListener('click', () => {
      this.changePage(1);
    });
    document.getElementById('place-table-body').addEventListener('click', (event) => {
      this.handleTableAction(event);
    });
    document.getElementById('place-form').addEventListener('submit', (event) => {
      this.savePlace(event);
    });
    document.getElementById('logout-button').addEventListener('click', () => {
      this.onLogout();
    });
  }

  async initialize() {
    await this.loadMunicipalities();
    await this.loadPlaces();
    if (this.municipalitiesLoadError) {
      const currentMessage = document.getElementById('page-alert').textContent;
      this.showPageMessage(
        [currentMessage, this.municipalitiesLoadError].filter(Boolean).join(' '),
        'danger',
      );
    }
  }

  async loadMunicipalities() {
    this.municipalities = [];
    document.getElementById('municipality-count').textContent = '—';
    try {
      const result = await this.placeService.findMunicipalities();
      if (!Array.isArray(result?.data)) {
        throw new Error('La API devolvió un listado de municipios con formato inesperado.');
      }
      this.municipalities = result.data;
      this.municipalitiesLoadError = '';
      this.renderMunicipalities();
      document.getElementById('new-place-button').disabled = this.municipalities.length === 0;
      document.getElementById('municipality-count').textContent =
        String(this.municipalities.length);
    } catch (error) {
      this.municipalitiesLoadError =
        `No se pudieron cargar los municipios: ${error.message}`;
      document.getElementById('new-place-button').disabled = true;
    }
  }

  async loadPlaces() {
    const tableBody = document.getElementById('place-table-body');
    this.places = [];
    document.getElementById('place-count').textContent = '0';
    tableBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary py-5">Cargando lugares...</td></tr>';

    try {
      const result = await this.placeService.findAll(this.page, PlacesPage.PAGE_SIZE);
      if (!Array.isArray(result?.data)) {
        throw new Error('La API devolvió un listado de lugares con formato inesperado.');
      }
      this.places = result.data;
      if (this.places.length === 0 && this.page > 1) {
        this.page -= 1;
        return this.loadPlaces();
      }
      this.renderPlaces();
      this.clearPageMessage();
      return true;
    } catch (error) {
      tableBody.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary py-5">No se pudieron cargar los lugares.</td></tr>';
      this.showPageMessage(error.message, 'danger');
      return false;
    }
  }

  renderMunicipalities() {
    const select = document.getElementById('place-municipality');
    select.replaceChildren(new Option('Selecciona un municipio', ''));

    for (const municipality of this.municipalities) {
      const province = municipality.province?.name;
      const label = province ? `${municipality.name} — ${province}` : municipality.name;
      select.add(new Option(label, municipality.id));
    }
  }

  renderPlaces() {
    const tableBody = document.getElementById('place-table-body');
    const filter = document.getElementById('place-filter').value.trim().toLocaleLowerCase();
    const filteredPlaces = this.places.filter((place) => {
      const searchText = [
        place.name,
        place.municipality?.name,
        place.municipality?.province?.name,
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return searchText.includes(filter);
    });

    document.getElementById('place-count').textContent = String(this.places.length);
    document.getElementById('page-label').textContent = `Página ${this.page}`;
    document.getElementById('previous-page').disabled = this.page <= 1;
    document.getElementById('next-page').disabled =
      this.places.length < PlacesPage.PAGE_SIZE;

    if (filteredPlaces.length === 0) {
      tableBody.innerHTML =
        `<tr><td colspan="5" class="text-center text-secondary py-5">${
          filter ? 'No hay coincidencias en esta página.' : 'No hay lugares registrados.'
        }</td></tr>`;
      return;
    }

    tableBody.replaceChildren();
    for (const place of filteredPlaces) {
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const municipalityCell = document.createElement('td');
      const provinceCell = document.createElement('td');
      const statusCell = document.createElement('td');
      const actionsCell = document.createElement('td');

      nameCell.className = 'fw-semibold';
      nameCell.textContent = place.name || '—';
      municipalityCell.textContent = place.municipality?.name || '—';
      provinceCell.textContent = place.municipality?.province?.name || '—';
      statusCell.innerHTML = '<span class="badge text-bg-success-subtle text-success-emphasis">Activo</span>';
      actionsCell.className = 'text-end text-nowrap';

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'btn btn-sm btn-outline-primary me-2';
      editButton.dataset.action = 'edit';
      editButton.dataset.placeId = place.id;
      editButton.textContent = 'Editar';

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'btn btn-sm btn-outline-danger';
      deleteButton.dataset.action = 'delete';
      deleteButton.dataset.placeId = place.id;
      deleteButton.textContent = 'Eliminar';

      actionsCell.append(editButton, deleteButton);
      row.append(nameCell, municipalityCell, provinceCell, statusCell, actionsCell);
      tableBody.append(row);
    }
  }

  async changePage(direction) {
    this.page += direction;
    await this.loadPlaces();
  }

  handleTableAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }

    const place = this.places.find((item) => item.id === button.dataset.placeId);
    if (!place) {
      this.showPageMessage('No se encontró el lugar seleccionado. Actualiza la lista.', 'warning');
      return;
    }

    if (button.dataset.action === 'edit') {
      this.openForm(place);
    } else if (button.dataset.action === 'delete') {
      this.deletePlace(place);
    }
  }

  openForm(place = null) {
    this.editingPlace = place;
    const form = document.getElementById('place-form');
    form.reset();
    form.classList.remove('was-validated');
    this.hideFormMessage();
    document.getElementById('place-modal-title').textContent =
      place ? 'Editar lugar' : 'Nuevo lugar';
    document.getElementById('place-name').value = place?.name || '';
    document.getElementById('place-municipality').value = place?.municipality?.id || '';
    document.getElementById('save-place-button').textContent =
      place ? 'Guardar cambios' : 'Guardar lugar';
    document.getElementById('save-place-button').disabled = this.municipalities.length === 0;
    this.modal.show();
  }

  async savePlace(event) {
    event.preventDefault();
    const form = event.currentTarget;
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      return;
    }

    const payload = {
      name: document.getElementById('place-name').value.trim(),
      municipality: document.getElementById('place-municipality').value,
    };
    const button = document.getElementById('save-place-button');
    button.disabled = true;

    try {
      if (this.editingPlace) {
        await this.placeService.update({ id: this.editingPlace.id, ...payload });
      } else {
        await this.placeService.create(payload);
      }

      this.modal.hide();
      const refreshed = await this.loadPlaces();
      if (refreshed) {
        this.showPageMessage(
          this.editingPlace ? 'Lugar actualizado correctamente.' : 'Lugar creado correctamente.',
          'success',
        );
      }
    } catch (error) {
      this.showFormMessage(error.message);
    } finally {
      button.disabled = this.municipalities.length === 0;
    }
  }

  async deletePlace(place) {
    const confirmed = window.confirm(
      `¿Quieres eliminar el lugar "${place.name}"? Esta operación es lógica.`
    );
    if (!confirmed) {
      return;
    }

    try {
      await this.placeService.remove(place.id);
      const refreshed = await this.loadPlaces();
      if (refreshed) {
        this.showPageMessage('Lugar eliminado correctamente.', 'success');
      }
    } catch (error) {
      this.showPageMessage(error.message, 'danger');
    }
  }

  showPageMessage(message, type) {
    const alert = document.getElementById('page-alert');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
  }

  clearPageMessage() {
    const alert = document.getElementById('page-alert');
    alert.className = 'alert d-none';
    alert.textContent = '';
  }

  showFormMessage(message) {
    const alert = document.getElementById('form-alert');
    alert.textContent = message;
    alert.classList.remove('d-none');
  }

  hideFormMessage() {
    const alert = document.getElementById('form-alert');
    alert.textContent = '';
    alert.classList.add('d-none');
  }
}
