export function demoResponse(prompt) {
  const hindi = /(?:in Hindi|ONLY in Hindi)/i.test(prompt);
  if (prompt.startsWith("Analyze this sales call transcript")) {
    return {
      summary: hindi ? "यह एक अभ्यास बातचीत है। परिणाम केवल प्रदर्शन के लिए हैं।" : "This was a simulated practice conversation. Review the transcript for the messages entered during the demo.",
      score: 0, sentiment: "Neutral", requirements: [], objections: [],
      next: [hindi ? "बातचीत की समीक्षा करें" : "Review the transcript"], status: "Follow-up Required"
    };
  }
  const replies = hindi ? [
    "नमस्ते! मैं आरिया का डेमो हूँ। आप अपने काम में किस समस्या को हल करना चाहते हैं?",
    "धन्यवाद। कौन सी सुविधा आपके लिए सबसे महत्वपूर्ण है?",
    "यह केवल एक प्रदर्शन है। क्या आप एक नमूना डेमो देखना चाहेंगे?"
  ] : [
    "Hello! I'm Aria in demo mode. What challenge would you like to solve?",
    "Thanks for sharing. Which feature matters most for your workflow?",
    "This is a simulated conversation. Would you like to explore a sample demo?"
  ];
  const turns = (prompt.match(/\nCustomer:/g) || []).length;
  return { reply: replies[Math.min(turns, 2)], sentiment: "Neutral", interest: 0, stage: turns === 0 ? "Discovery" : "Pitch", tag: "Scripted demo" };
}

// Vercel serverless function: keeps your API key on the server.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const prompt = req.body?.prompt;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 30000) {
    return res.status(400).json({ error: "Prompt must be a non-empty string of at most 30000 characters." });
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === "your_groq_api_key") {
    return res.status(200).json({ text: JSON.stringify(demoResponse(prompt)), demo: true });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  let response;
  try {
    response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.MODEL || "openai/gpt-oss-120b",
        max_tokens: 400,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({ error: "Groq took too long to respond. Please try again." });
    }
    return res.status(502).json({ error: "Could not reach Groq. Check the server's network connection and try again." });
  } finally {
    clearTimeout(timeout);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return res.status(502).json({ error: "Groq returned an invalid response. Try again later." });
  }

  if (!response.ok) {
    return res.status(502).json({ error: `The AI provider rejected the request (HTTP ${response.status}). Check the configured model and API key.` });
  }

  const text = result.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) {
    return res.status(502).json({ error: "Groq returned an empty response." });
  }

  return res.status(200).json({ text });
}
