"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { 
  LayoutDashboard, 
  Package, 
  Building2, 
  Share2, 
  CalendarRange, 
  Wrench, 
  ClipboardCheck, 
  BarChart3 
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { role } = useAuth();

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/assets", label: "Asset Directory", icon: Package, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/organization", label: "Organization", icon: Building2, roles: ["Admin", "Asset Manager", "Department Head"] },
    { href: "/allocations", label: "Allocations & Transfers", icon: Share2, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/bookings", label: "Shared Booking", icon: CalendarRange, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/maintenance", label: "Maintenance", icon: Wrench, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/audits", label: "Asset Audits", icon: ClipboardCheck, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
    { href: "/reports", label: "Reports & Analytics", icon: BarChart3, roles: ["Admin", "Asset Manager", "Department Head", "Employee"] },
  ];

  // Filter links by role
  const visibleLinks = links.filter(l => role && l.roles.includes(role));

  return (
    <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col text-zinc-400">
      <div className="h-16 flex items-center px-6 border-b border-zinc-800">
        <span className="text-lg font-bold text-white tracking-wide">AssetFlow ERP</span>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {visibleLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-indigo-600/10 text-indigo-400 border-l-2 border-indigo-500 pl-2.5"
                  : "hover:bg-zinc-900/60 hover:text-zinc-200"
              }`}
            >
              <Icon size={18} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-zinc-800 text-xs text-zinc-600 text-center">
        v1.0.0 &copy; 2026 AssetFlow
      </div>
    </aside>
  );
}
