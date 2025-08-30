import { getIronSession, SessionOptions } from 'iron-session'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import prisma from './prisma'

export interface SessionData {
  userId?: string
  username?: string
  isLoggedIn: boolean
}

const sessionOptions: SessionOptions = {
  password: process.env.IRON_PASSWORD!,
  cookieName: 'geo-route-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7 // 1 week
  }
}

export async function getSession() {
  const cookieStore = await cookies()
  return getIronSession<SessionData>(cookieStore, sessionOptions)
}

export async function login(username: string, password: string) {
  // Check if this is the initial admin login
  const userCount = await prisma.user.count()
  
  if (userCount === 0) {
    // First login - create admin user
    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
      const hashedPassword = await bcrypt.hash(password, 10)
      const user = await prisma.user.create({
        data: {
          username,
          passwordHash: hashedPassword
        }
      })
      
      const session = await getSession()
      session.userId = user.id
      session.username = user.username
      session.isLoggedIn = true
      await session.save()
      
      return { success: true }
    }
    return { success: false, error: 'Invalid credentials' }
  }
  
  // Normal login
  const user = await prisma.user.findUnique({
    where: { username }
  })
  
  if (!user) {
    return { success: false, error: 'Invalid credentials' }
  }
  
  const passwordMatch = await bcrypt.compare(password, user.passwordHash)
  
  if (!passwordMatch) {
    return { success: false, error: 'Invalid credentials' }
  }
  
  const session = await getSession()
  session.userId = user.id
  session.username = user.username
  session.isLoggedIn = true
  await session.save()
  
  return { success: true }
}

export async function logout() {
  const session = await getSession()
  session.destroy()
}

export async function requireAuth() {
  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new Error('Unauthorized')
  }
  return session
}