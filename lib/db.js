import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbPath = path.join(process.cwd(), 'data', 'fitflow-next-v3.db');
const globalForDb = globalThis;
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

function passwordHash(password) {
  return crypto.scryptSync(password, 'fitflow-next-salt', 64).toString('hex');
}

function initialize() {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('aluno', 'personal', 'assessoria', 'academia')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS workout_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      category TEXT NOT NULL DEFAULT 'Academia',
      availability TEXT,
      evolution TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      specialty TEXT NOT NULL DEFAULT 'Musculação',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sheets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      modality TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS evolutions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_name TEXT NOT NULL,
      track TEXT NOT NULL,
      initial_weight TEXT,
      current_weight TEXT,
      initial_muscle TEXT,
      current_muscle TEXT,
      initial_pace TEXT,
      current_pace TEXT,
      period TEXT NOT NULL DEFAULT '2 meses',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const total = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  if (!total) {
    const add = db.prepare('INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)');
    add.run('aluno', passwordHash('aluno123'), 'Aluno FitFlow', 'aluno');
    add.run('personal', passwordHash('personal123'), 'Lucas Martins', 'personal');
    add.run('assessoria', passwordHash('assessoria123'), 'Assessoria Run+', 'assessoria');
    add.run('academia', passwordHash('academia123'), 'Academia Movimento', 'academia');
    const workout = db.prepare('INSERT INTO workout_catalog (title, category, description) VALUES (?, ?, ?)');
    workout.run('Musculação A', 'Planilha de musculação', 'Treino de membros inferiores com progressão de carga.');
    workout.run('Corrida leve', 'Planilha de corrida', '20 minutos em ritmo confortável para ganho de resistência.');
    const addStudent = db.prepare('INSERT INTO students (name, email, phone, category, availability, evolution) VALUES (?, ?, ?, ?, ?, ?)');
    addStudent.run('Ana Souza', 'ana@email.com', '(11) 99999-1001', 'Assessoria de corrida', 'Segunda e quarta · 18h', 'Meta: corrida 5 km');
    addStudent.run('Rafael Costa', 'rafael@email.com', '(11) 99999-1002', 'Academia', 'Terça e quinta · 07h', 'Meta: hipertrofia');
    addStudent.run('Juliana Barbosa', 'juliana@email.com', '(11) 99999-1003', 'Academia', 'Segunda, quarta e sexta · 12h', 'Meta: emagrecimento');
    const addTrainer = db.prepare('INSERT INTO trainers (name, email, specialty) VALUES (?, ?, ?)');
    addTrainer.run('Lucas Martins', 'lucas@fitflow.com', 'Musculação e condicionamento');
    addTrainer.run('Carla Oliveira', 'carla@fitflow.com', 'Hipertrofia e força');
    const addSheet = db.prepare('INSERT INTO sheets (title, modality, description) VALUES (?, ?, ?)');
    addSheet.run('Corrida 5 km', 'Corrida', 'Planilha semanal com intervalado, ritmo e longão.');
    addSheet.run('Musculação A', 'Musculação', 'Inferiores: agachamento, leg press e posterior.');
  }
  const evolutionTotal = db.prepare('SELECT COUNT(*) AS total FROM evolutions').get().total;
  if (!evolutionTotal) {
    const addEvolution = db.prepare('INSERT INTO evolutions (student_name, track, initial_weight, current_weight, initial_muscle, current_muscle, initial_pace, current_pace, period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    addEvolution.run('Rafael Costa', 'Academia', '86 kg', '83 kg', '32%', '35%', null, null, '2 meses');
    addEvolution.run('Ana Souza', 'Assessoria de corrida', null, null, null, null, '7:00 min/km', '6:15 min/km', '2 meses');
  }
  return db;
}

export const db = globalForDb.fitflowNextDb ?? initialize();
if (process.env.NODE_ENV !== 'production') globalForDb.fitflowNextDb = db;

export function verifyLogin(username, password) {
  const user = db.prepare('SELECT id, username, password_hash, name, role FROM users WHERE username = ?').get(username);
  if (!user || user.password_hash !== passwordHash(password)) return null;
  return { id: user.id, username: user.username, name: user.name, role: user.role };
}

const resources = {
  students: { table: 'students', fields: ['name', 'email', 'phone', 'category', 'availability', 'evolution'] },
  trainers: { table: 'trainers', fields: ['name', 'email', 'specialty'] },
  sheets: { table: 'sheets', fields: ['title', 'modality', 'description'] },
  evolutions: { table: 'evolutions', fields: ['student_name', 'track', 'initial_weight', 'current_weight', 'initial_muscle', 'current_muscle', 'initial_pace', 'current_pace', 'period'] },
};

function resourceConfig(resource) {
  const config = resources[resource];
  if (!config) throw new Error('Recurso inválido.');
  return config;
}

export function listRecords(resource) {
  const { table } = resourceConfig(resource);
  return db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all();
}

function canonicalSheetModality(value) {
  const normalized = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  return normalized === 'corrida' ? 'Corrida' : 'Musculação';
}

export function createRecord(resource, payload) {
  const { table, fields } = resourceConfig(resource);
  if (!payload[fields[0]]?.trim()) throw new Error('Preencha o nome ou título do cadastro.');
  const values = fields.map(field => payload[field]?.trim() || null);
  if (resource === 'sheets') values[fields.indexOf('modality')] = canonicalSheetModality(values[fields.indexOf('modality')]);
  const placeholders = fields.map(() => '?').join(', ');
  const result = db.prepare(`INSERT INTO ${table} (${fields.join(', ')}) VALUES (${placeholders})`).run(...values);
  return Number(result.lastInsertRowid);
}

export function updateRecord(resource, id, payload) {
  const { table, fields } = resourceConfig(resource);
  if (!payload[fields[0]]?.trim()) throw new Error('Preencha o nome ou título do cadastro.');
  const values = fields.map(field => payload[field]?.trim() || null);
  if (resource === 'sheets') values[fields.indexOf('modality')] = canonicalSheetModality(values[fields.indexOf('modality')]);
  db.prepare(`UPDATE ${table} SET ${fields.map(field => `${field} = ?`).join(', ')} WHERE id = ?`).run(...values, Number(id));
}

export function deleteRecord(resource, id) {
  const { table } = resourceConfig(resource);
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(Number(id));
}
