import { db, fail } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return fail(res, 405, "Method not allowed");

  const [b, g, r] = await Promise.all([
    db.from("books").select("id,title,author,summary,genres(name)").order("title"),
    db.from("genres").select("name").order("name"),
    db.from("book_ratings").select("book_id,avg_rating"),
  ]);
  if (b.error || g.error || r.error) return fail(res, 500, "Could not load books.");

  const rate = Object.fromEntries((r.data || []).map((x) => [x.book_id, Number(x.avg_rating)]));
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(200).json({
    genres: g.data.map((x) => x.name),
    books: b.data.map((x) => ({
      id: x.id,
      t: x.title,
      a: x.author,
      g: x.genres ? x.genres.name : "",
      s: x.summary || "",
      r: rate[x.id] || null,
    })),
  });
}
