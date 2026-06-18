import axios from "axios";
import { Fragment, useEffect, useState } from "react";
import { CustomField, ForecastReport } from "./types";

function bucketRowClass(key: string): string {
    if (key === "past") return "bg-amber-50";
    if (key === "unassigned") return "bg-gray-50";
    if (key === "beyond") return "bg-purple-50";
    return "";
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

    if (loading) return <p>Loading forecast...</p>;
    if (!report) return <p>No forecast data</p>;

    const formatCurrency = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                    <h2 className="text-2xl font-bold">Monthly Forecast</h2>
                    <p className="text-sm text-gray-600">Open opportunities only, grouped by expected close date.</p>
                </div>
                <label className="text-sm text-gray-600">
                    Group by
                    <select
                        value={groupBy}
                        onChange={e => setGroupBy(e.target.value)}
                        className="block mt-1 p-2 border border-gray-300 rounded bg-white min-w-48"
                    >
                        <option value="">No grouping</option>
                        {fieldOptions.map(field => (
                            <option key={field.id} value={field.name}>
                                {field.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded border border-blue-200">
                    <p className="text-sm text-gray-600">Open Opportunities</p>
                    <p className="text-2xl font-bold">{report.totals.count}</p>
                </div>
                <div className="p-4 bg-green-50 rounded border border-green-200">
                    <p className="text-sm text-gray-600">Total Expected Value</p>
                    <p className="text-2xl font-bold">{formatCurrency(report.totals.expectedValue)}</p>
                </div>
            </div>

            <table className="table-auto w-full border-collapse border border-gray-300">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Period</th>
                        <th className="border p-2 text-right">Count</th>
                        <th className="border p-2 text-right">Expected $</th>
                    </tr>
                </thead>
                <tbody>
                    {report.buckets.map(bucket => (
                        <Fragment key={bucket.key}>
                            <tr className={bucketRowClass(bucket.key)}>
                                <td className="border p-2 font-medium">{bucket.label}</td>
                                <td className="border p-2 text-right">{bucket.count}</td>
                                <td className="border p-2 text-right font-mono font-bold">{formatCurrency(bucket.expectedValue)}</td>
                            </tr>
                            {bucket.groups?.map(group => (
                                <tr key={`${bucket.key}-${group.value}`}>
                                    <td className="border p-2 pl-8 text-gray-600">{group.value}</td>
                                    <td className="border p-2 text-right">{group.count}</td>
                                    <td className="border p-2 text-right font-mono">{formatCurrency(group.expectedValue)}</td>
                                </tr>
                            ))}
                        </Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
