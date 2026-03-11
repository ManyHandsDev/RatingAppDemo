"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  Compass,
  Plus,
  Bell,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { useAuthStore } from "@/shared/stores/auth-store";
import { useUiStore } from "@/shared/stores/ui-store";
import { UserAvatar } from "@/shared/components/user-avatar";

interface AppShellProps {
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  isCreate?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Explore", icon: Compass },
  { href: "/review/new", label: "Create", icon: Plus, isCreate: true },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
];

// ─── Mobile Bottom Tab Bar ──────────────────────────

function MobileTabBar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const notificationCount = useUiStore((s) => s.notificationCount);
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);
  const scrollVelocity = useRef(0);

  const handleScroll = useCallback(() => {
    const currentY = window.scrollY;
    const delta = currentY - lastScrollY.current;
    scrollVelocity.current = delta;

    // Hide on fast scroll down (>10px delta), show on scroll up
    if (delta > 10 && currentY > 80) {
      setVisible(false);
    } else if (delta < -5) {
      setVisible(true);
    }

    lastScrollY.current = currentY;
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 backdrop-blur-xl bg-background/60 safe-area-pb"
        >
          <div className="flex items-center justify-around px-2 h-16">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              if (item.isCreate) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-center -mt-4"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg animate-pulse-glow">
                      <Plus className="h-6 w-6" />
                    </div>
                  </Link>
                );
              }

              if (item.label === "Profile") {
                return (
                  <Link
                    key={item.href}
                    href={
                      user ? `/profile/${user.username}` : item.href
                    }
                    className={cn(
                      "flex flex-col items-center gap-0.5 px-3 py-2 transition-all",
                      active
                        ? "text-primary"
                        : "text-muted-foreground"
                    )}
                  >
                    <div
                      className={cn(
                        "transition-transform",
                        active && "scale-110"
                      )}
                    >
                      {user?.avatarUrl ? (
                        <UserAvatar
                          src={user.avatarUrl}
                          fallbackName={user.displayName}
                          size="sm"
                          className={cn(
                            "h-6 w-6",
                            active &&
                              "ring-2 ring-primary ring-offset-1 ring-offset-background"
                          )}
                        />
                      ) : (
                        <User className="h-6 w-6" />
                      )}
                    </div>
                    <span className="text-[10px] font-medium">
                      {item.label}
                    </span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex flex-col items-center gap-0.5 px-3 py-2 transition-all",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "transition-transform",
                      active && "scale-110"
                    )}
                  >
                    <Icon
                      className="h-6 w-6"
                      fill={active ? "currentColor" : "none"}
                    />
                  </div>
                  <span className="text-[10px] font-medium">
                    {item.label}
                  </span>
                  {item.label === "Notifications" && notificationCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-0.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground"
                    >
                      {notificationCount > 99 ? "99+" : notificationCount}
                    </motion.span>
                  )}
                </Link>
              );
            })}
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

// ─── Desktop Sidebar ────────────────────────────────

function DesktopSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const notificationCount = useUiStore((s) => s.notificationCount);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-full flex-col border-r border-border bg-card transition-all duration-200",
        collapsed ? "w-16" : "w-56"
      )}
    >
      {/* Logo area */}
      <div className="flex h-16 items-center px-4 border-b border-border">
        {!collapsed && (
          <span className="font-display text-xl font-bold text-primary">
            vibe
          </span>
        )}
        {collapsed && (
          <span className="font-display text-xl font-bold text-primary mx-auto">
            v
          </span>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-4 space-y-1 px-2">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          const href =
            item.label === "Profile" && user
              ? `/profile/${user.username}`
              : item.href;

          if (item.isCreate) {
            return (
              <Link
                key={item.href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                  "bg-accent text-accent-foreground hover:bg-accent/90",
                  collapsed && "justify-center"
                )}
              >
                <div className="flex h-6 w-6 items-center justify-center">
                  <Plus className="h-5 w-5" />
                </div>
                {!collapsed && (
                  <span className="font-medium text-sm">{item.label}</span>
                )}
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                collapsed && "justify-center"
              )}
            >
              <div className="relative flex h-6 w-6 items-center justify-center">
                {item.label === "Profile" && user?.avatarUrl ? (
                  <UserAvatar
                    src={user.avatarUrl}
                    fallbackName={user.displayName}
                    size="sm"
                    className="h-6 w-6"
                  />
                ) : (
                  <Icon
                    className="h-5 w-5"
                    fill={active ? "currentColor" : "none"}
                  />
                )}
                {item.label === "Notifications" && notificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </div>
              {!collapsed && (
                <span className="font-medium text-sm">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-border p-2">
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-center rounded-lg px-3 py-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>
    </aside>
  );
}

// ─── App Shell ──────────────────────────────────────

export function AppShell({ children }: AppShellProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {isDesktop ? (
        <>
          <DesktopSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((c) => !c)}
          />
          <div
            className={cn(
              "transition-all duration-200",
              sidebarCollapsed ? "ml-16" : "ml-56"
            )}
          >
            <div className="mx-auto flex max-w-[960px] gap-6 px-4 py-6">
              {/* Main content */}
              <main className="w-full max-w-[600px] min-w-0">
                {children}
              </main>
              {/* Right sidebar */}
              <aside className="hidden lg:block w-[280px] shrink-0 sticky top-6 self-start space-y-4">
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold mb-3">Quick Links</h3>
                  <div className="space-y-2">
                    <Link href="/discover" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <Compass className="h-4 w-4" />
                      Discover new items
                    </Link>
                    <Link href="/review/new" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <Plus className="h-4 w-4" />
                      Write a review
                    </Link>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold mb-2">Categories</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {["Music", "Movies", "Restaurants", "Books", "Parks", "Games", "TV Shows", "Podcasts"].map((cat) => (
                      <Link
                        key={cat}
                        href={`/discover?category=${cat.toLowerCase().replace(" ", "-")}`}
                        className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </>
      ) : (
        <>
          <main className="mx-auto max-w-[600px] px-4 pb-20 pt-4">
            {children}
          </main>
          <MobileTabBar />
        </>
      )}
    </div>
  );
}
