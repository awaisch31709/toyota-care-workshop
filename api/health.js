import mongoose from 'mongoose'
import { connectDatabase, requireMethod, setCors } from '../server/serverless.js'

export default async function handler(req, res) {
  if (setCors(req, res)) return
  if (requireMethod(req, res, ['GET'])) return

  try {
    await connectDatabase()
  } catch (error) {
    console.error('Health check database connection failed:', error.message)
  }

  res.status(200).json({ ok: true, database: mongoose.connection.readyState === 1 })
}
