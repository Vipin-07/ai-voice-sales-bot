export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  const key = process.env.GROQ_API_KEY?.trim();
  return res.status(200).json({ status: 'ok', mode: key && key !== 'your_groq_api_key' ? 'ai' : 'demo' });
}
