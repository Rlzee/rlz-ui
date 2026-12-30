"use client";

import { useMemo } from "react";
import { useAtomValue } from "jotai";
import { Link2, TriangleAlert } from "lucide-react";
import { cn } from "@rlzee/ui/lib/cn";
import { styleGroupsAtom } from "@creator/features/style-groups/state/style-group-state";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";
import { partGroupStatuses } from "@creator/features/style-groups/lib/style-group-status";

export function usePartGroupStatuses(
  member: GroupMember | undefined,
  classes: string
) {
  const groups = useAtomValue(styleGroupsAtom);
  const preset = useAtomValue(presetBuilderAtom);
  const component = member?.component;
  const part = member?.part;
  return useMemo(
    () =>
      component && part
        ? partGroupStatuses(groups, { component, part }, classes, preset)
        : [],
    [groups, preset, component, part, classes]
  );
}

export function StyleGroupBadge({
  member,
  classes,
}: {
  member?: GroupMember;
  classes: string;
}) {
  const statuses = usePartGroupStatuses(member, classes);
  if (!statuses.length) return null;
  const changed = statuses.some(({ differences }) => differences.length > 0);
  const Icon = changed ? TriangleAlert : Link2;
  return (
    <span
      aria-label={changed ? "Shared styles differ" : "Part of a style group"}
      title={statuses
        .map(
          ({ group, differences }) =>
            `${group.name}: ${
              differences.length
                ? `${differences.length} shared styles to review`
                : "shared classes unchanged"
            }`
        )
        .join("\n")}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded border border-border/60 px-1 py-0.5 text-[10px] text-muted-foreground",
        changed && "border-warning/30 bg-warning/5 text-warning"
      )}
    >
      <Icon aria-hidden="true" className="size-3" />
      {changed ? "Shared changed" : "Shared"}
    </span>
  );
}

export function StyleGroupNotice({
  member,
  classes,
  editing = false,
}: {
  member?: GroupMember;
  classes: string;
  editing?: boolean;
}) {
  const statuses = usePartGroupStatuses(member, classes);
  if (!statuses.length) return null;
  const changed = statuses.some(({ differences }) => differences.length > 0);
  return (
    <section
      aria-label="Style group membership"
      className={cn(
        "min-w-0 rounded-lg border border-border/60 bg-accent/20 p-2.5 text-xs",
        changed && "border-warning/30 bg-warning/5"
      )}
    >
      <p className="flex items-center gap-1.5 font-medium" aria-live="polite">
        {changed ? (
          <TriangleAlert aria-hidden="true" className="size-3.5 text-warning" />
        ) : (
          <Link2 aria-hidden="true" className="size-3.5" />
        )}
        {changed
          ? "Shared styles differ — review this part"
          : "This part belongs to a style group"}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        {editing
          ? "This edit only affects this part, not the group or its other members."
          : "Individual edits do not update the group or its other members."}
        {changed &&
          " A later group edit or reapply may overwrite these shared styles."}
      </p>
      <div className="mt-2 space-y-1.5">
        {statuses.map(({ group, differences, sharedClasses }) => (
          <details key={group.id} className="min-w-0">
            <summary className="cursor-pointer break-words text-[11px]">
              <span className="font-medium">{group.name}</span>
              <span
                className={cn(
                  "ml-1.5 text-muted-foreground",
                  differences.length > 0 && "text-warning"
                )}
              >
                {differences.length
                  ? `${differences.length} shared styles to review`
                  : "Shared classes unchanged"}
              </span>
            </summary>
            {differences.length > 0 ? (
              <ul className="mt-1.5 space-y-1.5 pl-3 text-[11px]">
                {differences.map((difference) => (
                  <li key={difference.key} className="break-words">
                    <span className="text-muted-foreground">
                      {difference.kind === "overlap"
                        ? "May overlap with shared: "
                        : "Group expects: "}
                    </span>
                    <code>
                      {difference.expected.join(" ") || `No ${difference.key}`}
                    </code>
                    <span className="block text-muted-foreground">
                      {difference.actual.length ? (
                        <>
                          This part: <code>{difference.actual.join(" ")}</code>
                        </>
                      ) : (
                        "Missing from this part."
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 break-words pl-3 font-mono text-[11px] text-muted-foreground">
                {sharedClasses.join(" ") || "No shared classes saved."}
              </p>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}
