import { NextResponse } from 'next/server';
import { verifyLogin } from '../../../../lib/db';

export const runtime = 'nodejs';

export async function POST(request) {
  const { username, password } = await request.json();
  const enteredUsername = String(username || '').trim().toLowerCase();
  const normalizedUsername = ['ex aluno', 'ex-aluno'].includes(enteredUsername) ? 'aluno' : enteredUsername;
  const user = verifyLogin(normalizedUsername, String(password || ''));
  if (!user) return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });
  return NextResponse.json({ user });
}
