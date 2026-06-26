import Appointment from '../server/models/Appointment.js'
import {
  connectDatabase,
  getBody,
  handleApiError,
  requireMethod,
  setCors,
  validEmail,
  validPhone,
  validText,
} from '../server/serverless.js'

export default async function handler(req, res) {
  if (setCors(req, res)) return
  if (requireMethod(req, res, ['GET', 'POST'])) return

  try {
    const connected = await connectDatabase()
    if (!connected) return res.status(503).json({ error: 'Database is unavailable. Please try again shortly.' })

    if (req.method === 'GET') {
      const appointments = await Appointment.find().sort({ createdAt: -1 }).lean()
      return res.status(200).json({ appointments })
    }

    const { name, phone, email, carModel, serviceType, preferredDate, preferredTime, message = '' } = getBody(req)
    if (![name, phone, email, carModel, serviceType, preferredDate, preferredTime].every(validText)) {
      return res.status(400).json({ error: 'Please fill all required fields.' })
    }
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })
    if (!validPhone(phone)) return res.status(400).json({ error: 'Please enter a valid phone number.' })

    const appointment = await Appointment.create({ name, phone, email, carModel, serviceType, preferredDate, preferredTime, message })
    return res.status(201).json({ appointment })
  } catch (error) {
    return handleApiError(error, res)
  }
}
