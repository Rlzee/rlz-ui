import { atom } from "jotai";
import { defaultPreset } from "@rlz/ui/styles/presets";
import {
  componentEditsAtom,
  presetBuilderAtom,
  DRAFT_NAME,
} from "@creator/core/state/preset-builder";
import { resetSimpleProperty } from "@creator/features/components/lib/simple-properties";
import {
  resetSurfaceBorders,
  typographyMembers,
} from "@creator/features/foundations/lib/style-recipes";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import { animationStudioOpenAtom } from "@creator/features/animation/state/animation-panel-state";
import { pruneUnusedCreatorAnimations } from "@creator/features/animation/lib/animation-apply";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import type { SimpleEditorTab } from "@creator/features/tour/lib/creator-tour";

export const SIMPLE_CATEGORIES = {
  colors: {
    label: "Colors",
    description:
      "Restore every color token in Light and Dark, including semantic and locked colors. Palette locks, preview preferences, layout, fonts, component styles and info are kept.",
  },
  design: {
    label: "Design",
    description:
      "Restore global spacing, geometry, font choices, typography and surface borders. Colors, component-specific layout and info are kept. Overrides of the same typography and border properties are also restored.",
  },
  components: {
    label: "Components",
    description:
      "Remove all component part styles, variants, props and animation assignments, not just the current selection. This also removes Design styles applied to component parts. Color tokens, global spacing, geometry, font choices and info are kept.",
  },
  info: {
    label: "Info",
    description:
      "Restore the default draft name and description. Registry identity, version and all design settings are kept.",
  },
} as const satisfies Record<
  SimpleEditorTab,
  { label: string; description: string }
>;

/** Reset the confirmed category in one history transaction; UI preferences are not design data. */
export const resetSimpleCategoryAtom = atom(
  null,
  (get, set, category: SimpleEditorTab) => {
    const preset = get(presetBuilderAtom);
    const edits = get(componentEditsAtom);
    const settings = get(animationSettingsAtom);
    const shipped = structuredClone(defaultPreset);
    let nextPreset = preset;
    let nextEdits = edits;
    let nextSettings = settings;

    switch (category) {
      case "colors":
        nextPreset = { ...preset, colors: shipped.colors };
        break;
      case "design": {
        const headings = typographyMembers("heading");
        const bodies = typographyMembers("body");
        nextEdits = resetSurfaceBorders(edits);
        nextEdits = resetSimpleProperty(
          nextEdits,
          [...bodies, ...headings],
          "text"
        );
        nextEdits = resetSimpleProperty(
          nextEdits,
          [...bodies, ...headings],
          "font"
        );
        nextEdits = resetSimpleProperty(nextEdits, bodies, "leading");
        nextEdits = resetSimpleProperty(nextEdits, headings, "case");
        nextPreset = {
          ...preset,
          base: {
            ...preset.base,
            layout: shipped.base.layout,
            typography: shipped.base.typography,
          },
          recommendations: {
            ...preset.recommendations,
            typography: shipped.recommendations?.typography,
          },
        };
        break;
      }
      case "components":
        nextEdits = {};
        nextSettings = {};
        nextPreset = pruneUnusedCreatorAnimations(
          { ...preset, components: shipped.components },
          nextEdits
        );
        break;
      case "info":
        nextPreset = {
          ...preset,
          name: DRAFT_NAME,
          description: shipped.description,
        };
        break;
    }

    const presetChanged = JSON.stringify(nextPreset) !== JSON.stringify(preset);
    const editsChanged = JSON.stringify(nextEdits) !== JSON.stringify(edits);
    const settingsChanged =
      JSON.stringify(nextSettings) !== JSON.stringify(settings);
    if (!presetChanged && !editsChanged && !settingsChanged) return false;
    set(creatorHistoryActionAtom, {
      kind: "reset",
      title: `${SIMPLE_CATEGORIES[category].label} reset`,
      detail: "Restored category defaults",
    });
    if (presetChanged) set(presetBuilderAtom, nextPreset);
    if (editsChanged) set(componentEditsAtom, nextEdits);
    if (settingsChanged) set(animationSettingsAtom, nextSettings);
    if (category === "components") {
      set(classEditorRequestAtom, null);
      set(animationStudioOpenAtom, false);
    }
    return true;
  }
);
