"use client";

import { motion } from "framer-motion";
import { 
  TrendingUp, 
  Video, 
  Users, 
  Eye 
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";
import { useStore } from "@/lib/store";

export default function Home() {
  const { editors } = useStore();

  const totalEditors = editors.length;
  const totalPosts = editors.reduce((acc, curr) => acc + (Number(curr.total_posts) || 0), 0);
  const totalViews = editors.reduce((acc, curr) => acc + (Number(curr.total_views) || 0), 0);
  const avgViews = totalPosts > 0 ? Math.round(totalViews / totalPosts) : 0;

  // Format large numbers
  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const statCards = [
    { title: "Total Reels Published", value: totalPosts.toString(), icon: Video, color: "text-blue-600", bg: "bg-blue-50" },
    { title: "Total Views Generated", value: formatNumber(totalViews), icon: Eye, color: "text-emerald-600", bg: "bg-emerald-50" },
    { title: "Total Editors", value: totalEditors.toString(), icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
    { title: "Average Views/Reel", value: formatNumber(avgViews), icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-50" },
  ];

  // Chart data: Compare editors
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

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 mb-2">Overview Dashboard</h2>
        <p className="text-zinc-500 text-sm md:text-base">Welcome back! Real-time production data from Supabase.</p>
      </div>

      <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="p-4 md:p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm relative overflow-hidden group hover:border-zinc-300 transition min-w-0"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-zinc-500">{card.title}</h3>
              <div className={`p-2 rounded-lg ${card.bg} ${card.color}`}>
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="text-3xl md:text-4xl font-bold text-zinc-900 mb-2">{card.value}</div>
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 md:gap-6 grid-cols-1 lg:grid-cols-7 w-full">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="lg:col-span-4 p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0"
        >
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h3 className="text-base md:text-lg font-semibold text-zinc-900">Views by Top Editors</h3>
          </div>
          <div className="h-[250px] md:h-[300px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => formatNumber(value)} />
                <Tooltip 
                  cursor={{ fill: '#f4f4f5' }}
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: '8px' }}
                  itemStyle={{ color: '#09090b' }}
                />
                <Bar dataKey="views" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="lg:col-span-3 p-4 md:p-6 bg-white border border-zinc-200 shadow-sm rounded-2xl min-w-0"
        >
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h3 className="text-base md:text-lg font-semibold text-zinc-900">Posts by Top Editors</h3>
          </div>
          <div className="h-[250px] md:h-[300px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: '#f4f4f5' }}
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: '8px' }}
                />
                <Bar dataKey="posts" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
