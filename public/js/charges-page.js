export class ChargesPage {
  static PAGE_SIZE = 15;

  constructor(chargeService) {
    this.chargeService = chargeService;
    this.page = 1;
    this.totalPages = 1;
    this.charges = [];
    this.entities = [];
    this.categories = [];
    this.editingCharge = null;
    this.modal = new bootstrap.Modal(document.getElementById('charge-modal'));
    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('new-charge-button').addEventListener('click', () => {
      this.openForm();
    });
    document.getElementById('charge-refresh-button').addEventListener('click', () => {
      this.loadCharges();
    });
    document.getElementById('charge-filter').addEventListener('input', () => {
      this.renderCharges();
    });
    document.getElementById('charge-previous-page').addEventListener('click', () => {
      this.changePage(-1);
    });
    document.getElementById('charge-next-page').addEventListener('click', () => {
      this.changePage(1);
    });
    document.getElementById('charge-table-body').addEventListener('click', (event) => {
      this.handleTableAction(event);
    });
    document.getElementById('charge-form').addEventListener('submit', (event) => {
      this.saveCharge(event);
    });
    document.getElementById('charge-entity').addEventListener('change', () => {
      this.renderSubordinateOptions(this.getSelectedSubordinates());
    });
    document.getElementById('charge-subord-options').addEventListener('change', (event) => {
      if (event.target.matches('input[type="checkbox"]')) {
        this.updateSelectedCount('charge-subord-options', 'charge-subord-count');
      }
    });
    document.getElementById('charge-access-options').addEventListener('change', (event) => {
      if (event.target.matches('input[type="checkbox"]')) {
        this.updateSelectedCount('charge-access-options', 'charge-access-count');
      }
    });
  }

  async initialize() {
    await this.loadDependencies();
    await this.loadCharges();
    if (this.dependenciesError) {
      const currentMessage = document.getElementById('charge-page-alert').textContent;
      this.showPageMessage(
        [currentMessage, this.dependenciesError].filter(Boolean).join(' '),
        'danger',
      );
    }
  }

  async loadDependencies() {
    this.entities = [];
    this.categories = [];
    document.getElementById('charge-entity-count').textContent = '—';
    document.getElementById('charge-category-count').textContent = '—';
    const [entityResult, categoryResult] = await Promise.allSettled([
      this.chargeService.findEntities(),
      this.chargeService.findCategories(),
    ]);
    const errors = [];

    if (entityResult.status === 'fulfilled' && Array.isArray(entityResult.value?.data)) {
      this.entities = entityResult.value.data;
    } else {
      errors.push(
        entityResult.status === 'rejected'
          ? `entidades: ${entityResult.reason.message}`
          : 'entidades: respuesta de la API con formato inesperado',
      );
    }

    if (categoryResult.status === 'fulfilled' && Array.isArray(categoryResult.value?.data)) {
      this.categories = categoryResult.value.data;
    } else {
      errors.push(
        categoryResult.status === 'rejected'
          ? `categorías: ${categoryResult.reason.message}`
          : 'categorías: respuesta de la API con formato inesperado',
      );
    }

    this.dependenciesError = errors.length
      ? `No se pudieron cargar las dependencias (${errors.join('; ')}).`
      : '';
    this.renderEntityOptions();
    this.renderCategoryOptions();
    document.getElementById('charge-entity-count').textContent = String(this.entities.length);
    document.getElementById('charge-category-count').textContent = String(this.categories.length);
    this.updateCreateAvailability();
  }

  async loadCharges() {
    const tableBody = document.getElementById('charge-table-body');
    this.charges = [];
    document.getElementById('charge-count').textContent = '0';
    tableBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary py-5">Cargando cargos...</td></tr>';

    try {
      const result = await this.chargeService.findAll(this.page, ChargesPage.PAGE_SIZE);
      if (!Array.isArray(result?.data)) {
        throw new Error('La API devolvió un listado de cargos con formato inesperado.');
      }
      this.charges = result.data;
      this.totalPages = Math.max(1, Number(result.totalPages) || 1);
      this.page = Number(result.currentPage) || this.page;
      this.renderCharges();
      if (!this.dependenciesError) {
        this.clearPageMessage();
      }
      return true;
    } catch (error) {
      tableBody.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary py-5">No se pudieron cargar los cargos.</td></tr>';
      this.showPageMessage(error.message, 'danger');
      return false;
    }
  }

  renderEntityOptions() {
    const select = document.getElementById('charge-entity');
    select.replaceChildren(new Option('Selecciona una entidad', ''));
    for (const entity of this.entities) {
      select.add(new Option(entity.name || 'Entidad sin nombre', this.getId(entity)));
    }
  }

  renderCategoryOptions(selectedIds = new Set()) {
    const container = document.getElementById('charge-access-options');
    container.replaceChildren();

    if (!this.categories.length) {
      container.textContent = 'No hay categorías disponibles.';
      document.getElementById('charge-access-count').textContent = '0 seleccionadas';
      return;
    }

    for (const category of this.categories) {
      const id = this.getId(category);
      const wrapper = document.createElement('div');
      wrapper.className = 'form-check permission-option';
      const input = document.createElement('input');
      input.className = 'form-check-input';
      input.type = 'checkbox';
      input.name = 'charge-access';
      input.value = id;
      input.id = `charge-access-${id}`;
      input.checked = selectedIds.has(id);
      const label = document.createElement('label');
      label.className = 'form-check-label';
      label.htmlFor = input.id;
      label.textContent = category.nameTitle || category.name || 'Categoría';
      wrapper.append(input, label);
      container.append(wrapper);
    }
    this.updateSelectedCount('charge-access-options', 'charge-access-count');
  }

  renderSubordinateOptions(selectedIds = new Set()) {
    const container = document.getElementById('charge-subord-options');
    container.replaceChildren();
    const currentEntity = document.getElementById('charge-entity').value;
    const candidates = this.entities.filter((entity) => this.getId(entity) !== currentEntity);

    if (!candidates.length) {
      container.textContent = 'No hay otras entidades disponibles.';
      document.getElementById('charge-subord-count').textContent = '0 seleccionadas';
      return;
    }

    for (const entity of candidates) {
      const id = this.getId(entity);
      const wrapper = document.createElement('div');
      wrapper.className = 'form-check permission-option';
      const input = document.createElement('input');
      input.className = 'form-check-input';
      input.type = 'checkbox';
      input.name = 'charge-subord';
      input.value = id;
      input.id = `charge-subord-${id}`;
      input.checked = selectedIds.has(id);
      const label = document.createElement('label');
      label.className = 'form-check-label';
      label.htmlFor = input.id;
      label.textContent = entity.name || 'Entidad sin nombre';
      wrapper.append(input, label);
      container.append(wrapper);
    }
    this.updateSelectedCount('charge-subord-options', 'charge-subord-count');
  }

  renderCharges() {
    const tableBody = document.getElementById('charge-table-body');
    const filter = document.getElementById('charge-filter').value.trim().toLocaleLowerCase();
    const entityNames = new Map(this.entities.map((entity) => [this.getId(entity), entity.name]));
    const filtered = this.charges.filter((charge) => {
      const entityName = entityNames.get(this.getId(charge.entity)) || '';
      return `${charge.name || ''} ${entityName}`.toLocaleLowerCase().includes(filter);
    });

    document.getElementById('charge-count').textContent = String(this.charges.length);
    document.getElementById('charge-page-label').textContent =
      `Página ${this.page} de ${this.totalPages}`;
    document.getElementById('charge-previous-page').disabled = this.page <= 1;
    document.getElementById('charge-next-page').disabled = this.page >= this.totalPages;

    if (!filtered.length) {
      tableBody.innerHTML =
        `<tr><td colspan="5" class="text-center text-secondary py-5">${
          filter ? 'No hay coincidencias en esta página.' : 'No hay cargos registrados.'
        }</td></tr>`;
      return;
    }

    tableBody.replaceChildren();
    for (const charge of filtered) {
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const entityCell = document.createElement('td');
      const categoriesCell = document.createElement('td');
      const subordinatesCell = document.createElement('td');
      const actionsCell = document.createElement('td');
      const categoryNames = (Array.isArray(charge.access) ? charge.access : [])
        .map((item) => item.nameTitle || item.name || this.findCategoryName(item))
        .filter(Boolean);

      nameCell.className = 'fw-semibold';
      nameCell.textContent = charge.name || '—';
      entityCell.textContent = entityNames.get(this.getId(charge.entity)) || '—';
      categoriesCell.textContent = categoryNames.join(', ') || '—';
      subordinatesCell.textContent = (Array.isArray(charge.subord) ? charge.subord : [])
        .map((id) => entityNames.get(this.getId(id)))
        .filter(Boolean)
        .join(', ') || '—';
      actionsCell.className = 'text-end text-nowrap';
      actionsCell.append(
        this.createActionButton('edit', charge.id, 'Editar', 'btn-outline-primary me-2'),
        this.createActionButton('delete', charge.id, 'Eliminar', 'btn-outline-danger'),
      );
      row.append(nameCell, entityCell, categoriesCell, subordinatesCell, actionsCell);
      tableBody.append(row);
    }
  }

  createActionButton(action, id, label, style) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn btn-sm ${style}`;
    button.dataset.action = action;
    button.dataset.chargeId = id;
    button.textContent = label;
    return button;
  }

  updateCreateAvailability() {
    document.getElementById('new-charge-button').disabled =
      !this.entities.length || !this.categories.length;
  }

  updateSelectedCount(containerId, countId) {
    const count = document.querySelectorAll(
      `#${containerId} input[type="checkbox"]:checked`,
    ).length;
    document.getElementById(countId).textContent = `${count} seleccionadas`;
  }

  getSelectedSubordinates() {
    return new Set(
      [...document.querySelectorAll('#charge-subord-options input:checked')]
        .map((input) => input.value),
    );
  }

  getId(value) {
    if (typeof value === 'string') {
      return value;
    }
    return value?.id || value?._id?.toString() || '';
  }

  findCategoryName(value) {
    const category = this.categories.find((item) => this.getId(item) === this.getId(value));
    return category?.nameTitle || category?.name || '';
  }

  async changePage(direction) {
    const nextPage = this.page + direction;
    if (nextPage < 1 || nextPage > this.totalPages) {
      return;
    }
    this.page = nextPage;
    await this.loadCharges();
  }

  handleTableAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }
    const charge = this.charges.find((item) => item.id === button.dataset.chargeId);
    if (!charge) {
      this.showPageMessage('No se encontró el cargo seleccionado. Actualiza la lista.', 'warning');
      return;
    }
    if (button.dataset.action === 'edit') {
      this.openForm(charge);
    } else if (button.dataset.action === 'delete') {
      this.deleteCharge(charge);
    }
  }

  openForm(charge = null) {
    this.editingCharge = charge;
    const form = document.getElementById('charge-form');
    form.reset();
    form.classList.remove('was-validated');
    this.hideFormMessage();
    document.getElementById('charge-modal-title').textContent =
      charge ? 'Editar cargo' : 'Nuevo cargo';
    document.getElementById('charge-name').value = charge?.name || '';
    document.getElementById('charge-entity').value = this.getId(charge?.entity);

    const selectedCategories = new Set(
      (Array.isArray(charge?.access) ? charge.access : []).map((item) => this.getId(item)),
    );
    this.renderCategoryOptions(selectedCategories);
    const selectedSubordinates = new Set(
      (Array.isArray(charge?.subord) ? charge.subord : []).map((item) => this.getId(item)),
    );
    this.renderSubordinateOptions(selectedSubordinates);

    document.getElementById('charge-modal-save').textContent =
      charge ? 'Guardar cambios' : 'Guardar cargo';
    document.getElementById('charge-modal-save').disabled =
      !this.entities.length || !this.categories.length;
    this.modal.show();
  }

  async saveCharge(event) {
    event.preventDefault();
    const form = event.currentTarget;
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      return;
    }

    const accessIds = [
      ...document.querySelectorAll('#charge-access-options input[type="checkbox"]:checked'),
    ].map((input) => input.value);
    if (!accessIds.length) {
      this.showFormMessage('Selecciona al menos una categoría de acceso.');
      return;
    }

    const selectedAccess = accessIds
      .map((id) => this.categories.find((category) => this.getId(category) === id))
      .filter(Boolean);
    const payload = {
      name: document.getElementById('charge-name').value.trim(),
      entity: document.getElementById('charge-entity').value,
      access: selectedAccess,
      subord: [...this.getSelectedSubordinates()],
    };
    const button = document.getElementById('charge-modal-save');
    button.disabled = true;

    try {
      if (this.editingCharge) {
        await this.chargeService.update({ id: this.editingCharge.id, ...payload });
      } else {
        await this.chargeService.create(payload);
      }
      this.modal.hide();
      if (await this.loadCharges()) {
        this.showPageMessage(
          this.editingCharge ? 'Cargo actualizado correctamente.' : 'Cargo creado correctamente.',
          'success',
        );
      }
    } catch (error) {
      this.showFormMessage(error.message);
    } finally {
      button.disabled = !this.entities.length || !this.categories.length;
    }
  }

  async deleteCharge(charge) {
    if (!window.confirm(`¿Quieres eliminar el cargo "${charge.name}"? La operación puede fallar si está asignado a personas.`)) {
      return;
    }
    try {
      await this.chargeService.remove(charge.id);
      if (await this.loadCharges()) {
        this.showPageMessage('Cargo eliminado correctamente.', 'success');
      }
    } catch (error) {
      this.showPageMessage(error.message, 'danger');
    }
  }

  showPageMessage(message, type) {
    const alert = document.getElementById('charge-page-alert');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
  }

  clearPageMessage() {
    const alert = document.getElementById('charge-page-alert');
    alert.className = 'alert d-none';
    alert.textContent = '';
  }

  showFormMessage(message) {
    const alert = document.getElementById('charge-form-alert');
    alert.textContent = message;
    alert.classList.remove('d-none');
  }

  hideFormMessage() {
    const alert = document.getElementById('charge-form-alert');
    alert.textContent = '';
    alert.classList.add('d-none');
  }
}
