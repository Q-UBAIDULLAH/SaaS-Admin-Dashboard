export function notFound(_req, res) {
  res.status(404).json({ error: "Not found" });
}

export function errorHandler(err, _req, res, _next) {
  if (err.name === "CastError") return res.status(404).json({ error: "Not found" }); // bad ObjectId
  if (err.code === 11000) return res.status(409).json({ error: "Already exists" });
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
