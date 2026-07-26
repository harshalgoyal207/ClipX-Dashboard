"use client";

import { useState, useEffect } from "react";
import { useStore, Editor } from "@/lib/store";
import { UserCircle, Video, TrendingUp, CheckCircle } from "lucide-react";

export default function EditorPortal() {
  const { editors, updateEditor, fetchInitialData } = useStore();
  const [selectedEditorId, setSelectedEditorId] = useState<string>("");
  const [totalViews, setTotalViews] = useState<string>("");
  const [totalPosts, setTotalPosts] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // When selection changes, pre-fill current values
  useEffect(() => {
    if (selectedEditorId) {
      const editor = editors.find((e) => e.id === selectedEditorId);
      if (editor) {
        setTotalViews(editor.total_views?.toString() || "0");
        setTotalPosts(editor.total_posts?.toString() || "0");
      }
    } else {
      setTotalViews("");
      setTotalPosts("");
    }
  }, [selectedEditorId, editors]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEditorId) return;

    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      await updateEditor(selectedEditorId, {
        total_views: parseInt(totalViews || "0", 10),
        total_posts: parseInt(totalPosts || "0", 10),
      });
      setSuccessMessage("Your statistics have been updated successfully!");
      
      // Hide message after 3 seconds
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
    } catch (error) {
      console.error("Failed to update editor stats:", error);
      alert("Failed to update stats. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 p-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Editor Portal</h2>
        <p className="text-zinc-500 mt-2">Update your channel statistics below. These updates will be reflected on the main dashboard.</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-700 flex items-center gap-2">
              <UserCircle className="w-4 h-4" /> Select Your Profile
            </label>
            <select
              value={selectedEditorId}
              onChange={(e) => setSelectedEditorId(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-zinc-900 outline-none focus:border-blue-500 transition"
              required
            >
              <option value="">-- Select an Editor --</option>
              {editors.map((editor) => (
                <option key={editor.id} value={editor.id}>
                  {editor.name} {editor.client_id ? "(Assigned to client)" : ""}
                </option>
              ))}
            </select>
          </div>

          {selectedEditorId && (
            <div className="space-y-6 pt-4 border-t border-zinc-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" /> Total Views
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={totalViews}
                    onChange={(e) => setTotalViews(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-zinc-900 outline-none focus:border-blue-500 transition"
                    placeholder="0"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 flex items-center gap-2">
                    <Video className="w-4 h-4" /> Total Reels Published
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={totalPosts}
                    onChange={(e) => setTotalPosts(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-zinc-900 outline-none focus:border-blue-500 transition"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              {successMessage && (
                <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-4 rounded-lg">
                  <CheckCircle className="w-5 h-5" />
                  <p className="text-sm font-medium">{successMessage}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
              >
                {isSubmitting ? "Updating..." : "Update Statistics"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
