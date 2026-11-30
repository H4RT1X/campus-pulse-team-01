let toastTimer;
export function toast(message, isError = false) {
  const node = document.querySelector('#toast');
  node.textContent = message;
  node.classList.toggle('toast-error', isError);
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 3000);
}
export function setAccount(user, onSignOut) {
  const area = document.querySelector('#account-area');
  area.innerHTML = '';
  if (!user) {
    const button = document.createElement('button');
    button.className = 'button button-quiet'; button.textContent = 'Войти';
    button.id = 'auth-open'; area.append(button);
  } else {
    const wrap = document.createElement('div'); wrap.className = 'account';
    const email = document.createElement('span'); email.textContent = user.email;
    const out = document.createElement('button'); out.className = 'button button-quiet'; out.textContent = 'Выйти';
    out.addEventListener('click', onSignOut); wrap.append(email, out); area.append(wrap);
  }
}
