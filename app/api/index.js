// API Express. En Vercel corre como Serverless Function; en local con `npm run api`.
import express from 'express'
import planes from '../src/data/planes.json' with { type: 'json' }

const app = express()
app.use(express.json())

app.get('/api/plan', (req, res) => res.json(planes[0]))
app.get('/api/salud', (req, res) => res.json({ ok: true }))

export default app
