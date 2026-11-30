import { joinEvent, leaveEvent, isRegistered, getMemberCount } from '../services/event-service.js';

export async function registrationState(eventId, userId) {
  const [{ data, error }, countResult] = await Promise.all([
    isRegistered(eventId, userId), getMemberCount(eventId)
  ]);
  if (error) throw error;
  if (countResult.error) throw countResult.error;
  return { registered: Boolean(data), count: countResult.count };
}
export async function toggleRegistration(eventId, userId, registered) {
  return registered ? leaveEvent(eventId, userId) : joinEvent(eventId);
}
