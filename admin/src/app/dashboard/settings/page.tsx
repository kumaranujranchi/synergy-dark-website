"use client";

import { Shield, Lock, Key } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 font-heading">System Settings</h1>
        <p className="text-slate-500">Review authentication and environment configurations.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center space-x-3 mb-6">
          <Shield className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-bold text-slate-900 font-heading">Admin Authentication</h2>
        </div>

        <div className="space-y-4">
          <p className="text-slate-600 text-sm">
            Access to the admin dashboard and all privileged Convex queries, mutations, and actions is enforced server-side using expiring session tokens stored in the Convex <code>sessions</code> table.
          </p>

          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <div className="flex items-center text-slate-900 font-bold mb-1 text-sm">
              <Lock className="w-4 h-4 mr-2 text-green-600" /> Session Security
            </div>
            <p className="text-xs text-slate-500">
              Passwords are checked against the <code>ADMIN_PASSWORD</code> environment variable in Convex with constant-time comparison, brute-force rate limiting, cryptographically random tokens, and 24-hour session expiration.
            </p>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg border border-orange-100 flex items-start">
            <Key className="w-5 h-5 text-orange-600 mr-3 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-bold text-orange-800">Recommended Upgrade</p>
              <p className="text-xs text-orange-700 mt-1">
                For multi-user accounts, MFA, and HttpOnly cookie sessions, consider migrating to Convex Auth or Clerk with server-side JWT verification.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Environment Information</h2>
        <div className="space-y-3">
          <div className="flex justify-between text-sm py-2 border-b border-slate-100">
            <span className="text-slate-500">Backend Provider</span>
            <span className="text-slate-900 font-medium">Convex (Serverless)</span>
          </div>
          <div className="flex justify-between text-sm py-2 border-b border-slate-100">
            <span className="text-slate-500">Auth Mode</span>
            <span className="text-slate-900 font-medium">Server-Verified Convex Sessions</span>
          </div>
          <div className="flex justify-between text-sm py-2">
            <span className="text-slate-500">Frontend Type</span>
            <span className="text-slate-900 font-medium">Static HTML (SEO Optimized)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
