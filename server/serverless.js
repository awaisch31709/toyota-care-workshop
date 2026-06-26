import mongoose from 'mongoose'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[+\d][\d\s()-]{6,}$/

let connectionPromise

export function setCors(req, res) {
  const configured = process.env.CLIENT_ORIGIN
  const origins = configured
    ? configured.split(',').map((origin) => origin.trim()).filter(Boolean)
    : []
  const origin = req.headers.origin

  if (origin && (origins.length === 0 || origins.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return true
  }
  return false
}

export function requireMethod(req, res, methods) {
  if (methods.includes(req.method)) return false
  res.setHeader('Allow', methods.join(', '))
  res.status(405).json({ error: 'Method not allowed.' })
  return true
}

export function getBody(req) {
  if (!req.body) return {}
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body)
    } catch {
      return {}
    }
  }
  return req.body
}

export function validText(value) {
  return typeof value === 'string' && value.trim()
}

export function validEmail(value) {
  return emailPattern.test(String(value || '').trim())
}

export function validPhone(value) {
  return phonePattern.test(String(value || '').trim())
}

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) return false
  if (mongoose.connection.readyState === 1) return true
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI)
      .catch((error) => {
        connectionPromise = null
        throw error
      })
  }
  await connectionPromise
  return mongoose.connection.readyState === 1
}

export function handleApiError(error, res) {
  console.error('API route failed:', error.message)
  if (error.name === 'ValidationError') {
    return res.status(400).json({ error: 'Please check the submitted information.' })
  }
  return res.status(500).json({ error: 'Server error. Please try again later.' })
}
