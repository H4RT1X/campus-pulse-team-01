
import {
  listPublishedEvents,
  listMyEvents,
  getMemberCount
} from '../services/event-service.js';

import { filterEvents } from './filters.js';
import { formatDate } from '../utils/date.js';

const grid = document.querySelector('#events-grid');
const myGrid = document.querySelector('#my-events-grid');
const state = document.querySelector('#events-state');

const searchInput = document.querySelector('#search');
const categoryFilter = document.querySelector('#category-filter');
const futureOnly = document.querySelector('#future-only');
const sortOrder = document.querySelector('#sort-order');
const resetButton = document.querySelector('#reset-filters');

let allEvents = [];
let currentUser = null;
let onSelect = () => {};

export function setEventSelectHandler(handler) {
  onSelect = handler;
}

export async function loadEvents() {
  state.textContent = 'Загрузка мероприятий...';
  state.className = 'state-message';

  const { data, error } = await listPublishedEvents();

  if (error) {
    state.innerHTML = `
      Не удалось загрузить мероприятия.
      <button class="text-button" id="retry-events">
        Повторить
      </button>
    `;

    document
      .querySelector('#retry-events')
      .addEventListener('click', loadEvents);

    return;
  }

  allEvents = data ?? [];
  renderEvents();
}

export async function loadMyEvents(user) {
  currentUser = user;

  document
    .querySelector('#my-events')
    .classList.toggle('hidden', !user);

  if (!user) return;

  const { data, error } = await listMyEvents(user.id);

  if (error) {
    myGrid.innerHTML = `
      <p class="state-message">
        Не удалось загрузить ваши события.
      </p>
    `;
    return;
  }

  myGrid.innerHTML = '';

  for (const event of data ?? []) {
    myGrid.append(createCard(event, true));
  }
}

export function renderEvents() {
  const filters = {
    query: searchInput.value,
    category: categoryFilter.value,
    futureOnly: futureOnly.checked,
    sort: sortOrder.value
  };

  const filtered = filterEvents(allEvents, filters);

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.category !== '' ||
    filters.sort !== 'soon' ||
    !filters.futureOnly;

  if (resetButton) {
    resetButton.hidden = !hasActiveFilters;
  }

  grid.innerHTML = '';

  if (filtered.length === 0) {
    state.textContent = allEvents.length === 0
      ? 'Пока нет опубликованных мероприятий.'
      : 'По выбранным условиям ничего не найдено. Попробуйте изменить фильтры.';

    return;
  }

  state.textContent = '';

  for (const event of filtered) {
    grid.append(createCard(event, false));
  }
}

export function resetFilters() {
  searchInput.value = '';
  categoryFilter.value = '';
  futureOnly.checked = true;
  sortOrder.value = 'soon';

  renderEvents();
}

resetButton?.addEventListener('click', resetFilters);

export async function refreshAll() {
  await loadEvents();

  if (currentUser) {
    await loadMyEvents(currentUser);
  }
}

function createCard(event, own) {
  const card = document.createElement('article');

  card.className =
    `event-card cover-${event.cover_style || 'violet'}`;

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

  status.textContent =
    event.status === 'draft'
      ? 'Черновик'
      : event.status === 'cancelled'
        ? 'Отменено'
        : 'Опубликовано';

  const bottom = document.createElement('div');
  bottom.className = 'card-bottom';

  bottom.append(category, status);
  card.append(date, title, place, bottom);

  card.addEventListener('click', () => {
    onSelect(event, own);
  });

  return card;
}

export async function updateEventCounts(container, eventId) {
  const { count, error } = await getMemberCount(eventId);

  if (error) {
    container.textContent = 'Не удалось загрузить количество участников';
    return;
  }

  container.textContent = `Участников: ${count}`;
}
