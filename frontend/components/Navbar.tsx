"use client";

import { useAuth } from "./AuthProvider";
import { useEffect, useState } from "react";
import { request } from "@/services/api";
import { Bell, User, LogOut, Check } from "lucide-react";

interface NotificationItem {
  id: number;
  message: string;
  read: boolean;
  type: string;
  created_at: string;
}

export default function Navbar({ title }: { title: string }) {
  const { name, role, logout } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await request("/notifications");
      setNotifications(data);
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    try {
      await request("/notifications/read", { method: "POST" });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <nav className="h-16 border-b border-zinc-800 bg-zinc-950 px-6 flex items-center justify-between text-zinc-100 relative z-30">
      <h1 className="text-xl font-semibold tracking-tight text-white">{title}</h1>

      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="p-2 text-zinc-400 hover:text-white rounded-full hover:bg-zinc-900 transition relative"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full text-xs flex items-center justify-center font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl py-2 text-sm z-50">
              <div className="px-4 py-2 border-b border-zinc-800 flex justify-between items-center">
                <span className="font-semibold text-zinc-100">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <Check size={14} /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-60 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-zinc-500 text-center">No notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 border-b border-zinc-800/50 hover:bg-zinc-800/40 transition-colors ${
                        !n.read ? "bg-indigo-950/20" : ""
                      }`}
                    >
                      <div className="font-medium text-xs text-indigo-400 mb-0.5">{n.type}</div>
                      <div className="text-zinc-300 text-xs leading-relaxed">{n.message}</div>
                      <div className="text-[10px] text-zinc-500 mt-1">
                        {new Date(n.created_at).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-zinc-900 transition"
          >
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white uppercase text-sm">
              {name ? name.substring(0, 2) : "US"}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-sm font-semibold text-zinc-200">{name}</div>
              <div className="text-xs text-zinc-400">{role}</div>
            </div>
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl py-1 text-sm z-50">
              <div className="px-4 py-2 border-b border-zinc-800 md:hidden">
                <div className="font-semibold text-zinc-200">{name}</div>
                <div className="text-xs text-zinc-400">{role}</div>
              </div>
              <button
                onClick={logout}
                className="w-full text-left px-4 py-2 hover:bg-zinc-800 text-red-400 hover:text-red-300 flex items-center gap-2"
              >
                <LogOut size={16} /> Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
