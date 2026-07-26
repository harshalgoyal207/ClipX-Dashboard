import { create } from "zustand";
import { supabase } from "./supabase";
import { persist } from "zustand/middleware";

export type Status = "Draft" | "Uploaded" | "Published" | "Rejected";
export type UserRole = "owner" | "editor" | "client" | "guest";

export interface CurrentUser {
  id: string;
  role: UserRole;
  name: string;
}

export interface TopReel {
  id: string;
  title: string;
  url: string;
  platform: string;
  views: number;
  likes: number;
  comments: number;
  created_at: string;
}

// Reels have been removed in favor of total stats on the editor model

export interface Editor {
  id: string;
  name: string;
  position?: string;
  portfolio?: string;
  phone_number?: string;
  client_id?: string;
  channel_link?: string;
  last_video_count?: number;
  total_posts?: number;
  total_views?: number;
}

export interface Client {
  id: string;
  company_name: string;
  contact_person: string;
  username?: string;
  password?: string;
}

interface StoreState {
  currentUser: CurrentUser;
  editors: Editor[];
  clients: Client[];
  topReels: TopReel[];
  authAlert: string | null;
  isMobileMenuOpen: boolean;
  
  setAuthAlert: (msg: string | null) => void;
  setMobileMenuOpen: (open: boolean) => void;
  login: (user: CurrentUser) => void;
  logout: () => void;
  fetchInitialData: () => Promise<void>;
  
  addEditor: (editor: Omit<Editor, "id">) => Promise<void>;
  updateEditor: (id: string, editor: Partial<Editor>) => Promise<void>;
  deleteEditor: (id: string) => Promise<void>;
  
  addClient: (client: Omit<Client, "id">) => Promise<void>;
  updateClient: (id: string, client: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;

  addTopReel: (reel: Omit<TopReel, "id" | "created_at">) => Promise<void>;
  deleteTopReel: (id: string) => Promise<void>;
  
  resetDatabase: () => Promise<void>;
  resetEditorStats: (clientId?: string) => Promise<void>;
  
  processedReelIds: Record<string, boolean>;
  addProcessedReelIds: (ids: string[]) => void;
  clearProcessedReelIds: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      currentUser: { id: "guest", role: "guest", name: "Guest" },
      editors: [],
      clients: [],
      topReels: [],
      authAlert: null,
      isMobileMenuOpen: false,

      setAuthAlert: (msg) => set({ authAlert: msg }),
      setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
      login: (user) => set({ currentUser: user }),
      logout: () => set({ currentUser: { id: "guest", role: "guest", name: "Guest" } }),

      fetchInitialData: async () => {
        const [editorsRes, clientsRes, topReelsRes] = await Promise.all([
          supabase.from("editors").select("*"),
          supabase.from("clients").select("*"),
          supabase.from("top_reels").select("*").order("created_at", { ascending: false }),
        ]);

        set({
          editors: editorsRes.data || [],
          clients: clientsRes.data || [],
          topReels: topReelsRes.data || [],
        });
      },



      addEditor: async (editorData) => {
        const { data, error } = await supabase.from("editors").insert([editorData]).select().single();
        if (error) {
          console.error("Error adding editor:", error);
          alert(`Failed to add editor: ${error.message || JSON.stringify(error)}`);
        }
        if (data && !error) set((state) => ({ editors: [...state.editors, data] }));
      },
      updateEditor: async (id, editorData) => {
        const { data, error } = await supabase.from("editors").update(editorData).eq("id", id).select().single();
        if (data && !error) {
          set((state) => ({ editors: state.editors.map((e) => (e.id === id ? data : e)) }));
        } else if (error) {
          console.error("updateEditor error:", error);
          alert(`Database Error updating editor: ${error.message}`);
        }
      },
      deleteEditor: async (id) => {
        await supabase.from("editors").delete().eq("id", id);
        set((state) => ({ editors: state.editors.filter((e) => e.id !== id) }));
      },

      addClient: async (clientData) => {
        const { data, error } = await supabase.from("clients").insert([clientData]).select().single();
        if (error) {
          console.error("Error adding client:", error);
          alert(`Failed to add client: ${error.message || JSON.stringify(error)}`);
        }
        if (data && !error) set((state) => ({ clients: [...state.clients, data] }));
      },
      updateClient: async (id, clientData) => {
        const { data, error } = await supabase.from("clients").update(clientData).eq("id", id).select().single();
        if (data && !error) {
          set((state) => ({ clients: state.clients.map((c) => (c.id === id ? data : c)) }));
        } else if (error) console.error("updateClient error:", error);
      },
      deleteClient: async (id) => {
        await supabase.from("clients").delete().eq("id", id);
        set((state) => ({ clients: state.clients.filter((c) => c.id !== id) }));
      },

      addTopReel: async (reelData) => {
        const { data, error } = await supabase.from("top_reels").insert([reelData]).select().single();
        if (data && !error) set((state) => ({ topReels: [data, ...state.topReels] }));
      },
      deleteTopReel: async (id) => {
        await supabase.from("top_reels").delete().eq("id", id);
        set((state) => ({ topReels: state.topReels.filter((r) => r.id !== id) }));
      },

      resetDatabase: async () => {
        // Supabase requires a filter for deletes. This deletes all rows.
        await supabase.from("editors").delete().neq("id", "00000000-0000-0000-0000-000000000000");
        set({ editors: [] });
      },

      resetEditorStats: async (clientId?: string) => {
        let query = supabase.from("editors").update({ total_posts: 0, total_views: 0 }).neq("id", "00000000-0000-0000-0000-000000000000");
        if (clientId) {
          query = query.eq("client_id", clientId);
        }
        const { data, error } = await query.select();
        
        if (error) {
          console.error("resetEditorStats error:", error);
          alert(`Failed to reset stats: ${error.message}`);
        } else {
          set((state) => ({
            processedReelIds: !clientId ? {} : state.processedReelIds,
            editors: state.editors.map((e) => {
              if (!clientId || e.client_id === clientId) {
                return { ...e, total_posts: 0, total_views: 0 };
              }
              return e;
            })
          }));
        }
      },

      processedReelIds: {},
      
      addProcessedReelIds: (ids: string[]) => {
        set((state) => {
          const newRecord = { ...state.processedReelIds };
          ids.forEach(id => { newRecord[id] = true; });
          return { processedReelIds: newRecord };
        });
      },
      
      clearProcessedReelIds: () => {
        set({ processedReelIds: {} });
      }
    }),
    {
      name: "clipx-auth-storage",
      partialize: (state) => ({ 
        currentUser: state.currentUser,
        processedReelIds: state.processedReelIds 
      }),
    }
  )
);
