/**
 * Browser-local PDF conversions. No server, Java sidecar or cloud dependency.
 * TXT only extracts an existing text layer; scanned pages require OCR first.
 */
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

export const isLocalPdfConversion = (from: string, to: string): boolean =>
  from === "pdf" && ["txt", "png", "jpg"].includes(to);

const replaceExtension = (name: string, extension: string): string =>
  `${name.replace(/\.[^.]+$/, "")}.${extension}`;

const canvasBlob = (canvas: HTMLCanvasElement, mime: string): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Unable to encode image")),
      mime,
      mime === "image/jpeg" ? 0.92 : undefined,
    );
  });

export async function convertPdfLocally(
  files: File[],
  target: "txt" | "png" | "jpg",
  dpi = 150,
): Promise<File[]> {
  const output: File[] = [];
  for (const file of files) {
    const source = new Uint8Array(await file.arrayBuffer());
    const task = getDocument({ data: source });
    const doc = await task.promise;
    try {
      if (target === "txt") {
        const pages: string[] = [];
        for (let n = 1; n <= doc.numPages; n++) {
          const content = await (await doc.getPage(n)).getTextContent();
          pages.push(content.items
            .map(item => ("str" in item ? item.str : ""))
            .filter(Boolean).join(" "));
        }
        const text = pages.join("\n\n");
        if (!text.trim()) {
          throw new Error(
            `No searchable text found in ${file.name}. Run OCR before exporting to TXT.`,
          );
        }
        output.push(new File([text], replaceExtension(file.name, "txt"), {
          type: "text/plain;charset=utf-8",
        }));
        continue;
      }

      const mime = target === "jpg" ? "image/jpeg" : "image/png";
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale: Math.max(72, Math.min(600, dpi)) / 72 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is unavailable");
        if (target === "jpg") {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        const blob = await canvasBlob(canvas, mime);
        const basename = file.name.replace(/\.[^.]+$/, "");
        output.push(new File(
          [blob],
          `${basename}_page_${String(n).padStart(3, "0")}.${target}`,
          { type: mime },
        ));
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    } finally {
      await doc.destroy();
    }
  }
  return output;
}
