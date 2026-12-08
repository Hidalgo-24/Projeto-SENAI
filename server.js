const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const db = new DatabaseSync(path.join(ROOT, 'fitflow.db'));
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS professionals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    specialty TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professional_id INTEGER NOT NULL REFERENCES professionals(id),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    goal TEXT NOT NULL DEFAULT 'Condicionamento físico',
    status TEXT NOT NULL DEFAULT 'Ativo',
    started_at TEXT NOT NULL DEFAULT CURRENT_DATE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professional_id INTEGER NOT NULL REFERENCES professionals(id),
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    billing_unit TEXT NOT NULL DEFAULT 'aula',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professional_id INTEGER NOT NULL REFERENCES professionals(id),
    student_id INTEGER NOT NULL REFERENCES students(id),
    service_id INTEGER NOT NULL REFERENCES services(id),
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pendente',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS progress_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id),
    recorded_at TEXT NOT NULL DEFAULT CURRENT_DATE,
    weight REAL,
    body_fat REAL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('aluno', 'personal', 'assessoria')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS personal_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professional_id INTEGER NOT NULL REFERENCES professionals(id),
    plan_name TEXT NOT NULL DEFAULT 'Plano Personal',
    monthly_price REAL NOT NULL DEFAULT 80,
    status TEXT NOT NULL DEFAULT 'Ativo',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS workout_sheets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_by_user_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS workouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    professional_id INTEGER REFERENCES professionals(id) ON DELETE SET NULL,
    sheet_id INTEGER REFERENCES workout_sheets(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    instructions TEXT,
    status TEXT NOT NULL DEFAULT 'Ativo',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const count = table => db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get().total;
const today = new Date().toISOString().slice(0, 10);
const hashPassword = password => crypto.scryptSync(password, 'fitflow-salt-v1', 64).toString('hex');

if (!count('professionals')) {
  db.prepare('INSERT INTO professionals (name, email, specialty) VALUES (?, ?, ?)').run('Lucas Martins', 'lucas@fitflow.com', 'Personal trainer');
}

if (!count('students')) {
  const addStudent = db.prepare('INSERT INTO students (professional_id, name, email, phone, goal, started_at) VALUES (1, ?, ?, ?, ?, ?)');
  addStudent.run('Ana Souza', 'ana@email.com', '(11) 99999-1001', 'Treino funcional', today);
  addStudent.run('Rafael Costa', 'rafael@email.com', '(11) 99999-1002', 'Avaliação física', today);
  addStudent.run('Juliana Barbosa', 'juliana@email.com', '(11) 99999-1003', 'Hipertrofia', today);
  addStudent.run('Marcos Ferreira', 'marcos@email.com', '(11) 99999-1004', 'Consultoria online', today);
  addStudent.run('Camila Mendes', 'camila@email.com', '(11) 99999-1005', 'Treino funcional', today);
  addStudent.run('Pedro Oliveira', 'pedro@email.com', '(11) 99999-1006', 'Hipertrofia', today);
  addStudent.run('Larissa Silva', 'larissa@email.com', '(11) 99999-1007', 'Emagrecimento', today);
}

if (!count('services')) {
  const addService = db.prepare('INSERT INTO services (professional_id, name, description, price, billing_unit) VALUES (1, ?, ?, ?, ?)');
  addService.run('Treino presencial', 'Acompanhamento individual e objetivos personalizados.', 120, 'aula');
  addService.run('Consultoria online', 'Treinos, suporte e evolução onde o aluno estiver.', 249, 'mês');
  addService.run('Avaliação física', 'Análise completa para começar com segurança.', 150, 'avaliação');
  addService.run('Treino funcional', 'Treino dinâmico para força e condicionamento.', 110, 'aula');
}

if (!count('appointments')) {
  const addAppointment = db.prepare('INSERT INTO appointments (professional_id, student_id, service_id, appointment_date, appointment_time, status) VALUES (1, ?, ?, ?, ?, ?)');
  addAppointment.run(1, 4, today, '08:00', 'Confirmado');
  addAppointment.run(2, 3, today, '10:30', 'Confirmado');
  addAppointment.run(3, 1, today, '14:00', 'Pendente');
  addAppointment.run(4, 2, today, '16:30', 'Confirmado');
}

if (!count('users')) {
  const addUser = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  addUser.run('Assessoria FitFlow', 'assessoria@fitflow.com', hashPassword('123456'), 'assessoria');
  addUser.run('Lucas Martins', 'lucas@fitflow.com', hashPassword('123456'), 'personal');
  const studentsForUsers = db.prepare('SELECT name, email FROM students WHERE email IS NOT NULL').all();
  const createStudentUser = db.prepare('INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  studentsForUsers.forEach(student => createStudentUser.run(student.name, student.email, hashPassword('123456'), 'aluno'));
}

if (!count('personal_subscriptions')) {
  db.prepare('INSERT INTO personal_subscriptions (professional_id, plan_name, monthly_price, status) VALUES (1, ?, 80, ?)').run('Plano Personal', 'Ativo');
}

if (!count('workout_sheets')) {
  const admin = db.prepare("SELECT id FROM users WHERE role = 'assessoria' LIMIT 1").get();
  const addSheet = db.prepare('INSERT INTO workout_sheets (created_by_user_id, name, category, description) VALUES (?, ?, ?, ?)');
  addSheet.run(admin.id, 'Planilha de Hipertrofia', 'Ganho de peso', 'Modelo com progressão de carga para iniciantes.');
  addSheet.run(admin.id, 'Planilha de Corrida 5 km', 'Treino de corrida', 'Planilha semanal de corrida e recuperação.');
}

if (!count('workouts')) {
  const addWorkout = db.prepare('INSERT INTO workouts (student_id, professional_id, title, category, instructions) VALUES (?, 1, ?, ?, ?)');
  addWorkout.run(1, 'Funcional A', 'Treino funcional', '3 séries de 12 repetições; descanso de 60 segundos.');
  addWorkout.run(1, 'Corrida leve', 'Treino de corrida', '20 minutos em ritmo confortável.');
  addWorkout.run(3, 'Hipertrofia A', 'Ganho de peso', 'Foco em membros inferiores e progressão semanal.');
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload muito grande'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON inválido')); }
    });
  });
}

