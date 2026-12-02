import { describe, expect, it } from "vitest";
import { PDFDocument, degrees } from "@cantoo/pdf-lib";
import { mergePdfsLocally } from "./localPdfMerge";

async function source(sizes: number[], rotation = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const width of sizes) {
    const page = doc.addPage([width, 700]);
    if (rotation) page.setRotation(degrees(rotation));
  }
  return doc.save();
}

describe("offline PDF merging", () => {
  it("keeps all pages in selected file order and preserves page dimensions", async () => {
    const merged = await PDFDocument.load(await mergePdfsLocally([
      await source([410, 420]),
      await source([210]),
      await source([610, 620]),
    ]));
    expect(merged.getPageCount()).toBe(5);
    expect(merged.getPages().map(page => page.getWidth())).toEqual([410, 420, 210, 610, 620]);
  });

  it("preserves the rotation of pages from each input", async () => {
    const merged = await PDFDocument.load(await mergePdfsLocally([
      await source([200], 90),
      await source([300], 180),
    ]));
    expect(merged.getPages().map(page => page.getRotation().angle)).toEqual([90, 180]);
  });

  it("rejects a single PDF rather than claiming to merge it", async () => {
    await expect(mergePdfsLocally([await source([210])])).rejects.toThrow();
  });

  it("reports malformed source PDFs", async () => {
    await expect(mergePdfsLocally([await source([210]), new Uint8Array([1, 2, 3])])).rejects.toThrow();
  });
});
