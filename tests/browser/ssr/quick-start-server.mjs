import express from 'express';

const app = express();
app.use(express.static('dist/packed-quick-start/browser'));
const server = app.listen(0, '127.0.0.1', () => process.send(server.address().port));
