import { PDFDocument } from "@cantoo/pdf-lib";

/**
 * Combine PDF pages in the supplied file order, entirely in memory.
 * No HTTP request or Java backend is involved.
 *
 * Page graphics, dimensions and rotation remain PDF objects; this is not a
 * raster-image merge. Some document-level features, including signatures,
 * bookmarks, forms and accessibility structures, may require special handling.
 */
export async function mergePdfsLocally(inputs: readonly Uint8Array[]): Promise<Uint8Array> {
  if (inputs.length < 2) {
    throw new Error("Selecione pelo menos dois arquivos PDF para mesclar.");
  }
  const destination = await PDFDocument.create();
  let totalPages = 0;
  for (const bytes of inputs) {
    let source: PDFDocument;
    try {
      source = await PDFDocument.load(bytes);
    } catch {
      throw new Error("Não foi possível abrir um dos PDFs. Verifique se há senha ou arquivo danificado.");
    }
    const indices = source.getPageIndices();
    if (indices.length === 0) {
      throw new Error("Não é possível mesclar um PDF sem páginas.");
    }
    const copied = await destination.copyPages(source, indices);
    copied.forEach(page => destination.addPage(page));
    totalPages += copied.length;
  }
  if (destination.getPageCount() !== totalPages) {
    throw new Error("Falha na validação do total de páginas mescladas.");
  }
  return destination.save();
}
