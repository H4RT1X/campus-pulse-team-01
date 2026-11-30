export function validateEvent(data) {
  if (data.title.trim().length < 5 || data.title.trim().length > 80) return 'Название должно содержать от 5 до 80 символов.';
  if (data.description.trim().length < 15 || data.description.trim().length > 600) return 'Описание должно содержать от 15 до 600 символов.';
  if (!data.category || !data.starts_at || !data.location.trim()) return 'Заполните все обязательные поля.';
  if (new Date(data.starts_at).getTime() <= Date.now()) return 'Нельзя создавать мероприятие с датой в прошлом.';
  return '';
}
