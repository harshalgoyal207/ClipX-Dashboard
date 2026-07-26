"use client";

import { useState } from "react";
import { Search, UserCircle, LogOut, LayoutDashboard, Menu } from "lucide-react";
import { useStore } from "@/lib/store";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

export function Topbar() {
  const { currentUser, logout, editors, clients, login, setMobileMenuOpen } = useStore();
  const [showLogin, setShowLogin] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (username === "AyushClipXOnTopSUUU" && password === "Ayush31March2002@#SUUU") {
      login({ id: "owner", role: "owner", name: "Ayush (Owner)" });
      setShowLogin(false);
      if (pathname === "/analytics") router.push("/overview");
      return;
    }

    if (username === "EDITOR" && password === "Editor10M") {
      login({ id: "editor_portal", role: "editor", name: "Editor Team" });
      setShowLogin(false);
      router.push("/editor");
      return;
    }

    const client = clients.find((c) => c.username === username && c.password === password);
    if (client) {
      login({ id: client.id, role: "client", name: client.company_name });
      setShowLogin(false);
      router.push(`/clients/${client.id}`);
      return;
    }

    setError("Invalid username or password");
  };

  return (
    <>
      <div className="h-16 border-b border-zinc-200 bg-white/80 backdrop-blur-md flex items-center justify-between px-4 md:px-6 sticky top-0 z-50 gap-4">
        <div className="flex items-center flex-1 gap-4">
          {currentUser.role === "owner" && (
            <button 
              className="md:hidden p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
          {pathname !== "/analytics" && currentUser.role === "owner" ? (
            <div className="hidden sm:flex flex-1 max-w-md items-center bg-zinc-100 rounded-full px-4 py-2 border border-zinc-200">
              <Search className="h-4 w-4 text-zinc-400 mr-2" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent border-none outline-none text-sm text-zinc-900 w-full placeholder-zinc-500"
              />
            </div>
          ) : (
            <div className="flex-1"></div>
          )}
        </div>
        <div className="flex items-center space-x-2 md:space-x-4">
          {currentUser.role !== "guest" ? (
            <div className="flex items-center gap-3">
              {currentUser.role === "client" && pathname === "/analytics" && (
                <Link 
                  href={`/clients/${currentUser.id}`}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg transition mr-2"
                >
                  <UserCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">My Page</span>
                </Link>
              )}
              {pathname !== "/analytics" && currentUser.role === "client" && (
                <Link 
                  href="/analytics"
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg transition mr-2"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Overview</span>
                </Link>
              )}
              <span className="hidden sm:inline text-sm font-medium text-zinc-900">
                {currentUser.name}
              </span>
              <button 
                onClick={() => logout()}
                className="p-2 text-zinc-500 hover:text-red-500 transition rounded-lg hover:bg-zinc-100"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowLogin(true)}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-full text-sm font-medium transition"
            >
              <UserCircle className="h-4 w-4" />
              Login
            </button>
          )}
        </div>
      </div>

      {showLogin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/40 backdrop-blur-sm">
          <div className="bg-white border border-zinc-200 rounded-2xl p-8 w-full max-w-sm shadow-2xl relative">
            <button 
              onClick={() => setShowLogin(false)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900"
            >
              ✕
            </button>
            <h2 className="text-2xl font-bold text-zinc-900 mb-6 text-center">Dashboard Login</h2>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Username</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-zinc-900 outline-none focus:border-blue-500 transition"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-zinc-900 outline-none focus:border-blue-500 transition"
                  required
                />
              </div>
              {error && <p className="text-red-500 text-sm text-center">{error}</p>}
              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition mt-4"
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
