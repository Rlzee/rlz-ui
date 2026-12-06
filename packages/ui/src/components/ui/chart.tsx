"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import type { TooltipValueType } from "recharts";
import { cn } from "cn";

type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  }
>;

const DEFAULT_CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

function resolveChartConfig(config: ChartConfig): ChartConfig {
  return Object.fromEntries(
    Object.entries(config).map(([key, value], index) => [
      key,
      {
        ...value,
        color:
          value.color ??
          DEFAULT_CHART_COLORS[index % DEFAULT_CHART_COLORS.length],
      },
    ])
  );
}

type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <Chart />");
  }

  return context;
}

function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string
) {
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }

  const payloadPayload =
    "payload" in payload &&
    typeof payload.payload === "object" &&
    payload.payload !== null
      ? payload.payload
      : undefined;

  let configLabelKey = key;

  if (
    key in payload &&
    typeof payload[key as keyof typeof payload] === "string"
  ) {
    configLabelKey = payload[key as keyof typeof payload] as string;
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
  ) {
    configLabelKey = payloadPayload[
      key as keyof typeof payloadPayload
    ] as string;
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}

const INITIAL_DIMENSION = {
  width: 320,
  height: 200,
} as const;

type ChartRootProps = React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"];
  initialDimension?: {
    width: number;
    height: number;
  };
};

function ChartRoot({
  id,
  className,
  children,
  config,
  style,
  initialDimension = INITIAL_DIMENSION,
  ...props
}: ChartRootProps) {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;

  const resolvedConfig = React.useMemo(
    () => resolveChartConfig(config),
    [config]
  );

  const chartStyle = React.useMemo(
    () =>
      Object.fromEntries(
        Object.entries(resolvedConfig).map(([key, value]) => [
          `--color-${key}`,
          value.color,
        ])
      ) as React.CSSProperties,
    [resolvedConfig]
  );

  return (
    <ChartContext.Provider value={{ config: resolvedConfig }}>
      <div
        id={id}
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "flex aspect-video justify-center text-xs",
          "[&_.recharts-sector]:outline-hidden [&_.recharts-surface]:outline-hidden [&_.recharts-layer]:outline-hidden",
          "[&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-dot[stroke='#fff']]:stroke-transparent",
          "[&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border",
          "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-radial-bar-background-sector]:fill-accent [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-accent",
          className
        )}
        style={{ ...chartStyle, ...style }}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer
          initialDimension={initialDimension}
        >
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

const ChartTooltip = RechartsPrimitive.Tooltip;

type BaseTooltipContentProps = RechartsPrimitive.TooltipContentProps<
  TooltipValueType,
  string
>;

type ChartTooltipContentProps = Omit<
  Partial<BaseTooltipContentProps>,
  "labelFormatter"
> & {
  hideLabel?: boolean;
  hideIndicator?: boolean;
  labelFormatter?: (
    label: React.ReactNode,
    payload: BaseTooltipContentProps["payload"]
  ) => React.ReactNode;
  className?: string;
  nameKey?: string;
  labelKey?: string;
};

function ChartTooltipContent({
  active,
  payload,
  label,
  hideLabel = false,
  hideIndicator = false,
  labelFormatter,
  className,
  nameKey,
  labelKey,
}: ChartTooltipContentProps) {
  const { config } = useChart();

  const resolvedLabel = React.useMemo(() => {
    if (labelKey && typeof label !== "undefined") {
      return config[labelKey]?.label ?? label;
    }

    return typeof label === "string" ? config[label]?.label ?? label : label;
  }, [label, labelKey, config]);

  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div
      data-slot="chart-tooltip-content"
      className={cn(
        "grid min-w-32 gap-1.5 rounded-md border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md",
        className
      )}
    >
      {!hideLabel && resolvedLabel != null && (
        <div className="font-medium">
          {labelFormatter
            ? labelFormatter(resolvedLabel, payload)
            : resolvedLabel}
        </div>
      )}

      <div className="grid gap-1.5">
        {payload
          .filter(
            (item: BaseTooltipContentProps["payload"][number]) =>
              item.type !== "none"
          )
          .map((item: BaseTooltipContentProps["payload"][number], index) => {
            const resolvedKey =
              nameKey ??
              (typeof item.dataKey === "function"
                ? item.name
                : item.dataKey ?? item.name);

            const key = resolvedKey != null ? String(resolvedKey) : undefined;

            const itemConfig = key
              ? getPayloadConfigFromPayload(config, item, key)
              : undefined;

            const indicatorColor =
              item.color ??
              (item.payload as { fill?: string } | undefined)?.fill ??
              itemConfig?.color;

            return (
              <div
                key={`${key ?? "item"}-${index}`}
                className="flex w-full items-center gap-2"
              >
                {!hideIndicator && (
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: indicatorColor }}
                  />
                )}

                <div className="flex flex-1 justify-between gap-4 leading-none">
                  <span className="text-muted-foreground">
                    {itemConfig?.label ?? item.name}
                  </span>

                  <span className="font-mono font-medium tabular-nums">
                    {item.value == null
                      ? null
                      : typeof item.value === "number"
                      ? item.value.toLocaleString()
                      : String(item.value)}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

const ChartLegend = RechartsPrimitive.Legend;

type ChartLegendContentProps = React.ComponentProps<"div"> & {
  payload?: readonly RechartsPrimitive.LegendPayload[];
  verticalAlign?: "top" | "middle" | "bottom";
  hideIcon?: boolean;
  nameKey?: string;
};

function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
  ...props
}: ChartLegendContentProps) {
  const { config } = useChart();

  if (!payload?.length) {
    return null;
  }

  return (
    <div
      data-slot="chart-legend-content"
      className={cn(
        "flex flex-wrap items-center justify-center gap-4",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className
      )}
      {...props}
    >
      {payload
        .filter((item) => item.type !== "none")
        .map((item, index) => {
          const resolvedKey =
            nameKey ??
            (typeof item.dataKey === "function"
              ? item.value
              : item.dataKey ?? item.value);

          const key = resolvedKey != null ? String(resolvedKey) : undefined;

          const itemConfig = key
            ? getPayloadConfigFromPayload(config, item, key)
            : undefined;

          return (
            <div
              key={`${key ?? "item"}-${index}`}
              className="flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground"
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor: item.color ?? itemConfig?.color,
                  }}
                />
              )}

              <span className="text-muted-foreground">
                {itemConfig?.label ?? item.value}
              </span>
            </div>
          );
        })}
    </div>
  );
}

const ChartExports = Object.assign(ChartRoot, {
  Tooltip: ChartTooltip,
  TooltipContent: ChartTooltipContent,
  Legend: ChartLegend,
  LegendContent: ChartLegendContent,
});

export {
  ChartExports as Chart,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  useChart,
  resolveChartConfig,
  type ChartConfig,
  type ChartRootProps,
  type ChartTooltipContentProps,
  type ChartLegendContentProps,
};

export * as Recharts from "recharts";
