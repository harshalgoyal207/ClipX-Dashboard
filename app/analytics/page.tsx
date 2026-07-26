"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Video, Users, TrendingUp, Heart, MessageCircle, Play, Plus, Trash, Trophy } from "lucide-react";

export default function AnalyticsPage() {
  const { editors, topReels, addTopReel, deleteTopReel, currentUser } = useStore();
  
  const [isAddingTopReel, setIsAddingTopReel] = useState(false);
  const [newTopReel, setNewTopReel] = useState({ title: "", url: "", platform: "Instagram", views: 0, likes: 0, comments: 0 });

  const totalEditors = editors.length;
  const totalViews = editors.reduce((acc, curr) => acc + (Number(curr.total_views) || 0), 0);
  const totalPosts = editors.reduce((acc, curr) => acc + (Number(curr.total_posts) || 0), 0);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  // Generate some chart data based on overall editors
  let chartData = editors
    .filter(e => e.total_views && e.total_views > 0)
    .sort((a, b) => (b.total_views || 0) - (a.total_views || 0))
    .slice(0, 10) // Top 10 editors
    .map(e => ({
      name: e.name,
      views: e.total_views || 0,
      posts: e.total_posts || 0
    }));

  if (chartData.length === 0) {
    chartData = [
      { name: "Editor 1", views: 0, posts: 0 },
      { name: "Editor 2", views: 0, posts: 0 }
    ];
  }

  const handleAddTopReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopReel.title || !newTopReel.url) return;
    await addTopReel(newTopReel);
    setNewTopReel({ title: "", url: "", platform: "Instagram", views: 0, likes: 0, comments: 0 });
    setIsAddingTopReel(false);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 w-full min-w-0">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900">CLIPX OVERVIEW</h2>
        <p className="text-zinc-500 mt-1 text-sm md:text-base">Public overview of our editing agency's performance.</p>
      </div>

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        <div className="p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-zinc-500">Total Posts</h3>
            <div className="p-2 bg-blue-50 rounded-lg">
              <Video className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-zinc-900">{formatNumber(totalPosts)}</div>
        </div>
        
        <div className="p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-zinc-500">Total Clippers</h3>
            <div className="p-2 bg-purple-50 rounded-lg">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-zinc-900">{totalEditors}</div>
        </div>

        <div className="p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0 sm:col-span-2 md:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-zinc-500">Total Views Generated</h3>
            <div className="p-2 bg-emerald-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-emerald-600">{formatNumber(totalViews)}</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-4 md:gap-6 w-full">
        <div className="p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0">
          <h3 className="text-base md:text-lg font-semibold text-zinc-900 mb-4 md:mb-6">Views by Top Editors</h3>
          <div className="h-[250px] md:h-[300px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} tickFormatter={formatNumber} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e4e7', borderRadius: '8px' }}
                  itemStyle={{ color: '#09090b' }}
                />
                <Area type="monotone" dataKey="views" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorViews)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-4 w-full">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-zinc-900 flex items-center">
            <Trophy className="h-5 w-5 mr-2 text-yellow-500" />
            Top Performing Reels
          </h3>
          {currentUser.role === "owner" && (
            <button 
              onClick={() => setIsAddingTopReel(!isAddingTopReel)}
              className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg font-medium transition text-sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Top Reel
            </button>
          )}
        </div>

        {isAddingTopReel && currentUser.role === "owner" && (
          <form onSubmit={handleAddTopReel} className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-500">Title *</label>
              <input value={newTopReel.title} onChange={e => setNewTopReel({...newTopReel, title: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 outline-none focus:border-blue-500" required placeholder="Viral edit" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-500">Platform *</label>
              <select value={newTopReel.platform} onChange={e => setNewTopReel({...newTopReel, platform: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 outline-none focus:border-blue-500" required>
                <option value="Instagram">Instagram</option>
                <option value="YouTube">YouTube</option>
                <option value="TikTok">TikTok</option>
              </select>
            </div>
            <div className="space-y-2 lg:col-span-2">
              <label className="text-xs font-medium text-zinc-500">URL Link *</label>
              <input value={newTopReel.url} onChange={e => setNewTopReel({...newTopReel, url: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 outline-none focus:border-blue-500" required placeholder="https://" />
            </div>
            <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium h-[38px]">
              Save
            </button>
          </form>
        )}

        <div className="bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-sm text-zinc-600 min-w-[600px]">
              <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="px-6 py-4">Reel</th>
                  <th className="px-6 py-4">Platform</th>
                  <th className="px-6 py-4 text-right">Views</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {topReels.map((reel) => (
                  <tr key={reel.id} className="hover:bg-zinc-50 transition">
                    <td className="px-6 py-4 text-zinc-900 font-medium">{reel.title}</td>
                    <td className="px-6 py-4">{reel.platform}</td>
                    <td className="px-6 py-4 text-right text-emerald-600 font-medium">{formatNumber(Number(reel.views))}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <a href={reel.url} target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-zinc-100 rounded-lg transition"><Play className="w-4 h-4 text-zinc-600" /></a>
                        {currentUser.role === "owner" && (
                          <button onClick={() => deleteTopReel(reel.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"><Trash className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {topReels.length === 0 && (
          <div className="py-12 text-center text-zinc-500">
            No top reels added yet.
          </div>
        )}
      </div>
    </div>
  );
}
