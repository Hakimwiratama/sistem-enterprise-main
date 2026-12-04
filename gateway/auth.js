import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { findUserByUsername } from './users.js'

const JWT_SECRET = process.env.JWT_SECRET
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '15m'
const JWT_ISSUER = process.env.JWT_ISSUER ?? 'toko-hakim-gateway'

function requireSecret() {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET belum dikonfigurasi')
  }
  return JWT_SECRET
}

export function createToken(user) {
  return jwt.sign(
    {
      role: user.role,
      name: user.name,
    },
    requireSecret(),
    {
      subject: String(user.id),
      expiresIn: JWT_EXPIRES_IN,
      issuer: JWT_ISSUER,
    },
  )
}

export function verifyToken(token) {
  return jwt.verify(token, requireSecret(), {
    issuer: JWT_ISSUER,
  })
}

export async function login(username, password) {
  const user = findUserByUsername(username)
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return null

  return {
    token: createToken(user),
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
  }
}
