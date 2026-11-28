/**
 * Note attachments (images).
 *
 * Images pasted, dropped or picked in the editor are written here, next to the
 * database, and referenced from notes with a `brainmash-attachment://<name>`
 * URL that main.cjs serves through a custom protocol. Keeping the bytes out of
 * the data file means the JSON copy and daily snapshots stay small.
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/bmp": "bmp",
};

/** Only names this module could have produced are ever resolved back to a file. */
const SAFE_NAME = /^[a-f0-9]{16}\.(png|jpg|gif|webp|svg|avif|bmp)$/;

function createAttachments(userDataDir) {
  const dir = path.join(userDataDir, "attachments");

  function save(dataUrl) {
    const match = /^data:([^;,]+);base64,(.+)$/s.exec(String(dataUrl ?? ""));
    if (!match) return null;
    const extension = EXTENSIONS[match[1].toLowerCase()];
    if (!extension) return null;
    const buffer = Buffer.from(match[2], "base64");
    if (!buffer.length) return null;
    fs.mkdirSync(dir, { recursive: true });
    const name = `${crypto.randomBytes(8).toString("hex")}.${extension}`;
    fs.writeFileSync(path.join(dir, name), buffer);
    return name;
  }

  /** Resolves a stored name to an existing file inside the attachments folder. */
  function resolve(name) {
    if (!SAFE_NAME.test(String(name ?? ""))) return null;
    const file = path.join(dir, name);
    if (path.dirname(file) !== dir) return null;
    try {
      return fs.statSync(file).isFile() ? file : null;
    } catch {
      return null;
    }
  }

  return { save, resolve };
}

module.exports = { createAttachments, ATTACHMENT_SCHEME: "brainmash-attachment" };
