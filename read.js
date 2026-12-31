// Reads a bill or stock-list photo with Gemini. Keys stay on the server.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { GEMINI_API_KEY, SHOP_PIN, GEMINI_MODEL } = process.env;
  if (!GEMINI_API_KEY || !SHOP_PIN) return res.status(500).json({ error: 'setup' });
  const { prompt, image, pin } = req.body || {};
  if (pin !== SHOP_PIN) return res.status(401).json({ error: 'pin' });
  if (!prompt || !image) return res.status(400).json({ error: 'input' });
  const model = GEMINI_MODEL || 'gemini-3.8-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: image } }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: 'ai', status: r.status });
  try {
    const out = await r.json();
    const text = out.candidates[0].content.parts.map(p => p.text || '').join('');
    res.status(200).json(JSON.parse(text));
  } catch (e) {
    res.status(502).json({ error: 'json' });
  }
};
