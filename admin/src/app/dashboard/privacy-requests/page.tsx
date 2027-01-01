"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useAuth } from "@/components/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Trash2, Mail, Phone, Calendar } from "lucide-react";

const TYPE_LABELS: Record<string, string> = {
  access: "Access (Sec 11)",
  correction: "Correction (Sec 12)",
  erasure: "Erasure (Sec 12)",
  withdraw_consent: "Withdraw Consent (Sec 6)",
  grievance: "Grievance (Sec 13)",
  nomination: "Nomination (Sec 14)",
};

export default function PrivacyRequestsPage() {
  const { token } = useAuth();
  const requests = useQuery(
    api.privacyRequests.listRequests,
    token ? { token } : "skip"
  );
  const consentLogs = useQuery(
    api.consentLogs.listConsentLogs,
    token ? { token } : "skip"
  );
  const updateRequest = useMutation(api.privacyRequests.updateRequest);
  const deleteRequest = useMutation(api.privacyRequests.deleteRequest);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  if (requests === undefined) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500">
        Loading DPDP requests...
      </div>
    );
  }

  const handleStatusChange = async (id: any, status: string, currentNotes?: string) => {
    if (!token) return;
    await updateRequest({
      token,
      id,
      status,
      resolutionNotes: notesDraft[id] ?? currentNotes,
    });
  };

  const handleSaveNotes = async (id: any, status: string) => {
    if (!token) return;
    await updateRequest({
      token,
      id,
      status,
      resolutionNotes: notesDraft[id] ?? "",
    });
  };

  const handleDelete = async (id: any, ref: string) => {
    if (!token) return;
    if (!window.confirm(`Delete compliance request record ${ref}?`)) return;
    await deleteRequest({ token, id });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 font-heading">
              DPDP Privacy Requests
            </h1>
            <p className="text-sm text-slate-500">
              Data Principal access, correction, erasure, consent withdrawal, nomination &amp; grievance requests.
            </p>
          </div>
        </div>
        <Badge variant="outline" className="bg-white text-slate-600">
          Total: {requests.length}
        </Badge>
      </div>

      {requests.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-dashed border-slate-200 text-center text-slate-500">
          No DPDP requests submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req._id}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4"
            >
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-sm font-bold text-orange-600">
                      {req.requestRef}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {TYPE_LABELS[req.requestType] || req.requestType}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{req.name}</h3>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {req.email}
                    </span>
                    {req.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {req.phone}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />{" "}
                      {new Date(req.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={req.status}
                    onChange={(e) =>
                      handleStatusChange(req._id, e.target.value, req.resolutionNotes)
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-slate-700"
                  >
                    <option value="received">Received</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <button
                    onClick={() => handleDelete(req._id, req.requestRef)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200"
                    title="Delete Request Record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-700 whitespace-pre-wrap">
                {req.details}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Resolution Notes
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    defaultValue={req.resolutionNotes || ""}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({
                        ...prev,
                        [req._id]: e.target.value,
                      }))
                    }
                    placeholder="Record action taken (e.g. erased from leads & subscribers)..."
                    className="flex-1 text-sm px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
                  />
                  <button
                    onClick={() => handleSaveNotes(req._id, req.status)}
                    className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Anonymous Banner Consent Audit Log */}
      <div className="pt-6 border-t border-slate-200 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900 font-heading">
              Banner Consent Audit Log (Anonymous)
            </h2>
            <p className="text-xs text-slate-500">
              Latest 200 banner actions recorded server-side (no personal data stored).
            </p>
          </div>
          <Badge variant="outline" className="bg-white text-slate-600">
            Shown: {consentLogs?.length ?? 0}
          </Badge>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Consent ID</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Lang</th>
                <th className="px-4 py-3">Prefs (Chat / Analytics / Mktg)</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {(consentLogs || []).map((log) => (
                <tr key={log._id}>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">
                    {log.consentId}
                  </td>
                  <td className="px-4 py-2.5 font-semibold">{log.action}</td>
                  <td className="px-4 py-2.5 uppercase">{log.language}</td>
                  <td className="px-4 py-2.5">
                    {log.assistantPrefs ? "✓" : "✗"} /{" "}
                    {log.analytics ? "✓" : "✗"} /{" "}
                    {log.marketing ? "✓" : "✗"}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{log.noticeVersion}</td>
                  <td className="px-4 py-2.5 text-slate-500 truncate max-w-[160px]">
                    {log.pagePath || "/"}
                  </td>
                </tr>
              ))}
              {(!consentLogs || consentLogs.length === 0) && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-400 italic"
                  >
                    No banner consent logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
