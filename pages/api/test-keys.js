export default async function handler(req, res) {
  const geminiKey = process.env.GEMINI_API_KEY
  const placesKey = process.env.GOOGLE_PLACES_API_KEY

  const results = {
    gemini: { configured: !!geminiKey, status: 'untested' },
    places: { configured: !!placesKey, status: 'untested' }
  }

  // Test Gemini
  if (geminiKey) {
    const models = ['gemini-2.0-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-flash']
    for (const model of models) {
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: 'Say OK' }] }], generationConfig: { maxOutputTokens: 5 } })
          }
        )
        const data = await r.json()
        if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
          results.gemini = { configured: true, status: 'working', model }
          break
        } else {
          results.gemini = { configured: true, status: 'error', error: data.error?.message || 'No response', triedModel: model }
        }
      } catch (e) {
        results.gemini = { configured: true, status: 'error', error: e.message }
      }
    }
  }

  // Test Places
  if (placesKey) {
    try {
      const r = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=dentist+sydney&key=${placesKey}`
      )
      const data = await r.json()
      if (data.status === 'OK' || data.results?.length > 0) {
        results.places = { configured: true, status: 'working' }
      } else {
        results.places = { configured: true, status: 'error', error: data.status || 'No results', details: data.error_message }
      }
    } catch (e) {
      results.places = { configured: true, status: 'error', error: e.message }
    }
  }

  return res.status(200).json(results)
}
