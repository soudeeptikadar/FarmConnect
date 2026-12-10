import React, { FormEvent, useEffect, useRef, useState } from 'react';
import { MaterialIcon } from './MaterialIcon';
import { apiFetch } from '../lib/api';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type AssistantResponse = { reply: string };

interface LandingGeminiAssistantProps {
  role: 'farmer' | 'buyer';
  context: string;
  isHindi: boolean;
}

export const LandingGeminiAssistant: React.FC<LandingGeminiAssistantProps> = ({ role, context, isHindi }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, open]);

  const sendMessage = async (message: string) => {
    const text = message.trim();
    if (!text || loading) return;
    const nextMessages = [...messages, { role: 'user' as const, content: text }].slice(-8);
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setLoading(true);
    try {
      const response = await apiFetch<AssistantResponse>('/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          role,
          context,
          history: nextMessages.slice(0, -1),
        }),
      });
      setMessages((current) => [...current, { role: 'assistant', content: response.reply }].slice(-8));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The assistant could not reply. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(draft);
  };

  const prompts = isHindi
    ? ['मैं उपज कैसे खोजूँ?', 'मेरे मैच कैसे बनते हैं?']
    : ['How do I find produce?', 'How are my matches chosen?'];

  return (
    <div className="fc-ai-assistant">
      {open && (
        <section className="fc-ai-panel" aria-labelledby="fc-ai-title" aria-describedby="fc-ai-description">
          <header className="fc-ai-panel__header">
            <span className="fc-ai-panel__spark"><MaterialIcon name="auto_awesome" /></span>
            <div>
              <h2 id="fc-ai-title">FarmConnect AI</h2>
              <p id="fc-ai-description">{isHindi ? 'Gemini से बाज़ार सहायता' : 'Marketplace help, powered by Gemini'}</p>
            </div>
            <button type="button" className="fc-ai-panel__close" onClick={() => setOpen(false)} aria-label={isHindi ? 'सहायक बंद करें' : 'Close assistant'}>
              <MaterialIcon name="close" />
            </button>
          </header>

          <div className="fc-ai-panel__messages" ref={historyRef} aria-live="polite" aria-label={isHindi ? 'बातचीत' : 'Conversation'}>
            {messages.length === 0 && (
              <div className="fc-ai-message fc-ai-message--assistant">
                {isHindi
                  ? 'नमस्ते! मैं उपज, खरीदार मांग और आपके मैच समझने में मदद कर सकता हूँ।'
                  : 'Hi! I can help you explore produce, buyer requests, and your recommendations.'}
              </div>
            )}
            {messages.map((message, index) => (
              <div className={`fc-ai-message fc-ai-message--${message.role}`} key={`${index}-${message.role}`}>
                {message.content}
              </div>
            ))}
            {loading && <div className="fc-ai-message fc-ai-message--assistant fc-ai-message--loading">{isHindi ? 'सोच रहा हूँ…' : 'Thinking…'}</div>}
            {error && <p className="fc-ai-error" role="alert">{error}</p>}
          </div>

          {messages.length === 0 && (
            <div className="fc-ai-panel__prompts">
              {prompts.map((prompt) => <button type="button" key={prompt} onClick={() => void sendMessage(prompt)}>{prompt}</button>)}
            </div>
          )}

          <form className="fc-ai-panel__form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="fc-ai-question">{isHindi ? 'अपना सवाल लिखें' : 'Ask a question'}</label>
            <input
              id="fc-ai-question"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={isHindi ? 'अपना सवाल लिखें…' : 'Ask about FarmConnect…'}
              maxLength={1200}
              disabled={loading}
            />
            <button type="submit" disabled={!draft.trim() || loading} aria-label={isHindi ? 'सवाल भेजें' : 'Send question'}>
              <MaterialIcon name="arrow_upward" />
            </button>
          </form>
          <p className="fc-ai-panel__disclaimer">{isHindi ? 'जवाबों की पुष्टि करें; कीमतें लाइव नहीं हैं।' : 'Check important details; prices shown here are not live.'}</p>
        </section>
      )}

      <button
        type="button"
        className="fc-ai-launcher"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <MaterialIcon name={open ? 'close' : 'auto_awesome'} />
        <span>{isHindi ? 'FasalConnect AI' : 'Ask FarmConnect AI'}</span>
      </button>
    </div>
  );
};
