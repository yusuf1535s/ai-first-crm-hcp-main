import { useState } from "react";

function ChatAssistant() {
  const [text, setText] = useState("");

  const parseDateFromText = (txt) => {
    const lower = txt.toLowerCase();
    const today = new Date();

    // "today" / "this morning"
    if (/\btoday\b/.test(lower)) {
      return today.toISOString().slice(0, 10);
    }
    // "yesterday"
    if (/\byesterday\b/.test(lower)) {
      const d = new Date(today);
      d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    }
    // "tomorrow"
    if (/\btomorrow\b/.test(lower)) {
      const d = new Date(today);
      d.setDate(d.getDate() + 1);
      return d.toISOString().slice(0, 10);
    }
    // YYYY-MM-DD
    const iso = txt.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
    if (iso) return iso[0];
    // MM/DD/YYYY or DD/MM/YYYY (assume first is month if <=12, else day)
    const slash = txt.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
    if (slash) {
      const [, a, b, y] = slash;
      const first = parseInt(a, 10);
      const second = parseInt(b, 10);
      // If first > 12, it's DD/MM
      const [mo, da] = first > 12 ? [b, a] : [a, b];
      return `${y}-${mo.padStart(2, "0")}-${da.padStart(2, "0")}`;
    }
    // "March 5", "March 5th", "5 March", "5th March 2026"
    const months = "january|february|march|april|may|june|july|august|september|october|november|december";
    const shortMonths = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
    const monthNames = months.split("|");
    const shortNames = shortMonths.split("|");
    const allMonths = [...monthNames, ...shortNames];

    for (let i = 0; i < allMonths.length; i++) {
      const m = allMonths[i];
      const re = new RegExp(`\\b${m}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(\\d{4}))?\\b`, "i");
      const match = txt.match(re);
      if (match) {
        const monthIdx = i < 12 ? i : i - 12;
        const day = match[1].padStart(2, "0");
        const year = match[2] || today.getFullYear();
        const month = String(monthIdx + 1).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
      const re2 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${m}(?:\\s*,?\\s*(\\d{4}))?\\b`, "i");
      const match2 = txt.match(re2);
      if (match2) {
        const monthIdx = i < 12 ? i : i - 12;
        const day = match2[1].padStart(2, "0");
        const year = match2[2] || today.getFullYear();
        const month = String(monthIdx + 1).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
    }
    return "";
  };

  const parseTimeFromText = (txt) => {
    const lower = txt.toLowerCase();
    // noon, midnight
    if (/\bnoon\b/.test(lower)) return "12:00";
    if (/\bmidnight\b/.test(lower)) return "00:00";
    // 2pm, 2:30pm, 10am (check before 24h to handle 2:30pm correctly)
    const ampm = txt.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (ampm) {
      let h = parseInt(ampm[1], 10);
      const m = (ampm[2] || "00").padStart(2, "0");
      if (ampm[3].toLowerCase() === "pm" && h < 12) h += 12;
      if (ampm[3].toLowerCase() === "am" && h === 12) h = 0;
      return `${String(h).padStart(2, "0")}:${m}`;
    }
    // 24h: 14:30, 14:00, 9:00 (no am/pm)
    const h24 = txt.match(/\b(\d{1,2}):(\d{2})\b/);
    if (h24) {
      const h = parseInt(h24[1], 10);
      const m = h24[2].padStart(2, "0");
      if (h >= 0 && h <= 23) return `${String(h).padStart(2, "0")}:${m}`;
    }
    // "morning" ~9am, "afternoon" ~2pm, "evening" ~6pm
    if (/\bmorning\b/.test(lower)) return "09:00";
    if (/\bafternoon\b/.test(lower)) return "14:00";
    if (/\bevening\b/.test(lower)) return "18:00";
    return "";
  };

  const handleSend = () => {
    if (!text.trim()) return;

    // VERY SIMPLE NLP (safe & predictable)
    const data = {};

    if (text.toLowerCase().includes("dr")) {
      data.hcpName = text.match(/dr\.?\s+\w+/i)?.[0] || "";
    }

    if (text.toLowerCase().includes("drug")) {
      data.product = "Discussed drug";
    }

    const parsedDate = parseDateFromText(text);
    if (parsedDate) data.date = parsedDate;

    const parsedTime = parseTimeFromText(text);
    if (parsedTime) data.time = parsedTime;

    data.summary = text;

    // Emit custom event to form
    window.dispatchEvent(
      new CustomEvent("ai-fill-form", { detail: data })
    );

    setText("");
  };

  return (
    <div className="chat-card">
      <h3>🤖 AI Assistant</h3>

      <div className="chat-bubble">
        Log interaction details here (e.g., "Met Dr. Smith on March 5 at 2pm,
        discussed hypertension drug, positive sentiment"). Include date and time
        to auto-fill the form.
      </div>

      <div className="chat-input">
        <input
          placeholder="Describe interaction..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button onClick={handleSend}>Send</button>
      </div>
    </div>
  );
}

export default ChatAssistant;
