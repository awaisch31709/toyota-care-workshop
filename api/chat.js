import { GoogleGenAI } from '@google/genai'
import { systemInstruction } from '../server/knowledgeBase.js'
import { getBody, requireMethod, setCors, validText } from '../server/serverless.js'

export default async function handler(req, res) {
  if (setCors(req, res)) return
  if (requireMethod(req, res, ['POST'])) return

  const { message, history = [] } = getBody(req)
  if (!validText(message)) return res.status(400).json({ error: 'Please enter a message before sending.' })
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'The server is missing GEMINI_API_KEY. Add it to Vercel environment variables and redeploy.' })
  }
  if (!Array.isArray(history) || history.length > 20) {
    return res.status(400).json({ error: 'Invalid chat history.' })
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: [...history, { role: 'user', parts: [{ text: message.trim() }] }],
      config: { systemInstruction, temperature: 0.4 },
    })

    if (!response.text?.trim()) throw new Error('Gemini returned an empty response.')
    return res.status(200).json({ reply: response.text.trim() })
  } catch (error) {
    console.error('Gemini request failed:', error.message)
    const status = error.status || error.code
    if (status === 401 || status === 403) return res.status(502).json({ error: 'Gemini rejected the API key. Check GEMINI_API_KEY and API key permissions.' })
    if (status === 429) return res.status(429).json({ error: 'The Gemini quota has been reached. Please try again shortly.' })
    if (status === 404) return res.status(502).json({ error: 'The configured Gemini model is unavailable. Check GEMINI_MODEL in Vercel environment variables.' })
    return res.status(502).json({ error: 'Chatbot is currently unavailable. Please try again later.' })
  }
}
