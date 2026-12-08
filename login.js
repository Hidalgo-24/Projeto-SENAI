const feedback = document.getElementById('feedback');
const registerModal = document.getElementById('register-modal');

async function api(url, data) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Não foi possível concluir a operação.');
  return payload;
}

document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  button.textContent = 'Entrando...';
  feedback.textContent = '';
  try {
    const result = await api('/api/auth/login', Object.fromEntries(new FormData(form)));
    localStorage.setItem('fitflow_token', result.token);
    localStorage.setItem('fitflow_user', JSON.stringify(result.user));
    location.href = 'index.html';
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Entrar <span>→</span>';
  }
});

document.getElementById('open-register').addEventListener('click', () => registerModal.classList.add('open'));
document.getElementById('close-register').addEventListener('click', () => registerModal.classList.remove('open'));
registerModal.addEventListener('click', event => { if (event.target === registerModal) registerModal.classList.remove('open'); });

document.getElementById('register-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Criando...';
  try {
    const result = await api('/api/auth/register', Object.fromEntries(new FormData(form)));
    registerModal.classList.remove('open');
    document.getElementById('login-form').elements.email.value = form.elements.email.value;
    feedback.style.color = '#299b78';
    feedback.textContent = result.message;
    form.reset();
  } catch (error) {
    feedback.style.color = '#ca5050';
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Criar conta grátis';
  }
});
