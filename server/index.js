import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import { GoogleGenAI } from '@google/genai'
import Appointment from './models/Appointment.js'
import Contact from './models/Contact.js'
import { systemInstruction } from './knowledgeBase.js'

const app = express()
const port = process.env.PORT || 5000
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim())
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[+\d][\d\s()-]{6,}$/

app.use(express.json({ limit: '100kb' }))
app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin && allowedOrigins.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

function databaseReady(req, res, next) {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: 'Database is unavailable. Please try again shortly.' })
  next()
}
function validText(value) { return typeof value === 'string' && value.trim() }

app.get('/api/health', (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 }))

app.post('/api/chat', async (req, res) => {
  const { message, history = [] } = req.body
  if (!validText(message)) return res.status(400).json({ error: 'Please enter a message before sending.' })
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'The server is missing GEMINI_API_KEY. Add it to the backend .env file and restart the server.' })
  if (!Array.isArray(history) || history.length > 20) return res.status(400).json({ error: 'Invalid chat history.' })
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: [...history, { role: 'user', parts: [{ text: message.trim() }] }],
      config: { systemInstruction, temperature: 0.4 },
    })
    if (!response.text?.trim()) throw new Error('Gemini returned an empty response.')
    res.json({ reply: response.text.trim() })
  } catch (error) {
    console.error('Gemini request failed:', error.message)
    const status = error.status || error.code
    if (status === 401 || status === 403) return res.status(502).json({ error: 'Gemini rejected the API key. Check GEMINI_API_KEY and API key permissions.' })
    if (status === 429) return res.status(429).json({ error: 'The Gemini quota has been reached. Please try again shortly.' })
    if (status === 404) return res.status(502).json({ error: 'The configured Gemini model is unavailable. Check GEMINI_MODEL in .env.' })
    res.status(502).json({ error: 'Chatbot is currently unavailable. Please try again later.' })
  }
})

app.post('/api/appointments', databaseReady, async (req, res, next) => {
  const { name, phone, email, carModel, serviceType, preferredDate, preferredTime, message = '' } = req.body
  if (![name, phone, email, carModel, serviceType, preferredDate, preferredTime].every(validText)) return res.status(400).json({ error: 'Please fill all required fields.' })
  if (!emailPattern.test(email.trim())) return res.status(400).json({ error: 'Please enter a valid email address.' })
  if (!phonePattern.test(phone.trim())) return res.status(400).json({ error: 'Please enter a valid phone number.' })
  try { res.status(201).json({ appointment: await Appointment.create({ name, phone, email, carModel, serviceType, preferredDate, preferredTime, message }) }) } catch (error) { next(error) }
})
app.get('/api/appointments', databaseReady, async (_req, res, next) => { try { res.json({ appointments: await Appointment.find().sort({ createdAt: -1 }).lean() }) } catch (error) { next(error) } })

app.post('/api/contact', databaseReady, async (req, res, next) => {
  const { name, email, subject, message } = req.body
  if (![name, email, subject, message].every(validText)) return res.status(400).json({ error: 'Please fill all required fields.' })
  if (!emailPattern.test(email.trim())) return res.status(400).json({ error: 'Please enter a valid email address.' })
  try { res.status(201).json({ contact: await Contact.create({ name, email, subject, message }) }) } catch (error) { next(error) }
})
app.get('/api/contact', databaseReady, async (_req, res, next) => { try { res.json({ contacts: await Contact.find().sort({ createdAt: -1 }).lean() }) } catch (error) { next(error) } })

app.use((error, _req, res, _next) => {
  console.error('Server error:', error.message)
  if (error.name === 'ValidationError') return res.status(400).json({ error: 'Please check the submitted information.' })
  res.status(500).json({ error: 'Server error. Please try again later.' })
})
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))

async function start() {
  if (process.env.MONGODB_URI) {
    try { await mongoose.connect(process.env.MONGODB_URI); console.log('MongoDB connected') } catch (error) { console.error('MongoDB connection failed:', error.message) }
  } else console.warn('MONGODB_URI is not configured; booking and contact routes will return 503.')
  app.listen(port, () => console.log(`Toyota Workshop API listening on port ${port}`))
}
start()
