import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}

type ChatMessage = { role?: string; text?: string };

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "La clé Gemini est absente des variables d’environnement de ce déploiement Vercel. Vérifiez GEMINI_API_KEY puis redéployez." }, { status: 500 });
  }

  let body: { messages?: ChatMessage[] };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Le message envoyé est invalide." }, { status: 400 }); }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const contents = messages.slice(-20)
    .filter((message) => typeof message.text === "string" && (message.role === "user" || message.role === "assistant"))
    .map((message) => ({ role: message.role === "assistant" ? "model" : "user", parts: [{ text: String(message.text).slice(0, 12000) }] }));

  if (!contents.length || contents[contents.length - 1].role !== "user") {
    return NextResponse.json({ error: "Écrivez un message avant de l’envoyer." }, { status: 400 });
  }

  try {
    // Gemini 2.5 Flash is unavailable to new projects; use Google's recommended replacement.
    const model = "gemini-3.5-flash-lite";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Tu es Noxyra AI, un assistant utile, clair et bienveillant. Réponds dans la langue de l’utilisateur. N’affirme pas avoir effectué une action dans Noxyra si tu ne l’as pas réellement effectuée." }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.error?.message;
      return NextResponse.json({ error: detail || `Gemini a répondu avec le statut ${response.status}. Vérifiez le quota, le modèle et la clé API.` }, { status: response.status === 429 ? 429 : 502 });
    }
    const answer = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim();
    if (!answer) return NextResponse.json({ error: "Gemini a renvoyé une réponse vide." }, { status: 502 });
    return NextResponse.json({ text: answer });
  } catch {
    return NextResponse.json({ error: "Le serveur n’arrive pas à joindre Gemini. Réessayez dans quelques instants." }, { status: 502 });
  }
}
