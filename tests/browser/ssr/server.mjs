import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { fileURLToPath } from 'node:url';

const app = express();
const engine = new AngularNodeAppEngine();
const browser = fileURLToPath(new URL('../browser/', import.meta.url));

app.use(express.static(browser, { index: false, redirect: false }));
app.use(async (request, response, next) => {
  const rendered = await engine.handle(request);
  if (rendered) {
    await writeResponseToNodeResponse(rendered, response);
  } else {
    next();
  }
});

export const reqHandler = createNodeRequestHandler(app);

if (isMainModule(import.meta.url)) {
  const server = app.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    console.log(`Listening on http://127.0.0.1:${port}`);
    process.send?.(port);
  });
}