function userFromRequest(req) {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
  if (!token) return null;
  return db.prepare(`SELECT u.id, u.name, u.email, u.role FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > CURRENT_TIMESTAMP AND u.active = 1`).get(token) || null;
}

function requireRoles(req, res, roles) {
  const user = userFromRequest(req);
  if (!user) {
    json(res, 401, { error: 'Faça login para acessar esta área.' });
    return null;
  }
  if (!roles.includes(user.role)) {
    json(res, 403, { error: 'Seu perfil não tem permissão para esta operação.' });
    return null;
  }
  return user;
}

function professionalForUser(user) {
  return db.prepare('SELECT id, name, email FROM professionals WHERE lower(email) = lower(?)').get(user.email) || null;
}

function studentForUser(user) {
  return db.prepare('SELECT id, name, email FROM students WHERE lower(email) = lower(?)').get(user.email) || null;
}

function students() {
  return db.prepare('SELECT id, name, email, phone, goal, status, started_at FROM students WHERE professional_id = 1 ORDER BY id DESC').all();
}

function services() {
  return db.prepare('SELECT id, name, description, price, billing_unit FROM services WHERE professional_id = 1 AND active = 1 ORDER BY id').all();
}

function appointments(date) {
  const where = date ? 'AND a.appointment_date = ?' : '';
  const statement = db.prepare(`SELECT a.id, a.appointment_date AS date, a.appointment_time AS time, a.status, a.notes, s.name AS student_name, s.id AS student_id, sv.name AS service_name FROM appointments a JOIN students s ON s.id = a.student_id JOIN services sv ON sv.id = a.service_id WHERE a.professional_id = 1 ${where} ORDER BY a.appointment_date, a.appointment_time`);
  return date ? statement.all(date) : statement.all();
}

