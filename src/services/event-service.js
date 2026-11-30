import { supabase } from '../config/supabase.js';

export async function listPublishedEvents() {
  return supabase.from('events')
    .select('id, creator_id, title, description, category, starts_at, location, cover_style, created_at, status')
    .eq('status', 'published').order('starts_at', { ascending: true });
}
export async function listMyEvents(userId) {
  return supabase.from('events')
    .select('id, creator_id, title, description, category, starts_at, location, cover_style, created_at, status')
    .eq('creator_id', userId).order('created_at', { ascending: false });
}
export async function saveEvent(payload, id = null) {
  if (id) return supabase.from('events').update(payload).eq('id', id).select().single();
  return supabase.from('events').insert(payload).select().single();
}
export async function deleteEvent(id) {
  return supabase.from('events').delete().eq('id', id);
}
export async function getMemberCount(eventId) {
  const { data, error } = await supabase.rpc('get_event_member_count', { p_event_id: eventId });
  return { count: Number(data ?? 0), error };
}
export async function isRegistered(eventId, userId) {
  return supabase.from('event_members').select('event_id')
    .eq('event_id', eventId).eq('user_id', userId).maybeSingle();
}
export async function joinEvent(eventId) {
  return supabase.from('event_members').insert({ event_id: eventId });
}
export async function leaveEvent(eventId, userId) {
  return supabase.from('event_members').delete().eq('event_id', eventId).eq('user_id', userId);
}
