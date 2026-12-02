import { useTranslation } from "react-i18next";
import { defineCustomTool, useToolOperation } from "@editor/hooks/tools/shared/useToolOperation";
import { defaultParameters, type MergeParameters } from "@editor/hooks/tools/merge/useMergeParameters";
import { mergePdfsLocally } from "@editor/utils/localPdfMerge";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";

export const localMergeConfig = defineCustomTool<MergeParameters>({
  operationType: "merge",
  defaultParameters,
  consumesAllInputs: true,
  validateParams: params => !params.generateTableOfContents && !params.removeDigitalSignature,
  customProcessor: async (parameters, files) => {
    if (parameters.generateTableOfContents || parameters.removeDigitalSignature) {
      throw new Error("O modo local não implementa índice automático nem remoção de assinaturas.");
    }
    if (files.length < 2) throw new Error("Selecione pelo menos dois arquivos PDF.");
    // The file editor owns the merge order, including manual drag/drop and sort.
    const inputs = await Promise.all(files.map(async file => new Uint8Array(await file.arrayBuffer())));
    const result = await mergePdfsLocally(inputs);
    const output = new File([new Uint8Array(result)], "PDF_mesclado.pdf", { type: "application/pdf" });
    return { files: [output], consumedAllInputs: true };
  },
});

export const useLocalMergeOperation = () => {
  const { t } = useTranslation();
  return useToolOperation<MergeParameters>({
    ...localMergeConfig,
    getErrorMessage: createStandardErrorHandler(t("merge.error.failed", "Falha ao mesclar PDFs")),
  });
};
