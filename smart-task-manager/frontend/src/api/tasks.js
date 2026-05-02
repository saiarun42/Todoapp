import { http } from './http'

export async function fetchTasks() {
  const res = await http.get('/api/tasks')
  return res.data
}

export async function createTask(payload) {
  const res = await http.post('/api/tasks', payload)
  return res.data
}

export async function updateTask(id, payload) {
  const res = await http.put(`/api/tasks/${id}`, payload)
  return res.data
}

export async function deleteTask(id) {
  await http.delete(`/api/tasks/${id}`)
}

