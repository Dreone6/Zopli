export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(503).json({error: "Integration disabled pending verification"});
}
