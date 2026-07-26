"use client";

import { useState } from "react";

import { Save, Bell, Shield, Database, Layout, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";

export default function SettingsPage() {
  const { resetDatabase } = useStore();
  const [isWiping, setIsWiping] = useState(false);

  const handleWipeDatabase = async () => {
    if (confirm("Are you ABSOLUTELY sure you want to delete all editors and reels? This action cannot be undone.")) {
      setIsWiping(true);
      try {
        await resetDatabase();
        alert("Database successfully wiped.");
      } catch (err) {
        console.error(err);
        alert("Failed to wipe database.");
      } finally {
        setIsWiping(false);
      }
    }
  };
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Settings</h2>
        <p className="text-zinc-500 mt-1">Manage your agency preferences and dashboard configurations.</p>
      </div>

      <div className="grid gap-6">
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl">
          <div className="flex items-center gap-3 border-b border-zinc-200 pb-4 mb-6">
            <Layout className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-zinc-900">Branding & Theme</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-600">Company Name</label>
              <input 
                defaultValue="CLIPX Agency"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500 transition"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-600">Accent Color</label>
              <div className="flex gap-2">
                <button className="w-8 h-8 rounded-full bg-blue-600 ring-2 ring-white ring-offset-2 ring-offset-zinc-200"></button>
                <button className="w-8 h-8 rounded-full bg-emerald-600 hover:ring-2 ring-white ring-offset-2 ring-offset-zinc-200 transition"></button>
                <button className="w-8 h-8 rounded-full bg-purple-600 hover:ring-2 ring-white ring-offset-2 ring-offset-zinc-200 transition"></button>
                <button className="w-8 h-8 rounded-full bg-orange-600 hover:ring-2 ring-white ring-offset-2 ring-offset-zinc-200 transition"></button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl">
          <div className="flex items-center gap-3 border-b border-zinc-200 pb-4 mb-6">
            <Bell className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-semibold text-zinc-900">Notifications</h3>
          </div>
          
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 bg-zinc-50 border-zinc-300 rounded text-blue-600 focus:ring-blue-500 focus:ring-offset-white" />
              <span className="text-sm text-zinc-700">Notify when a reel reaches 1 Million views</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 bg-zinc-50 border-zinc-300 rounded text-blue-600 focus:ring-blue-500 focus:ring-offset-white" />
              <span className="text-sm text-zinc-700">Notify if a client has no uploads for 7 days</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 bg-zinc-50 border-zinc-300 rounded text-blue-600 focus:ring-blue-500 focus:ring-offset-white" />
              <span className="text-sm text-zinc-700">Daily pending uploads summary</span>
            </label>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="p-6 bg-red-50 border border-red-200 shadow-sm rounded-2xl">
          <div className="flex items-center gap-3 border-b border-red-200 pb-4 mb-6">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h3 className="text-lg font-semibold text-red-900">Danger Zone</h3>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-medium text-red-900">Wipe Database</h4>
              <p className="text-sm text-red-700 mt-1">Permanently delete all editors and reels from the database. Clients will be kept.</p>
            </div>
            <button 
              onClick={handleWipeDatabase}
              disabled={isWiping}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition whitespace-nowrap disabled:opacity-50"
            >
              {isWiping ? "Wiping..." : "Wipe All Data"}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <button className="flex items-center px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg font-medium transition">
          <Save className="h-5 w-5 mr-2" />
          Save Settings
        </button>
      </div>
    </div>
  );
}
