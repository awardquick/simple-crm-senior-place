import axios from "axios";
import { useEffect, useState } from "react";
import { ForecastReport } from "./types";

export const Forecast: React.FC = () => {
    const [report, setReport] = useState<ForecastReport | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchForecast = async () => {
            setLoading(true);
            const result = await axios.get("/api/forecast");
            setReport(result.data);
            setLoading(false);
        };
        fetchForecast();
    }, []);

    if (loading) return <p>Loading forecast...</p>;
    if (!report) return <p>No forecast data</p>;

    const formatCurrency = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Monthly Forecast</h2>
            <p className="text-sm text-gray-600">Open opportunities only, grouped by expected close date.</p>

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
                    {report.buckets.map(bucket => {
                        const bgClass =
                            bucket.key === "past"
                                ? "bg-amber-50"
                                : bucket.key === "unassigned"
                                  ? "bg-gray-50"
                                  : bucket.key === "beyond"
                                    ? "bg-purple-50"
                                    : "";
                        return (
                            <tr key={bucket.key} className={bgClass}>
                                <td className="border p-2 font-medium">{bucket.label}</td>
                                <td className="border p-2 text-right">{bucket.count}</td>
                                <td className="border p-2 text-right font-mono font-bold">{formatCurrency(bucket.expectedValue)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
