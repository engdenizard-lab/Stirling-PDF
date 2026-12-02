import React from "react";
import { Stack, Checkbox, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { MergeParameters } from "@editor/hooks/tools/merge/useMergeParameters";

interface MergeSettingsProps {
  parameters: MergeParameters;
  onParameterChange: <K extends keyof MergeParameters>(
    key: K,
    value: MergeParameters[K],
  ) => void;
  disabled?: boolean;
  localMode?: boolean;
}

const MergeSettings: React.FC<MergeSettingsProps> = ({
  parameters,
  onParameterChange,
  disabled = false,
  localMode = false,
}) => {
  const { t } = useTranslation();

  return (
    <Stack gap="md">
      {localMode && <Text size="xs" c="dimmed">Mesclagem local: os PDFs permanecem neste computador. Índice automático e remoção de assinaturas não estão disponíveis neste modo. Assinaturas digitais existentes podem perder a validade ao mesclar documentos.</Text>}
      <Checkbox
        label={t(
          "merge.removeDigitalSignature.label",
          "Remove digital signature in the merged file?",
        )}
        checked={parameters.removeDigitalSignature}
        onChange={(event) =>
          onParameterChange(
            "removeDigitalSignature",
            event.currentTarget.checked,
          )
        }
        disabled={disabled || localMode}
      />

      <Checkbox
        label={t(
          "merge.generateTableOfContents.label",
          "Generate table of contents in the merged file?",
        )}
        checked={parameters.generateTableOfContents}
        onChange={(event) =>
          onParameterChange(
            "generateTableOfContents",
            event.currentTarget.checked,
          )
        }
        disabled={disabled}
      />
    </Stack>
  );
};

export default MergeSettings;
