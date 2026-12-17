export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDueDate(dueDate) {
  if (!dueDate) return '';
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function isTaskOverdue(task) {
  if (!task?.dueDate || task.status === 'Done') return false;
  return task.dueDate.slice(0, 10) < getTodayDateString();
}

export function getStatusBadgeClass(status) {
  if (status === 'Done') return 'badge badge-done';
  if (status === 'In Progress') return 'badge badge-progress';
  return 'badge badge-todo';
}

export function getPriorityBadgeClass(priority) {
  if (priority === 'High') return 'badge badge-high';
  if (priority === 'Low') return 'badge badge-low';
  return 'badge badge-medium';
}
