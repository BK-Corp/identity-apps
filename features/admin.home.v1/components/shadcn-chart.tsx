/**
 * Shadcn/ui-style charts for the Console, mirroring `components/ui/chart.tsx` of the customer admin (`/quantri`)
 * so every LGSP site renders charts the same way: `ChartContainer` + `ChartConfig` (series colour exposed as
 * `--color-<key>`), `ChartTooltipContent`, `ChartLegendContent` and the shared `--chart-1…8` palette.
 * Surface colours (tooltip background, border, text) come from the Oxygen/MUI theme.
 */
import { Theme, useTheme } from "@mui/material/styles";
import React, {
    CSSProperties,
    Context,
    FunctionComponent,
    ReactElement,
    ReactNode,
    createContext,
    useContext
} from "react";
import { Legend, ResponsiveContainer, Tooltip } from "recharts";

export type ChartConfig = Record<string, { label?: ReactNode; color?: string }>;

/** Palette shared with /quantri and the Publisher (HSL components, used as `hsl(var(--chart-n))`). */
const CHART_PALETTE: Record<string, string> = {
    "--chart-1": "224 76% 48%",
    "--chart-2": "199 89% 48%",
    "--chart-3": "142 71% 45%",
    "--chart-4": "38 92% 50%",
    "--chart-5": "262 83% 58%",
    "--chart-6": "215 16% 47%",
    "--chart-7": "330 81% 60%",
    "--chart-8": "173 80% 40%"
};

const CHART_STYLE: string = `
.lgsp-chart{width:100%;font-size:12px;font-family:inherit}
.lgsp-chart .recharts-cartesian-axis-tick text{fill:var(--lgsp-muted)}
.lgsp-chart .recharts-cartesian-grid line{stroke:var(--lgsp-border)}
.lgsp-chart .recharts-rectangle.recharts-tooltip-cursor{fill:var(--lgsp-border);opacity:.5}
.lgsp-chart .recharts-surface,.lgsp-chart .recharts-layer{outline:none}
.lgsp-chart-tooltip{display:grid;gap:6px;min-width:128px;padding:6px 10px;border:1px solid var(--lgsp-border);
border-radius:8px;background:var(--lgsp-popover);color:var(--lgsp-foreground);box-shadow:0 10px 30px rgba(15,23,42,.12)}
.lgsp-chart-tooltip__label{font-weight:600}
.lgsp-chart-tooltip__row{display:flex;align-items:center;gap:8px}
.lgsp-chart-tooltip__value{margin-left:16px}
.lgsp-chart-tooltip__dot{width:10px;height:10px;border-radius:2px;flex-shrink:0}
.lgsp-chart-tooltip__name{flex:1;color:var(--lgsp-muted)}
.lgsp-chart-tooltip__value{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;
font-variant-numeric:tabular-nums}
.lgsp-chart-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;padding-top:12px}
.lgsp-chart-legend__item{display:flex;align-items:center;gap:6px;color:var(--lgsp-muted)}
.lgsp-chart-legend__dot{width:8px;height:8px;border-radius:2px}
`;

const ChartContext: Context<ChartConfig | null> = createContext<ChartConfig | null>(null);

let isStyleInjected: boolean = false;

const injectChartStyle: () => void = (): void => {
    if (isStyleInjected || typeof document === "undefined") {
        return;
    }
    const style: HTMLStyleElement = document.createElement("style");

    style.setAttribute("data-lgsp-chart", "");
    style.textContent = CHART_STYLE;
    document.head.appendChild(style);
    isStyleInjected = true;
};

interface ChartContainerPropsInterface {
    config: ChartConfig;
    height?: number;
    children: ReactElement;
    "data-componentid"?: string;
}

export const ChartContainer: FunctionComponent<ChartContainerPropsInterface> = (
    props: ChartContainerPropsInterface
): ReactElement => {
    const { config, height = 240, children, "data-componentid": componentId = "lgsp-chart" } = props;
    const theme: Theme = useTheme();

    injectChartStyle();
    const variables: Record<string, string> = {
        ...CHART_PALETTE,
        "--lgsp-border": theme.palette.divider,
        "--lgsp-foreground": theme.palette.text.primary,
        "--lgsp-muted": theme.palette.text.secondary,
        "--lgsp-popover": theme.palette.background.paper
    };

    Object.entries(config).forEach(([ key, item ]: [ string, ChartConfig[string] ]) => {
        if (item.color) {
            variables[`--color-${key}`] = item.color;
        }
    });

    return (
        <ChartContext.Provider value={ config }>
            <div
                className="lgsp-chart"
                data-componentid={ componentId }
                style={ { ...(variables as CSSProperties), height } }
            >
                <ResponsiveContainer width="100%" height="100%">{ children }</ResponsiveContainer>
            </div>
        </ChartContext.Provider>
    );
};

interface ChartPayloadItemInterface {
    name?: unknown;
    dataKey?: unknown;
    value?: unknown;
    color?: string;
    fill?: string;
    payload?: Record<string, unknown> & { fill?: string };
}

interface ChartTooltipContentPropsInterface {
    active?: boolean;
    payload?: ChartPayloadItemInterface[];
    label?: unknown;
    labelFormatter?: (_label: unknown) => ReactNode;
    valueFormatter?: (_value: number | string) => ReactNode;
}

export const ChartTooltipContent: FunctionComponent<ChartTooltipContentPropsInterface> = (
    props: ChartTooltipContentPropsInterface
): ReactElement | null => {
    const { active, payload, label, labelFormatter, valueFormatter } = props;
    const config: ChartConfig = useContext(ChartContext) ?? {};

    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="lgsp-chart-tooltip">
            { label !== undefined && label !== "" && (
                <div className="lgsp-chart-tooltip__label">
                    { labelFormatter ? labelFormatter(label) : String(label) }
                </div>
            ) }
            { payload.map((item: ChartPayloadItemInterface, index: number) => {
                const key: string = String(item.dataKey ?? item.name ?? index);
                const value: number | string = item.value as number | string;

                return (
                    <div className="lgsp-chart-tooltip__row" key={ key + index }>
                        <span
                            className="lgsp-chart-tooltip__dot"
                            style={ { background: item.payload?.fill ?? item.color ?? item.fill } }
                        />
                        <span className="lgsp-chart-tooltip__name">
                            { config[key]?.label ?? String(item.name ?? "") }
                        </span>
                        <span className="lgsp-chart-tooltip__value">
                            { valueFormatter
                                ? valueFormatter(value)
                                : typeof value === "number" ? value.toLocaleString("vi-VN") : String(value) }
                        </span>
                    </div>
                );
            }) }
        </div>
    );
};

interface ChartLegendContentPropsInterface {
    payload?: ChartPayloadItemInterface[];
}

export const ChartLegendContent: FunctionComponent<ChartLegendContentPropsInterface> = (
    props: ChartLegendContentPropsInterface
): ReactElement | null => {
    const { payload } = props;
    const config: ChartConfig = useContext(ChartContext) ?? {};

    if (!payload?.length) {
        return null;
    }

    return (
        <div className="lgsp-chart-legend">
            { payload.map((item: ChartPayloadItemInterface, index: number) => {
                const key: string = String(item.dataKey ?? item.value ?? index);

                return (
                    <span className="lgsp-chart-legend__item" key={ key + index }>
                        <span className="lgsp-chart-legend__dot" style={ { background: item.color } } />
                        { config[key]?.label ?? String(item.value ?? "") }
                    </span>
                );
            }) }
        </div>
    );
};

export const ChartTooltip: typeof Tooltip = Tooltip;
export const ChartLegend: typeof Legend = Legend;
