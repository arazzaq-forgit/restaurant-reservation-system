import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { IconTicket, IconCheck } from './Icons';

// A natural-language booking helper: the guest types what they want in
// plain English, the backend asks an LLM to turn it into a structured
// { date, timeSlot, guests }, and this component hands that straight to
// the parent form via onParsed(). Renders nothing if the server has no
// GROQ_API_KEY configured, so the booking form works fully without it.
export default function AssistantWidget({ onParsed }) {
  const [configured, setConfigured] = useState(null);
  const [message, setMessage] = useState('');
  const [thread, setThread] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    api.get('/assistant/status')
      .then((res) => setConfigured(res.data.data.configured))
      .catch(() => setConfigured(false));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [thread]);

  if (configured === false) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const text = message.trim();
    if (!text || loading) return;

    setThread((t) => [...t, { role: 'user', text }]);
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/parse', { message: text });
      const { date, timeSlot, guests, reply } = res.data.data;
      setThread((t) => [...t, { role: 'assistant', text: reply, parsed: { date, timeSlot, guests } }]);
    } catch (err) {
      const msg = err.response?.data?.message || 'The assistant is unavailable right now — try the form below.';
      setError(msg);
      setThread((t) => [...t, { role: 'assistant', text: msg, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const applyParsed = (parsed) => {
    onParsed(parsed);
  };

  return (
    <div className="assistant-widget card fade-in">
      <div className="assistant-head">
        <span className="assistant-avatar"><IconTicket width={15} height={15} /></span>
        <div>
          <strong>Ask for a table</strong>
          <p className="muted" style={{ margin: 0 }}>Try "table for 4 tomorrow night" — I'll fill in the form.</p>
        </div>
      </div>

      {thread.length > 0 && (
        <div className="assistant-thread">
          {thread.map((m, i) => (
            <div key={i} className={`assistant-msg ${m.role}`}>
              <p>{m.text}</p>
              {m.parsed && (m.parsed.date || m.parsed.timeSlot || m.parsed.guests) && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyParsed(m.parsed)}>
                  <IconCheck width={13} height={13} /> Use this
                </button>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}

      <form className="assistant-input-row" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="e.g. a table for 2 this Friday evening"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={configured === null}
        />
        <button className="btn btn-primary btn-sm" type="submit" disabled={loading || !message.trim()} style={{ marginTop: 0 }}>
          {loading ? '…' : 'Ask'}
        </button>
      </form>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
