import { useState, useEffect } from "react";
import axios from "axios";
import { CustomField, Opportunity, Stage } from "./types";

interface OpportunityFormValues {
    name: string;
    stageId: string;
    value: string;
    closeDate: string;
    customFields: Record<string, string>;
}

function toFormValues(opportunity?: Opportunity): OpportunityFormValues {
    return {
        name: opportunity?.name || "",
        stageId: opportunity?.stage.id?.toString() || "",
        value: opportunity?.value?.toString() || "",
        closeDate: opportunity?.closeDate || "",
        customFields: {},
    };
}

function customFieldsFromOpportunity(fields: CustomField[], opportunity?: Opportunity): Record<string, string> {
    if (!opportunity?.customFields) return {};
    const values: Record<string, string> = {};
    for (const field of fields) {
        const v = opportunity.customFields[field.name];
        values[field.name] = v !== undefined && v !== null ? String(v) : "";
    }
    return values;
}

function parseCustomFields(fields: CustomField[], values: Record<string, string>): Record<string, string | number> {
    const parsed: Record<string, string | number> = {};
    for (const field of fields) {
        const raw = values[field.name];
        if (raw === "" || raw === undefined) continue;
        parsed[field.name] = field.type === "number" ? Number(raw) : raw;
    }
    return parsed;
}

function parseApiError(err: unknown): string {
    const data = (err as { response?: { data?: { error?: string } | string } }).response?.data;
    return typeof data === "object" && data && "error" in data ? data.error! : String(data || "Failed to save");
}

export function useOpportunityForm(leadId: number, opportunity: Opportunity | undefined, onSuccess: () => void) {
    const isEdit = !!opportunity;
    const [form, setForm] = useState(() => toFormValues(opportunity));
    const [stages, setStages] = useState<Stage[]>([]);
    const [fieldDefs, setFieldDefs] = useState<CustomField[]>([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const load = async () => {
            const [stagesRes, fieldsRes] = await Promise.all([axios.get("/api/stages"), axios.get("/api/custom-fields")]);
            const oppFields = fieldsRes.data.filter((f: CustomField) => f.entity === "opportunity");

            setStages(stagesRes.data);
            setFieldDefs(oppFields);
            setForm({
                ...toFormValues(opportunity),
                customFields: customFieldsFromOpportunity(oppFields, opportunity),
                stageId: opportunity?.stage.id?.toString() || stagesRes.data[0]?.id?.toString() || "",
            });
        };
        load();
    }, [opportunity]);

    const setField = <K extends keyof OpportunityFormValues>(key: K, value: OpportunityFormValues[K]) => {
        setForm(prev => ({ ...prev, [key]: value }));
    };

    const setCustomField = (name: string, value: string) => {
        setForm(prev => ({ ...prev, customFields: { ...prev.customFields, [name]: value } }));
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const payload = {
                name: form.name || undefined,
                stageId: parseInt(form.stageId),
                value: parseFloat(form.value),
                closeDate: form.closeDate || null,
                customFields: parseCustomFields(fieldDefs, form.customFields),
            };

            if (isEdit) {
                await axios.put(`/api/opportunities/${opportunity.id}`, payload);
            } else {
                await axios.post("/api/opportunities", { ...payload, leadId });
            }
            onSuccess();
        } catch (err) {
            setError(parseApiError(err));
        }
        setLoading(false);
    };

    return { isEdit, form, stages, fieldDefs, error, loading, setField, setCustomField, submit };
}
