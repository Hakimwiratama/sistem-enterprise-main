import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'

const CUSTOM_USERS_FILE = process.env.GATEWAY_USERS_FILE
  ? path.resolve(process.env.GATEWAY_USERS_FILE)
  : path.join(process.cwd(), 'users.json')

export const users = [
  {
    id: 1,
    username: 'budi',
    name: 'Budi',
    role: 'customer',
    passwordHash: bcrypt.hashSync('rahasia123', 10),
  },
  {
    id: 2,
    username: 'siti',
    name: 'Siti',
    role: 'customer',
    passwordHash: bcrypt.hashSync('rahasia123', 10),
  },
  {
    id: 3,
    username: 'admin',
    name: 'Administrator',
    role: 'admin',
    passwordHash: bcrypt.hashSync('rahasia123', 10),
  },
]

function loadCustomUsers() {
  try {
    const directory = path.dirname(CUSTOM_USERS_FILE)
    fs.mkdirSync(directory, { recursive: true })
    if (!fs.existsSync(CUSTOM_USERS_FILE)) return
    const saved = JSON.parse(fs.readFileSync(CUSTOM_USERS_FILE, 'utf8'))
    if (!Array.isArray(saved)) return
    for (const user of saved) {
      if (!findUserByUsername(user.username)) users.push(user)
    }
  } catch (error) {
    console.warn('Tidak dapat memuat akun pengguna tersimpan:', error.message)
  }
}

loadCustomUsers()

export function findUserByUsername(username) {
  return users.find((user) => user.username === username)
}

export function findUserById(id) {
  return users.find((user) => user.id === Number(id))
}

export async function registerUser({ username, name, password }) {
  const normalizedUsername = username.trim().toLowerCase()
  const normalizedName = name.trim()

  if (normalizedUsername.length < 3) {
    return { error: 'Username minimal 3 karakter.', status: 400 }
  }
  if (normalizedName.length < 2) {
    return { error: 'Nama minimal 2 karakter.', status: 400 }
  }
  if (password.length < 8) {
    return { error: 'Password minimal 8 karakter.', status: 400 }
  }
  if (!/[a-z]/.test(password)) {
    return { error: 'Password harus mengandung huruf kecil.', status: 400 }
  }
  if (!/[A-Z]/.test(password)) {
    return { error: 'Password harus mengandung huruf kapital.', status: 400 }
  }
  if (!/\d/.test(password)) {
    return { error: 'Password harus mengandung angka.', status: 400 }
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { error: 'Password harus mengandung simbol.', status: 400 }
  }
  if (findUserByUsername(normalizedUsername)) {
    return { error: 'Username sudah digunakan.', status: 409 }
  }

  const user = {
    id: Math.max(...users.map((item) => item.id)) + 1,
    username: normalizedUsername,
    name: normalizedName,
    role: 'customer',
    passwordHash: await bcrypt.hash(password, 10),
  }
  users.push(user)

  const customUsers = users.filter((item) => ![1, 2, 3].includes(item.id))
  fs.mkdirSync(path.dirname(CUSTOM_USERS_FILE), { recursive: true })
  fs.writeFileSync(CUSTOM_USERS_FILE, JSON.stringify(customUsers, null, 2))

  return { user, status: 201 }
}
