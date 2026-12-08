'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import extra from './extra.module.css';

const agenda = [
  ['08:00', 'Ana Souza', 'Treino funcional', 'blue'],
  ['10:30', 'Rafael Costa', 'Avaliação física', 'orange'],
  ['14:00', 'Juliana Barbosa', 'Treino de musculação', 'pink'],
  ['16:30', 'Marcos Ferreira', 'Consultoria online', 'mint'],
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('inicio');
  const [notice, setNotice] = useState('');
  const [records, setRecords] = useState({ students: [], trainers: [], sheets: [], evolutions: [] });
  const [editor, setEditor] = useState(null);
  useEffect(() => {
    const saved = localStorage.getItem('fitflow-user');
    if (!saved) router.replace('/login');
    else setUser(JSON.parse(saved));
  }, [router]);

  async function loadRecords() {
    const resources = ['students', 'trainers', 'sheets', 'evolutions'];
    const responses = await Promise.all(resources.map(resource => fetch(`/api/management/${resource}`).then(response => response.json())));
    setRecords(Object.fromEntries(resources.map((resource, index) => [resource, responses[index]])));
  }
  useEffect(() => { loadRecords().catch(() => setNotice('Não foi possível carregar os cadastros.')); }, []);

  function logout() { localStorage.removeItem('fitflow-user'); router.push('/'); }
  if (!user) return null;
  const isAluno = user.role === 'aluno';
  const menus = {
    aluno: [['inicio', '⌂', 'Visão geral'], ['corrida', '◷', 'Planilha de corrida'], ['musculacao', '◌', 'Planilha de musculação'], ['evolucao', '⌁', 'Minha evolução']],
    personal: [['inicio', '⌂', 'Visão geral'], ['alunos', '◌', 'Meus alunos'], ['planilhas', '⌁', 'Planilhas'], ['evolucao', '▧', 'Evolução'], ['disponibilidade', '◷', 'Disponibilidade']],
    assessoria: [['inicio', '⌂', 'Visão geral'], ['alunos', '◌', 'Alunos corredores'], ['planilhas', '⌁', 'Planilhas de corrida'], ['evolucao', '▧', 'Evolução dos alunos']],
    academia: [['inicio', '⌂', 'Visão geral'], ['alunos', '◌', 'Alunos'], ['personais', '♙', 'Personal trainers'], ['planilhas', '⌁', 'Planilhas de musculação'], ['evolucao', '▧', 'Evolução']],
  };
  const menu = menus[user.role] || menus.aluno;
  const roleLabel = { aluno: 'Aluno', personal: 'Personal trainer', assessoria: 'Assessoria de corrida', academia: 'Academia' }[user.role];
  const notify = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2600); };
  async function saveRecord(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    const url = editor.item ? `/api/management/${editor.resource}/${editor.item.id}` : `/api/management/${editor.resource}`;
    const response = await fetch(url, { method: editor.item ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) return notify(data.error || 'Não foi possível salvar.');
    setEditor(null); notify(data.message); loadRecords();
  }
  async function removeRecord(resource, item) {
    if (!window.confirm(`Excluir ${item.name || item.title}?`)) return;
    const response = await fetch(`/api/management/${resource}/${item.id}`, { method: 'DELETE' });
    const data = await response.json();
    notify(data.message || data.error); loadRecords();
  }
  return <main className={`${styles.app} figmaDashboard`}>
    <aside className={styles.sidebar}>
      <div className={styles.brand}><span className={styles.mark}><i /><i /><i /></span>fit<span>flow</span></div>
      <div className={styles.profile}><span>{user.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</span><div><b>{user.name}</b><small>{roleLabel}</small></div></div>
      <nav>{menu.map(([key, icon, label]) => <button key={key} onClick={() => setTab(key)} className={`${extra.navButton} ${tab === key ? extra.navSelected : ''}`}>{icon} {label}</button>)}</nav>
      <button onClick={logout}>Sair da conta</button>
    </aside>
    <section className={styles.content}>
      <header><div><p>SEGUNDA-FEIRA, 24 DE AGOSTO</p><h1>Olá, {user.name.split(' ')[0]} <span>👋</span></h1><small>{isAluno ? 'Confira suas planilhas e acompanhe sua evolução.' : 'Aqui está um resumo da sua operação.'}</small></div><div className={styles.headerRight}><i>♧</i><b>{roleLabel}</b></div></header>
      {notice && <div className={extra.notice}>{notice}</div>}
      {isAluno ? <AlunoView tab={tab} onAction={notify} records={records} /> : <ManagementView role={user.role} tab={tab} onAction={notify} records={records} onCreate={resource => setEditor({ resource, item: null, role: user.role })} onEdit={(resource, item) => setEditor({ resource, item, role: user.role })} onDelete={removeRecord}/>} 
      {editor && (editor.resource === 'sheets' ? <SheetEditModal editor={editor} onClose={() => setEditor(null)} onSubmit={saveRecord}/> : <EditModal editor={editor} onClose={() => setEditor(null)} onSubmit={saveRecord}/>)} 
    </section>
  </main>;
}

function AlunoView({ tab, onAction, records }) {
  if (tab === 'corrida') { const sheets = records.sheets.filter(item => normalizedModality(item.modality) === 'corrida'); return <><PageTitle title="Planilha de corrida" text="Rotinas disponibilizadas pela sua assessoria de corrida." action="Marcar treino concluído" onAction={onAction}/><div className={styles.workouts}>{sheets.map(item => <Workout key={item.id} title={item.title} category="CORRIDA" text={item.description || 'Planilha de corrida sem descrição.'} detail="Ver treino →" onClick={() => onAction('Planilha de corrida aberta.')}/>)}</div></>; }
  if (tab === 'musculacao') { const sheets = records.sheets.filter(item => normalizedModality(item.modality) === 'musculacao'); return <><PageTitle title="Planilha de musculação" text="Rotinas disponibilizadas pela academia e pelo personal." action="Marcar treino concluído" onAction={onAction}/><div className={styles.workouts}>{sheets.map(item => <Workout key={item.id} title={item.title} category="MUSCULAÇÃO" text={item.description || 'Planilha de musculação sem descrição.'} detail="Ver treino →" onClick={() => onAction('Planilha de musculação aberta.')}/>)}</div></>; }
  if (tab === 'evolucao') return <><PageTitle title="Minha evolução" text="Acompanhe a constância da sua rotina."/><section className={styles.card}><div className={styles.chart}><i /><i /><i /><svg viewBox="0 0 500 180" preserveAspectRatio="none"><path d="M0 148 C60 130 80 134 120 113 S190 113 225 90 S280 94 330 65 S430 55 500 19 L500 180 L0 180Z"/><path d="M0 148 C60 130 80 134 120 113 S190 113 225 90 S280 94 330 65 S430 55 500 19"/></svg><footer><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span></footer></div><div className={styles.chartStats}><span>Treinos concluídos <b>18</b></span><span>Frequência média <b>89%</b></span></div></section></>;
  return <><section className={styles.welcome}><div><span>ÁREA DO ALUNO · GRÁTIS</span><h2>Suas planilhas estão<br />prontas para você.</h2><p>Corrida da assessoria e musculação da academia no mesmo lugar.</p><button onClick={() => onAction('Planilha de corrida selecionada.')}>Ver treino de hoje <b>→</b></button></div><div className={styles.rings}>◌</div></section><div className={styles.sectionTitle}><div><h2>Planilhas disponíveis</h2><p>Rotinas preparadas para sua evolução</p></div><a>Ver todas →</a></div><div className={styles.workouts}><article><span>CORRIDA</span><h3>Planilha de corrida</h3><p>Ritmo, intervalado e longão com a assessoria.</p><small>Ver planilha →</small></article><article><span>MUSCULAÇÃO</span><h3>Planilha de musculação</h3><p>Treino A e B disponibilizados pela academia.</p><small>Ver planilha →</small></article><article><span>EVOLUÇÃO</span><h3>Seu progresso</h3><p>Acompanhe frequência, consistência e metas.</p><small>Ver evolução →</small></article></div></>;
}

function normalizedModality(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

function ManagementView({ role, tab, onAction, records, onCreate, onEdit, onDelete }) {
  const scopedStudents = records.students.filter(item => role === 'assessoria' ? item.category === 'Assessoria de corrida' : item.category === 'Academia');
  const roleContent = {
    personal: {
      title: 'Personal trainer', intro: 'Gerencie seus alunos e consulte as planilhas da academia.',
      stats: [['Meus alunos', '18'], ['Planilhas ativas', '12'], ['Horários disponíveis', '08'], ['Treinos hoje', '05']],
    },
    assessoria: {
      title: 'Assessoria de corrida', intro: 'Distribua planilhas e acompanhe a evolução dos seus corredores.',
      stats: [['Alunos corredores', '42'], ['Planilhas de corrida', '8'], ['Treinos da semana', '126'], ['Evoluções registradas', '37']],
    },
    academia: {
      title: 'Academia', intro: 'Administre alunos, personais e planilhas de musculação.',
      stats: [['Alunos ativos', '126'], ['Personal trainers', '8'], ['Planilhas ativas', '14'], ['Avaliações hoje', '06']],
    },
  }[role];
  if (tab === 'alunos') return <><PageTitle title={role === 'assessoria' ? 'Alunos corredores' : 'Alunos da academia'} text="Cadastros ativos e acompanhamento da operação." action="Cadastrar aluno" onAction={() => onCreate('students')}/><section className={styles.card}>{scopedStudents.map(item => <Student key={item.id} item={item} goal={role === 'assessoria' ? `${item.evolution || 'Planilha de corrida'} · ${item.availability || 'horário livre'}` : `${item.category} · ${item.availability || 'sem horário informado'}`} onEdit={() => onEdit('students', item)} onDelete={() => onDelete('students', item)}/>)}</section></>;
  if (tab === 'personais') return <><PageTitle title="Personal trainers" text="Profissionais cadastrados pela academia." action="Cadastrar personal" onAction={() => onCreate('trainers')}/><section className={styles.card}>{records.trainers.map(item => <Student key={item.id} item={item} goal={item.specialty} onEdit={() => onEdit('trainers', item)} onDelete={() => onDelete('trainers', item)}/>)}</section></>;
  if (tab === 'planilhas') {
    const expectedModality = role === 'assessoria' ? 'corrida' : 'musculacao';
    const sheets = records.sheets.filter(item => normalizedModality(item.modality) === expectedModality);
    return <><PageTitle title={role === 'assessoria' ? 'Planilhas de corrida' : 'Planilhas de musculação'} text={role === 'assessoria' ? 'Disponibilize rotinas para os alunos da assessoria.' : role === 'personal' ? 'Consulte as planilhas disponibilizadas pela academia.' : 'Organize as fichas de treino da academia.'} action={role === 'personal' ? null : 'Cadastrar planilha'} onAction={() => onCreate('sheets')}/><div className={styles.workouts}>{sheets.map(item => <Workout key={item.id} title={item.title} category={item.modality} text={item.description || 'Planilha sem descrição.'} detail={role === 'personal' ? 'Visualizar planilha →' : 'Editar planilha →'} onClick={role === 'personal' ? () => onAction('Planilha aberta para visualização.') : () => onEdit('sheets', item)} onDelete={role === 'personal' ? null : () => onDelete('sheets', item)}/>)}</div></>;
  }
  if (tab === 'disponibilidade') return <><PageTitle title="Disponibilidade dos alunos" text="Consulte quando cada aluno da academia estará disponível."/><section className={styles.card}>{scopedStudents.map(item => <Student key={item.id} item={item} goal={`Disponível: ${item.availability || 'não informado'}`} onEdit={() => onEdit('students', item)} />)}</section></>;
  if (tab === 'evolucao') { const track = role === 'assessoria' ? 'Assessoria de corrida' : 'Academia'; const title = role === 'assessoria' ? 'Evolução dos corredores' : 'Evolução da academia'; return <><PageTitle title={title} text={role === 'assessoria' ? 'Registre o pace inicial e atual de cada corredor.' : 'Registre peso e massa muscular inicial e atual.'} action="Registrar evolução" onAction={() => onCreate('evolutions')}/><div className={extra.evolutionGrid}>{records.evolutions.filter(item => item.track === track).map(item => <Evolution key={item.id} item={item} onEdit={() => onEdit('evolutions', item)} onDelete={() => onDelete('evolutions', item)}/>)}</div></>; }
  if (tab === 'relatorios') return <><PageTitle title="Relatórios" text="Dados para acompanhar a evolução dos alunos." action="Criar relatório" onAction={onAction}/><section className={extra.empty}><span>↗</span><h2>Relatórios de evolução</h2><p>Selecione um aluno para registrar medidas e metas do novo ciclo.</p><button onClick={() => onAction('Seleção de aluno aberta.')}>Selecionar aluno</button></section></>;
  if (tab === 'agenda') return <><PageTitle title="Agenda" text="Organize todos os atendimentos da assessoria." action="Novo agendamento" onAction={onAction}/><section className={styles.card}>{agenda.map(([hour, name, type, color]) => <div className={styles.event} key={name}><time>{hour}</time><div className={styles[color]}><b>{name}</b><span>{type}</span><small>Confirmado</small></div></div>)}</section></>;
  return <><section className={styles.welcome}><div><span>{roleContent.title.toUpperCase()}</span><h2>{roleContent.title}<br />em movimento.</h2><p>{roleContent.intro}</p><button onClick={() => onAction('Atalho de cadastro aberto.')}>Novo cadastro <b>→</b></button></div><div className={styles.rings}>◌</div></section><div className={styles.stats}>{roleContent.stats.map(([label, value], index) => <Metric key={label} label={label} value={value} detail={index === 0 ? 'atualizado hoje' : 'em acompanhamento'} color={['coral', 'orange', 'purple', 'mint'][index]}/>)}</div></>;
  /* eslint-disable no-unreachable */
  if (tab === 'agenda') return <><PageTitle title="Agenda" text="Organize todos os atendimentos da assessoria." action="Novo agendamento" onAction={onAction}/><section className={styles.card}>{agenda.map(([hour, name, type, color]) => <div className={styles.event} key={name}><time>{hour}</time><div className={styles[color]}><b>{name}</b><span>{type}</span><small>Confirmado</small></div></div>)}</section></>;
  if (tab === 'alunos') return <><PageTitle title="Alunos" text="Cadastros ativos e acompanhamento da assessoria." action="Cadastrar aluno" onAction={onAction}/><section className={styles.card}><Student name="Ana Souza" goal="Treino funcional · 3x por semana"/><Student name="Rafael Costa" goal="Hipertrofia · 4x por semana"/><Student name="Juliana Barbosa" goal="Emagrecimento · 3x por semana"/><Student name="Marcos Ferreira" goal="Corrida · 2x por semana"/></section></>;
  if (tab === 'treinos') return <><PageTitle title="Treinos e planilhas" text="Gerencie fichas, planilhas e rotinas dos alunos." action="Cadastrar treino" onAction={onAction}/><div className={styles.workouts}><Workout title="Planilha de hipertrofia" category="PLANILHA" text="Modelo com progressão de carga para iniciantes." detail="Editar planilha →" onClick={() => onAction('Editor de planilhas aberto.')}/><Workout title="Corrida 5 km" category="PLANILHA" text="Rotina semanal de corrida, mobilidade e recuperação." detail="Editar planilha →" onClick={() => onAction('Editor de planilhas aberto.')}/><Workout title="Treino funcional A" category="TREINO ATIVO" text="Rotina atribuída para Ana Souza." detail="Editar treino →" onClick={() => onAction('Editor de treino aberto.')}/></div></>;
  if (tab === 'relatorios') return <><PageTitle title="Relatórios" text="Dados para acompanhar a evolução dos alunos." action="Criar relatório" onAction={onAction}/><section className={extra.empty}><span>↗</span><h2>Relatórios de evolução</h2><p>Selecione um aluno para registrar medidas e metas do novo ciclo.</p><button onClick={() => onAction('Seleção de aluno aberta.')}>Selecionar aluno</button></section></>;
  return <><div className={styles.stats}><Metric label="Alunos ativos" value="42" detail="↑ 8,5% este mês" color="coral"/><Metric label="Treinos hoje" value="06" detail="3 concluídos" color="orange"/><Metric label="Personais" value="08" detail="2 novos este mês" color="purple"/><Metric label="Planilhas ativas" value="14" detail="para toda assessoria" color="mint"/></div><div className={styles.grid}><section className={styles.card}><div className={styles.cardTitle}><div><h2>Agenda de hoje</h2><p>24 de agosto</p></div><a>Ver agenda completa →</a></div>{agenda.map(([hour, name, type, color]) => <div className={styles.event} key={name}><time>{hour}</time><div className={styles[color]}><b>{name}</b><span>{type}</span><small>Confirmado</small></div></div>)}</section><section className={styles.card}><div className={styles.cardTitle}><div><h2>Evolução dos alunos</h2><p>Últimos 6 meses</p></div><button>Peso⌄</button></div><div className={styles.chart}><i /><i /><i /><svg viewBox="0 0 500 180" preserveAspectRatio="none"><path d="M0 145 C50 137 70 130 103 115 S160 113 190 95 S242 97 276 70 S335 77 370 51 S435 54 500 16 L500 180 L0 180Z"/><path d="M0 145 C50 137 70 130 103 115 S160 113 190 95 S242 97 276 70 S335 77 370 51 S435 54 500 16"/></svg><footer><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span></footer></div><div className={styles.chartStats}><span>Alunos em evolução <b>89%</b></span><span>Meta alcançada <b>76%</b></span></div></section></div></>;
}

function Metric({ label, value, detail, color }) { return <article className={styles.metric}><i className={styles[color]}>◌</i><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>; }
function PageTitle({ title, text, action, onAction }) { return <div className={extra.pageTitle}><div><h2>{title}</h2><p>{text}</p></div>{action && <button onClick={() => onAction(`${action}: funcionalidade preparada para o próximo cadastro.`)}>+ {action}</button>}</div>; }
function Workout({ title, category, text, detail, onClick, onDelete }) { return <article><span>{category}</span><h3>{title}</h3><p>{text}</p><small className={onClick ? extra.clickable : ''} onClick={onClick}>{detail}</small>{onDelete && <button className={extra.remove} onClick={onDelete}>Excluir</button>}</article>; }
function Student({ item, goal, onEdit, onDelete }) { const name = item.name; return <div className={extra.student}><i>{name.split(' ').map(part => part[0]).join('')}</i><div><b>{name}</b><span>{goal}</span></div>{onEdit && <button onClick={onEdit}>Editar</button>}{onDelete && <button className={extra.deleteButton} onClick={onDelete}>Excluir</button>}</div>; }

const formConfig = {
  students: { title: 'Aluno', fields: [['name', 'Nome completo'], ['email', 'E-mail'], ['phone', 'Telefone'], ['category', 'Categoria (Academia ou Assessoria)'], ['availability', 'Disponibilidade'], ['evolution', 'Meta ou evolução']] },
  trainers: { title: 'Personal trainer', fields: [['name', 'Nome completo'], ['email', 'E-mail'], ['specialty', 'Especialidade']] },
  sheets: { title: 'Planilha', fields: [['title', 'Nome da planilha'], ['modality', 'Modalidade (Corrida ou Musculação)'], ['description', 'Descrição']] },
  evolutions: { title: 'Evolução', fields: [['student_name', 'Nome do aluno'], ['track', 'Área (Academia ou Assessoria de corrida)'], ['period', 'Período de comparação']] },
};

function Evolution({ item, onEdit, onDelete }) {
  const isRunning = item.track === 'Assessoria de corrida';
  return <article className={extra.evolution}><span>{isRunning ? 'ASSESSORIA DE CORRIDA' : 'ACADEMIA'}</span><h3>{item.student_name}</h3><p>{isRunning ? <>Pace 4 km: <b>{item.initial_pace || '—'}</b> → <b>{item.current_pace || '—'}</b></> : <>Peso: <b>{item.initial_weight || '—'}</b> → <b>{item.current_weight || '—'}</b><br />Massa muscular: <b>{item.initial_muscle || '—'}</b> → <b>{item.current_muscle || '—'}</b></>}</p><small>Comparação: {item.period}</small><div><button onClick={onEdit}>Editar</button><button onClick={onDelete}>Excluir</button></div></article>;
}

function SheetEditModal({ editor, onClose, onSubmit }) {
  const isEditing = Boolean(editor.item);
  const defaultModality = editor.item?.modality || (editor.role === 'assessoria' ? 'Corrida' : 'Musculação');
  return <div className={extra.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <form className={extra.modal} onSubmit={onSubmit}>
      <button type="button" className={extra.close} onClick={onClose}>×</button>
      <span>{isEditing ? '✎' : '+'}</span>
      <h2>{isEditing ? 'Editar planilha' : 'Cadastrar planilha'}</h2>
      <p>Defina os dados e a modalidade da planilha.</p>
      <label>Nome da planilha<input name="title" defaultValue={editor.item?.title || ''} required /></label>
      <label>Categoria da planilha
        <select name="modality" defaultValue={defaultModality} required>
          <option value="Corrida">Corrida</option>
          <option value="Musculação">Musculação</option>
        </select>
      </label>
      <label>Descrição<textarea name="description" defaultValue={editor.item?.description || ''} /></label>
      <button className={extra.save} type="submit">{isEditing ? 'Salvar alterações' : 'Cadastrar planilha'}</button>
    </form>
  </div>;
}

function EditModal({ editor, onClose, onSubmit }) {
  const config = formConfig[editor.resource];
  const isEditing = Boolean(editor.item);
  const isRunningEvolution = editor.resource === 'evolutions' && editor.role === 'assessoria';
  const evolutionFields = isRunningEvolution ? [['student_name', 'Nome do aluno'], ['track', 'Área'], ['initial_pace', 'Pace inicial em 4 km'], ['current_pace', 'Pace atual em 4 km'], ['period', 'Período de comparação']] : [['student_name', 'Nome do aluno'], ['track', 'Área'], ['initial_weight', 'Peso inicial'], ['current_weight', 'Peso atual'], ['initial_muscle', 'Massa muscular inicial'], ['current_muscle', 'Massa muscular atual'], ['period', 'Período de comparação']];
  const fields = editor.resource === 'evolutions' ? evolutionFields : config.fields;
  const defaultValue = field => editor.item?.[field] || (field === 'category' ? (editor.role === 'assessoria' ? 'Assessoria de corrida' : 'Academia') : field === 'track' ? (editor.role === 'assessoria' ? 'Assessoria de corrida' : 'Academia') : field === 'period' ? '2 meses' : '');
  return <div className={extra.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><form className={extra.modal} onSubmit={onSubmit}><button type="button" className={extra.close} onClick={onClose}>×</button><span>{isEditing ? '✎' : '+'}</span><h2>{isEditing ? `Editar ${config.title}` : `Cadastrar ${config.title}`}</h2><p>Preencha os dados para salvar no sistema.</p>{fields.map(([field, label]) => <label key={field}>{label}{field === 'description' || field === 'evolution' ? <textarea name={field} defaultValue={defaultValue(field)} /> : <input name={field} defaultValue={defaultValue(field)} required={field === fields[0][0]} />}</label>)}<button className={extra.save} type="submit">{isEditing ? 'Salvar alterações' : `Cadastrar ${config.title}`}</button></form></div>;
}
