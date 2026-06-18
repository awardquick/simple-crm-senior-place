import { useState, useEffect } from "react";
import axios from "axios";
import { CustomField } from "./types";

const inputClass = "block w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400";

export const AddLead: React.FC<{ triggerRefresh?: number; onLeadAdded?: () => void }> = ({
    triggerRefresh = 0,
    onLeadAdded,
}) => {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [age, setAge] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [customFields, setCustomFields] = useState<CustomField[]>([]);
    const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchCustomFields();
    }, [triggerRefresh]);

    const fetchCustomFields = async () => {
        const result = await axios.get("/api/custom-fields");
        setCustomFields(result.data.filter((f: CustomField) => f.entity === "lead"));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            await axios.post("/api/leads", {
                firstName,
                lastName,
                age,
                phoneNumber,
                customFields: customFieldValues,
            });
            setSuccess(true);
            setFirstName("");
            setLastName("");
            setAge("");
            setPhoneNumber("");
            setCustomFieldValues({});
            onLeadAdded?.();
            setTimeout(() => setSuccess(false), 3000);
        } catch (error) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setError((error as any).response.data);
        }
        setLoading(false);
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
            <div>
                <h3 className="text-lg font-semibold text-gray-900">Add lead</h3>
                <p className="text-xs text-gray-500 mt-0.5">New contact for your pipeline</p>
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{String(error)}</p>}
            {success && (
                <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">Lead added successfully</p>
            )}

            <div className="grid grid-cols-2 gap-3">
                <input
                    type="text"
                    placeholder="First name"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    className={inputClass}
                    required
                />
                <input
                    type="text"
                    placeholder="Last name"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    className={inputClass}
                    required
                />
            </div>
            <input
                type="tel"
                placeholder="Phone number"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                className={inputClass}
            />
            <input type="text" placeholder="Age" value={age} onChange={e => setAge(e.target.value)} className={inputClass} />

            {customFields.map(field => (
                <input
                    key={field.id}
                    type={field.type === "number" ? "number" : "text"}
                    placeholder={field.label}
                    value={customFieldValues[field.name] || ""}
                    onChange={e =>
                        setCustomFieldValues({
                            ...customFieldValues,
                            [field.name]: e.target.value,
                        })
                    }
                    className={inputClass}
                />
            ))}

            <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
                {loading ? "Adding…" : "Add lead"}
            </button>
        </form>
    );
};
