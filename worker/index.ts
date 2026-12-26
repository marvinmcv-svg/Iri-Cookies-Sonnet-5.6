/** Cloudflare entry. Static files are served from dist/; only /api/* reaches this code. */
import { handleChat } from "../server/receptionist.js";

export default {
  fetch(req: Request) {
    if (new URL(req.url).pathname !== "/api/chat") return new Response("Not found", { status: 404 });
    return handleChat(req);
  },
};
