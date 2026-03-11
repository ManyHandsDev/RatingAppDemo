"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Heart, MessageCircle, UserPlus, Check } from "lucide-react";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Button } from "@/shared/ui/button";
import { cn, formatDate } from "@/shared/lib/utils";
import {
  getNotifications,
  markNotificationsRead,
  getUnreadNotificationCount,
} from "@/features/review/actions/social-actions";
import { useUiStore } from "@/shared/stores/ui-store";

interface Notification {
  id: number;
  type: string;
  reviewId: number | null;
  read: boolean;
  createdAt: string;
  actor: { id: string; username: string; displayName: string; avatarUrl: string | null };
  reviewTitle?: string;
}

const TYPE_CONFIG: Record<string, { icon: typeof Heart; label: string; color: string }> = {
  like: { icon: Heart, label: "liked your review", color: "text-accent" },
  comment: { icon: MessageCircle, label: "commented on your review", color: "text-primary" },
  follow: { icon: UserPlus, label: "started following you", color: "text-green-500" },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const setNotificationCount = useUiStore((s) => s.setNotificationCount);

  useEffect(() => {
    getNotifications().then((data) => {
      setNotifications(data);
      setLoading(false);
    });
    // Mark all as read after a short delay
    const timer = setTimeout(() => {
      startTransition(async () => {
        await markNotificationsRead();
        setNotificationCount(0);
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [setNotificationCount]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-display text-2xl font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-muted-foreground">
                {unreadCount} new
              </p>
            )}
          </div>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              startTransition(async () => {
                await markNotificationsRead();
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                setNotificationCount(0);
              });
            }}
            disabled={isPending}
          >
            <Check className="h-4 w-4 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-secondary/50 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Bell className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-muted-foreground text-sm">No notifications yet</p>
          <p className="text-muted-foreground/60 text-xs mt-1">
            When someone interacts with your content, you&apos;ll see it here.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <AnimatePresence>
            {notifications.map((notification, i) => {
              const config = TYPE_CONFIG[notification.type] ?? TYPE_CONFIG.like;
              const Icon = config.icon;
              const href = notification.type === "follow"
                ? `/profile/${notification.actor.username}`
                : notification.reviewId
                  ? `/item/${notification.reviewId}`
                  : "#";

              return (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link href={href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-secondary/50",
                        !notification.read && "bg-primary/5 border-l-2 border-primary"
                      )}
                    >
                      <div className="relative shrink-0">
                        <UserAvatar
                          src={notification.actor.avatarUrl}
                          fallbackName={notification.actor.displayName}
                          size="md"
                        />
                        <div className={cn(
                          "absolute -bottom-0.5 -right-0.5 rounded-full p-0.5 bg-card",
                          config.color
                        )}>
                          <Icon size={12} className="fill-current" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-semibold">{notification.actor.displayName}</span>
                          {" "}{config.label}
                          {notification.reviewTitle && (
                            <span className="text-muted-foreground"> &quot;{notification.reviewTitle}&quot;</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(new Date(notification.createdAt))}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
