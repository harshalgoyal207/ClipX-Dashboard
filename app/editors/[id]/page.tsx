"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { ArrowLeft, UserCircle, Video, TrendingUp, Search, Play, Plus, AlertCircle } from "lucide-react";

export default function EditorDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { editors, currentUser, clients } = useStore();

  const editor = editors.find((e) => e.id === id);
  const isEditorView = currentUser.role === "editor";
  const [reels, setReels] = useState<any[]>([]);
  const [isScraping, setIsScraping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (editor) {
      fetchReels();
    }
  }, [editor]);

  const fetchReels = async () => {
    setIsLoading(true);
    const { data, error } = await supabase.from('reels').select('*').eq('editor_id', id).order('created_at', { ascending: false });
    if (!error && data) {
      setReels(data);
    }
    setIsLoading(false);
  };

  const handleScrape = async () => {
    setIsScraping(true);
    try {
      const res = await fetch('/api/scrape-reels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editorId: id })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchReels();
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (e) {
      alert('Failed to trigger scrape.');
    } finally {
      setIsScraping(false);
    }
  };

  if (!editor) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
        <p className="mb-4">Editor not found.</p>
        <Link href="/editors" className="text-blue-600 hover:underline">Return to Editors</Link>
      </div>
    );
  }

  const totalViews = Number(editor.total_views) || 0;
  const totalPosts = Number(editor.total_posts) || 0;

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 w-full">
      <div className="flex items-center gap-4">
        <Link href="/editors" className="p-2 bg-white border border-zinc-200 rounded-lg text-zinc-500 hover:text-zinc-900 transition shadow-sm">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 flex items-center gap-3">
            <UserCircle className="h-8 w-8 text-blue-600" />
            {editor.name}
          </h2>
          <p className="text-zinc-500 mt-1">{editor.position || editor.channel_link}</p>
        </div>
        {!isEditorView && (
          <div className="ml-auto">
            <button 
              onClick={handleScrape}
              disabled={isScraping}
              className="flex items-center px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition disabled:opacity-50 border border-purple-200 cursor-pointer"
            >
              <TrendingUp className="h-5 w-5 mr-2" />
              {isScraping ? "Scraping..." : "Check View & Post"}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm">
          <div className="flex items-center text-zinc-500 mb-2">
            <Video className="h-5 w-5 mr-2 text-emerald-600" /> Total Posts
          </div>
          <div className="text-3xl font-bold text-zinc-900">{formatNumber(totalPosts)}</div>
        </div>
        {!isEditorView && (
          <>
            <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm">
              <div className="flex items-center text-zinc-500 mb-2">
                <TrendingUp className="h-5 w-5 mr-2 text-blue-600" /> Generated Views
              </div>
              <div className="text-3xl font-bold text-zinc-900">{formatNumber(totalViews)}</div>
            </div>
            <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm">
              <div className="flex items-center text-zinc-500 mb-2">
                Avg. Views per Post
              </div>
              <div className="text-3xl font-bold text-zinc-900">
                {totalPosts > 0 ? formatNumber(totalViews / totalPosts) : '0'}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-12">
        <h3 className="text-2xl font-bold text-zinc-900 mb-6 flex items-center">
          <Play className="h-6 w-6 mr-2 text-blue-600" />
          Recent Reels
        </h3>
        {isLoading ? (
          <div className="text-zinc-500">Loading reels...</div>
        ) : reels.length === 0 ? (
          <div className="text-zinc-500 bg-white p-8 border border-zinc-200 rounded-2xl text-center shadow-sm">
            No reels found for this editor. Click "Check View & Post" to fetch them.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {reels.map((reel) => (
              <div key={reel.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm hover:border-zinc-300 transition group flex flex-col">
                <div className="relative aspect-[9/16] bg-zinc-100">
                  {reel.play_url ? (
                     <img src={reel.play_url} alt={reel.title || "Reel"} className="object-cover w-full h-full" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 p-4 text-center">
                      <Video className="w-8 h-8 mb-2" />
                      <span className="text-xs">No thumbnail</span>
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a href={reel.url} target="_blank" rel="noreferrer" className="bg-white/90 p-4 rounded-full hover:scale-110 transition-transform shadow-lg cursor-pointer">
                      <Play className="w-6 h-6 text-blue-600" fill="currentColor" />
                    </a>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="font-medium text-zinc-900 text-sm line-clamp-2 mb-3 flex-1" title={reel.title}>{reel.title || 'Instagram Reel'}</p>
                  <div className="flex justify-between items-center text-xs text-zinc-500">
                    <span className="flex items-center text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded-md">
                      <Play className="w-3 h-3 mr-1" /> {formatNumber(reel.views)}
                    </span>
                    <span>{new Date(reel.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
