export default function handler(req,res){res.setHeader("Cache-Control","no-store");return res.status(503).send("Purchases are not active in this preview.");}
