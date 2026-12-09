export async function onRequestGet() { return new Response("Integration disabled pending verification", {status:503,headers:{"Cache-Control":"no-store"}}); }
