import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** Serves /api/chat during `vite dev` with the same handler production uses. */
function chatApi(): Plugin {
  return {
    name: "chat-api",
    configureServer(server) {
      server.middlewares.use("/api/chat", async (req, res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const c of req) {
          if ((size += c.length) > 64_000) return void res.writeHead(413).end();
          chunks.push(c);
        }
        const { handleChat } = await server.ssrLoadModule("/server/receptionist.ts");
        const response: Response = await handleChat(new Request(`http://${req.headers.host}/api/chat`, {
          method: req.method,
          headers: req.headers as Record<string, string>,
          body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
        }));
        res.writeHead(response.status, Object.fromEntries(response.headers));
        const reader = response.body?.getReader();
        res.on("close", () => void reader?.cancel().catch(() => {}));
        while (reader) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "ANTHROPIC_");
  for (const [k, v] of Object.entries(env)) process.env[k] ||= v;
  return { plugins: [react(), chatApi()] };
});
