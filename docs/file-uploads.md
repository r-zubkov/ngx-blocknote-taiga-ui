# File uploads and embeds

Use **Image**, **Video**, **Audio**, or **File** in the `/` or `+` menu.
Click an empty attachment to reopen the panel.

**Embed** works without a server callback. Enter a URL and press Enter or
click the embed button. BlockNote stores the URL and the filename derived
from it. Escape closes the panel and returns focus to the editor.

## Manage an attachment

Select one attachment to show its toolbar. Press `Alt+F10` to reach the
buttons and use the arrow keys to move between them.

- **Edit caption** and **Rename** update the block as you type. For images,
  **Alternative text** updates the image's `alt` attribute. Press Enter to
  return to the editor. These fields require the corresponding string props
  in the block schema.
- **Replace** opens the file panel for the same block. **Delete** removes
  the block. Use the editor's undo shortcut to restore it.
- **Download** opens the file in a new tab, including in read-only mode.
  The toolbar hides this action when the URL is blank.

If the stored URL needs a temporary access link, pass `resolveFileUrl` to
`BlockNoteEditor.create()`. Download awaits this callback with the saved URL.
If resolution fails, the toolbar shows an error. Choose Download again to retry.

## Configure uploads

Provide `uploadFile(file, blockId)` when creating the editor. The panel opens
on **Upload** and uses the block's accepted file types in the file chooser.
The callback returns a persistent URL. The panel uses the original filename
and updates the block identified by `blockId`. For additional properties,
return an update such as `{props: {url, name, caption}}`.

Start with the [quick start](../README.md#quick-start). Add these options to
`BlockNoteEditor.create()` in place of its `initialContent` option. This example
stores a single draft in the browser and uploads plain text files.

```ts
initialContent: JSON.parse(localStorage.getItem('attachment-draft') ?? 'null') ??
  [{type: 'paragraph', content: 'Hello BlockNote'}],
uploadFile: async (file, blockId) => {
  const response = await fetch('/attachments', {
    method: 'POST',
    headers: {'Content-Type': file.type, 'X-Block-Id': blockId ?? ''},
    body: file,
  });
  if (!response.ok) {
    throw new Error('Upload failed');
  }
  return response.text();
},
```

Save the document on each change by replacing the opening editor tag with
the following markup.

```html
<ngx-blocknote [editor]="instance" (contentChange)="save($event.editor)">
```

Add the method to the `App` class.

```ts
protected save(editor: BlockNoteEditor): void {
  localStorage.setItem('attachment-draft', JSON.stringify(editor.document));
}
```

## Store the files

For a local demo, save this server as `attachments.mjs` and run
`node attachments.mjs`. It accepts up to 64 KiB of UTF-8 plain text and
generates its own storage keys. The block ID identifies the editor target.
Use your application's authentication and document permissions for shared storage.

```js
import {randomUUID} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';

await mkdir('attachments', {recursive: true});
createServer(async (request, response) => {
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  const match = /^\/attachments\/([a-f0-9-]{36})\.txt$/.exec(request.url);
  try {
    if (request.method === 'GET' && match) {
      response.end(await readFile('attachments/' + match[1]));
      return;
    }
    if (request.method !== 'POST' || request.url !== '/attachments') {
      response.writeHead(404).end();
      return;
    }
    const size = Number(request.headers['content-length']);
    if (request.headers['content-type'] !== 'text/plain' ||
        !Number.isInteger(size) || size < 1 || size > 65536) {
      response.writeHead(400).end();
      return;
    }
    const chunks = [];
    for await (const chunk of request) {
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    const text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    if (text.includes('\0')) {
      response.writeHead(400).end();
      return;
    }
    const id = randomUUID();
    await writeFile('attachments/' + id, bytes, {flag: 'wx'});
    response.writeHead(201).end('/attachments/' + id + '.txt');
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : error instanceof TypeError ? 400 : 500).end();
  }
}).listen(4301, '127.0.0.1');
```

Save the proxy configuration as `proxy.conf.json` and start Angular with
`npx ng serve --proxy-config proxy.conf.json`.

```json
{
  "/attachments/**": {"target": "http://127.0.0.1:4301"}
}
```

## Verify the result

1. Type `/file`, press Enter and choose **Upload file**. Select a small
   `.txt` file. Wait for its name to appear in the document.
2. Reload the page. Check that the same filename appears. Select the file
   and choose **Download file**. Confirm that the new tab shows the original text.
3. Try a file larger than 64 KiB. The panel shows an upload error. Choose
   a smaller file to retry, or switch to **Embed** and enter an existing URL.
