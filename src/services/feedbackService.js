import { apiRequest, emitDataChange, subscribe } from '../api/client';

export async function submitFeedback({ name, email, department, subject, message }) {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedSubject = subject.trim();
  const trimmedMessage = message.trim();

  if (trimmedName.length < 2) throw new Error('Please enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (trimmedSubject.length < 3) throw new Error('Please enter a subject.');
  if (trimmedMessage.length < 5) throw new Error('Message must be at least 5 characters.');

  const { id } = await apiRequest('/api/feedback', {
    method: 'POST',
    body: {
      name: trimmedName,
      email: trimmedEmail,
      department: department || 'General',
      subject: trimmedSubject,
      message: trimmedMessage,
    },
  });
  emitDataChange('feedback');
  return id;
}

export function subscribeToFeedback({ onData, onError }) {
  return subscribe({
    topic: 'feedback',
    load: async () => (await apiRequest('/api/feedback')).feedback,
    onData,
    onError,
  });
}

export async function deleteFeedback(feedbackId) {
  await apiRequest(`/api/feedback/${encodeURIComponent(feedbackId)}`, { method: 'DELETE' });
  emitDataChange('feedback');
}
