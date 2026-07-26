"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { 
  ArrowLeft, 
  Building, 
  Video, 
  TrendingUp, 
  User, 
  Calendar,
  Activity,
  BarChart3,
  MousePointerClick,
  PieChart as PieChartIcon,
  Heart,
  MessageCircle,
  ExternalLink
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

export default function ClientDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { clients, editors, currentUser } = useStore();

  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const client = clients.find((c) => c.id === id);
  const isClientView = currentUser.role === "client";

  // Fetch real data from the database
  useEffect(() => {
    const fetchReels = async () => {
      if (!id || editors.length === 0) return;
      
      setLoading(true);
      try {
        const clientEditorIds = editors.filter(e => e.client_id === id).map(e => e.id);
        
        if (clientEditorIds.length === 0) {
          setReels([]);
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("reels")
          .select("*")
          .in("editor_id", clientEditorIds)
          .order("views", { ascending: false })
          .limit(1000);
        
        if (error) throw error;
        setReels(data || []);
      } catch (err) {
        console.error("Error fetching reels:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchReels();
  }, [id, editors]);

  // Aggregate real monthly data
  const monthlyData = useMemo(() => {
    if (!reels.length) return [];
    
    const aggregated: Record<string, any> = {};
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    reels.forEach((reel) => {
      const date = new Date(reel.publish_time || reel.created_at);
      const monthKey = `${months[date.getMonth()]} ${date.getFullYear()}`;
      
      if (!aggregated[monthKey]) {
        aggregated[monthKey] = {
          name: monthKey,
          views: 0,
          reels: 0,
          likes: 0,
          comments: 0,
          timestamp: date.getTime()
        };
      }
      
      aggregated[monthKey].views += (Number(reel.views) || 0);
      aggregated[monthKey].likes += (Number(reel.likes) || 0);
      aggregated[monthKey].comments += (Number(reel.comments) || 0);
      aggregated[monthKey].reels += 1;
    });
    
    // Convert to array and sort by time
    return Object.values(aggregated).sort((a, b) => a.timestamp - b.timestamp);
  }, [reels]);

  // Platform Distribution
  const platformData = useMemo(() => {
    if (!reels.length) return [];
    
    const platforms: Record<string, number> = {};
    reels.forEach(r => {
      const p = r.platform || "Instagram";
      platforms[p] = (platforms[p] || 0) + 1;
    });
    
    return Object.entries(platforms).map(([name, value]) => ({ name, value }));
  }, [reels]);

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

  // Overall Stats based on authoritative Editor table values
  const clientEditors = editors.filter((e) => e.client_id === id);
  const totalViews = clientEditors.reduce((acc, curr) => acc + (Number(curr.total_views) || 0), 0);
  const totalPosts = clientEditors.reduce((acc, curr) => acc + (Number(curr.total_posts) || 0), 0);
  const realTotalLikes = reels.reduce((sum, r) => sum + (Number(r.likes) || 0), 0);
  const realTotalComments = reels.reduce((sum, r) => sum + (Number(r.comments) || 0), 0);
  
  // Current Month Data
  const currentMonthStats = monthlyData.length > 0 ? monthlyData[monthlyData.length - 1] : { views: 0, reels: 0 };
  const currentMonthViews = currentMonthStats.views;
  const currentMonthPosts = currentMonthStats.reels;
  
  const engagementRate = totalViews > 0 ? (((realTotalLikes + realTotalComments) / totalViews) * 100).toFixed(2) : "0.00";

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg shadow-xl">
          <p className="text-zinc-300 text-sm mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-white font-bold text-lg" style={{ color: entry.color }}>
              {formatNumber(entry.value)} {entry.name === 'views' ? 'Views' : entry.name === 'reels' ? 'Reels' : ''}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
        <p className="mb-4">Client not found.</p>
        <Link href="/clients" className="text-blue-600 hover:underline">Return to Clients</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 w-full">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/clients" className="p-2 bg-white border border-zinc-200 shadow-sm rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition group">
            <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
          </Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
                <Building className="h-5 w-5" />
              </div>
              {client.company_name}
            </h2>
            <div className="flex items-center text-zinc-500 mt-2 gap-2 text-sm font-medium">
              <User className="h-4 w-4" />
              <span>Contact: {client.contact_person}</span>
            </div>
          </div>
        </div>
        
        {loading && (
          <div className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"></div>
            Loading real data...
          </div>
        )}
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Views Card */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl hover:border-blue-200 hover:shadow-md transition group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp className="w-24 h-24 text-blue-600" />
          </div>
          <div className="flex items-center text-zinc-500 mb-3 text-sm font-semibold uppercase tracking-wider gap-2">
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </div>
            Total Views
          </div>
          <div className="text-4xl font-bold text-zinc-900">{formatNumber(totalViews)}</div>
        </div>

        {/* Total Posts Card */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl hover:border-emerald-200 hover:shadow-md transition group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Video className="w-24 h-24 text-emerald-600" />
          </div>
          <div className="flex items-center text-zinc-500 mb-3 text-sm font-semibold uppercase tracking-wider gap-2">
            <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
              <Video className="h-4 w-4" />
            </div>
            Total Reels
          </div>
          <div className="text-4xl font-bold text-zinc-900">{formatNumber(totalPosts)}</div>
        </div>

        {/* Monthly Views Card */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl hover:border-violet-200 hover:shadow-md transition group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Activity className="w-24 h-24 text-violet-600" />
          </div>
          <div className="flex items-center text-zinc-500 mb-3 text-sm font-semibold uppercase tracking-wider gap-2">
            <div className="p-1.5 bg-violet-50 rounded-lg text-violet-600">
              <Calendar className="h-4 w-4" />
            </div>
            Views This Month
          </div>
          <div className="text-4xl font-bold text-zinc-900">{formatNumber(currentMonthViews)}</div>
        </div>

        {/* Engagement Rate Card */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl hover:border-pink-200 hover:shadow-md transition group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Heart className="w-24 h-24 text-pink-600" />
          </div>
          <div className="flex items-center text-zinc-500 mb-3 text-sm font-semibold uppercase tracking-wider gap-2">
            <div className="p-1.5 bg-pink-50 rounded-lg text-pink-600">
              <Heart className="h-4 w-4" />
            </div>
            Engagement Rate
          </div>
          <div className="text-4xl font-bold text-zinc-900">{engagementRate}%</div>
        </div>
      </div>

      {/* Advanced Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Graph - Views */}
        <div className="lg:col-span-2 p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-zinc-900">Views Over Time</h3>
              <p className="text-sm text-zinc-500">Real monthly breakdown of accumulated views</p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 12 }}
                    tickFormatter={(val) => formatNumber(val)}
                    dx={-10}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area 
                    type="monotone" 
                    dataKey="views" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorViews)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400">
                <Activity className="w-10 h-10 mb-2 opacity-50" />
                <p>Not enough real historical data yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Secondary Graph - Reels Production */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-zinc-900">Reels Production</h3>
            <p className="text-sm text-zinc-500">Monthly breakdown of uploaded reels</p>
          </div>
          <div className="h-[300px] w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 12 }}
                  />
                  <Tooltip cursor={{ fill: '#f4f4f5' }} content={<CustomTooltip />} />
                  <Bar dataKey="reels" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
               <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400">
                <BarChart3 className="w-10 h-10 mb-2 opacity-50" />
                <p>No real data available.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Platform & Deep Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Platform Breakdown */}
        <div className="p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-zinc-400" />
              Platform Breakdown
            </h3>
          </div>
          <div className="h-[250px] w-full relative">
            {platformData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={platformData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {platformData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400">
                <p>No platform data available.</p>
              </div>
            )}
          </div>
        </div>
        
        {/* Top Reels List */}
        <div className="lg:col-span-2 p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden flex flex-col">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-zinc-900">Top Performing Reels</h3>
            <p className="text-sm text-zinc-500">Highest viewed content across all platforms</p>
          </div>
          <div className="flex-1 overflow-auto">
            {reels.length > 0 ? (
              <table className="w-full text-left text-sm text-zinc-600">
                <thead className="bg-zinc-50/50 text-zinc-500 border-b border-zinc-200">
                  <tr>
                    <th className="font-medium py-3 px-4">Title / Reel</th>
                    <th className="font-medium py-3 px-4">Platform</th>
                    <th className="font-medium py-3 px-4 text-right">Views</th>
                    <th className="font-medium py-3 px-4 text-right">Engagement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {[...reels]
                    .sort((a, b) => (b.views || 0) - (a.views || 0))
                    .slice(0, 5)
                    .map((reel, idx) => (
                      <tr key={idx} className="hover:bg-zinc-50/50 transition">
                        <td className="py-3 px-4">
                          <div className="flex flex-col max-w-[200px] sm:max-w-[300px]">
                            <span className="font-medium text-zinc-900 truncate">
                              {reel.title || "Untitled Reel"}
                            </span>
                            <a href={reel.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-0.5">
                              View Post <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            reel.platform === 'Instagram' ? 'bg-pink-50 text-pink-700' : 
                            reel.platform === 'YouTube' ? 'bg-red-50 text-red-700' : 
                            'bg-zinc-100 text-zinc-700'
                          }`}>
                            {reel.platform || "Instagram"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-zinc-900">
                          {formatNumber(reel.views || 0)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-3 text-xs">
                            <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-zinc-400" /> {formatNumber(reel.likes || 0)}</span>
                            <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3 text-zinc-400" /> {formatNumber(reel.comments || 0)}</span>
                          </div>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-400 py-12">
                <Video className="w-10 h-10 mb-2 opacity-50" />
                <p>No reels found for this client.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isClientView && (
        <div className="p-6 bg-zinc-900 border border-zinc-800 shadow-sm rounded-2xl text-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Activity className="h-5 w-5 text-zinc-400" />
              Internal Agency Metrics
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-zinc-800">
            <div>
              <p className="text-zinc-400 text-sm font-medium mb-1">Avg. Views per Post</p>
              <p className="text-3xl font-bold">{totalPosts > 0 ? formatNumber(totalViews / totalPosts) : '0'}</p>
            </div>
            <div>
              <p className="text-zinc-400 text-sm font-medium mb-1">Total Assigned Editors</p>
              <p className="text-3xl font-bold">{clientEditors.length}</p>
            </div>
            <div>
              <p className="text-zinc-400 text-sm font-medium mb-1">Account Health Score</p>
              <div className="flex items-end gap-2">
                <p className="text-3xl font-bold text-emerald-400">{engagementRate > "2.0" ? "98" : engagementRate > "1.0" ? "85" : "72"}</p>
                <p className="text-sm text-zinc-500 mb-1">/ 100</p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
