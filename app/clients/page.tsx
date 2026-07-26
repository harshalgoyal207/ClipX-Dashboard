"use client";

import { useState } from "react";
import { Building2, Video, TrendingUp, Plus, Trash, Edit2, X } from "lucide-react";
import { useStore, Client } from "@/lib/store";
import Link from "next/link";

export default function ClientsPage() {
  const { clients, editors, addClient, updateClient, deleteClient, currentUser } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newClient, setNewClient] = useState({ company_name: "", contact_person: "", username: "", password: "" });

  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.company_name || !newClient.contact_person) return;
    
    await addClient(newClient);
    setNewClient({ company_name: "", contact_person: "", username: "", password: "" });
    setIsAdding(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient || !editingClient.company_name) return;

    await updateClient(editingClient.id, {
      company_name: editingClient.company_name,
      contact_person: editingClient.contact_person,
      username: editingClient.username,
      password: editingClient.password,
    });
    setEditingClient(null);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Agency Clients</h2>
          <p className="text-zinc-500 mt-1">Manage your client portfolio and track their success.</p>
        </div>
        {currentUser.role === "owner" && (
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg font-medium transition"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Client
          </button>
        )}
      </div>

      {isAdding && currentUser.role === "owner" && (
        <form onSubmit={handleAdd} className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Company Name</label>
            <input 
              value={newClient.company_name}
              onChange={(e) => setNewClient({ ...newClient, company_name: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="e.g. TechNova"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Contact Person</label>
            <input 
              value={newClient.contact_person}
              onChange={(e) => setNewClient({ ...newClient, contact_person: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="e.g. Alice Smith"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Login Username</label>
            <input 
              value={newClient.username}
              onChange={(e) => setNewClient({ ...newClient, username: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="e.g. technova"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Login Password</label>
            <input 
              value={newClient.password}
              onChange={(e) => setNewClient({ ...newClient, password: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium h-[42px]">
            Save
          </button>
        </form>
      )}

      {/* EDIT MODAL */}
      {editingClient && currentUser.role === "owner" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/40 backdrop-blur-sm px-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 w-full max-w-lg shadow-2xl relative">
            <button 
              onClick={() => setEditingClient(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-zinc-900 mb-6">Edit Client Details</h3>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Company Name</label>
                  <input 
                    value={editingClient.company_name}
                    onChange={(e) => setEditingClient({ ...editingClient, company_name: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Contact Person</label>
                  <input 
                    value={editingClient.contact_person}
                    onChange={(e) => setEditingClient({ ...editingClient, contact_person: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Username</label>
                  <input 
                    value={editingClient.username || ""}
                    onChange={(e) => setEditingClient({ ...editingClient, username: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Password</label>
                  <input 
                    value={editingClient.password || ""}
                    onChange={(e) => setEditingClient({ ...editingClient, password: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition">Save Changes</button>
                <button type="button" onClick={() => setEditingClient(null)} className="flex-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-medium py-2 rounded-lg transition">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {clients.map((client) => {
          const clientEditors = editors.filter(e => e.client_id === client.id);
          const totalViews = clientEditors.reduce((acc, curr) => acc + (Number(curr.total_views) || 0), 0);
          const totalPosts = clientEditors.reduce((acc, curr) => acc + (Number(curr.total_posts) || 0), 0);
          
          const formatNumber = (num: number) => {
            if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
            if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
            return num.toString();
          };

          return (
          <div key={client.id} className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl hover:border-zinc-300 transition group relative">
            {currentUser.role === "owner" && (
              <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition z-10">
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingClient(client); }}
                  className="p-1.5 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); deleteClient(client.id); }}
                  className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition"
                >
                  <Trash className="w-4 h-4" />
                </button>
              </div>
            )}
            <Link href={`/clients/${client.id}`} className="block">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center border border-zinc-200">
                    <Building2 className="h-6 w-6 text-zinc-500" />
                  </div>
                  <div>
                    <h3 className="text-zinc-900 font-medium group-hover:text-blue-600 transition">{client.company_name}</h3>
                    <p className="text-xs text-zinc-500">{client.contact_person}</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 group-hover:border-zinc-300 transition">
                  <div className="flex items-center text-zinc-500 text-xs mb-1">
                    <Video className="w-3 h-3 mr-1" /> Published Posts
                  </div>
                  <div className="text-xl font-semibold text-zinc-900">{formatNumber(totalPosts)}</div>
                </div>
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 group-hover:border-zinc-300 transition">
                  <div className="flex items-center text-emerald-600 text-xs mb-1">
                    <TrendingUp className="w-3 h-3 mr-1" /> Views Generated
                  </div>
                  <div className="text-xl font-semibold text-emerald-600">{formatNumber(totalViews)}</div>
                </div>
              </div>
            </Link>
          </div>
        )})}
        {clients.length === 0 && !isAdding && (
          <div className="col-span-full p-12 text-center text-zinc-500 border border-dashed border-zinc-200 rounded-2xl">
            No clients found. Add one to get started.
          </div>
        )}
      </div>
    </div>
  );
}
