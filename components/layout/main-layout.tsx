"use client";

import { useStore } from "@/lib/store";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { RouteGuard } from "./route-guard";
import { useEffect } from "react";
import { AlertCircle, X } from "lucide-react";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, authAlert, setAuthAlert, isMobileMenuOpen, setMobileMenuOpen } = useStore();
  const showSidebar = currentUser.role === "owner";

  useEffect(() => {
    if (authAlert) {
      const timer = setTimeout(() => {
        setAuthAlert(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [authAlert, setAuthAlert]);

  return (
    <RouteGuard>
      {showSidebar && (
        <>
          {/* Desktop Sidebar */}
          <div className="hidden md:flex h-full w-64 flex-col fixed inset-y-0 z-50">
            <Sidebar />
          </div>

          {/* Mobile Sidebar Overlay */}
          {isMobileMenuOpen && (
            <div className="md:hidden fixed inset-0 z-50 flex">
              <div 
                className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm" 
                onClick={() => setMobileMenuOpen(false)}
              />
              <div className="relative w-64 flex-col bg-white h-full shadow-2xl flex z-50 animate-in slide-in-from-left-full duration-200">
                <button 
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-zinc-900 bg-zinc-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
                <Sidebar />
              </div>
            </div>
          )}
        </>
      )}
      <main className={`flex-1 min-w-0 h-full flex flex-col relative ${showSidebar ? "md:pl-64" : ""}`} id="main-content">
        <Topbar />
        
        {authAlert && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl shadow-2xl backdrop-blur-md p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <p className="text-sm font-medium text-red-500">{authAlert}</p>
              <button 
                onClick={() => setAuthAlert(null)}
                className="ml-4 p-1 rounded-md text-red-500/70 hover:text-red-500 hover:bg-red-500/10 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-zinc-50 p-4 md:p-8 w-full">
          {children}
        </div>
      </main>
    </RouteGuard>
  );
}
