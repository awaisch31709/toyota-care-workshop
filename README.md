# Toyota Workshop Assistant

A responsive Toyota service-center website with a domain-aware Gemini assistant, MongoDB appointment booking, and contact messages. The browser never receives the Gemini key: React calls the local Express API and the API calls Gemini.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`, then configure Gemini and MongoDB. The Gemini variable name **must** be `GEMINI_API_KEY` (not `VITE_GEMINI_API_KEY`):

   ```env
   GEMINI_API_KEY=your_google_ai_studio_key
   GEMINI_MODEL=gemini-2.5-flash
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/toyota-workshop?retryWrites=true&w=majority
   PORT=5000
   ```

   Keep `.env` in the project root. It is ignored by Git and is read only by the Express server.

3. Start the frontend and backend together:

   ```bash
   npm run dev
   ```

   - Website: `http://localhost:5173`
   - API health check: `http://localhost:5000/api/health`

## Commands

- `npm run dev` — runs Vite and the API server in watch mode.
- `npm run dev:client` — runs only Vite.
- `npm run dev:server` — runs only Express.
- `npm run build` — creates a production frontend build.
- `npm start` — starts the Express API for production.

## MongoDB

Create a free MongoDB Atlas cluster (or run MongoDB locally), create a database user, and paste its connection string as `MONGODB_URI`. The server connects at startup. Once connected:

- `POST /api/appointments` stores validated appointment requests in the `appointments` collection.
- `GET /api/appointments` lists appointments for future admin/testing use.
- `POST /api/contact` stores validated messages in the `contacts` collection.
- `GET /api/contact` lists contact messages for future admin/testing use.

If MongoDB is not configured or unavailable, the form API returns a clear `503` response rather than losing submissions.

## Gemini and Vercel deployment notes

- Create a Google AI Studio key with Gemini API access, then set `GEMINI_API_KEY` in your hosting provider's server-side environment variables.
- Do **not** use a `VITE_GEMINI_API_KEY`; Vite exposes `VITE_*` values to every visitor.
- This repo includes Vercel serverless routes in `api/`, so the deployed frontend can call `/api/chat`, `/api/appointments`, `/api/contact`, and `/api/health` on the same domain.
- In Vercel Project Settings -> Environment Variables, add `GEMINI_API_KEY`, `GEMINI_MODEL`, and `MONGODB_URI`, then redeploy. `GEMINI_MODEL` can be omitted to use `gemini-2.5-flash`.
- Do not set `VITE_API_BASE_URL` on Vercel unless your API is hosted on a separate domain. If you do host the API separately, also set `CLIENT_ORIGIN` to your deployed frontend URL.
- If your account does not support the default model, set `GEMINI_MODEL` to a Gemini model available to that key.
- Workshop contact details in `server/knowledgeBase.js` and the visible site are intentional placeholders; replace them before launch.

## Project structure

- `src/` — React landing page, service modal, booking/contact forms, and chat interface.
- `server/index.js` — validated API routes, Gemini integration, and MongoDB connection.
- `server/models/` — MongoDB appointment and contact schemas.
- `server/knowledgeBase.js` — workshop-specific context passed to the model on every request.
