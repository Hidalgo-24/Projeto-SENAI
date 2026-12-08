import Link from 'next/link';
import styles from './page.module.css';

const features = [
  ['Aluno', 'Planilhas de corrida e musculação, além de evolução.'],
  ['Personal', 'Alunos, planilhas e disponibilidade da academia.'],
  ['Assessoria', 'Planilhas de corrida, alunos e evolução de cada atleta.'],
  ['Academia', 'Alunos, personal trainers e planilhas de musculação.'],
];

const plans = [
  { name: 'Plano Aluno', label: 'Grátis', price: 'R$ 0,00/mês', items: ['Agendar seus treinos.', 'Receber notificações.', 'Ver sua evolução.'] },
  { name: 'Consultoria Plano Personal', label: '', price: 'R$ 99,99/mês', items: ['Gerenciar seus alunos e personais.', 'Gerar planilhas de treino.', 'Postar os relatórios de evolução.'] },
  { name: 'Plano Academia', label: '', price: 'R$ 199,99/mês', items: ['Cadastrar seus personais.', 'Gerenciar os alunos cadastrados.', 'Mostrar treinos disponíveis.'] },
  { name: 'Plano Assessoria', label: '', price: 'R$ 299,99/mês', items: ['Gerenciar seus alunos.', 'Postar os relatórios de evolução.', 'Cadastrar planilhas de treinos.', 'Visão geral sobre seus alunos.'] },
];

export default function HomePage() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <Link className={styles.brand} href="/"><span className={styles.mark}><i /><i /><i /></span>fit<span>flow</span></Link>
        <div className={styles.navActions}>
          <a href="#recursos">Recursos</a>
          <Link className={styles.login} href="/login">Entrar</Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.copy}>
          <p className={styles.kicker}>GESTÃO INTELIGENTE DE TREINOS</p>
          <h1>Mais foco no treino.<br /><em>Mais evolução.</em></h1>
          <p>Uma plataforma simples para conectar alunos, personal trainers e assessorias em uma rotina organizada.</p>
          <div className={styles.ctas}>
            <Link className={styles.primary} href="/login">Começar agora <span>→</span></Link>
            <a className={styles.secondary} href="#recursos">Conhecer a plataforma</a>
          </div>
          <div className={styles.proof}><b>+1.200</b><span>treinos organizados<br />todos os meses</span></div>
        </div>

        <div className={styles.preview} aria-label="Prévia do painel FitFlow">
          <div className={styles.previewTop}><span>Olá, Lucas 👋</span><i>●</i></div>
          <div className={styles.previewBody}>
            <div className={styles.metric}><span>Alunos ativos</span><strong>42</strong><small>↑ 8,5% este mês</small></div>
            <div className={styles.schedule}><b>Agenda de hoje</b><p><i />08:00 <strong>Ana Souza</strong></p><p><i />10:30 <strong>Rafael Costa</strong></p><p><i />14:00 <strong>Juliana Barbosa</strong></p></div>
          </div>
          <div className={styles.floatCard}><span>Progresso da semana</span><strong>89%</strong><div><i /><i /><i /><i /><i /></div></div>
        </div>
      </section>

      <section className={styles.features} id="recursos">
        <p className={styles.kicker}>UMA PLATAFORMA, TRÊS EXPERIÊNCIAS</p>
        <h2>Tudo que você precisa para<br />manter a rotina em movimento.</h2>
        <div className={styles.featureGrid}>{features.map(([title, text], index) => <article key={title}><span>{['◌', '⌁', '✦', '◈'][index]}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section className={styles.plans} id="planos">
        <p className={styles.kicker}>PLANOS FITFLOW</p>
        <h2>Escolha o plano ideal<br />para o seu objetivo.</h2>
        <div className={styles.planGrid}>
          {plans.map(plan => <article key={plan.name}>
            <p>{plan.name}</p>
            {plan.label && <b>{plan.label}</b>}
            <h3>{plan.price}</h3>
            <ul>{plan.items.map(item => <li key={item}>{item}</li>)}</ul>
          </article>)}
        </div>
      </section>
    </main>
  );
}
