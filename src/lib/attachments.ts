import { getBridge } from "./storage";

/**
 * Images in notes. In the desktop app the file is copied into an `attachments`
 * folder next to the data store and referenced with a custom URL; in a plain
 * browser there is nowhere to write, so the image is embedded as a data URL.
 */

const ATTACHMENT_SCHEME = "brainmash-attachment";

/** Largest image we accept, to keep the data file (and browser storage) sane. */
const MAX_BYTES = 12 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}

/** Stores an image and returns the URL to put in the note, or null if unusable. */
async function saveImage(file: File): Promise<string | null> {
  if (!file.type.startsWith("image/") || file.size > MAX_BYTES) return null;
  const dataUrl = await readAsDataUrl(file);
  const bridge = getBridge();
  if (bridge?.attachments) {
    try {
      const name = await bridge.attachments.save(dataUrl);
      if (name) return `${ATTACHMENT_SCHEME}://${name}`;
    } catch {
      /* fall back to embedding the image */
    }
  }
  return dataUrl;
}

/** A readable alt text from a file name, e.g. "Screen shot.png" -> "Screen shot". */
function imageAlt(file: File): string {
  return file.name.replace(/\.[^.]+$/, "").trim() || "image";
}

/** Turns dropped, pasted or picked images into a Markdown block. */
export async function imagesToMarkdown(files: File[]): Promise<string> {
  const images = files.filter((file) => file.type.startsWith("image/"));
  if (!images.length) return "";
  const parts = await Promise.all(
    images.map(async (file) => {
      const url = await saveImage(file);
      return url ? `![${imageAlt(file)}](${url})` : null;
    }),
  );
  return parts.filter((part): part is string => !!part).join("\n");
}
