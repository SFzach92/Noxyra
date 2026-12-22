export const runtime = "nodejs";

const categories: Record<string, string> = {
  France: "France actualités",
  Monde: "actualité internationale monde",
  Sport: "sport actualités",
  Technologie: "technologie numérique intelligence artificielle",
  Sciences: "sciences recherche",
  Économie: "économie finance",
  Politique: "politique France monde",
  Culture: "culture cinéma musique",
  Environnement: "environnement climat",
  Santé: "santé médecine",
  Éducation: "éducation enseignement école université",
  Justice: "justice tribunal droit société"
};

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export async function GET(request: Request) {
  const section = new URL(request.url).searchParams.get("section") || "France";
  const query = categories[section];
  if (!query) return Response.json({ error: "Rubrique inconnue." }, { status: 400 });

  try {
    const feed = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=fr&gl=FR&ceid=FR:fr";
    const response = await fetch(feed, {
      headers: { "User-Agent": "NoxyraNews/1.0" },
      next: { revalidate: 300 }
    });
    if (!response.ok) throw new Error("Le flux de presse est momentanément indisponible.");
    const xml = await response.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
      .slice(0, 20)
      .map((match) => {
        const raw = match[1];
        const get = (tag: string) => {
          const value = raw.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)<\\/" + tag + ">", "i"))?.[1] || "";
          return decode(value);
        };
        const thumbnail =
          raw.match(/<media:content[^>]+url=["']([^"']+)/i)?.[1] ||
          raw.match(/<media:thumbnail[^>]+url=["']([^"']+)/i)?.[1] ||
          raw.match(/<enclosure[^>]+url=["']([^"']+)/i)?.[1] ||
          raw.match(/<img[^>]+src=["']([^"']+)/i)?.[1] || "";
        return { title: get("title"), link: get("link"), pubDate: get("pubDate"), description: get("description"), thumbnail };
      })
      .filter((item) => item.title && item.link);

    return Response.json({ items }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Impossible de charger les actualités." },
      { status: 502 }
    );
  }
}
