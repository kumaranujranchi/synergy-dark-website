"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useAuth } from "@/components/AuthProvider";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";
export default function LeadsPage() {
  const { token } = useAuth();
  const leads = useQuery(api.leads.listLeads, token ? { token } : "skip");
  const updateStatus = useMutation(api.leads.updateLeadStatus);
  const deleteLead = useMutation(api.leads.deleteLead);

  const handleStatusChange = async (id: any, status: string) => {
    if (!token) return;
    await updateStatus({ token, id, status });
  };

  const handleDelete = async (id: any, name: string) => {
    if (!token) return;
    if (!window.confirm(`Permanently erase lead data for ${name}? (DPDP erasure)`)) return;
    await deleteLead({ token, id });
  };

  if (leads === undefined) {
    return <div className="flex items-center justify-center h-64 text-slate-500">Loading leads...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900 font-heading">Leads Management</h1>
        <Badge variant="outline" className="bg-white text-slate-600">
          Total: {leads.length}
        </Badge>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Contact Info</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>DPDP Consent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map((lead) => (
              <TableRow key={lead._id}>
                <TableCell className="text-sm text-slate-500">
                  {new Date(lead._creationTime).toLocaleDateString()}
                </TableCell>
                <TableCell className="font-medium text-slate-900">{lead.name}</TableCell>
                <TableCell>
                  <div className="text-sm text-slate-600">{lead.email}</div>
                  {lead.phone && <div className="text-xs text-slate-400">{lead.phone}</div>}
                </TableCell>
                <TableCell className="max-w-xs truncate">{lead.subject || "No Subject"}</TableCell>
                <TableCell>
                  {lead.consentGiven ? (
                    <div className="text-[11px] text-green-700 font-medium">
                      <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-[10px]">
                        ✓ Given
                      </Badge>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        {lead.consentNoticeVersion || "v1"}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Legacy</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge 
                    className={
                      lead.status === "new" ? "bg-orange-100 text-orange-700 hover:bg-orange-100" :
                      lead.status === "contacted" ? "bg-blue-100 text-blue-700 hover:bg-blue-100" :
                      lead.status === "qualified" ? "bg-green-100 text-green-700 hover:bg-green-100" :
                      "bg-slate-100 text-slate-700 hover:bg-slate-100"
                    }
                  >
                    {lead.status.toUpperCase()}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <select 
                      className="block w-full px-2 py-1 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500 bg-white text-slate-700"
                      defaultValue={lead.status} 
                      onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button
                      onClick={() => handleDelete(lead._id, lead.name)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors"
                      title="Erase Lead (DPDP)"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {leads.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-slate-400 italic">
                  No leads found yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
