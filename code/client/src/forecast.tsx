import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { CustomField, ForecastBucket, ForecastReport } from "./types";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

const formatPercent = (value: number) => `${value.toFixed(0)}%`;

type BucketTone = "past" | "month" | "beyond" | "unassigned";

function bucketTone(key: string): BucketTone {
    if (key === "past") return "past";
    if (key === "beyond") return "beyond";
    if (key === "unassigned") return "unassigned";
    return "month";
}

const toneStyles: Record<BucketTone, { accent: string; badge: string; badgeClass: string; rowClass: string }> = {
    past: {
        accent: "border-l-amber-400",
        badge: "Past due",
        badgeClass: "bg-amber-100 text-amber-800",
        rowClass: "bg-amber-50/60",
    },
    month: {
        accent: "border-l-blue-400",
        badge: "Forecast",
        badgeClass: "bg-blue-100 text-blue-800",
        rowClass: "bg-white",
    },
    beyond: {
        accent: "border-l-violet-400",
        badge: "Later",
        badgeClass: "bg-violet-100 text-violet-800",
        rowClass: "bg-violet-50/40",
    },
    unassigned: {
        accent: "border-l-slate-400",
        badge: "No date",
        badgeClass: "bg-slate-100 text-slate-700",
        rowClass: "bg-slate-50/80",
    },
};

