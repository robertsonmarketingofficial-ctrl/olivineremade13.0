export const config = {
  api: {
    bodyParser: {
      sizeLimit: '2mb',
    },
  },
}

const CALLUM = {
  name: 'Callum Robertson',
  email: 'robertsonmarketingofficial@gmail.com',
  phone: '0405 866 392'
}

function businessCtx(lead) {
  if (!lead) return ''
  return `Business: ${lead.name || 'Unknown'}
Address: ${lead.address || 'Unknown'}
Phone: ${lead.phone || 'Not listed'}
Website: ${lead.website || 'None'}
Website Status: ${lead.websiteSignal || 'Unknown'}
Rating: ${lead.rating ? `${lead.rating}/5 (${lead.reviewCount || 0} reviews)` : 'Not rated'}
Category: ${lead.category || 'Local business'}`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { type, lead, question, leads } = req.body
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY not found in environment variables. Add it in Vercel → Settings → Environment Variables, then redeploy.' })

  let prompt = ''

  if (type === 'research') {
    prompt = `You are a sharp sales research assistant for ${CALLUM.name}, a marketing consultant.
${businessCtx(lead)}
Question: ${question}
Answer concisely and practically. Actionable insights only. Max 200 words.`
  }

  if (type === 'auto_research') {
    prompt = `You are a sales intelligence assistant for ${CALLUM.name}.
${businessCtx(lead)}
Give a quick 3-point sales brief: 1) What opportunity exists here, 2) Best pitch angle, 3) One thing to say to open the conversation. Be specific to this business. Max 150 words total.`
  }

  if (type === 'emails') {
    prompt = `Write two outreach emails for ${CALLUM.name} (${CALLUM.email}, ${CALLUM.phone}).
${businessCtx(lead)}
Rules: Sound human not AI. Concise and confident. Reference something specific. Clear CTA. Include contact info at end.
EMAIL 1 - Website/Marketing pitch: Focus on their ${lead?.websiteSignal || 'online presence'} gap.
EMAIL 2 - General intro: Broader Robertson Marketing intro, angle relevant to their business type.
Format EXACTLY:
---EMAIL1---
Subject: [subject]
[body]
---EMAIL2---
Subject: [subject]
[body]
---END---`
  }

  if (type === 'lovable') {
    prompt = `Create a Lovable.dev website brief for this local business.
${businessCtx(lead)}
Include: business type + target customers, pages needed, design direction (colors/feel), key content per page, specific features (booking/gallery/testimonials), mobile-first requirement.
Make it specific to THIS business. Ready to paste into Lovable.dev.`
  }

  if (type === 'bulk_emails') {
    prompt = `Write a bulk outreach email template for ${CALLUM.name} (${CALLUM.email}, ${CALLUM.phone}).
Use [BUSINESS_NAME] placeholder. Sound personal not mass-email. Focus on local business online marketing. Under 150 words. Strong subject line.
Format:
---EMAIL---
Subject: [subject]
[body with [BUSINESS_NAME]]
---END---`
  }

  if (type === 'quote') {
    prompt = `Generate one short motivational quote for a young sales entrepreneur — either about sales, business, persistence, or success mindset. Make it punchy, real, and energising. 1-2 sentences max. No attribution needed. Just the quote.`
  }

  if (type === 'score_explanation') {
    prompt = `Explain this lead score briefly for ${CALLUM.name}.
${businessCtx(lead)}
Score: ${lead?.score}/99, Tier: ${lead?.tier}
In 3 short bullet points explain: what drove this score up, what the opportunity is, and what to say first. Keep it tight.`
  }

  if (type === 'sms') {
    prompt = `Write 3 short SMS templates for ${CALLUM.name} to send to local Australian businesses (tradies, small biz owners).
Context about the business:
${businessCtx(lead)}
Rules:
- Australian casual tone — short, direct, no corporate speak
- Each under 160 characters
- Sound like a real person texting, not a business
- Include a question or CTA
- Don't start with "Hi [Name]" every time, vary it
- Callum's number: ${CALLUM.phone}
Format each as:
SMS 1: [text]
SMS 2: [text]  
SMS 3: [text]`
  }

  if (type === 'proposal') {
    prompt = `Write a professional email proposal for ${CALLUM.name} to send to this business.
${businessCtx(lead)}
The proposal should:
- Be ready to paste into an email
- Have a subject line
- Introduce Robertson Marketing briefly
- Identify the specific problem/opportunity for this business
- Present 3 service tiers with pricing:
  * Starter: Website build $1,500 + hosting $100/mo
  * Growth: Above + Local SEO $250/mo
  * Full Service: Above + Meta Ads $400/mo
- Include a clear next step (15-min call)
- Sound professional but not corporate
- End with Callum's contact details: ${CALLUM.email} | ${CALLUM.phone}
Format:
Subject: [subject line]
[email body]`
  }

  if (type === 'competitor_insight') {
    prompt = `You are helping ${CALLUM.name} prepare to pitch to this business:
${businessCtx(lead)}
Write a brief competitor context briefing:
1. What kind of online presence do competitors in this niche typically have?
2. What does a GOOD version of this business's website look like?
3. One specific thing Callum can say to make the competitor angle land in a pitch conversation.
Keep it under 200 words and make it practical.`
  }

  if (!prompt) return res.status(400).json({ error: 'Invalid type' })

  const MODELS = [
    'gemini-2.0-flash',
    'gemini-1.5-flash-latest',
    'gemini-1.5-flash',
  ]
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.75, maxOutputTokens: 1500 }
  })
  for (const model of MODELS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
      )
      const data = await r.json()
      if (data.error) { console.warn(`Model ${model} failed: ${data.error.message}`); continue }
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
      if (!text) continue
      return res.status(200).json({ result: text, model })
    } catch (err) {
      console.warn(`Model ${model} threw: ${err.message}`); continue
    }
  }
  return res.status(500).json({ error: 'All AI models failed. Check your Gemini API key in Vercel environment variables.' })
}
