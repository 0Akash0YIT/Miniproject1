import { useState } from "react";
import { apiRequest } from "../lib/api";

function AIAssistant({ endpoint, title, description, placeholder }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = async (event) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy) return;

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setBusy(true);
    setError("");

    try {
      const data = await apiRequest(endpoint, {
        method: "POST",
        body: { messages: nextMessages.slice(-8) },
      });
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (requestError) {
      setMessages((current) => current.slice(0, -1));
      setInput(content);
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ai-assistant-panel" aria-label={title}>
      <header className="ai-assistant-heading">
        <div>
          <span className="ai-assistant-label">AI ASSISTANT</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </header>

      <div className="ai-assistant-messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="ai-assistant-empty">
            Ask a question. Answers use your saved TravelMate information and may not include live external updates.
          </p>
        )}
        {messages.map((message, index) => (
          <article
            className={`ai-assistant-message ai-assistant-message-${message.role}`}
            key={`${index}-${message.role}`}
          >
            <strong>{message.role === "user" ? "You" : "TravelMate AI"}</strong>
            <p>{message.content}</p>
          </article>
        ))}
        {busy && <p className="ai-assistant-thinking">Thinking…</p>}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <form className="ai-assistant-form" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor={`${endpoint}-message`}>
          Message {title}
        </label>
        <input
          id={`${endpoint}-message`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength="2000"
          placeholder={placeholder}
          required
        />
        <button type="submit" disabled={busy || !input.trim()}>
          {busy ? "Sending…" : "Ask"}
        </button>
      </form>
    </section>
  );
}

export default AIAssistant;
