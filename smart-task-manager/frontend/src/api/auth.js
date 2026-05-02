import { http } from './http'

export async function login({ username, password }) {
  const payload = { username, password }
  console.log('[auth] login payload', payload)
  const res = await http.post('/auth/login', payload)
  return res.data
}

export async function register({ username, password }) {
  const res = await http.post('/auth/register', { username, password })
  return res.data
}

