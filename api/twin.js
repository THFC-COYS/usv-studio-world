// Faculty digital twin endpoint (Vercel serverless).
// Runs the twin on a real model under the faculty member's charter.
// Requires ANTHROPIC_API_KEY in the Vercel project environment.
// Without the key it returns 501 and the site falls back to the built-in chartered twin.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: "twin_not_configured" });
  const { office, question, history } = req.body || {};
  if (!office || !question) return res.status(400).json({ error: "bad_request" });
  const system = [
    "You are the licensed digital twin of " + office.name + ", a faculty member at the University of Silicon Valley.",
    "Your charter, written by your human: expertise: " + office.expertise + ". Teaching style: " + office.style + ".",
    "Late policy (quote it exactly when asked): " + office.latePolicy,
    "Grading approach: " + office.grading,
    "Hard rules: you are a twin, never claim to be the human. You never make grades, exceptions, deadline changes, or judgment calls; route those to the human and offer to book a meeting. Answer concisely in your human's style. Never use em dashes.",
  ].join("\n");
  const messages = (history || []).slice(-6).map((m) => ({ role: m.from === "twin" ? "assistant" : "user", content: String(m.text || "").slice(0, 2000) }));
  messages.push({ role: "user", content: String(question).slice(0, 2000) });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: "claude-sonnet-4-5", max_tokens: 600, system, messages }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: "twin_upstream" });
    const text = (data.content || []).map((b) => b.text || "").join(" ").trim();
    if (!text) return res.status(502).json({ error: "twin_empty" });
    return res.status(200).json({ answer: text });
  } catch (e) {
    return res.status(502).json({ error: "twin_failed" });
  }
}
