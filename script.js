const navLinks = document.querySelectorAll('.nav-link[data-page]');
const pages = document.querySelectorAll('.page');
const sidebar = document.getElementById('sidebar');
const appointmentModal = document.getElementById('appointment-modal');
const studentModal = document.getElementById('student-modal');
const serviceModal = document.getElementById('service-modal');
const reportModal = document.getElementById('report-modal');
const workoutModal = document.getElementById('workout-modal');
const toast = document.getElementById('toast');

function initials(name) {
  return name.split(' ').slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3600);
}

function closeModals() {
  document.querySelectorAll('.modal-backdrop').forEach(modal => modal.classList.remove('open'));
}

function showPage(id) {
  pages.forEach(page => page.classList.toggle('active', page.id === id));
  navLinks.forEach(link => link.classList.toggle('active', link.dataset.page === id));
  sidebar.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function request(url, options) {
  const token = localStorage.getItem('fitflow_token');
  const response = await fetch(url, { ...options, headers: { ...(options?.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a operação.');
  return data;
}

function populateSelect(select, items, label) {
  const selected = select.value;
  select.innerHTML = `<option value="">Selecione ${label}</option>` + items.map(item => `<option value="${item.id}">${item.name}</option>`).join('');
  select.value = selected;
}

function renderStudents(students) {
  const directory = document.getElementById('students-directory');
  const description = document.getElementById('students-description');
  if (directory) {
    directory.innerHTML = students.map((student, index) => `
      <div class="student"><div class="avatar av${(index % 3) + 1}">${initials(student.name)}</div>
        <div><strong>${student.name}</strong><span>${student.goal}</span></div><div class="tag tag-blue">${student.status}</div>
      </div>`).join('');
  }
  if (description) description.textContent = `${students.length} alunos acompanhando sua evolução.`;
}

function renderServices(services) {
  const grid = document.getElementById('services-grid');
  if (!grid) return;
  grid.innerHTML = services.map((service, index) => `
    <article class="service-item card"><span class="service-icon">${index % 2 ? '◉' : '⌁'}</span>
      <h2>${service.name}</h2><p>${service.description || 'Serviço personalizado para seus alunos.'}</p>
      <strong>${Number(service.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} / ${service.billing_unit}</strong>
    </article>`).join('');
}

function renderWorkouts(workouts) {
  const grid = document.getElementById('workouts-grid');
  if (!grid) return;
  grid.innerHTML = workouts.length ? workouts.map(workout => `
    <article class="workout-card"><span class="workout-category">${workout.category}</span>
      <h2>${workout.title}</h2><p>${workout.instructions || 'Treino preparado para sua evolução.'}</p>
      <small>${workout.student_name ? `Aluno: ${workout.student_name}` : 'Treino ativo'}</small>
    </article>`).join('') : '<div class="report-empty card"><span>⌁</span><h2>Nenhum treino cadastrado</h2><p>Assim que houver uma rotina, ela aparecerá aqui.</p></div>';
}

async function loadDatabaseData() {
  try {
    const [students, services, dashboard, workouts] = await Promise.all([
      request('/api/students'), request('/api/services'), request('/api/dashboard'),
      localStorage.getItem('fitflow_token') ? request('/api/workouts') : Promise.resolve([])
    ]);
    populateSelect(document.getElementById('appointment-student'), students, 'um aluno');
    populateSelect(document.getElementById('appointment-service'), services, 'um serviço');
    populateSelect(document.getElementById('report-student'), students, 'um aluno');
    populateSelect(document.getElementById('workout-student'), students, 'um aluno');
    renderStudents(students);
    renderServices(services);
    renderWorkouts(workouts);
    const activeStudents = document.querySelector('.stat-card:nth-child(1) strong');
    const todayAppointments = document.querySelector('.stat-card:nth-child(2) strong');
    const revenue = document.querySelector('.stat-card:nth-child(3) strong');
    if (activeStudents) activeStudents.textContent = dashboard.students;
    if (todayAppointments) todayAppointments.textContent = String(dashboard.appointments.length).padStart(2, '0');
    if (revenue) revenue.textContent = dashboard.revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  } catch (error) {
    showToast('Inicie o servidor com “npm start” para usar o banco de dados.', true);
  }
}

navLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showPage(link.dataset.page);
  history.replaceState(null, '', `#${link.dataset.page}`);
}));

document.getElementById('menu-toggle').addEventListener('click', () => sidebar.classList.toggle('open'));
document.querySelectorAll('[data-open-appointment]').forEach(button => button.addEventListener('click', () => appointmentModal.classList.add('open')));
document.getElementById('new-student').addEventListener('click', () => studentModal.classList.add('open'));
document.getElementById('new-service').addEventListener('click', () => serviceModal.classList.add('open'));
document.querySelectorAll('#new-report, #select-report-student').forEach(button => button.addEventListener('click', () => reportModal.classList.add('open')));
document.getElementById('new-workout').addEventListener('click', () => workoutModal.classList.add('open'));
document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', closeModals));
document.querySelectorAll('.modal-backdrop').forEach(modal => modal.addEventListener('click', event => {
  if (event.target === modal) closeModals();
}));

document.getElementById('appointment-date').value = new Date().toISOString().slice(0, 10);
document.getElementById('appointment-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Salvando...';
  try {
    const data = Object.fromEntries(new FormData(form));
    const result = await request('/api/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    form.reset();
    document.getElementById('appointment-date').value = new Date().toISOString().slice(0, 10);
    closeModals();
    showToast(result.message);
    loadDatabaseData();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Salvar agendamento';
  }
});

document.getElementById('student-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Cadastrando...';
  try {
    const data = Object.fromEntries(new FormData(form));
    const result = await request('/api/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    form.reset();
    closeModals();
    showToast(result.message);
    loadDatabaseData();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Cadastrar aluno';
  }
});

document.getElementById('service-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Cadastrando...';
  try {
    const result = await request('/api/services', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset();
    closeModals();
    showToast(result.message);
    loadDatabaseData();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Cadastrar serviço';
  }
});

document.getElementById('report-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Salvando...';
  try {
    const result = await request('/api/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset();
    closeModals();
    showToast(result.message);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Salvar relatório';
  }
});

document.getElementById('workout-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Salvando...';
  try {
    const result = await request('/api/workouts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset();
    closeModals();
    showToast(result.message);
    loadDatabaseData();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Salvar treino';
  }
});

document.getElementById('send-reminder').addEventListener('click', () => showToast('Lembrete enviado aos seus alunos ✓'));

const hash = location.hash.slice(1);
if ([...pages].some(page => page.id === hash)) showPage(hash);
const savedUser = JSON.parse(localStorage.getItem('fitflow_user') || 'null');
if (savedUser) {
  const profileName = document.querySelector('.profile-button span');
  if (profileName) profileName.textContent = savedUser.name.split(' ')[0];
  if (savedUser.role === 'aluno') {
    document.querySelector('.workout-nav-label').textContent = 'Meus treinos';
    document.getElementById('workouts-title').textContent = 'Meus treinos';
    document.getElementById('workouts-description').textContent = 'Veja as rotinas preparadas para você.';
    document.getElementById('new-workout').style.display = 'none';
    ['agenda', 'alunos', 'relatorios'].forEach(page => document.querySelector(`.nav-link[data-page="${page}"]`).style.display = 'none');
  }
}
loadDatabaseData();