function ShareBar({ share }: { share: number }) {
    return (
        <div className="flex items-center gap-2 min-w-28">
            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${Math.min(share, 100)}%` }}
                />
            </div>
            <span className="text-xs text-gray-500 tabular-nums w-8 text-right">{formatPercent(share)}</span>
        </div>
    );
}

function LoadingSpinner({ label = "Loading forecast…" }: { label?: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3" role="status" aria-live="polite" aria-busy="true">
            <div className="h-9 w-9 rounded-full border-[3px] border-blue-100 border-t-blue-600 animate-spin" />
            <p className="text-sm font-medium text-gray-600">{label}</p>
        </div>
    );
}

function ForecastSkeleton() {
    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="py-6">
                <LoadingSpinner />
            </div>
            <div className="animate-pulse opacity-50 pointer-events-none space-y-6" aria-hidden="true">
                <div className="h-9 bg-gray-200 rounded-lg w-64" />
                <div className="h-4 bg-gray-100 rounded w-96" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-24 bg-gray-100 rounded-xl" />
                    ))}
                </div>
                <div className="h-96 bg-gray-100 rounded-xl" />
            </div>
        </div>
    );
}

function BucketSection({
    title,
    buckets,
    totalExpected,
    groupByLabel,
}: {
    title: string;
    buckets: ForecastBucket[];
    totalExpected: number;
    groupByLabel?: string;
}) {
    if (buckets.length === 0) return null;

    return (
        <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 px-4 py-3 border-b border-gray-100 bg-gray-50/80">
                {title}
            </h3>
            <ul className="divide-y divide-gray-100">
                {buckets.map(bucket => {
                    const tone = toneStyles[bucketTone(bucket.key)];
                    const share = totalExpected > 0 ? (bucket.expectedValue / totalExpected) * 100 : 0;
                    const isEmpty = bucket.count === 0;

                    return (
                        <li key={bucket.key}>
                            <div
                                className={`border-l-4 ${tone.accent} ${tone.rowClass} px-4 py-3.5 ${isEmpty ? "opacity-50" : ""}`}
                            >
                                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                    <div className="flex-1 min-w-40 flex items-center gap-2">
                                        <span className="font-semibold text-gray-900">{bucket.label}</span>
                                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${tone.badgeClass}`}>
                                            {tone.badge}
                                        </span>
                                    </div>
                                    <div className="text-sm text-gray-600 tabular-nums w-20 text-right">
                                        {bucket.count} {bucket.count === 1 ? "deal" : "deals"}
                                    </div>
                                    <div className="font-semibold text-gray-900 tabular-nums w-28 text-right">
                                        {formatCurrency(bucket.expectedValue)}
                                    </div>
                                    <div className="hidden sm:block w-32">
                                        <ShareBar share={share} />
                                    </div>
                                </div>
                            </div>

                            {bucket.groups && bucket.groups.length > 0 && (
                                <ul className="bg-gray-50/50 border-t border-gray-100">
                                    {bucket.groups.map(group => {
                                        const groupShare = bucket.expectedValue > 0 ? (group.expectedValue / bucket.expectedValue) * 100 : 0;
                                        const isUnspecified = group.value === "Unspecified";

                                        return (
                                            <li
                                                key={`${bucket.key}-${group.value}`}
                                                className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2.5 pl-8 pr-4 border-l-4 border-transparent"
                                            >
                                                <div className="flex-1 min-w-40 flex items-center gap-2">
                                                    <span className="text-gray-400 text-sm">↳</span>
                                                    <span className={`text-sm ${isUnspecified ? "italic text-gray-500" : "text-gray-700"}`}>
                                                        {group.value}
                                                    </span>
                                                    {groupByLabel && (
                                                        <span className="text-[10px] text-gray-400 hidden md:inline">{groupByLabel}</span>
                                                    )}
                                                </div>
                                                <div className="text-sm text-gray-500 tabular-nums w-20 text-right">
                                                    {group.count} {group.count === 1 ? "deal" : "deals"}
                                                </div>
                                                <div className="text-sm font-medium text-gray-700 tabular-nums w-28 text-right">
                                                    {formatCurrency(group.expectedValue)}
                                                </div>
                                                <div className="hidden sm:block w-32">
                                                    <ShareBar share={groupShare} />
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export const Forecast: React.FC = () => {
    const [report, setReport] = useState<ForecastReport | null>(null);
    const [fieldOptions, setFieldOptions] = useState<CustomField[]>([]);
    const [groupBy, setGroupBy] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFields = async () => {
            const result = await axios.get("/api/custom-fields");
            setFieldOptions(result.data.filter((f: CustomField) => f.entity === "opportunity"));
        };
        fetchFields();
    }, []);

    useEffect(() => {
        const fetchForecast = async () => {
            setLoading(true);
            const result = await axios.get("/api/forecast", { params: groupBy ? { groupBy } : {} });
            setReport(result.data);
            setLoading(false);
        };
        fetchForecast();
    }, [groupBy]);

    const groupByLabel = fieldOptions.find(f => f.name === groupBy)?.label;

    const sections = useMemo(() => {
        if (!report) return null;

        const buckets = report.buckets;
        const attention = buckets.filter(b => b.key === "past" || b.key === "unassigned");
        const months = buckets.filter(b => bucketTone(b.key) === "month");
        const later = buckets.filter(b => b.key === "beyond");

        return { attention, months, later };
    }, [report]);

    const avgDealSize = report && report.totals.count > 0 ? report.totals.expectedValue / report.totals.count : 0;
    const isInitialLoad = loading && !report;

    if (isInitialLoad) return <ForecastSkeleton />;

    if (!report || !sections) {
        return (
            <div className="max-w-5xl mx-auto text-center py-16">
                <p className="text-gray-500">No forecast data available.</p>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Revenue Forecast</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Expected revenue from open deals, by close month. Won and lost deals are excluded.
                    </p>
                </div>

                <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm">
                    <label htmlFor="forecast-group-by" className="text-sm font-medium text-gray-600 whitespace-nowrap">
                        Split by
                    </label>
                    <select
                        id="forecast-group-by"
                        value={groupBy}
                        onChange={e => setGroupBy(e.target.value)}
                        disabled={loading}
                        className="text-sm border-0 bg-transparent text-gray-900 font-medium focus:ring-0 cursor-pointer pr-8 disabled:opacity-50 disabled:cursor-wait"
                    >
                        <option value="">No breakdown</option>
                        {fieldOptions.map(field => (
                            <option key={field.id} value={field.name}>
                                {field.label}
                            </option>
                        ))}
                    </select>
                </div>
            </header>

            {groupByLabel && (
                <div className="flex items-center gap-2 text-sm text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
                    <span className="font-medium">Showing breakdown by {groupByLabel}</span>
                    <span className="text-blue-600/70">— deals without a value appear as Unspecified</span>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <p className="text-sm font-medium text-gray-500">Open pipeline</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">{report.totals.count}</p>
                    <p className="text-xs text-gray-400 mt-1">active opportunities</p>
                </div>
                <div className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <p className="text-sm font-medium text-gray-500">Expected revenue</p>
                    <p className="text-3xl font-bold text-emerald-700 mt-1 tabular-nums">{formatCurrency(report.totals.expectedValue)}</p>
                    <p className="text-xs text-gray-400 mt-1">probability-weighted</p>
                </div>
                <div className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <p className="text-sm font-medium text-gray-500">Avg per deal</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">{formatCurrency(avgDealSize)}</p>
                    <p className="text-xs text-gray-400 mt-1">expected value</p>
                </div>
            </div>

            {report.totals.count === 0 ? (
                <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
                    <p className="text-gray-600 font-medium">No open opportunities in the pipeline</p>
                    <p className="text-sm text-gray-400 mt-1">Add deals under a lead and set their expected close dates to populate this forecast.</p>
                </div>
            ) : (
                <div className="relative bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    {loading && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-[2px]">
                            <LoadingSpinner label="Updating forecast…" />
                        </div>
                    )}
                    <div className="hidden sm:flex items-center gap-6 px-4 py-2.5 border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        <span className="flex-1 min-w-40">Period</span>
                        <span className="w-20 text-right">Deals</span>
                        <span className="w-28 text-right">Expected</span>
                        <span className="w-32">Share</span>
                    </div>

                    <BucketSection
                        title="Needs attention"
                        buckets={sections.attention}
                        totalExpected={report.totals.expectedValue}
                        groupByLabel={groupByLabel}
                    />
                    <BucketSection
                        title="Next six months"
                        buckets={sections.months}
                        totalExpected={report.totals.expectedValue}
                        groupByLabel={groupByLabel}
                    />
                    <BucketSection
                        title="Further out"
                        buckets={sections.later}
                        totalExpected={report.totals.expectedValue}
                        groupByLabel={groupByLabel}
                    />
                </div>
            )}
        </div>
    );
};
