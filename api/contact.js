import Contact from '../server/models/Contact.js'
import {
  connectDatabase,
  getBody,
  handleApiError,
  requireMethod,
  setCors,
  validEmail,
  validText,
} from '../server/serverless.js'

export default async function handler(req, res) {
  if (setCors(req, res)) return
  if (requireMethod(req, res, ['GET', 'POST'])) return

  try {
    const connected = await connectDatabase()
    if (!connected) return res.status(503).json({ error: 'Database is unavailable. Please try again shortly.' })

    if (req.method === 'GET') {
      const contacts = await Contact.find().sort({ createdAt: -1 }).lean()
      return res.status(200).json({ contacts })
    }

    const { name, email, subject, message } = getBody(req)
    if (![name, email, subject, message].every(validText)) {
      return res.status(400).json({ error: 'Please fill all required fields.' })
    }
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })

    const contact = await Contact.create({ name, email, subject, message })
    return res.status(201).json({ contact })
  } catch (error) {
    return handleApiError(error, res)
  }
}
