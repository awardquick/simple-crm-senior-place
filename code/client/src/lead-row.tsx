import { useState, useEffect } from "react";
import { Lead, CustomField, Opportunity } from "./types";
import { OpportunityForm } from "./opportunity-form";
import axios from "axios";

const inputClass = "block w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400";

const btnSecondary =
    "px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors";
const btnPrimary = "px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors";
const btnDanger = "px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100 transition-colors";

function initials(firstName: string, lastName: string) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function stageBadgeClass(status: string) {
    if (status === "won") return "bg-emerald-100 text-emerald-800";
    if (status === "lost") return "bg-red-100 text-red-800";
    return "bg-blue-100 text-blue-800";
}

export const LeadRow: React.FC<{ lead: Lead; oppCount: number; onUpdate: () => void }> = ({ lead, oppCount, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [showOpps, setShowOpps] = useState(false);
    const [showAddOpp, setShowAddOpp] = useState(false);
    const [editingOppId, setEditingOppId] = useState<number | null>(null);
    const [firstName, setFirstName] = useState(lead.firstName);
    const [lastName, setLastName] = useState(lead.lastName);
    const [age, setAge] = useState(`${lead.age}`);
    const [phoneNumber, setPhoneNumber] = useState(lead.phoneNumber);
    const [customFields, setCustomFields] = useState<CustomField[]>([]);
    const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>(lead.customFields || {});
    const [leadFieldDefs, setLeadFieldDefs] = useState<CustomField[]>([]);
    const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
    const [oppCustomFields, setOppCustomFields] = useState<CustomField[]>([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isEditing) fetchCustomFields();
    }, [isEditing]);

    useEffect(() => {
        const fetchLeadFields = async () => {
            const result = await axios.get("/api/custom-fields");
            setLeadFieldDefs(result.data.filter((f: CustomField) => f.entity === "lead"));
        };
        fetchLeadFields();
    }, []);

    useEffect(() => {
        if (showOpps) {
            fetchOpportunities();
            fetchOppCustomFields();
        }
    }, [showOpps]);

    const fetchCustomFields = async () => {
        const result = await axios.get("/api/custom-fields");
        setCustomFields(result.data.filter((f: CustomField) => f.entity === "lead"));
    };

    const fetchOppCustomFields = async () => {
        const result = await axios.get("/api/custom-fields");
        setOppCustomFields(result.data.filter((f: CustomField) => f.entity === "opportunity"));
    };

    const fetchOpportunities = async () => {
        const result = await axios.get("/api/opportunities");
        setOpportunities(result.data.filter((opp: Opportunity) => opp.lead.id === lead.id));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            await axios.put(`/api/leads/${lead.id}`, {
                firstName,
                lastName,
                age,
                phoneNumber,
                customFields: customFieldValues,
            });
            setIsEditing(false);
            onUpdate();
        } catch (error) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setError((error as any).response.data);
        }
        setLoading(false);
    };

    const deleteOpportunity = async (oppId: number) => {
        await axios.delete(`/api/opportunities/${oppId}`);
        fetchOpportunities();
        onUpdate();
    };

    const handleOppSaved = () => {
        setShowAddOpp(false);
        setEditingOppId(null);
        fetchOpportunities();
        onUpdate();
    };

    const formatCurrency = (value: number) =>
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

    const leadCustomFieldEntries = leadFieldDefs
        .map(field => ({ label: field.label, value: lead.customFields?.[field.name] }))
        .filter(entry => entry.value);

    if (isEditing) {
        return (
            <article className="bg-white rounded-xl border border-blue-200 shadow-sm overflow-hidden ring-1 ring-blue-100">
                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Edit lead</h3>
                    {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{String(error)}</p>}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input type="text" placeholder="First name" value={firstName} onChange={e => setFirstName(e.target.value)} className={inputClass} />
                        <input type="text" placeholder="Last name" value={lastName} onChange={e => setLastName(e.target.value)} className={inputClass} />
                        <input type="text" placeholder="Age" value={age} onChange={e => setAge(e.target.value)} className={inputClass} />
                        <input type="tel" placeholder="Phone" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} className={inputClass} />
                    </div>

                    {customFields.map(field => (
                        <input
                            key={field.id}
                            type="text"
                            placeholder={field.label}
                            value={customFieldValues[field.name] || ""}
                            onChange={e => setCustomFieldValues({ ...customFieldValues, [field.name]: e.target.value })}
                            className={inputClass}
                        />
                    ))}

                    <div className="flex gap-2 pt-1">
                        <button type="submit" disabled={loading} className={btnPrimary}>
                            {loading ? "Saving…" : "Save changes"}
                        </button>
                        <button type="button" onClick={() => setIsEditing(false)} className={btnSecondary}>
                            Cancel
                        </button>
                    </div>
                </form>
            </article>
        );
    }

    return (
        <article className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-shadow hover:shadow-md">
            <div className="p-4 sm:p-5">
                <div className="flex gap-4">
                    <div
                        className="shrink-0 w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center text-sm font-semibold shadow-sm"
                        aria-hidden="true"
                    >
                        {initials(firstName, lastName)}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {firstName} {lastName}
                                </h3>
                                <p className="text-sm text-gray-500 mt-0.5">
                                    {phoneNumber}
                                    <span className="mx-2 text-gray-300">·</span>
                                    Age {age}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button type="button" onClick={() => setIsEditing(true)} className={btnSecondary}>
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowOpps(!showOpps)}
                                    className={`${btnSecondary} ${showOpps ? "bg-blue-50 border-blue-200 text-blue-700" : ""}`}
                                >
                                    {showOpps ? "Hide deals" : "View deals"}
                                    <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">
                                        {oppCount}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {leadCustomFieldEntries.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                                {leadCustomFieldEntries.map(entry => (
                                    <span
                                        key={entry.label}
                                        className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 rounded-full px-2.5 py-1"
                                    >
                                        <span className="text-gray-400">{entry.label}</span>
                                        {entry.value}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {showOpps && (
                <div className="border-t border-gray-100 bg-gray-50/60 px-4 sm:px-5 py-4 space-y-4">
                    <div className="flex justify-between items-center">
                        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Opportunities</h4>
                        {!showAddOpp && editingOppId === null && (
                            <button type="button" onClick={() => setShowAddOpp(true)} className={btnPrimary}>
                                + Add deal
                            </button>
                        )}
                    </div>

                    {showAddOpp && (
                        <OpportunityForm leadId={lead.id} onSuccess={handleOppSaved} onCancel={() => setShowAddOpp(false)} />
                    )}

                    {opportunities.length === 0 && !showAddOpp ? (
                        <p className="text-sm text-gray-500 py-4 text-center">No opportunities yet — add a deal to start tracking.</p>
                    ) : (
                        <ul className="space-y-2">
                            {opportunities.map(opp =>
                                editingOppId === opp.id ? (
                                    <li key={opp.id}>
                                        <OpportunityForm
                                            leadId={lead.id}
                                            opportunity={opp}
                                            onSuccess={handleOppSaved}
                                            onCancel={() => setEditingOppId(null)}
                                        />
                                    </li>
                                ) : (
                                    <li
                                        key={opp.id}
                                        className="bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap justify-between gap-3"
                                    >
                                        <div className="space-y-2 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-medium text-gray-900">{opp.name || "Unnamed deal"}</span>
                                                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${stageBadgeClass(opp.stage.status)}`}>
                                                    {opp.stage.name}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                                <span className="font-semibold text-gray-900 tabular-nums">{formatCurrency(opp.value)}</span>
                                                <span className="text-gray-500">
                                                    Expected <span className="text-emerald-700 font-medium tabular-nums">{formatCurrency(opp.expectedValue ?? 0)}</span>
                                                </span>
                                                <span className={opp.closeDate ? "text-gray-500" : "text-gray-400 italic"}>
                                                    {opp.closeDate ? `Close ${opp.closeDate}` : "No close date"}
                                                </span>
                                            </div>
                                            {oppCustomFields.some(f => opp.customFields?.[f.name]) && (
                                                <div className="flex flex-wrap gap-2">
                                                    {oppCustomFields.map(field => {
                                                        const val = opp.customFields?.[field.name];
                                                        if (val === undefined || val === null || val === "") return null;
                                                        return (
                                                            <span key={field.id} className="text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded px-2 py-0.5">
                                                                {field.label}: {String(val)}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowAddOpp(false);
                                                    setEditingOppId(opp.id);
                                                }}
                                                className={btnSecondary}
                                            >
                                                Edit
                                            </button>
                                            <button type="button" onClick={() => deleteOpportunity(opp.id)} className={btnDanger}>
                                                Delete
                                            </button>
                                        </div>
                                    </li>
                                )
                            )}
                        </ul>
                    )}
                </div>
            )}
        </article>
    );
};
