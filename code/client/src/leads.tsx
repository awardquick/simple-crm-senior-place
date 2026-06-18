import axios from "axios";
import { useEffect, useState } from "react";
import { Lead } from "./types";
import { LeadRow } from "./lead-row";
import { AddLead } from "./add-lead";

function LoadingSpinner({ label = "Loading leads…" }: { label?: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-16" role="status" aria-live="polite" aria-busy="true">
            <div className="h-9 w-9 rounded-full border-[3px] border-blue-100 border-t-blue-600 animate-spin" />
            <p className="text-sm font-medium text-gray-600">{label}</p>
        </div>
    );
}

export const Leads: React.FC<{ refreshTrigger?: number }> = ({ refreshTrigger = 0 }) => {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [oppCounts, setOppCounts] = useState<Record<number, number>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeads();
    }, [refreshTrigger]);

    const fetchLeads = async () => {
        setLoading(true);
        const [leadsRes, oppsRes] = await Promise.all([axios.get("/api/leads"), axios.get("/api/opportunities")]);
        setLeads(leadsRes.data);

        const counts: Record<number, number> = {};
        for (const opp of oppsRes.data) {
            const leadId = opp.lead.id as number;
            counts[leadId] = (counts[leadId] ?? 0) + 1;
        }
        setOppCounts(counts);
        setLoading(false);
    };

    return (
        <div className="max-w-6xl mx-auto">
            <header className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Leads</h2>
                <p className="text-sm text-gray-500 mt-1">Manage contacts and the deals you&apos;re working with each one.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
                <section className="min-w-0">
                    {loading ? (
                        <LoadingSpinner />
                    ) : leads.length === 0 ? (
                        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
                            <p className="text-gray-600 font-medium">No leads yet</p>
                            <p className="text-sm text-gray-400 mt-1">Add your first lead using the form on the right.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {leads.map(lead => (
                                <LeadRow
                                    key={lead.id}
                                    lead={lead}
                                    oppCount={oppCounts[lead.id] ?? 0}
                                    onUpdate={fetchLeads}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <aside className="lg:sticky lg:top-4">
                    <AddLead triggerRefresh={refreshTrigger} onLeadAdded={fetchLeads} />
                </aside>
            </div>
        </div>
    );
};
