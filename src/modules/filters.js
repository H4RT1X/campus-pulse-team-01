export function filterEvents(events, { query = '', category = '', futureOnly = true, sort = 'soon' } = {}) {
  const q = query.trim().toLocaleLowerCase('ru-RU');
  return events.filter(event => {
    const matchesQuery = !q || event.title.toLocaleLowerCase('ru-RU').includes(q);
    const matchesCategory = !category || event.category === category;
    const matchesFuture = !futureOnly || new Date(event.starts_at) > new Date();
    return matchesQuery && matchesCategory && matchesFuture;
  }).sort((a, b) => sort === 'latest'
    ? new Date(b.created_at) - new Date(a.created_at)
    : new Date(a.starts_at) - new Date(b.starts_at));
}
