import { atom } from "jotai";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import type { PresetSection } from "@/lib/docs";
import type {
  IconLibraries,
  IconLib,
  PresetComponentCustomization,
  RegistryPreset,
} from "@rlzee/registry";
import {
  resetComponentIconOverridesInPreset,
  setIconOverrideInPreset,
  switchIconLibraryInPreset,
} from "@creator/core/lib/icon-settings";
import { animationSettingsAtom, animationPhaseAtom } from "@creator/features/animation/state/animation-state";
import { pruneUnusedCreatorAnimations } from "@creator/features/animation/lib/animation-apply";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";
import {
  animationPartAtom,
  animationStudioOpenAtom,
} from "@creator/features/animation/state/animation-panel-state";
import { styleGroupsAtom, selectedStyleGroupAtom } from "@creator/features/style-groups/state/style-group-state";
import { defaultStyleGroups } from "@creator/features/style-groups/lib/style-groups";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";

function createPresetId() {
  return `preset-${crypto.randomUUID().split("-")[0]}`;
}
export const DRAFT_NAME = "United";
function createDraftPreset(): RegistryPreset {
  return {
    ...structuredClone(defaultPreset),
    id: createPresetId(),
    name: DRAFT_NAME,
  };
}
// The Creator session owns persistence as one coherent local draft.
export const presetBuilderAtom = atom<RegistryPreset>(createDraftPreset());
export const ensurePresetIdAtom = atom(null, (get, set) => {
  const preset = get(presetBuilderAtom);
  if (!preset.id || preset.id === defaultPreset.id)
    set(presetBuilderAtom, { ...preset, id: createPresetId() });
});
export const componentEditsAtom = atom<
  Record<string, PresetComponentCustomization>
>({});
/** Transient feedback from the last icon-library switch; never persisted. */
export const iconLibraryWarningsAtom = atom<string[]>([]);

export const switchIconLibraryAtom = atom(
  null,
  (get, set, library: IconLib) => {
    const result = switchIconLibraryInPreset(get(presetBuilderAtom), library);
    set(presetBuilderAtom, result.preset);
    set(iconLibraryWarningsAtom, result.warnings);
  }
);

export const setIconOverrideAtom = atom(
  null,
  (
    get,
    set,
    slug: string,
    iconName: string,
    mapping: IconLibraries | undefined
  ) => {
    set(
      presetBuilderAtom,
      setIconOverrideInPreset(
        get(presetBuilderAtom),
        slug,
        iconName,
        mapping
      )
    );
    set(iconLibraryWarningsAtom, []);
  }
);

/** Import ordinary classes, exactly as for individually edited components. */
export const importCreatorPresetAtom = atom(
  null,
  (_get, set, preset: RegistryPreset, source: "import" | "json" = "import") => {
    set(creatorHistoryActionAtom, {
      kind: "import",
      title: source === "json" ? "Preset JSON applied" : "Preset imported",
      detail: preset.name || "Untitled preset",
    });
    const { components, ...draft } = preset;
    set(presetBuilderAtom, draft);
    set(componentEditsAtom, components ?? {});
    set(styleGroupsAtom, defaultStyleGroups());
    set(selectedStyleGroupAtom, "dialog-popups");
    set(animationSettingsAtom, {});
    set(classEditorRequestAtom, null);
    set(iconLibraryWarningsAtom, []);
    set(animationStudioOpenAtom, false);
  }
);

export const resetPresetAtom = atom(null, (_get, set) => {
  set(creatorHistoryActionAtom, {
    kind: "reset",
    title: "Preset reset",
    detail: "Restored the default preset",
  });
  set(presetBuilderAtom, createDraftPreset());
  set(componentEditsAtom, {});
  set(styleGroupsAtom, defaultStyleGroups());
  set(selectedStyleGroupAtom, "dialog-popups");
  set(animationSettingsAtom, {});
  set(animationPartAtom, "");
  set(animationPhaseAtom, "enter");
  set(animationStudioOpenAtom, false);
  set(classEditorRequestAtom, null);
  set(iconLibraryWarningsAtom, []);
});

export const resetSectionAtom = atom(
  null,
  (get, set, section: PresetSection) => {
    set(creatorHistoryActionAtom, {
      kind: "reset",
      title: "Section reset",
      detail: section === "groups" ? "Style groups" : section,
    });
    const preset = get(presetBuilderAtom);
    const shipped = structuredClone(defaultPreset);
    set(classEditorRequestAtom, null);
    switch (section) {
      case "groups":
        set(styleGroupsAtom, defaultStyleGroups());
        set(selectedStyleGroupAtom, "dialog-popups");
        break;
      case "info":
        set(presetBuilderAtom, {
          ...preset,
          name: DRAFT_NAME,
          description: defaultPreset.description,
        });
        break;
      case "base":
        set(presetBuilderAtom, { ...preset, base: shipped.base });
        break;
      case "colors":
        set(presetBuilderAtom, { ...preset, colors: shipped.colors });
        break;
      case "recommendations":
        set(presetBuilderAtom, {
          ...preset,
          recommendations: shipped.recommendations,
        });
        set(iconLibraryWarningsAtom, []);
        break;
    }
  }
);

export const resetComponentEditsAtom = atom(null, (get, set, slug: string) => {
  set(creatorHistoryActionAtom, {
    kind: "reset",
    title: "Component reset",
    detail: slug,
  });
  set(classEditorRequestAtom, null);
  const edits = get(componentEditsAtom);
  const remainingEdits = { ...edits };
  delete remainingEdits[slug];
  set(componentEditsAtom, remainingEdits);
  const settings = get(animationSettingsAtom);
  const remainingSettings = Object.fromEntries(
    Object.entries(settings).filter(([key]) => {
      try {
        const parsed: unknown = JSON.parse(key);
        return !Array.isArray(parsed) || parsed[0] !== slug;
      } catch {
        return true;
      }
    })
  );
  set(animationSettingsAtom, remainingSettings);
  set(
    presetBuilderAtom,
    resetComponentIconOverridesInPreset(
      pruneUnusedCreatorAnimations(get(presetBuilderAtom), remainingEdits),
      slug
    )
  );
  set(iconLibraryWarningsAtom, []);
});

export const setComponentEditAtom = atom(
  null,
  (get, set, slug: string, patch: PresetComponentCustomization) => {
    const edits = get(componentEditsAtom);
    const current = edits[slug] ?? {};
    const partClasses = { ...current.baseClasses, ...current.partClasses, ...patch.baseClasses, ...patch.partClasses };
    const defaultVariants = { ...current.defaultVariants, ...patch.defaultVariants };
    for (const axis of Object.keys(defaultVariants)) {
      if (!defaultVariants[axis]) delete defaultVariants[axis];
    }
    for (const part of Object.keys(partClasses)) {
      if (partClasses[part] === undefined) delete partClasses[part];
    }
    set(componentEditsAtom, {
      ...edits,
      [slug]: {
        defaultVariants: Object.keys(defaultVariants).length
          ? defaultVariants
          : undefined,
        props: { ...current.props, ...patch.props },
        variants: { ...current.variants, ...patch.variants },
        partClasses:
          Object.keys(partClasses).length > 0 ? partClasses : undefined,
      },
    });
  }
);
