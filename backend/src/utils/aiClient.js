// Thin wrapper around Groq's OpenAI-compatible chat completions API,
// used to turn a free-text booking request ("table for 4 tomorrow
// night") into structured { date, timeSlot, guests }. Uses Node 18's
// built-in fetch, so no extra HTTP dependency is needed.
const { TIME_SLOTS } = require('./constants');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

const isConfigured = () => Boolean(process.env.GROQ_API_KEY);

const buildSystemPrompt = () => {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const weekday = today.toLocaleDateString('en-US', { weekday: 'long' });

  return `You are a reservation assistant for a restaurant. Today is ${weekday}, ${todayStr}.
The restaurant only offers these fixed dining time slots: ${TIME_SLOTS.join(', ')}.
Read the guest's message and extract a reservation request. Resolve relative dates
("tomorrow", "this Friday", "next week") into an absolute YYYY-MM-DD date using today's
date above. Choose the single closest matching time slot from the fixed list (map "dinner"
or "tonight" to an evening slot, "lunch" to a midday slot, etc). If the guest doesn't
mention a guest count, default guests to 2. If a date or time truly cannot be determined,
use null for that field.

Respond with ONLY a JSON object, no other text, in exactly this shape:
{"date": "YYYY-MM-DD" or null, "timeSlot": one of [${TIME_SLOTS.map((s) => `"${s}"`).join(', ')}] or null, "guests": number or null, "reply": "one short, friendly sentence confirming what you understood"}`;
};

// Calls the Groq API and returns the parsed { date, timeSlot, guests, reply }.
// Throws on network/API failure or unparsable output — callers should catch
// and fall back to the manual booking form.
const parseReservationRequest = async (message) => {
  if (!isConfigured()) {
    throw new Error('AI assistant is not configured (missing GROQ_API_KEY)');
  }

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: message },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Groq API error (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq API returned no content');
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    throw new Error('Could not parse AI response as JSON');
  }

  return {
    date: parsed.date || null,
    timeSlot: TIME_SLOTS.includes(parsed.timeSlot) ? parsed.timeSlot : null,
    guests: Number.isFinite(Number(parsed.guests)) ? Number(parsed.guests) : null,
    reply: typeof parsed.reply === 'string' ? parsed.reply : 'Here is what I understood from your request.',
  };
};

module.exports = { isConfigured, parseReservationRequest };
