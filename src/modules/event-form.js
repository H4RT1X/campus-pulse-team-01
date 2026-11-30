import { saveEvent } from '../services/event-service.js';
import { validateEvent } from '../utils/validation.js';
import { toLocalInputValue } from '../utils/date.js';

export function openCreateForm() {
  document.querySelector('#event-form').reset();
  document.querySelector('#event-id').value = '';
  document.querySelector('#event-dialog-title').textContent = 'Создать мероприятие';
  document.querySelector('#event-date').min = toLocalInputValue();
  document.querySelector('#event-date').value = '';
  document.querySelector('#event-error').textContent = '';
  document.querySelector('#event-status').value = 'published';
  document.querySelector('#event-dialog').showModal();
}
export function openEditForm(event) {
  document.querySelector('#event-id').value = event.id;
  document.querySelector('#event-title').value = event.title;
  document.querySelector('#event-description').value = event.description;
  document.querySelector('#event-category').value = event.category;
  document.querySelector('#event-date').value = toLocalInputValue(new Date(event.starts_at));
  document.querySelector('#event-location').value = event.location;
  document.querySelector('#event-cover').value = event.cover_style || 'violet';
  document.querySelector('#event-status').value = event.status;
  document.querySelector('#event-date').min = toLocalInputValue();
  document.querySelector('#event-dialog-title').textContent = 'Редактировать мероприятие';
  document.querySelector('#event-error').textContent = '';
  document.querySelector('#event-dialog').showModal();
}
export async function submitEvent(user) {
  const errorBox = document.querySelector('#event-error');
  const data = {
    title: document.querySelector('#event-title').value.trim(),
    description: document.querySelector('#event-description').value.trim(),
    category: document.querySelector('#event-category').value,
    starts_at: new Date(document.querySelector('#event-date').value).toISOString(),
    location: document.querySelector('#event-location').value.trim(),
    cover_style: document.querySelector('#event-cover').value,
    status: document.querySelector('#event-status').value,
    creator_id: user.id
  };
  const validation = validateEvent(data);
  if (validation) { errorBox.textContent = validation; return false; }
  const id = document.querySelector('#event-id').value || null;
  const { error } = await saveEvent(data, id);
  if (error) { errorBox.textContent = error.message; return false; }
  document.querySelector('#event-dialog').close();
  return true;
}
