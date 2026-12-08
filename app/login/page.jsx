'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(form)) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      localStorage.setItem('fitflow-user', JSON.stringify(data.user));
      router.push('/dashboard');
    } catch (err) { setError(err.message || 'Não foi possível entrar.'); }
    finally { setLoading(false); }
  }

  return <main className={styles.page}>
    <section className={styles.formSide}>
      <Link className={styles.brand} href="/"><span className={styles.mark}><i /><i /><i /></span>fit<span>flow</span></Link>
      <form onSubmit={submit} className={styles.form}>
        <p className={styles.kicker}>ACESSO À PLATAFORMA</p>
        <h1>Que bom ter você de volta.</h1>
        <p className={styles.intro}>Entre para acompanhar sua rotina e seus resultados.</p>
        <label>Usuário<input name="username" autoComplete="username" placeholder="aluno, personal, assessoria ou academia" required /></label>
        <label>Senha<input name="password" type="password" autoComplete="current-password" placeholder="Sua senha" required /></label>
        {error && <p className={styles.error}>{error}</p>}
        <button disabled={loading}>{loading ? 'Entrando...' : <>Entrar <span>→</span></>}</button>
        <p className={styles.back}><Link href="/">← Voltar para o início</Link></p>
      </form>
    </section>
    <aside className={styles.side}><p>PLATAFORMA FITFLOW</p><h2>Organize sua rotina.<br /><em>Supere suas metas.</em></h2><div className={styles.credentials}><b>Quatro áreas de acesso</b><span><strong>Aluno</strong> aluno · aluno123</span><span><strong>Personal</strong> personal · personal123</span><span><strong>Assessoria de corrida</strong> assessoria · assessoria123</span><span><strong>Academia</strong> academia · academia123</span></div></aside>
  </main>;
}
