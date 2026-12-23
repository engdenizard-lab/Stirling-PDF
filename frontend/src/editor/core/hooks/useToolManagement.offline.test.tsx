import { renderHook } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  tools: {
    convert: { component: () => null, endpoints: ["pdf-to-img", "pdf-to-text"] },
    ocr: { component: () => null, endpoints: ["ocr-pdf"] },
  },
}));
vi.mock("@editor/contexts/ToolRegistryContext", () => ({
  useToolRegistry: () => ({ allTools: state.tools }),
}));
vi.mock("@editor/contexts/PreferencesContext", () => ({
  usePreferences: () => ({ preferences: { hideUnavailableTools: true } }),
}));
vi.mock("@editor/data/toolsTaxonomy", () => ({
  getAllEndpoints: () => ["pdf-to-img", "pdf-to-text", "ocr-pdf"],
  isComingSoonTool: () => false,
}));
vi.mock("@editor/hooks/useEndpointConfig", () => ({
  useMultipleEndpointsEnabled: () => ({
    endpointStatus: { "pdf-to-img": false, "pdf-to-text": false, "ocr-pdf": false },
    endpointDetails: {},
    loading: false,
  }),
}));
vi.mock("@editor/hooks/useSelfHostedToolAvailability", () => ({
  useSelfHostedToolAvailability: () => new Set(["convert", "ocr"]),
}));
vi.mock("@editor/hooks/useSaaSMode", () => ({
  useSaaSMode: () => false,
}));

import { useToolManagement } from "./useToolManagement";

test("keeps Convert selectable with all its server endpoints offline, without enabling unrelated tools", () => {
  const { result } = renderHook(useToolManagement);
  expect(result.current.toolAvailability.convert).toEqual({ available: true });
  expect(result.current.toolRegistry.convert).toBeDefined();
  expect(result.current.toolAvailability.ocr?.available).toBe(false);
  expect(result.current.toolRegistry.ocr).toBeUndefined();
});
