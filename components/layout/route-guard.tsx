"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, setAuthAlert } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const role = currentUser.role;

    // Guest rules (Not logged in)
    if (role === "guest") {
      if (pathname !== "/analytics") {
        setAuthAlert("You must be logged in to access that page.");
        router.push("/analytics");
      }
      return;
    }

    // Client rules
    if (role === "client") {
      const expectedPath = `/clients/${currentUser.id}`;
      if (pathname !== expectedPath && !pathname.startsWith("/analytics")) {
        setAuthAlert("You are not authorized to view that page.");
        router.push(expectedPath);
      }
      return;
    }

    // Editor rules
    if (role === "editor") {
      const expectedPath = `/editor`;
      if (pathname !== expectedPath && !pathname.startsWith("/analytics")) {
        setAuthAlert("You are not authorized to view that page.");
        router.push(expectedPath);
      }
      return;
    }

    // Owner rules: Full access, but redirect / to /overview (or / stays /)
    // No restrictions for owner.
  }, [pathname, currentUser, router, mounted]);

  // Don't render until mounted to prevent hydration mismatch with auth state
  if (!mounted) return null;

  return <>{children}</>;
}
