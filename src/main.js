import { supabase, isSupabaseConfigured } from './config/supabase.js';
import { signUp, signIn, signOut, onAuthChange, getSession } from './modules/auth.js';
import { loadEvents, loadMyEvents, refreshAll, setEventSelectHandler } from './modules/events.js';
import { openCreateForm, openEditForm, submitEvent } from './modules/event-form.js';
import { registrationState, toggleRegistration } from './modules/registrations.js';
import { deleteEvent, getMemberCount } from './services/event-service.js';
import { setAccount, toast } from './modules/ui.js';
import { formatDate } from './utils/date.js';
import './styles/main.css';

let user = null;
let authMode = 'login';
const authDialog = document.querySelector('#auth-dialog');
const eventDialog = document.querySelector('#event-dialog');
const detailsDialog = document.querySelector('#details-dialog');

function requireConfigured() {
  if (!isSupabaseConfigured) {
    toast('Сначала укажите URL и публичный ключ Supabase в файле .env.local', true);
    return false;
  }
  return true;
}
function updateAuthUI() {
  setAccount(user, async () => {
    const { error } = await signOut();
    if (error) toast(error.message, true);
  });
  document.querySelector('#create-event').classList.toggle('hidden', !user);
}
function showAuth() {
  authMode = 'login';
  updateAuthMode();
  authDialog.showModal();
}
function updateAuthMode() {
  document.querySelector('#auth-title').textContent = authMode === 'login' ? 'Вход в аккаунт' : 'Создать аккаунт';
  document.querySelector('#auth-submit').textContent = authMode === 'login' ? 'Войти' : 'Зарегистрироваться';
  document.querySelector('#auth-switch-text').textContent = authMode === 'login' ? 'Нет аккаунта?' : 'Уже зарегистрированы?';
  document.querySelector('#auth-switch').textContent = authMode === 'login' ? 'Зарегистрироваться' : 'Войти';
}
async function showDetails(event, own) {
  const content = document.querySelector('#details-content');
  content.innerHTML = '';
  const tag = document.createElement('span'); tag.className = 'eyebrow'; tag.textContent = event.category;
  const title = document.createElement('h2'); title.textContent = event.title;
  const desc = document.createElement('p'); desc.className = 'detail-description'; desc.textContent = event.description;
  const meta = document.createElement('div'); meta.className = 'detail-meta';
  meta.innerHTML = `<span>◷ ${formatDate(event.starts_at)}</span>`;
  const place = document.createElement('span'); place.textContent = `⌖ ${event.location}`;
  const count = document.createElement('span'); count.className = 'member-count';
  const actions = document.createElement('div'); actions.className = 'detail-actions';
  content.append(tag, title, desc, meta, place, count, actions);
  const { count: memberCount } = await getMemberCount(event.id);
  count.textContent = `Участников: ${memberCount}`;
  if (own) {
    const edit = document.createElement('button'); edit.className = 'button button-primary'; edit.textContent = 'Редактировать';
    edit.addEventListener('click', () => { detailsDialog.close(); openEditForm(event); });
    const remove = document.createElement('button'); remove.className = 'button button-danger'; remove.textContent = 'Удалить';
    remove.addEventListener('click', async () => {
      if (!confirm('Удалить это мероприятие? Это действие нельзя отменить.')) return;
      const { error } = await deleteEvent(event.id);
      if (error) toast(error.message, true);
      else { detailsDialog.close(); toast('Мероприятие удалено'); await refreshAll(); }
    });
    actions.append(edit, remove);
  } else if (event.status === 'published' && new Date(event.starts_at) > new Date()) {
    if (!user) {
      const login = document.createElement('button'); login.className = 'button button-primary'; login.textContent = 'Войти, чтобы записаться';
      login.addEventListener('click', () => { detailsDialog.close(); showAuth(); }); actions.append(login);
    } else {
      try {
        const state = await registrationState(event.id, user.id);
        const join = document.createElement('button'); join.className = 'button button-primary';
        join.textContent = state.registered ? 'Отменить запись' : 'Записаться';
        join.addEventListener('click', async () => {
          const { error } = await toggleRegistration(event.id, user.id, state.registered);
          if (error) toast(error.message, true);
          else { toast(state.registered ? 'Запись отменена' : 'Вы записаны на мероприятие'); await showDetails(event, false); }
        });
        actions.append(join);
      } catch (error) { toast(error.message, true); }
    }
  }
  detailsDialog.showModal();
}
document.querySelector('#auth-open')?.addEventListener('click', showAuth);
document.querySelector('#account-area').addEventListener('click', e => {
  if (e.target.id === 'auth-open') showAuth();
});
document.querySelector('#auth-switch').addEventListener('click', () => {
  authMode = authMode === 'login' ? 'register' : 'login'; updateAuthMode();
});
document.querySelector('#auth-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!requireConfigured()) return;
  const email = document.querySelector('#auth-email').value.trim();
  const password = document.querySelector('#auth-password').value;
  const errorBox = document.querySelector('#auth-error');
  errorBox.textContent = '';
  const result = authMode === 'login' ? await signIn(email, password) : await signUp(email, password);
  if (result.error) { errorBox.textContent = result.error.message; return; }
  if (authMode === 'register' && !result.data.session) {
    errorBox.textContent = 'Регистрация выполнена. Подтвердите email, затем войдите.'; return;
  }
  authDialog.close(); toast(authMode === 'login' ? 'Вы вошли в аккаунт' : 'Аккаунт создан');
});
document.querySelector('#create-event').addEventListener('click', openCreateForm);
document.querySelector('#event-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!user) return showAuth();
  try {
    if (await submitEvent(user)) { toast('Мероприятие сохранено'); await refreshAll(); }
  } catch (error) { document.querySelector('#event-error').textContent = error.message; }
});
['search', 'category-filter', 'sort-order', 'future-only'].forEach(id => {
  document.querySelector(`#${id}`).addEventListener('input', () => import('./modules/events.js').then(m => m.renderEvents()));
});
setEventSelectHandler(showDetails);

async function initializeApp() {
  if (!isSupabaseConfigured) {
    document.querySelector('#events-state').textContent =
      'Для подключения укажите настройки Supabase в .env.local. После этого каталог загрузится из облачной базы.';
    return;
  }

  try {
    await loadEvents();

    const { data, error } = await getSession();

    if (error) {
      throw error;
    }

    user = data.session?.user ?? null;

    updateAuthUI();

    await loadMyEvents(user);

    onAuthChange(async session => {
      user = session?.user ?? null;

      updateAuthUI();

      await loadMyEvents(user);
    });

  } catch (error) {
    console.error('Ошибка инициализации приложения:', error);
    toast('Не удалось инициализировать приложение: ' + error.message, true);
  }
}

initializeApp();

