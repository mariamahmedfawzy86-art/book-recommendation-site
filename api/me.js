import { db, getUid, isJson, fail, UUID } from "./_lib.js";

const STATUS = ["want_to_read", "reading", "read"];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const uid = await getUid(req);
  if (!uid) return fail(res, 401, "Please log in.");

  if (req.method === "GET") {
    const [g, s, u] = await Promise.all([
      db.from("user_genres").select("genres(name)").eq("user_id", uid),
      db.from("saved_books").select("book_id,status,rating").eq("user_id", uid).order("created_at"),
      db.from("users").select("reading_goal").eq("id", uid).single(),
    ]);
    if (g.error || s.error || u.error) return fail(res, 500, "Could not load your data.");
    return res.status(200).json({
      genres: g.data.filter((x) => x.genres).map((x) => x.genres.name),
      saved: s.data.map((x) => ({ id: x.book_id, status: x.status, rating: x.rating })),
      goal: u.data.reading_goal,
    });
  }
