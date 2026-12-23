import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDocument: vi.fn(),
  destroy: vi.fn(),
}));
vi.mock("pdfjs-dist", () => ({
  getDocument: mocks.getDocument,
  GlobalWorkerOptions: {},
}));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({ default: "local-worker" }));
import { convertPdfLocally, isLocalPdfConversion } from "./localPdfConversion";

describe("offline conversion", () => {
  it.each(["txt", "png", "jpg"])("accepts PDF → %s", (target) => {
    expect(isLocalPdfConversion("pdf", target)).toBe(true);
  });
  it.each([["pdf", "docx"], ["pdf", "xlsx"], ["docx", "pdf"], ["pdf", ""]])(
    "does not claim unsupported conversion %s → %s", (from, to) => {
      expect(isLocalPdfConversion(from, to)).toBe(false);
    },
  );
  it("extracts a local text file and closes the PDF", async () => {
    mocks.destroy.mockResolvedValue(undefined);
    mocks.getDocument.mockReturnValue({ promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({ getTextContent: async () => ({ items: [{ str: "Teste offline" }] }) }),
      destroy: mocks.destroy,
    }) });
    const source = new File(["pdf"], "exemplo.pdf");
    Object.defineProperty(source, "arrayBuffer", { value: async () => new ArrayBuffer(3) });
    const [output] = await convertPdfLocally([source], "txt");
    expect(output.name).toBe("exemplo.txt");
    expect(output.type).toContain("text/plain");
    expect(await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsText(output);
    })).toBe("Teste offline");
    expect(mocks.destroy).toHaveBeenCalled();
  });
});