function dashboard() {
  const currentAppointments = appointments(today);
  const studentTotal = db.prepare("SELECT COUNT(*) AS total FROM students WHERE professional_id = 1 AND status = 'Ativo'").get().total;
  const completed = currentAppointments.filter(item => item.status === 'Confirmado').length;
  const revenue = db.prepare(`SELECT COALESCE(SUM(sv.price), 0) AS total FROM appointments a JOIN services sv ON sv.id = a.service_id WHERE a.professional_id = 1 AND substr(a.appointment_date, 1, 7) = substr(?, 1, 7) AND a.status <> 'Cancelado'`).get(today).total;
  return { today, students: studentTotal, appointments: currentAppointments, completed, revenue, recentStudents: students().slice(0, 3) };
}

async function api(req, res, url) {
  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    const body = await readBody(req);
    const user = db.prepare('SELECT id, name, email, password_hash, role FROM users WHERE lower(email) = lower(?) AND active = 1').get(body.email?.trim() || '');
    const providedHash = hashPassword(body.password || '');
    if (!user || !crypto.timingSafeEqual(Buffer.from(user.password_hash), Buffer.from(providedHash))) return json(res, 401, { error: 'E-mail ou senha inválidos.' });
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+8 hours'))").run(token, user.id);
    return json(res, 200, { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    const body = await readBody(req);
    if (!body.name?.trim() || !body.email?.trim() || String(body.password || '').length < 6) return json(res, 400, { error: 'Informe nome, e-mail e uma senha com pelo menos 6 caracteres.' });
    try {
      const userResult = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(body.name.trim(), body.email.trim().toLowerCase(), hashPassword(body.password), 'aluno');
      db.prepare('INSERT INTO students (professional_id, name, email, phone, goal) VALUES (1, ?, ?, ?, ?)').run(body.name.trim(), body.email.trim().toLowerCase(), body.phone?.trim() || null, body.goal?.trim() || 'Condicionamento físico');
      return json(res, 201, { id: Number(userResult.lastInsertRowid), message: 'Conta gratuita criada. Você já pode acessar seus treinos.' });
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) return json(res, 409, { error: 'Este e-mail já possui uma conta.' });
      throw error;
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return json(res, 200, { message: 'Sessão encerrada.' });
  }
  if (req.method === 'GET' && url.pathname === '/api/me') {
    const user = requireRoles(req, res, ['aluno', 'personal', 'assessoria']);
    if (!user) return;
    return json(res, 200, { user, plan: user.role === 'aluno' ? { name: 'Plano Aluno', price: 0 } : user.role === 'personal' ? { name: 'Plano Personal', price: 80 } : { name: 'Assessoria', price: 0 } });
  }
  if (req.method === 'GET' && url.pathname === '/api/workouts') {
    const user = requireRoles(req, res, ['aluno', 'personal', 'assessoria']);
    if (!user) return;
    let query = `SELECT w.*, s.name AS student_name, p.name AS professional_name, ws.name AS sheet_name FROM workouts w JOIN students s ON s.id = w.student_id LEFT JOIN professionals p ON p.id = w.professional_id LEFT JOIN workout_sheets ws ON ws.id = w.sheet_id`;
    const params = [];
    if (user.role === 'aluno') { const student = studentForUser(user); query += ' WHERE w.student_id = ?'; params.push(student?.id || -1); }
    if (user.role === 'personal') { const professional = professionalForUser(user); query += ' WHERE w.professional_id = ?'; params.push(professional?.id || -1); }
    query += ' ORDER BY w.updated_at DESC';
    return json(res, 200, db.prepare(query).all(...params));
  }
  if (req.method === 'GET' && url.pathname === '/api/worksheets') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    return json(res, 200, db.prepare('SELECT ws.*, u.name AS created_by FROM workout_sheets ws JOIN users u ON u.id = ws.created_by_user_id ORDER BY ws.created_at DESC').all());
  }
  if (req.method === 'GET' && url.pathname === '/api/personal-plan') {
    const user = requireRoles(req, res, ['personal']);
    if (!user) return;
    const professional = professionalForUser(user);
    return json(res, 200, db.prepare('SELECT plan_name, monthly_price, status FROM personal_subscriptions WHERE professional_id = ? ORDER BY id DESC LIMIT 1').get(professional.id));
  }
  if (req.method === 'GET' && url.pathname === '/api/professionals') {
    const user = requireRoles(req, res, ['assessoria']);
    if (!user) return;
    return json(res, 200, db.prepare('SELECT p.id, p.name, p.email, p.specialty, ps.plan_name, ps.monthly_price, ps.status FROM professionals p LEFT JOIN personal_subscriptions ps ON ps.professional_id = p.id ORDER BY p.name').all());
  }

  if (req.method === 'GET' && url.pathname === '/api/dashboard') return json(res, 200, dashboard());
  if (req.method === 'GET' && url.pathname === '/api/students') return json(res, 200, students());
  if (req.method === 'GET' && url.pathname === '/api/services') return json(res, 200, services());
  if (req.method === 'GET' && url.pathname === '/api/appointments') return json(res, 200, appointments(url.searchParams.get('date')));
  if (req.method === 'GET' && url.pathname === '/api/reports') return json(res, 200, db.prepare('SELECT r.*, s.name AS student_name FROM progress_reports r JOIN students s ON s.id = r.student_id ORDER BY r.recorded_at DESC').all());

  const body = await readBody(req);
  if (req.method === 'POST' && url.pathname === '/api/professionals') {
    const user = requireRoles(req, res, ['assessoria']);
    if (!user) return;
    if (!body.name?.trim() || !body.email?.trim() || String(body.password || '').length < 6) return json(res, 400, { error: 'Informe nome, e-mail e uma senha com pelo menos 6 caracteres.' });
    try {
      const professional = db.prepare('INSERT INTO professionals (name, email, specialty) VALUES (?, ?, ?)').run(body.name.trim(), body.email.trim().toLowerCase(), body.specialty?.trim() || 'Personal trainer');
      db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(body.name.trim(), body.email.trim().toLowerCase(), hashPassword(body.password), 'personal');
      db.prepare('INSERT INTO personal_subscriptions (professional_id, plan_name, monthly_price, status) VALUES (?, ?, 80, ?)').run(Number(professional.lastInsertRowid), 'Plano Personal', 'Ativo');
      return json(res, 201, { id: Number(professional.lastInsertRowid), message: 'Personal cadastrado no plano de R$ 80/mês.' });
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) return json(res, 409, { error: 'Este e-mail já está cadastrado.' });
      throw error;
    }
  }
  const workoutMatch = url.pathname.match(/^\/api\/workouts\/(\d+)$/);
  if (workoutMatch && req.method === 'PUT') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    if (!body.title?.trim() || !body.category?.trim()) return json(res, 400, { error: 'Informe nome e categoria do treino.' });
    db.prepare("UPDATE workouts SET title = ?, category = ?, instructions = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(body.title.trim(), body.category.trim(), body.instructions?.trim() || null, body.status || 'Ativo', Number(workoutMatch[1]));
    return json(res, 200, { message: 'Treino atualizado com sucesso.' });
  }
  if (workoutMatch && req.method === 'DELETE') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    db.prepare('DELETE FROM workouts WHERE id = ?').run(Number(workoutMatch[1]));
    return json(res, 200, { message: 'Treino excluído com sucesso.' });
  }
  const studentMatch = url.pathname.match(/^\/api\/students\/(\d+)$/);
  if (studentMatch && req.method === 'PUT') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    if (!body.name?.trim()) return json(res, 400, { error: 'Informe o nome do aluno.' });
    db.prepare('UPDATE students SET name = ?, email = ?, phone = ?, goal = ?, status = ? WHERE id = ?').run(body.name.trim(), body.email?.trim() || null, body.phone?.trim() || null, body.goal?.trim() || 'Condicionamento físico', body.status || 'Ativo', Number(studentMatch[1]));
    return json(res, 200, { message: 'Aluno atualizado com sucesso.' });
  }
  if (studentMatch && req.method === 'DELETE') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    db.prepare('DELETE FROM students WHERE id = ?').run(Number(studentMatch[1]));
    return json(res, 200, { message: 'Aluno excluído com sucesso.' });
  }
  const serviceMatch = url.pathname.match(/^\/api\/services\/(\d+)$/);
  if (serviceMatch && req.method === 'PUT') {
    const user = requireRoles(req, res, ['personal']);
    if (!user) return;
    if (!body.name?.trim() || Number(body.price) < 0) return json(res, 400, { error: 'Informe nome e preço do serviço.' });
    db.prepare('UPDATE services SET name = ?, description = ?, price = ?, billing_unit = ? WHERE id = ?').run(body.name.trim(), body.description?.trim() || null, Number(body.price), body.billing_unit || 'aula', Number(serviceMatch[1]));
    return json(res, 200, { message: 'Serviço atualizado com sucesso.' });
  }
  if (serviceMatch && req.method === 'DELETE') {
    const user = requireRoles(req, res, ['personal']);
    if (!user) return;
    db.prepare('UPDATE services SET active = 0 WHERE id = ?').run(Number(serviceMatch[1]));
    return json(res, 200, { message: 'Serviço removido com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/workouts') {
    const user = requireRoles(req, res, ['personal', 'assessoria']);
    if (!user) return;
    if (!body.student_id || !body.title?.trim() || !body.category?.trim()) return json(res, 400, { error: 'Informe aluno, nome e categoria do treino.' });
    const professional = user.role === 'personal' ? professionalForUser(user) : null;
    const result = db.prepare('INSERT INTO workouts (student_id, professional_id, sheet_id, title, category, instructions) VALUES (?, ?, ?, ?, ?, ?)').run(Number(body.student_id), professional?.id || null, body.sheet_id || null, body.title.trim(), body.category.trim(), body.instructions?.trim() || null);
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Treino cadastrado com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/worksheets') {
    const user = requireRoles(req, res, ['assessoria']);
    if (!user) return;
    if (!body.name?.trim() || !body.category?.trim()) return json(res, 400, { error: 'Informe nome e categoria da planilha.' });
    const result = db.prepare('INSERT INTO workout_sheets (created_by_user_id, name, category, description) VALUES (?, ?, ?, ?)').run(user.id, body.name.trim(), body.category.trim(), body.description?.trim() || null);
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Planilha cadastrada com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/students') {
    if (!body.name?.trim()) return json(res, 400, { error: 'Informe o nome do aluno.' });
    const result = db.prepare('INSERT INTO students (professional_id, name, email, phone, goal) VALUES (1, ?, ?, ?, ?)').run(body.name.trim(), body.email?.trim() || null, body.phone?.trim() || null, body.goal?.trim() || 'Condicionamento físico');
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Aluno cadastrado com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/services') {
    if (!body.name?.trim() || Number(body.price) < 0) return json(res, 400, { error: 'Informe nome e preço do serviço.' });
    const result = db.prepare('INSERT INTO services (professional_id, name, description, price, billing_unit) VALUES (1, ?, ?, ?, ?)').run(body.name.trim(), body.description?.trim() || null, Number(body.price), body.billing_unit?.trim() || 'aula');
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Serviço cadastrado com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/appointments') {
    if (!body.student_id || !body.service_id || !body.date || !body.time) return json(res, 400, { error: 'Preencha aluno, serviço, data e horário.' });
    const result = db.prepare('INSERT INTO appointments (professional_id, student_id, service_id, appointment_date, appointment_time, status, notes) VALUES (1, ?, ?, ?, ?, ?, ?)').run(Number(body.student_id), Number(body.service_id), body.date, body.time, 'Pendente', body.notes?.trim() || null);
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Agendamento registrado com sucesso.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/reports') {
    if (!body.student_id) return json(res, 400, { error: 'Selecione um aluno.' });
    const result = db.prepare('INSERT INTO progress_reports (student_id, recorded_at, weight, body_fat, notes) VALUES (?, ?, ?, ?, ?)').run(Number(body.student_id), body.recorded_at || today, body.weight || null, body.body_fat || null, body.notes?.trim() || null);
    return json(res, 201, { id: Number(result.lastInsertRowid), message: 'Relatório salvo com sucesso.' });
  }
  return json(res, 404, { error: 'Rota não encontrada.' });
}

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = path.resolve(ROOT, `.${requested}`);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return res.writeHead(404).end('Página não encontrada');
    res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error(error);
    json(res, 500, { error: error.message || 'Erro interno do servidor.' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`FitFlow rodando em http://localhost:${PORT}`));
}

module.exports = { server, db };
