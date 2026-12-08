import './globals.css';
import './dashboard/theme.css';

export const metadata = {
  title: 'FitFlow | Gestão de treinos',
  description: 'Plataforma para alunos, personal trainers e assessorias.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
