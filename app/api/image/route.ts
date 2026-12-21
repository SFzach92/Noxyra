import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "La clé GEMINI_API_KEY est absente de ce déploiement." }, { status: 500 });
  let body: { prompt?: string; aspectRatio?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const prompt = String(body.prompt || "").trim();
  if (prompt.length < 8) return NextResponse.json({ error: "Décrivez un peu plus l’image à créer." }, { status: 400 });
  if (prompt.length > 3000) return NextResponse.json({ error: "La description est trop longue (3 000 caractères maximum)." }, { status: 400 });
  const allowed = ["1:1", "16:9", "9:16", "4:3", "3:4"];
  const aspectRatio = allowed.includes(String(body.aspectRatio)) ? String(body.aspectRatio) : "1:1";
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-image:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Crée une image originale correspondant à cette demande : " + prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio, imageSize: "1K" } }
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || "Le service Gemini Image n’a pas accepté la demande." }, { status: response.status === 429 ? 429 : 502 });
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((part: any) => part.inlineData?.data || part.inline_data?.data);
    const imageData = imagePart?.inlineData || imagePart?.inline_data;
    if (!imageData?.data) return NextResponse.json({ error: "Gemini n’a renvoyé aucune image. Vérifiez l’accès au modèle et le quota de votre clé." }, { status: 502 });
    return NextResponse.json({ image: "data:" + (imageData.mimeType || imageData.mime_type || "image/png") + ";base64," + imageData.data, text: parts.filter((p: any) => p.text).map((p: any) => p.text).join("\n") });
  } catch {
    return NextResponse.json({ error: "Impossible de joindre le service de génération d’images." }, { status: 502 });
  }
}
