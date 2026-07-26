"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Clapperboard,
  Users,
  Briefcase,
  BarChart3,
  CheckSquare,
  Settings,
} from "lucide-react";

const routes = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    href: "/",
    color: "text-zinc-500",
  },

  {
    label: "Analytics",
    icon: BarChart3,
    href: "/analytics",
    color: "text-zinc-500",
  },
  {
    label: "Editors",
    icon: Users,
    href: "/editors",
    color: "text-zinc-500",
  },
  {
    label: "Clients",
    icon: Briefcase,
    href: "/clients",
    color: "text-zinc-500",
  },

  {
    label: "Settings",
    icon: Settings,
    href: "/settings",
    color: "text-zinc-500",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-white text-zinc-900 border-r border-zinc-200">
      <div className="px-3 py-2 flex-1">
        <Link href="/" className="flex items-center pl-3 mb-14">
          <div className="relative w-8 h-8 mr-4 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-xl text-white">
            C
          </div>
          <h1 className="text-2xl font-bold tracking-tight">CLIPX</h1>
        </Link>
        <div className="space-y-1">
          {routes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className={cn(
                "text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:text-blue-600 hover:bg-blue-50 rounded-lg transition",
                pathname === route.href
                  ? "text-blue-600 bg-blue-50"
                  : "text-zinc-500"
              )}
            >
              <div className="flex items-center flex-1">
                <route.icon className={cn("h-5 w-5 mr-3", route.color === "text-zinc-500" ? "text-inherit group-hover:text-blue-600 transition" : route.color)} />
                {route.label}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
