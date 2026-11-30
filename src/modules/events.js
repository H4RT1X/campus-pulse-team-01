import { listPublishedEvents, listMyEvents, getMemberCount } from '../services/event-service.js';
import { filterEvents } from './filters.js';
import { formatDate } from '../utils/date.js';

const grid = document.querySelector('#events-grid');
const myGrid = document.querySelector('#my-events-grid');
const state = document.querySelector('#events-state');
let allEvents = [];
let currentUser = null;
let onSelect = () => {};

export function setEventSelectHandler(handler) { onSelect = handler; }
export async function loadEvents() {
  state.textContent = 'Загрузка мероприятий...';
  state.className = 'state-message';
  const { data, error } = await listPublishedEvents();
  if (error) {
    state.innerHTML = `Не удалось загрузить мероприятия. <button class="text-button" id="retry-events">Повторить</button>`;
    document.querySelector('#retry-events').addEventListener('click', loadEvents);
    return;
  }
  allEvents = data ?? [];
  renderEvents();
}
export async function loadMyEvents(user) {
  currentUser = user;
  document.querySelector('#my-events').classList.toggle('hidden', !user);
  if (!user) return;
  const { data, error } = await listMyEvents(user.id);
  if (error) { myGrid.innerHTML = '<p class="state-message">Не удалось загрузить ваши события.</p>'; return; }
  myGrid.innerHTML = '';
  for (const event of data ?? []) myGrid.append(createCard(event, true));
}
export function renderEvents() {
  const filtered = filterEvents(allEvents, {
    query: document.querySelector('#search').value,
    category: document.querySelector('#category-filter').value,
    futureOnly: document.querySelector('#future-only').checked,
    sort: document.querySelector('#sort-order').value
  });
  grid.innerHTML = '';
  state.textContent = filtered.length ? '' : 'Пока нет мероприятий по выбранным условиям.';
  for (const event of filtered) grid.append(createCard(event, false));
}
export async function refreshAll() {
  await loadEvents();
  if (currentUser) await loadMyEvents(currentUser);
}
function createCard(event, own) {
  const card = document.createElement('article');
  card.className = `event-card cover-${event.cover_style || 'violet'}`;
  const date = document.createElement('div');
  date.className = 'event-date';
  date.textContent = formatDate(event.starts_at);
  const category = document.createElement('span');
  category.className = 'event-category';
  category.textContent = event.category;
  const title = document.createElement('h3');
  title.textContent = event.title;
  const place = document.createElement('p');
  place.className = 'event-place';
  place.textContent = `⌖ ${event.location}`;
  const status = document.createElement('span');
  status.className = 'event-status';
  status.textContent = event.status === 'draft' ? 'Черновик' : event.status === 'cancelled' ? 'Отменено' : 'Опубликовано';
  const bottom = document.createElement('div');
  bottom.className = 'card-bottom';
  bottom.append(category, status);
  card.append(date, title, place, bottom);
  card.addEventListener('click', () => onSelect(event, own));
  return card;
}
export async function updateEventCounts(container, eventId) {
  const { count } = await getMemberCount(eventId);
  container.textContent = `Участников: ${count}`;
}
