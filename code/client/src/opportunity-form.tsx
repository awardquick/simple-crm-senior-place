import { CustomField } from "./types";
import { useOpportunityForm } from "./use-opportunity-form";
import type { Opportunity } from "./types";

interface OpportunityFormProps {
    leadId: number;
    opportunity?: Opportunity;
    onSuccess: () => void;
    onCancel: () => void;
}

const inputClass = "block w-full p-2 border border-gray-300 rounded";

const CustomFieldInputs: React.FC<{
    fields: CustomField[];
    values: Record<string, string>;
    onChange: (name: string, value: string) => void;
}> = ({ fields, values, onChange }) =>
    fields.map(field => (
        <input
            key={field.id}
            type={field.type === "number" ? "number" : "text"}
            placeholder={field.label}
            value={values[field.name] || ""}
            onChange={e => onChange(field.name, e.target.value)}
            className={inputClass}
        />
    ));

export const OpportunityForm: React.FC<OpportunityFormProps> = ({ leadId, opportunity, onSuccess, onCancel }) => {
    const { isEdit, form, stages, fieldDefs, error, loading, setField, setCustomField, submit } = useOpportunityForm(
        leadId,
        opportunity,
        onSuccess
    );

    return (
        <form onSubmit={submit} className="space-y-3 p-4 bg-white border rounded">
            <h4 className="font-medium">{isEdit ? "Edit Opportunity" : "Add Opportunity"}</h4>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <input
                type="text"
                placeholder="Deal name"
                value={form.name}
                onChange={e => setField("name", e.target.value)}
                className={inputClass}
            />
            <select value={form.stageId} onChange={e => setField("stageId", e.target.value)} className={inputClass} required>
                {stages.map(stage => (
                    <option key={stage.id} value={stage.id}>
                        {stage.name}
                    </option>
                ))}
            </select>
            <input
                type="number"
                placeholder="Value"
                value={form.value}
                onChange={e => setField("value", e.target.value)}
                className={inputClass}
                required
                min={0}
                step="any"
            />
            <label className="block text-sm text-gray-600">
                Expected close date
                <input
                    type="date"
                    value={form.closeDate}
                    onChange={e => setField("closeDate", e.target.value)}
                    className={`${inputClass} mt-1`}
                />
            </label>
            <CustomFieldInputs fields={fieldDefs} values={form.customFields} onChange={setCustomField} />
            <div className="flex gap-2">
                <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600">
                    {isEdit ? "Update" : "Create"}
                </button>
                <button type="button" onClick={onCancel} className="px-3 py-1 bg-gray-200 rounded text-sm hover:bg-gray-300">
                    Cancel
                </button>
            </div>
        </form>
    );
};
