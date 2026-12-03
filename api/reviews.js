import { db, getUid, isJson, fail, UUID } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const { data, error } = await db
      .from("reviews")
      .select("id,book_id,title,body,rating,created_at,users(name)")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return fail(res, 500, "Could not load reviews.");
    return res.status(200).json({
      reviews: data.map((x) => ({
        id: x.id, b: x.book_id, t: x.title, x: x.body, r: x.rating,
        by: x.users ? x.users.name : "Reader", d: x.created_at,
      })),
    });
  }

  if (!isJson(req)) return fail(res, 400, "Bad request");
  const uid = await getUid(req);
  if (!uid) return fail(res, 401, "Please log in to write a review.");

  const { bookId, title, body, rating } = req.body || {};
  if (
    !UUID.test(bookId || "") ||
    typeof title !== "string" || !title.trim() || title.length > 80 ||
    typeof body !== "string" || !body.trim() || body.length > 600 ||
    !Number.isInteger(rating) || rating < 1 || rating > 5
  ) return fail(res, 400, "Please check your review and try again.");

  const { error } = await db.from("reviews").insert({ user_id: uid, book_id: bookId, title: title.trim(), body: body.trim(), rating });
  if (error) return fail(res, 500, "Could not publish your review.");
  res.status(200).json({ ok: true });
}
