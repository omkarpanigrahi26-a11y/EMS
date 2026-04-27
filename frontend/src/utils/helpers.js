import { toast } from 'react-toastify';

export const handleError = (error) => {
  const message = error?.message || 'Something went wrong';
  toast.error(message);
};

export const handleSuccess = (message) => {
  toast.success(message);
};

export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatTime = (timeString) => {
  if (!timeString) return '';
  // Convert "14:00" or "14:00:00" to "2:00 PM"
  const [hour, min] = timeString.split(':');
  const d = new Date();
  d.setHours(parseInt(hour, 10));
  d.setMinutes(parseInt(min, 10));
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
