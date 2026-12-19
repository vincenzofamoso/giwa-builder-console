import { createApp } from "./app";
const port = Number(process.env.PORT || 19081);
const server = createApp().listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log(`GIWA console listening on ${port}`),
);
process.on("SIGTERM", () => server.close());
