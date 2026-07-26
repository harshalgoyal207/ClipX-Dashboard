"use client";

import { useState } from "react";
import { UserCircle, Video, TrendingUp, Plus, Trash, Edit2, X, Upload, Search, Code, Copy, Check, RotateCcw } from "lucide-react";
import { useStore, Editor } from "@/lib/store";
import Link from "next/link";

export default function EditorsPage() {
  const { editors, addEditor, updateEditor, deleteEditor, currentUser, clients, fetchInitialData, resetEditorStats, processedReelIds, addProcessedReelIds, clearProcessedReelIds } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [isAddingLoading, setIsAddingLoading] = useState(false);
  const [newEditor, setNewEditor] = useState({ name: "", channel_link: "", phone_number: "", client_id: "" });
  const [platform, setPlatform] = useState("Instagram");
  const [searchQuery, setSearchQuery] = useState("");
  const [clientFilter, setClientFilter] = useState("all");
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [isScraping, setIsScraping] = useState(false);
  
  const [editingEditor, setEditingEditor] = useState<Editor | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEditor.name) return;
    
    if (editors.some(editor => editor.name.toLowerCase() === newEditor.name.toLowerCase())) {
      alert("An editor with this name already exists.");
      return;
    }

    setIsAddingLoading(true);
    try {
      await addEditor({
        name: newEditor.name,
        client_id: newEditor.client_id || undefined,
        channel_link: newEditor.channel_link || undefined,
        phone_number: newEditor.phone_number || undefined,
        total_posts: 0,
        total_views: 0
      });
      alert("Editor added successfully!");
      setNewEditor({ name: "", channel_link: "", phone_number: "", client_id: "" });
      setIsAdding(false);
    } catch (err: any) {
      console.error(err);
      alert("Failed to add editor.");
    } finally {
      setIsAddingLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      
      const rows = text.split(/\r?\n/).map(r => r.trim()).filter(r => r);
      if (rows.length === 0) {
        alert("The CSV file is empty.");
        return;
      }
      
      const startIndex = rows[0].toLowerCase().includes("name") ? 1 : 0;
      let addedCount = 0;
      
      for (let i = startIndex; i < rows.length; i++) {
        // Handle basic CSV parsing (assumes no commas within values)
        const columns = rows[i].split(",");
        if (columns.length >= 1) {
          const name = columns[0]?.trim();
          if (!name) continue;

          let channel_link = columns[1]?.trim() || "";
          const clientName = columns[2]?.trim() || "";
          const platformCsv = columns[3]?.trim() || "";
          
          // Auto-generate Instagram link if platform is Instagram
          if (platformCsv.toLowerCase() === "instagram" && !channel_link) {
            channel_link = `https://www.instagram.com/${name}`;
          }

          // Match client name to client ID
          let client_id = undefined;
          if (clientName) {
            const foundClient = clients.find(c => 
              c.company_name.toLowerCase() === clientName.toLowerCase() || 
              c.contact_person.toLowerCase() === clientName.toLowerCase()
            );
            if (foundClient) {
              client_id = foundClient.id;
            }
          }
          
          if (!editors.some(editor => editor.name.toLowerCase() === name.toLowerCase())) {
            await addEditor({ 
              name, 
              channel_link, 
              client_id,
              total_posts: 0,
              total_views: 0
            });
            addedCount++;
          }
        }
      }
      
      alert(`CSV processing finished! Added ${addedCount} new editor(s).`);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleJsonStatsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      let combinedJsonContent: any[] = [];
      
      for (const file of files) {
        const text = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => resolve(event.target?.result as string);
          reader.onerror = (error) => reject(error);
          reader.readAsText(file);
        });
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          combinedJsonContent = combinedJsonContent.concat(parsed);
        } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          combinedJsonContent.push(parsed);
        }
      }

      if (combinedJsonContent.length === 0) {
        alert("No valid JSON found in the selected files.");
        return;
      }

      const { supabase } = await import('@/lib/supabase');
      
      let updatedViewsCount = 0;
      let newReelsCount = 0;
      let skippedReels = 0;
      const matchedUsernames = new Set<string>();
      const unmatchedUsernames = new Set<string>();

      // Group JSON items by username to process in bulk
      const itemsByUsername = new Map<string, any[]>();
      for (const item of combinedJsonContent) {
        const ownerUsername = item.ownerUsername;
        if (!ownerUsername) continue;
        if (!itemsByUsername.has(ownerUsername)) {
            itemsByUsername.set(ownerUsername, []);
        }
        itemsByUsername.get(ownerUsername)!.push(item);
      }

      for (const [ownerUsername, items] of Array.from(itemsByUsername.entries())) {
        const editor = editors.find((e: any) => {
          const eName = e.name.toLowerCase().trim();
          const uName = String(ownerUsername).toLowerCase().trim();
          let eLink = (e.channel_link || '').toLowerCase().trim();
          
          let extractedUsername = '';
          if (eLink.includes('instagram.com/')) {
             const parts = eLink.split('instagram.com/');
             if (parts.length > 1) {
               extractedUsername = parts[1].split('?')[0].split('/')[0];
             }
          }
          
          return eName === uName || 
                 eName.replace(/\s+/g, '_') === uName || 
                 eName.replace(/\s+/g, '') === uName || 
                 extractedUsername === uName || 
                 eLink.endsWith(`/${uName}`) || 
                 eLink.endsWith(`/${uName}/`);
        });

        if (editor) {
          matchedUsernames.add(ownerUsername);
          
          // Fetch all existing reels for this editor in ONE go
          const { data: existingReels } = await supabase
              .from('reels')
              .select('id, url, views')
              .eq('editor_id', editor.id);

          const existingReelsMap = new Map<string, any>();
          if (existingReels) {
              for (const r of existingReels) {
                  existingReelsMap.set(r.url, r);
              }
          }

          const currentBatchProcessedIds = new Set<string>();
          const urlsToInsert = new Set<string>();
          const newReelsToInsert = [];
          const updates = [];

          for (const item of items) {
            const reelUrl = item.url;
            if (!reelUrl) continue;

            const reelId = item.id || item.shortCode || reelUrl;
            
            if (currentBatchProcessedIds.has(reelId)) {
              skippedReels++;
              continue; 
            }
            currentBatchProcessedIds.add(reelId);
            
            const parsedViews = parseInt(item.videoPlayCount || item.viewCount || item.views || item.playCount || 0, 10);
            const views = isNaN(parsedViews) ? 0 : parsedViews;
            const title = item.caption || item.title || '';
            const playUrl = item.videoUrl || item.displayUrl || '';

            const existingReel = existingReelsMap.get(reelUrl);
            if (existingReel) {
                if (views > existingReel.views) {
                    updates.push(
                        supabase.from('reels').update({ views }).eq('id', existingReel.id).then(({ error }) => {
                            if (error) console.error('Update error:', error);
                            return { error };
                        })
                    );
                    updatedViewsCount++;
                }
            } else {
                if (!urlsToInsert.has(reelUrl)) {
                    urlsToInsert.add(reelUrl);
                    newReelsToInsert.push({
                        editor_id: editor.id,
                        url: reelUrl,
                        title: title,
                        views: views,
                        play_url: playUrl
                    });
                } else {
                    skippedReels++;
                }
            }
          }

          // Run updates in chunks of 50 to avoid connection limits
          for (let i = 0; i < updates.length; i += 50) {
              const results = await Promise.all(updates.slice(i, i + 50));
              for (const res of results) {
                  if (res && res.error) throw new Error(`Update failed: ${res.error.message}`);
              }
          }

          // Bulk insert new reels in chunks of 1000
          if (newReelsToInsert.length > 0) {
              const chunkSize = 1000;
              for (let i = 0; i < newReelsToInsert.length; i += chunkSize) {
                  const chunk = newReelsToInsert.slice(i, i + chunkSize);
                  const { error } = await supabase.from('reels').insert(chunk);
                  if (error) {
                      throw new Error(`Insert failed: ${error.message}`);
                  }
                  newReelsCount += chunk.length;
              }
          }
        } else {
          unmatchedUsernames.add(ownerUsername);
        }
      }

      for (const editor of editors) {
        const { data: allReels } = await supabase
            .from('reels')
            .select('views')
            .eq('editor_id', editor.id);
            
        if (allReels) {
            const totalViews = allReels.reduce((sum, reel) => sum + (reel.views || 0), 0);
            const totalPosts = allReels.length;

            await updateEditor(editor.id, { total_views: totalViews, total_posts: totalPosts });
        }
      }

      let alertMsg = `Success! Added ${newReelsCount} new reels and updated views for ${updatedViewsCount} existing reels.`;
      if (skippedReels > 0) alertMsg += `\n(Skipped ${skippedReels} reels that were already processed)`;
      if (matchedUsernames.size > 0) alertMsg += `\nMatched Editors: ${Array.from(matchedUsernames).join(', ')}`;
      if (unmatchedUsernames.size > 0) alertMsg += `\n\nCould not find editors for: ${Array.from(unmatchedUsernames).join(', ')}`;
      alert(alertMsg);

    } catch (err: any) {
      console.error("Failed to parse JSON:", err);
      alert(`Error: ${err.message || 'Database Error'}`);
    }
    e.target.value = '';
  };

  const handleGlobalScrape = async () => {
    setIsScraping(true);
    try {
      const res = await fetch('/api/scrape-reels', { method: 'GET' });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        await fetchInitialData();
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to trigger scrape.');
    } finally {
      setIsScraping(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEditor || !editingEditor.name) return;

    await updateEditor(editingEditor.id, {
      name: editingEditor.name,
      position: editingEditor.position,
      channel_link: editingEditor.channel_link,
      phone_number: editingEditor.phone_number,
      client_id: editingEditor.client_id,
      total_views: editingEditor.total_views,
      total_posts: editingEditor.total_posts,
    });
    setEditingEditor(null);
  };

  const filteredEditors = editors.filter(editor => {
    const matchesSearch = editor.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (editor.channel_link && editor.channel_link.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesClient = clientFilter === "all" || editor.client_id === clientFilter;
    return matchesSearch && matchesClient;
  });

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Team Editors</h2>
          <p className="text-zinc-500 mt-1">Manage your editing team and track their performance.</p>
        </div>
        {currentUser.role === "owner" && (
          <div className="flex items-center gap-3">
            <button 
              onClick={async () => {
                const targetName = clientFilter === "all" ? "all editors" : clients.find(c => c.id === clientFilter)?.company_name + " editors";
                if (window.confirm(`Are you sure you want to reset all views and reels to 0 for ${targetName}? This cannot be undone.`)) {
                  await resetEditorStats(clientFilter === "all" ? undefined : clientFilter);
                  alert(`Stats have been reset to 0 for ${targetName}.`);
                }
              }}
              className="flex items-center px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg font-medium transition cursor-pointer border border-red-200"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset {clientFilter === "all" ? "All " : ""}Stats
            </button>
            <button 
              onClick={handleGlobalScrape}
              disabled={isScraping}
              className="flex items-center px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition cursor-pointer border border-purple-200 disabled:opacity-50"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              {isScraping ? "Scraping..." : "Check View & Post"}
            </button>
            <label className="flex items-center px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-medium transition cursor-pointer border border-emerald-200">
              <TrendingUp className="h-4 w-4 mr-2" />
              Update Stats (JSON)
              <input type="file" multiple accept=".json" onChange={handleJsonStatsUpload} className="hidden" />
            </label>
            <label className="flex items-center px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-lg font-medium transition cursor-pointer">
              <Upload className="h-4 w-4 mr-2" />
              Upload CSV
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Editor
            </button>
          </div>
        )}
      </div>

      {isAdding && currentUser.role === "owner" && (
        <form onSubmit={handleAdd} className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Platform</label>
            <select 
              value={platform}
              onChange={(e) => {
                const newPlatform = e.target.value;
                setPlatform(newPlatform);
                if (newPlatform === "Instagram") {
                  setNewEditor({ ...newEditor, channel_link: `https://www.instagram.com/${newEditor.name}` });
                } else {
                  setNewEditor({ ...newEditor, channel_link: "" });
                }
              }}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
            >
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Name / Username</label>
            <input 
              value={newEditor.name}
              onChange={(e) => {
                const newName = e.target.value;
                if (platform === "Instagram") {
                  setNewEditor({ ...newEditor, name: newName, channel_link: `https://www.instagram.com/${newName}` });
                } else {
                  setNewEditor({ ...newEditor, name: newName });
                }
              }}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="e.g. dinesh_trader_fanclub"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Channel Link</label>
            <input 
              value={newEditor.channel_link}
              onChange={(e) => setNewEditor({ ...newEditor, channel_link: e.target.value })}
              className={`w-full border rounded-lg px-4 py-2 text-zinc-900 outline-none ${platform === 'Instagram' ? 'bg-zinc-100 border-zinc-200 text-zinc-500' : 'bg-zinc-50 border-zinc-200 focus:border-blue-500'}`}
              placeholder="e.g. youtube.com/c/..."
              readOnly={platform === "Instagram"}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Phone (Optional)</label>
            <input 
              value={newEditor.phone_number}
              onChange={(e) => setNewEditor({ ...newEditor, phone_number: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
              placeholder="e.g. +1234567890"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-600">Client (Optional)</label>
            <select 
              value={newEditor.client_id}
              onChange={(e) => setNewEditor({ ...newEditor, client_id: e.target.value })}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
            >
              <option value="">Select a client...</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.company_name}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={isAddingLoading} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium h-[42px] disabled:opacity-50">
            {isAddingLoading ? "Saving..." : "Save Editor"}
          </button>
        </form>
      )}

      {/* EDIT MODAL */}
      {editingEditor && currentUser.role === "owner" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/40 backdrop-blur-sm px-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 w-full max-w-lg shadow-2xl relative">
            <button 
              onClick={() => setEditingEditor(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-zinc-900 mb-6">Edit Editor Details</h3>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Name</label>
                  <input 
                    value={editingEditor.name}
                    onChange={(e) => setEditingEditor({ ...editingEditor, name: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Position</label>
                  <input 
                    value={editingEditor.position || ''}
                    onChange={(e) => setEditingEditor({ ...editingEditor, position: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Channel Link</label>
                  <input 
                    value={editingEditor.channel_link || ''}
                    onChange={(e) => setEditingEditor({ ...editingEditor, channel_link: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Total Views</label>
                  <input 
                    type="number"
                    value={editingEditor.total_views || 0}
                    onChange={(e) => setEditingEditor({ ...editingEditor, total_views: parseInt(e.target.value) || 0 })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Total Posts (Reels)</label>
                  <input 
                    type="number"
                    value={editingEditor.total_posts || 0}
                    onChange={(e) => setEditingEditor({ ...editingEditor, total_posts: parseInt(e.target.value) || 0 })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-500">Phone Number</label>
                  <input 
                    value={editingEditor.phone_number || ''}
                    onChange={(e) => setEditingEditor({ ...editingEditor, phone_number: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-xs font-medium text-zinc-500">Client</label>
                  <select 
                    value={editingEditor.client_id || ''}
                    onChange={(e) => setEditingEditor({ ...editingEditor, client_id: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2 text-zinc-900 outline-none focus:border-blue-500"
                  >
                    <option value="">No Client Assigned</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.company_name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition">Save Changes</button>
                <button type="button" onClick={() => setEditingEditor(null)} className="flex-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-medium py-2 rounded-lg transition">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CODE FOR VIEWS MODAL */}
      {showCodeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/40 backdrop-blur-sm px-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 w-full max-w-2xl shadow-2xl relative">
            <button 
              onClick={() => {
                setShowCodeModal(false);
                setCodeCopied(false);
              }}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-zinc-900 mb-6">Code For Views</h3>
            
            <div className="relative bg-zinc-950 rounded-xl p-4 overflow-hidden">
              <button 
                onClick={() => {
                  const usernames = filteredEditors.map(e => e.channel_link).filter(Boolean);
                  const codeString = JSON.stringify({
                    includeDownloadedVideo: false,
                    includeSharesCount: false,
                    includeTranscript: false,
                    resultsLimit: 100000000,
                    skipPinnedPosts: false,
                    skipTrialReels: false,
                    username: usernames
                  }, null, 2);
                  navigator.clipboard.writeText(codeString);
                  setCodeCopied(true);
                  setTimeout(() => setCodeCopied(false), 2000);
                }}
                className="absolute top-3 right-3 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition flex items-center gap-2 text-xs font-medium"
              >
                {codeCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {codeCopied ? "Copied!" : "Copy Code"}
              </button>
              <pre className="text-sm text-zinc-300 font-mono overflow-auto max-h-[60vh] pt-8">
                {JSON.stringify({
                  includeDownloadedVideo: false,
                  includeSharesCount: false,
                  includeTranscript: false,
                  resultsLimit: 100000000,
                  skipPinnedPosts: false,
                  skipTrialReels: false,
                  username: filteredEditors.map(e => e.channel_link).filter(Boolean)
                }, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 mb-6 mt-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search editors by name or channel link..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-xl outline-none focus:border-blue-500 text-zinc-900 shadow-sm"
          />
        </div>
        <select 
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="px-4 py-2 bg-white border border-zinc-200 rounded-xl outline-none focus:border-blue-500 text-zinc-900 shadow-sm sm:w-64"
        >
          <option value="all">All Clients</option>
          {clients.map(c => (
            <option key={c.id} value={c.id}>{c.company_name}</option>
          ))}
        </select>
        {clientFilter !== "all" && (
          <button 
            onClick={() => setShowCodeModal(true)}
            className="flex items-center justify-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-medium transition shadow-sm"
          >
            <Code className="w-5 h-5 mr-2" />
            Code For Views
          </button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredEditors.map((editor) => {
          const totalViews = Number(editor.total_views) || 0;
          const totalPosts = Number(editor.total_posts) || 0;
          
          const formatNumber = (num: number) => {
            if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
            if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
            return num.toString();
          };

          return (
          <div key={editor.id} className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm hover:border-zinc-300 transition group relative">
            {currentUser.role === "owner" && (
              <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition z-10">
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingEditor(editor); }}
                  className="p-1.5 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); deleteEditor(editor.id); }}
                  className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition"
                >
                  <Trash className="w-4 h-4" />
                </button>
              </div>
            )}
            <Link href={`/editors/${editor.id}`} className="block">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
                    <UserCircle className="h-6 w-6 text-zinc-400" />
                  </div>
                  <div>
                    <h3 className="text-zinc-900 font-medium group-hover:text-blue-600 transition">{editor.name}</h3>
                    {editor.channel_link ? (
                      <span 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.open(editor.channel_link?.startsWith('http') ? editor.channel_link : `https://${editor.channel_link}`, '_blank');
                        }}
                        className="text-xs text-blue-600 hover:underline cursor-pointer"
                      >
                        {editor.position || editor.channel_link}
                      </span>
                    ) : (
                      <p className="text-xs text-blue-600">{editor.position || 'Editor'}</p>
                    )}
                    {editor.client_id && (
                      <p className="text-xs text-zinc-500 mt-1">
                        Client: {clients.find(c => c.id === editor.client_id)?.company_name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 group-hover:border-zinc-300 transition">
                  <div className="flex items-center text-zinc-500 text-xs mb-1">
                    <Video className="w-3 h-3 mr-1" /> Posts
                  </div>
                  <div className="text-xl font-semibold text-zinc-900">{formatNumber(totalPosts)}</div>
                </div>
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 group-hover:border-zinc-300 transition">
                  <div className="flex items-center text-zinc-500 text-xs mb-1">
                    <TrendingUp className="w-3 h-3 mr-1" /> Total Views
                  </div>
                  <div className="text-xl font-semibold text-zinc-900">{formatNumber(totalViews)}</div>
                </div>
              </div>
            </Link>
          </div>
        )})}
        {filteredEditors.length === 0 && !isAdding && (
          <div className="col-span-full p-12 text-center text-zinc-500 border border-dashed border-zinc-200 rounded-2xl">
            No editors found matching your filters. Add one or change your filters to get started.
          </div>
        )}
      </div>
    </div>
  );
}
