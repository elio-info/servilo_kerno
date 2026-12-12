export class CategoriesPage {
  static PAGE_SIZE = 15;
  static API_METHODS = ['Get', 'Post', 'Put', 'Patch', 'Delete'];

  constructor(categorieService) {
    this.categorieService = categorieService;
    this.page = 1;
    this.totalPages = 1;
    this.categories = [];
    this.editingCategory = null;
    this.apiPointSequence = 0;
    this.modal = new bootstrap.Modal(document.getElementById('category-modal'));
    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('new-category-button').addEventListener('click', () => {
      this.openForm();
    });
    document.getElementById('category-refresh-button').addEventListener('click', () => {
      this.loadCategories();
    });
    document.getElementById('category-filter').addEventListener('input', () => {
      this.renderCategories();
    });
    document.getElementById('category-previous-page').addEventListener('click', () => {
      this.changePage(-1);
    });
    document.getElementById('category-next-page').addEventListener('click', () => {
      this.changePage(1);
    });
    document.getElementById('category-table-body').addEventListener('click', (event) => {
      this.handleTableAction(event);
    });
    document.getElementById('category-form').addEventListener('submit', (event) => {
      this.saveCategory(event);
    });
    document.getElementById('add-api-point-button').addEventListener('click', () => {
      this.addApiPoint();
    });
    document.getElementById('api-points-container').addEventListener('click', (event) => {
      if (event.target.closest('[data-action="remove-api-point"]')) {
        event.target.closest('.api-point-row').remove();
      }
    });
  }

  async initialize() {
    await this.loadCategories();
  }

  async loadCategories() {
    const tableBody = document.getElementById('category-table-body');
    this.categories = [];
    document.getElementById('category-count').textContent = '0';
    tableBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary py-5">Cargando categorías...</td></tr>';

    try {
      const result = await this.categorieService.findAll(this.page, CategoriesPage.PAGE_SIZE);
      if (!Array.isArray(result?.data)) {
        throw new Error('La API devolvió un listado de categorías con formato inesperado.');
      }
      this.categories = result.data;
      this.totalPages = Math.max(1, Number(result.totalPages) || 1);
      this.page = Number(result.currentPage) || this.page;
      this.renderCategories();
      this.clearPageMessage();
      return true;
    } catch (error) {
      tableBody.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary py-5">No se pudieron cargar las categorías.</td></tr>';
      this.showPageMessage(error.message, 'danger');
      return false;
    }
  }

  renderCategories() {
    const tableBody = document.getElementById('category-table-body');
    const filter = document.getElementById('category-filter').value.trim().toLocaleLowerCase();
    const filtered = this.categories.filter((category) => (
      `${category.name || ''} ${category.nameTitle || ''} ${category.link || ''}`
        .toLocaleLowerCase()
        .includes(filter)
    ));

    document.getElementById('category-count').textContent = String(this.categories.length);
    document.getElementById('category-page-label').textContent =
      `Página ${this.page} de ${this.totalPages}`;
    document.getElementById('category-previous-page').disabled = this.page <= 1;
    document.getElementById('category-next-page').disabled = this.page >= this.totalPages;

    if (!filtered.length) {
      tableBody.innerHTML =
        `<tr><td colspan="5" class="text-center text-secondary py-5">${
          filter ? 'No hay coincidencias en esta página.' : 'No hay categorías registradas.'
        }</td></tr>`;
      return;
    }

    tableBody.replaceChildren();
    for (const category of filtered) {
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const titleCell = document.createElement('td');
      const linkCell = document.createElement('td');
      const accessCell = document.createElement('td');
      const actionsCell = document.createElement('td');
      const points = Array.isArray(category.access_point) ? category.access_point : [];
      const activePoints = points.filter((point) => point.isActive).length;

      nameCell.className = 'fw-semibold';
      nameCell.textContent = category.name || '—';
      titleCell.textContent = category.nameTitle || '—';
      linkCell.textContent = category.link || '—';
      accessCell.textContent = `${activePoints} activos / ${points.length}`;
      actionsCell.className = 'text-end text-nowrap';
      actionsCell.append(
        this.createActionButton('edit', category.id, 'Editar', 'btn-outline-primary me-2'),
        this.createActionButton('delete', category.id, 'Eliminar', 'btn-outline-danger'),
      );
      row.append(nameCell, titleCell, linkCell, accessCell, actionsCell);
      tableBody.append(row);
    }
  }

  createActionButton(action, id, label, style) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn btn-sm ${style}`;
    button.dataset.action = action;
    button.dataset.categoryId = id;
    button.textContent = label;
    return button;
  }

  addApiPoint(value = {}) {
    const container = document.getElementById('api-points-container');
    const row = document.createElement('div');
    row.className = 'api-point-row border rounded-3 p-3 mb-3';

    const header = document.createElement('div');
    header.className = 'd-flex justify-content-between align-items-center mb-3';
    const heading = document.createElement('h4');
    heading.className = 'fs-6 fw-semibold mb-0';
    heading.textContent = 'Punto de acceso';
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn btn-sm btn-outline-danger';
    removeButton.dataset.action = 'remove-api-point';
    removeButton.textContent = 'Quitar';
    header.append(heading, removeButton);

    const fields = document.createElement('div');
    fields.className = 'row g-3';
    const methodColumn = document.createElement('div');
    methodColumn.className = 'col-sm-4';
    const methodLabel = document.createElement('label');
    methodLabel.className = 'form-label';
    methodLabel.textContent = 'Método';
    const methodSelect = document.createElement('select');
    methodSelect.className = 'form-select';
    methodSelect.dataset.field = 'nameAPI';
    methodSelect.required = true;
    methodSelect.add(new Option('Selecciona', ''));
    for (const method of CategoriesPage.API_METHODS) {
      methodSelect.add(new Option(method, method));
    }
    methodSelect.value = value.nameAPI || '';
    methodLabel.append(methodSelect);
    methodColumn.append(methodLabel);

    const linkColumn = document.createElement('div');
    linkColumn.className = 'col-sm-8';
    const linkLabel = document.createElement('label');
    linkLabel.className = 'form-label';
    linkLabel.textContent = 'Ruta del endpoint';
    const linkInput = document.createElement('input');
    linkInput.className = 'form-control';
    linkInput.dataset.field = 'linkAPI';
    linkInput.placeholder = '/entity';
    linkInput.value = value.linkAPI || '';
    linkInput.required = true;
    linkLabel.append(linkInput);
    linkColumn.append(linkLabel);

    const titleColumn = document.createElement('div');
    titleColumn.className = 'col-sm-8';
    const titleLabel = document.createElement('label');
    titleLabel.className = 'form-label';
    titleLabel.textContent = 'Nombre visible en el menú';
    const titleInput = document.createElement('input');
    titleInput.className = 'form-control';
    titleInput.dataset.field = 'nameMenuTitle';
    titleInput.value = value.nameMenuTitle || '';
    titleInput.required = true;
    titleLabel.append(titleInput);
    titleColumn.append(titleLabel);

    const activeColumn = document.createElement('div');
    activeColumn.className = 'col-sm-4 d-flex align-items-end';
    const activeCheck = document.createElement('div');
    activeCheck.className = 'form-check form-switch mb-2';
    const activeInput = document.createElement('input');
    activeInput.className = 'form-check-input';
    activeInput.type = 'checkbox';
    activeInput.dataset.field = 'isActive';
    activeInput.id = `api-point-active-${this.apiPointSequence++}`;
    activeInput.checked = Boolean(value.isActive);
    const activeLabel = document.createElement('label');
    activeLabel.className = 'form-check-label';
    activeLabel.htmlFor = activeInput.id;
    activeLabel.textContent = 'Activo';
    activeCheck.append(activeInput, activeLabel);
    activeColumn.append(activeCheck);

    fields.append(methodColumn, linkColumn, titleColumn, activeColumn);
    row.append(header, fields);
    container.append(row);
  }

  handleTableAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }
    const category = this.categories.find((item) => item.id === button.dataset.categoryId);
    if (!category) {
      this.showPageMessage('No se encontró la categoría seleccionada. Actualiza la lista.', 'warning');
      return;
    }
    if (button.dataset.action === 'edit') {
      this.openForm(category);
    } else if (button.dataset.action === 'delete') {
      this.deleteCategory(category);
    }
  }

  openForm(category = null) {
    this.editingCategory = category;
    const form = document.getElementById('category-form');
    form.reset();
    form.classList.remove('was-validated');
    this.hideFormMessage();
    document.getElementById('category-modal-title').textContent =
      category ? 'Editar categoría' : 'Nueva categoría';
    document.getElementById('category-name').value = category?.name || '';
    document.getElementById('category-title').value = category?.nameTitle || '';
    document.getElementById('category-link').value = category?.link || '';

    const container = document.getElementById('api-points-container');
    container.replaceChildren();
    for (const point of (Array.isArray(category?.access_point) ? category.access_point : [])) {
      this.addApiPoint(point);
    }

    document.getElementById('category-modal-save').textContent =
      category ? 'Guardar cambios' : 'Guardar categoría';
    this.modal.show();
  }

  collectApiPoints() {
    return [...document.querySelectorAll('#api-points-container .api-point-row')].map((row) => ({
      nameAPI: row.querySelector('[data-field="nameAPI"]').value,
      linkAPI: row.querySelector('[data-field="linkAPI"]').value.trim(),
      nameMenuTitle: row.querySelector('[data-field="nameMenuTitle"]').value.trim(),
      isActive: row.querySelector('[data-field="isActive"]').checked,
    }));
  }

  async saveCategory(event) {
    event.preventDefault();
    const form = event.currentTarget;
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      return;
    }

    const payload = {
      name: document.getElementById('category-name').value.trim(),
      nameTitle: document.getElementById('category-title').value.trim(),
      link: document.getElementById('category-link').value.trim(),
      access_point: this.collectApiPoints(),
    };
    const button = document.getElementById('category-modal-save');
    button.disabled = true;

    try {
      if (this.editingCategory) {
        await this.categorieService.update({ id: this.editingCategory.id, ...payload });
      } else {
        await this.categorieService.create(payload);
      }
      this.modal.hide();
      if (await this.loadCategories()) {
        this.showPageMessage(
          this.editingCategory
            ? 'Categoría actualizada correctamente.'
            : 'Categoría creada correctamente.',
          'success',
        );
      }
    } catch (error) {
      this.showFormMessage(error.message);
    } finally {
      button.disabled = false;
    }
  }

  async deleteCategory(category) {
    if (!window.confirm(`¿Quieres eliminar la categoría "${category.name}"? Se marcará como eliminada.`)) {
      return;
    }
    try {
      await this.categorieService.remove(category.id);
      if (await this.loadCategories()) {
        this.showPageMessage('Categoría eliminada correctamente.', 'success');
      }
    } catch (error) {
      this.showPageMessage(error.message, 'danger');
    }
  }

  async changePage(direction) {
    const nextPage = this.page + direction;
    if (nextPage < 1 || nextPage > this.totalPages) {
      return;
    }
    this.page = nextPage;
    await this.loadCategories();
  }

  showPageMessage(message, type) {
    const alert = document.getElementById('category-page-alert');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
  }

  clearPageMessage() {
    const alert = document.getElementById('category-page-alert');
    alert.className = 'alert d-none';
    alert.textContent = '';
  }

  showFormMessage(message) {
    const alert = document.getElementById('category-form-alert');
    alert.textContent = message;
    alert.classList.remove('d-none');
  }

  hideFormMessage() {
    const alert = document.getElementById('category-form-alert');
    alert.textContent = '';
    alert.classList.add('d-none');
  }
}
