"use client";
import React from "react";

/**
 * AssetFlowDashboard
 * -------------------
 * A React port of the AssetFlow enterprise asset management dashboard.
 * All styling is done via inline `style` objects (no Tailwind / external CSS
 * classes), so this component is fully self-contained.
 *
 * Two things you still need to add to your app manually (inline <style> tags
 * can't load @font-face / external stylesheets reliably across all setups):
 *   1. Inter font:            https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap
 *   2. Material Symbols font: https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap
 * Add both as <link> tags in your public/index.html <head>, or use the
 * <FontLinks /> helper exported below inside a <Helmet> / document head.
 */

// ---------------------------------------------------------------------------
// Design tokens (converted from the original tailwind.config color palette)
// ---------------------------------------------------------------------------
const colors = {
  surfaceContainerLow: "#1b1b1f",
  onTertiaryFixedVariant: "#6c391f",
  onTertiaryContainer: "#b87758",
  onTertiary: "#51230b",
  errorContainer: "#93000a",
  tertiaryFixed: "#ffdbcc",
  surface: "#131317",
  surfaceContainerLowest: "#0d0e11",
  outlineVariant: "#45464f",
  surfaceContainer: "#1f1f23",
  surfaceBright: "#39393d",
  primaryFixedDim: "#b6c4fd",
  onPrimaryContainer: "#7785ba",
  onError: "#690005",
  onPrimary: "#1f2e5d",
  secondaryFixedDim: "#c1c5de",
  onTertiaryFixed: "#351000",
  background: "#131317",
  onBackground: "#e4e2e6",
  onSecondaryFixedVariant: "#41465a",
  surfaceContainerHighest: "#343438",
  surfaceTint: "#b6c4fd",
  inversePrimary: "#4e5c8e",
  error: "#ffb4ab",
  primaryFixed: "#dce1ff",
  onSecondary: "#2b3043",
  primary: "#b6c4fd",
  onSurface: "#e4e2e6",
  tertiaryContainer: "#3b1300",
  surfaceVariant: "#343438",
  secondary: "#c1c5de",
  tertiaryFixedDim: "#ffb693",
  onSecondaryFixed: "#161b2d",
  onSecondaryContainer: "#b3b7d0",
  outline: "#8f909a",
  primaryContainer: "#0b1c4b",
  tertiary: "#ffb693",
  onPrimaryFixed: "#061847",
  onPrimaryFixedVariant: "#364475",
  secondaryFixed: "#dde1fb",
  onErrorContainer: "#ffdad6",
  inverseOnSurface: "#303034",
  inverseSurface: "#e4e2e6",
  surfaceContainerHigh: "#292a2d",
  secondaryContainer: "#43485d",
  onSurfaceVariant: "#c6c6d0",
  // a few utility colors used directly in the markup (status dots / icon chips)
  emerald500: "#10b981",
  emerald600: "#059669",
  emerald50: "#ecfdf5",
  blue500: "#3b82f6",
  blue600: "#2563eb",
  blue50: "#eff6ff",
  amber500: "#f59e0b",
  amber600: "#d97706",
  amber50: "#fffbeb",
  purple600: "#9333ea",
  purple50: "#faf5ff",
  slate300: "#cbd5e1",
  slate400: "#94a3b8",
  slate500: "#64748b",
  white: "#ffffff",
};

const spacing = {
  xs: "4px",
  sm: "8px",
  md: "16px",
  lg: "24px",
  xl: "32px",
  gutter: "16px",
  sidebarWidth: "260px",
  maxContainer: "1440px",
};

const radius = {
  DEFAULT: "0.125rem",
  lg: "0.25rem",
  xl: "0.5rem",
  full: "0.75rem",
};

const fontFamily = "'Inter', sans-serif";
const iconFontFamily = "'Material Symbols Outlined'";

// ---------------------------------------------------------------------------
// Small reusable style helpers
// ---------------------------------------------------------------------------
const icon = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: iconFontFamily,
  fontWeight: "normal",
  fontStyle: "normal",
  fontSize: "24px",
  lineHeight: 1,
  letterSpacing: "normal",
  textTransform: "none",
  display: "inline-block",
  whiteSpace: "nowrap",
  wordWrap: "normal",
  direction: "ltr",
  ...extra,
});

const navLinkBase = {
  display: "flex",
  alignItems: "center",
  gap: spacing.md,
  padding: `${spacing.sm} ${spacing.md}`,
  borderRadius: radius.lg,
  textDecoration: "none",
  transition: "background-color 100ms, color 100ms",
};

// ---------------------------------------------------------------------------
// Optional helper for injecting the two required font <link> tags.
// Use this inside your <head> (e.g. via react-helmet) if you don't want to
// edit index.html directly.
// ---------------------------------------------------------------------------
export function FontLinks() {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Sidebar() {
  const navItems = [
    { icon: "dashboard", label: "Dashboard", active: true },
    { icon: "settings", label: "Org Setup" },
    { icon: "inventory_2", label: "Asset Directory" },
    { icon: "handshake", label: "Allocation" },
    { icon: "calendar_month", label: "Bookings" },
    { icon: "build", label: "Maintenance" },
    { icon: "fact_check", label: "Audits" },
    { icon: "analytics", label: "Reports" },
    { icon: "history", label: "Activity" },
  ];

  return (
    <aside
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        height: "100vh",
        width: spacing.sidebarWidth,
        display: "flex",
        flexDirection: "column",
        borderRight: `1px solid ${colors.outlineVariant}`,
        backgroundColor: colors.primaryContainer,
        zIndex: 50,
      }}
    >
      <div style={{ padding: `${spacing.xl} ${spacing.lg}` }}>
        <h1
          style={{
            fontSize: "24px",
            lineHeight: "32px",
            letterSpacing: "-0.01em",
            fontWeight: 800,
            color: colors.onPrimaryFixed,
            margin: 0,
            fontFamily,
          }}
        >
          AssetFlow
        </h1>
        <p
          style={{
            fontSize: "11px",
            lineHeight: "14px",
            letterSpacing: "0.05em",
            fontWeight: 700,
            color: colors.onPrimaryContainer,
            opacity: 0.7,
            margin: `${spacing.xs} 0 0`,
            fontFamily,
          }}
        >
          Enterprise Asset Management
        </p>
      </div>

      <nav
        style={{
          flex: 1,
          padding: `0 ${spacing.md}`,
          display: "flex",
          flexDirection: "column",
          gap: spacing.xs,
          overflowY: "auto",
        }}
      >
        {navItems.map((item) => (
          <a
            key={item.label}
            href="#"
            style={{
              ...navLinkBase,
              backgroundColor: item.active ? colors.secondary : "transparent",
              color: item.active ? colors.onSecondary : colors.onSurfaceVariant,
              fontWeight: item.active ? 700 : 400,
            }}
            onMouseEnter={(e) => {
              if (!item.active) {
                e.currentTarget.style.backgroundColor = colors.onPrimaryFixedVariant;
              }
            }}
            onMouseLeave={(e) => {
              if (!item.active) {
                e.currentTarget.style.backgroundColor = "transparent";
              }
            }}
          >
            <span
              style={icon({
                color: item.active ? colors.onSecondary : colors.onPrimaryContainer,
                fontVariationSettings: item.active ? "'FILL' 1" : undefined,
              })}
            >
              {item.icon}
            </span>
            <span
              style={{
                fontSize: "12px",
                lineHeight: "16px",
                letterSpacing: "0.02em",
                fontWeight: 600,
                color: item.active ? colors.onSecondary : colors.onPrimaryContainer,
                fontFamily,
              }}
            >
              {item.label}
            </span>
          </a>
        ))}
      </nav>

      <div
        style={{
          padding: spacing.md,
          marginTop: "auto",
          borderTop: `1px solid rgba(255,255,255,0.06)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: spacing.md, padding: spacing.xs }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: radius.DEFAULT,
              backgroundColor: colors.secondaryContainer,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: colors.secondary,
              fontWeight: 700,
              fontFamily,
            }}
          >
            JD
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: colors.onPrimaryFixed, fontFamily }}>
              John Doe
            </span>
            <span
              style={{
                fontSize: "10px",
                color: colors.onPrimaryContainer,
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                fontFamily,
              }}
            >
              Asset Admin
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

function TopNav() {
  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        height: "64px",
        width: "100%",
        padding: `0 ${spacing.lg}`,
        position: "sticky",
        top: 0,
        zIndex: 40,
        backgroundColor: colors.surface,
        borderBottom: `1px solid ${colors.outlineVariant}`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          backgroundColor: colors.surfaceContainerLow,
          border: `1px solid ${colors.outlineVariant}`,
          borderRadius: radius.lg,
          padding: `4px ${spacing.md}`,
          width: "384px",
        }}
      >
        <span style={icon({ color: colors.onSurfaceVariant, marginRight: "8px", fontSize: "20px" })}>
          search
        </span>
        <input
          type="text"
          placeholder="Search assets, IDs, or users..."
          style={{
            backgroundColor: "transparent",
            border: "none",
            outline: "none",
            fontSize: "13px",
            lineHeight: "18px",
            width: "100%",
            color: colors.onBackground,
            fontFamily,
          }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: spacing.md }}>
        <button
          style={{
            padding: "8px",
            border: "none",
            background: "transparent",
            borderRadius: radius.full,
            position: "relative",
            cursor: "pointer",
          }}
        >
          <span style={icon({ color: colors.onBackground })}>notifications</span>
          <span
            style={{
              position: "absolute",
              top: "4px",
              right: "4px",
              width: "8px",
              height: "8px",
              backgroundColor: colors.error,
              borderRadius: "50%",
            }}
          />
        </button>
        <button
          style={{
            padding: "8px",
            border: "none",
            background: "transparent",
            borderRadius: radius.full,
            cursor: "pointer",
          }}
        >
          <span style={icon({ color: colors.onBackground })}>settings</span>
        </button>
        <div style={{ height: "24px", width: "1px", backgroundColor: colors.outlineVariant }} />
        <button
          style={{
            display: "flex",
            alignItems: "center",
            gap: spacing.sm,
            backgroundColor: colors.primary,
            color: colors.onPrimary,
            padding: `8px ${spacing.md}`,
            borderRadius: radius.lg,
            border: "none",
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "0.02em",
            cursor: "pointer",
            fontFamily,
          }}
        >
          <span style={icon({ fontSize: "18px" })}>add_circle</span>
          Quick Action
        </button>
      </div>
    </header>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  iconName: string;
  iconColor: string;
  iconBg: string;
  sub: string;
  subColor?: string;
}

function KpiCard({ label, value, iconName, iconColor, iconBg, sub, subColor }: KpiCardProps) {
  return (
    <div
      style={{
        backgroundColor: colors.surfaceContainerLowest,
        border: `1px solid ${colors.outlineVariant}`,
        padding: spacing.md,
        borderRadius: radius.xl,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span
          style={{
            fontSize: "11px",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: colors.onSurfaceVariant,
            fontFamily,
          }}
        >
          {label}
        </span>
        <span style={icon({ color: iconColor, backgroundColor: iconBg, padding: "4px", borderRadius: radius.DEFAULT, fontSize: "20px" })}>
          {iconName}
        </span>
      </div>
      <div style={{ marginTop: "16px" }}>
        <p style={{ fontSize: "24px", lineHeight: "32px", fontWeight: 600, margin: 0, color: colors.onBackground, fontFamily }}>
          {value}
        </p>
        <p style={{ fontSize: "10px", margin: 0, color: subColor || colors.onSurfaceVariant, fontWeight: subColor ? 700 : 400, fontFamily }}>
          {sub}
        </p>
      </div>
    </div>
  );
}

function KpiGrid() {
  const kpis = [
    {
      label: "Assets Available",
      value: "1,248",
      iconName: "check_circle",
      iconColor: colors.emerald600,
      iconBg: colors.emerald50,
      sub: "+2.4% vs last mo",
      subColor: colors.emerald600,
    },
    {
      label: "Assets Allocated",
      value: "842",
      iconName: "person",
      iconColor: colors.blue600,
      iconBg: colors.blue50,
      sub: "67% utilization rate",
    },
    {
      label: "Maintenance Today",
      value: "12",
      iconName: "build",
      iconColor: colors.amber600,
      iconBg: colors.amber50,
      sub: "4 high priority",
      subColor: colors.amber600,
    },
    {
      label: "Active Bookings",
      value: "156",
      iconName: "event_available",
      iconColor: colors.purple600,
      iconBg: colors.purple50,
      sub: "32 ending today",
    },
    {
      label: "Pending Transfers",
      value: "28",
      iconName: "move_up",
      iconColor: colors.secondary,
      iconBg: colors.secondaryContainer,
      sub: "Awaiting approval",
    },
    {
      label: "Upcoming Returns",
      value: "45",
      iconName: "keyboard_return",
      iconColor: colors.onPrimaryContainer,
      iconBg: colors.surfaceContainerHigh,
      sub: "Next 24 hours",
    },
  ];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(6, 1fr)",
        gap: spacing.md,
        marginBottom: spacing.xl,
      }}
    >
      {kpis.map((k) => (
        <KpiCard key={k.label} {...k} />
      ))}
    </div>
  );
}

function OverdueReturnsTable() {
  const rows = [
    {
      tag: "MAC-LPT-0082",
      desc: 'MacBook Pro 16" (M2)',
      holder: "Alex Stevens",
      initials: "AS",
      avatarBg: colors.primaryFixed,
      avatarColor: colors.primary,
      days: "5 Days",
    },
    {
      tag: "CAM-EOS-R5-12",
      desc: "Canon EOS R5 Mirrorless",
      holder: "Maria Kolis",
      initials: "MK",
      avatarBg: colors.secondaryFixed,
      avatarColor: colors.secondary,
      days: "3 Days",
    },
    {
      tag: "TAB-GLX-04",
      desc: "Samsung Galaxy Tab S8",
      holder: "James Dean",
      initials: "JD",
      avatarBg: colors.primaryFixed,
      avatarColor: colors.primary,
      days: "2 Days",
    },
    {
      tag: "PRO-DCP-552",
      desc: "Epson High-Def Projector",
      holder: "Robert Hill",
      initials: "RH",
      avatarBg: colors.tertiaryFixed,
      avatarColor: colors.onTertiaryFixedVariant,
      days: "1 Day",
    },
  ];

  const th: React.CSSProperties = {
    padding: `${spacing.sm} ${spacing.lg}`,
    fontSize: "12px",
    letterSpacing: "0.02em",
    fontWeight: 600,
    color: colors.onSurfaceVariant,
    borderBottom: `1px solid ${colors.outlineVariant}`,
    textAlign: "left",
    fontFamily,
  };

  return (
    <div
      style={{
        gridColumn: "span 2",
        display: "flex",
        flexDirection: "column",
        backgroundColor: colors.surfaceContainerLowest,
        border: `1px solid ${colors.outlineVariant}`,
        borderRadius: radius.xl,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: spacing.lg,
          borderBottom: `1px solid ${colors.outlineVariant}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: spacing.sm }}>
          <span style={icon({ color: colors.error, fontVariationSettings: "'FILL' 1" })}>warning</span>
          <h3 style={{ fontSize: "20px", lineHeight: "28px", fontWeight: 600, margin: 0, color: colors.onBackground, fontFamily }}>
            Overdue Returns
          </h3>
        </div>
        <a href="#" style={{ fontSize: "12px", color: colors.primary, textDecoration: "none", fontFamily }}>
          View all
        </a>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: colors.surfaceContainerLow }}>
              <th style={th}>Asset Tag</th>
              <th style={th}>Current Holder</th>
              <th style={th}>Days Overdue</th>
              <th style={{ ...th, textAlign: "right" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.tag}
                style={{
                  borderBottom: i < rows.length - 1 ? `1px solid ${colors.outlineVariant}` : "none",
                }}
              >
                <td style={{ padding: `${spacing.md} ${spacing.lg}` }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontWeight: 700, fontSize: "14px", color: colors.onBackground, fontFamily }}>
                      {r.tag}
                    </span>
                    <span style={{ fontSize: "11px", color: colors.onSurfaceVariant, fontFamily }}>{r.desc}</span>
                  </div>
                </td>
                <td style={{ padding: `${spacing.md} ${spacing.lg}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: spacing.sm }}>
                    <div
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "50%",
                        backgroundColor: r.avatarBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "10px",
                        color: r.avatarColor,
                        fontWeight: 700,
                        fontFamily,
                      }}
                    >
                      {r.initials}
                    </div>
                    <span style={{ fontSize: "13px", color: colors.onBackground, fontFamily }}>{r.holder}</span>
                  </div>
                </td>
                <td style={{ padding: `${spacing.md} ${spacing.lg}` }}>
                  <span
                    style={{
                      padding: "4px 8px",
                      backgroundColor: colors.errorContainer,
                      color: colors.onErrorContainer,
                      fontSize: "11px",
                      fontWeight: 700,
                      borderRadius: radius.DEFAULT,
                      textTransform: "uppercase",
                      fontFamily,
                    }}
                  >
                    {r.days}
                  </span>
                </td>
                <td style={{ padding: `${spacing.md} ${spacing.lg}`, textAlign: "right" }}>
                  <button
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: colors.primary,
                    }}
                  >
                    <span style={icon()}>mail</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RecentActivity() {
  const items = [
    {
      dot: colors.emerald500,
      title: "New Asset",
      text: 'registered: "Dell Precision Tower 3660"',
      meta: "12 mins ago · By Admin",
    },
    {
      dot: colors.blue500,
      title: "Sarah Chen",
      text: 'returned "iPad Pro 12.9"',
      meta: "45 mins ago · Storage Room A",
    },
    {
      dot: colors.amber500,
      title: "Maintenance",
      text: 'started: "HVAC Unit - Lab 4"',
      meta: "2 hours ago · External Vendor",
    },
    {
      dot: colors.primaryContainer,
      title: "Booking Approved",
      text: "for Tom Harland",
      meta: "3 hours ago · Asset: Pool Car 04",
    },
    {
      dot: colors.error,
      title: "Audit Flag",
      text: ': Asset "Wacom Cintiq" missing',
      meta: "5 hours ago · Creative Dept",
    },
  ];

  return (
    <div
      style={{
        backgroundColor: colors.surfaceContainerLowest,
        border: `1px solid ${colors.outlineVariant}`,
        borderRadius: radius.xl,
        padding: spacing.lg,
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <h3 style={{ fontSize: "20px", lineHeight: "28px", fontWeight: 600, marginTop: 0, marginBottom: spacing.lg, color: colors.onBackground, fontFamily }}>
        Recent Activity
      </h3>

      <div style={{ display: "flex", flexDirection: "column", gap: spacing.lg, position: "relative", flex: 1 }}>
        <div
          style={{
            position: "absolute",
            left: "11px",
            top: "8px",
            bottom: "8px",
            width: "1px",
            backgroundColor: colors.outlineVariant,
          }}
        />
        {items.map((it, i) => (
          <div key={i} style={{ position: "relative", display: "flex", gap: spacing.md, alignItems: "flex-start", paddingLeft: "32px" }}>
            <div
              style={{
                position: "absolute",
                left: "7px",
                width: "12px",
                height: "12px",
                borderRadius: "50%",
                backgroundColor: it.dot,
                border: `2px solid ${colors.white}`,
              }}
            />
            <div>
              <p style={{ fontSize: "13px", margin: 0, color: colors.onBackground, fontFamily }}>
                <span style={{ fontWeight: 700 }}>{it.title}</span> {it.text}
              </p>
              <p style={{ fontSize: "12px", margin: 0, color: colors.onSurfaceVariant, fontFamily }}>{it.meta}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        style={{
          marginTop: spacing.lg,
          width: "100%",
          padding: "8px 0",
          border: `1px solid ${colors.outlineVariant}`,
          borderRadius: radius.lg,
          backgroundColor: "transparent",
          fontSize: "12px",
          fontWeight: 700,
          color: colors.onBackground,
          cursor: "pointer",
          fontFamily,
        }}
      >
        View Full Audit Log
      </button>
    </div>
  );
}

function AssetDistribution() {
  return (
    <div
      style={{
        backgroundColor: colors.surface,
        border: `1px solid ${colors.outlineVariant}`,
        borderRadius: radius.xl,
        padding: spacing.lg,
        display: "flex",
        flexDirection: "column",
        gap: spacing.md,
      }}
    >
      <h4
        style={{
          fontSize: "11px",
          textTransform: "uppercase",
          fontWeight: 700,
          color: colors.onSurfaceVariant,
          letterSpacing: "0.1em",
          margin: 0,
          fontFamily,
        }}
      >
        Asset Distribution
      </h4>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", height: "192px" }}>
        <div
          style={{
            position: "relative",
            width: "128px",
            height: "128px",
            borderRadius: "50%",
            border: `12px solid ${colors.primary}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              border: `12px solid ${colors.secondary}`,
              borderTopColor: "transparent",
              borderLeftColor: "transparent",
              borderRadius: "50%",
              transform: "rotate(45deg)",
            }}
          />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: "20px", lineHeight: "28px", color: colors.onBackground, fontFamily }}>2,090</span>
            <span
              style={{
                fontSize: "10px",
                textTransform: "uppercase",
                fontWeight: 700,
                color: colors.onSurfaceVariant,
                fontFamily,
              }}
            >
              Total
            </span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {[
            { color: colors.primary, label: "IT Hardware (1,450)" },
            { color: colors.secondary, label: "Furniture (420)" },
            { color: colors.outlineVariant, label: "Other (220)" },
          ].map((leg) => (
            <div key={leg.label} style={{ display: "flex", alignItems: "center", gap: spacing.sm }}>
              <div style={{ width: "12px", height: "12px", borderRadius: "50%", backgroundColor: leg.color }} />
              <span style={{ fontSize: "14px", color: colors.onBackground, fontFamily }}>{leg.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NextAudit() {
  return (
    <div
      style={{
        backgroundColor: colors.surface,
        border: `1px solid ${colors.outlineVariant}`,
        borderRadius: radius.xl,
        padding: spacing.lg,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
        position: "relative",
        cursor: "pointer",
      }}
    >
      <div style={{ position: "relative", zIndex: 10 }}>
        <h4
          style={{
            fontSize: "11px",
            textTransform: "uppercase",
            fontWeight: 700,
            color: colors.onSurfaceVariant,
            letterSpacing: "0.1em",
            marginBottom: "4px",
            marginTop: 0,
            fontFamily,
          }}
        >
          Next Major Audit
        </h4>
        <p style={{ fontSize: "24px", lineHeight: "32px", fontWeight: 600, margin: 0, color: colors.onBackground, fontFamily }}>
          October 15, 2023
        </p>
        <p style={{ fontSize: "14px", color: colors.onSurfaceVariant, marginTop: spacing.sm, fontFamily }}>
          Department: Central Logistics &amp; Operations. 450 items to be verified.
        </p>
      </div>
      <div style={{ position: "relative", zIndex: 10, display: "flex", gap: spacing.sm, marginTop: spacing.md, alignItems: "center" }}>
        <div style={{ display: "flex" }}>
          {[colors.slate300, colors.slate400, colors.slate500].map((c, i) => (
            <div
              key={i}
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border: `2px solid ${colors.white}`,
                backgroundColor: c,
                marginLeft: i === 0 ? 0 : "-8px",
              }}
            />
          ))}
        </div>
        <span style={{ fontSize: "14px", color: colors.onSurfaceVariant, fontFamily }}>Audit team assigned</span>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer
      style={{
        padding: spacing.lg,
        marginTop: spacing.xl,
        borderTop: `1px solid ${colors.outlineVariant}`,
        display: "flex",
        justifyContent: "space-between",
        fontSize: "12px",
        color: colors.onSurfaceVariant,
        fontFamily,
      }}
    >
      <p style={{ margin: 0 }}>© 2023 AssetFlow Enterprise. All rights reserved.</p>
      <div style={{ display: "flex", gap: spacing.lg }}>
        <a href="#" style={{ color: colors.onSurfaceVariant, textDecoration: "none" }}>
          Privacy Policy
        </a>
        <a href="#" style={{ color: colors.onSurfaceVariant, textDecoration: "none" }}>
          System Health
        </a>
        <a href="#" style={{ color: colors.onSurfaceVariant, textDecoration: "none" }}>
          Support
        </a>
      </div>
    </footer>
  );
}

// Add secondaryContainer to the palette (referenced above but not in the
// original top-level list — kept here to match the source markup's usage).
// The palette keys are declared above now.

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function AssetFlowDashboard() {
  return (
    <div
      style={{
        backgroundColor: colors.background,
        color: colors.onBackground,
        fontFamily,
        minHeight: "100vh",
      }}
    >
      <Sidebar />

      <main style={{ marginLeft: spacing.sidebarWidth, minHeight: "100vh" }}>
        <TopNav />

        <div style={{ padding: spacing.lg, maxWidth: spacing.maxContainer, margin: "0 auto" }}>
          {/* Greeting & quick actions */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: spacing.xl }}>
            <div>
              <h2 style={{ fontSize: "30px", lineHeight: "38px", letterSpacing: "-0.02em", fontWeight: 600, margin: 0, color: colors.onBackground, fontFamily }}>
                Asset Overview
              </h2>
              <p style={{ fontSize: "14px", color: colors.onSurfaceVariant, margin: 0, fontFamily }}>
                System status updated 2 minutes ago
              </p>
            </div>

            <div style={{ display: "flex", gap: spacing.md }}>
              <button
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: spacing.sm,
                  padding: "12px 24px",
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.outlineVariant}`,
                  color: colors.primary,
                  fontWeight: 700,
                  borderRadius: radius.lg,
                  cursor: "pointer",
                  fontFamily,
                }}
              >
                <span style={icon()}>add</span> Register Asset
              </button>
              <button
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: spacing.sm,
                  padding: "12px 24px",
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.outlineVariant}`,
                  color: colors.primary,
                  fontWeight: 700,
                  borderRadius: radius.lg,
                  cursor: "pointer",
                  fontFamily,
                }}
              >
                <span style={icon()}>book_online</span> Book Resource
              </button>
              <button
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: spacing.sm,
                  padding: "12px 24px",
                  backgroundColor: colors.errorContainer,
                  color: colors.onErrorContainer,
                  fontWeight: 700,
                  border: "none",
                  borderRadius: radius.lg,
                  cursor: "pointer",
                  fontFamily,
                }}
              >
                <span style={icon()}>report_problem</span> Raise Request
              </button>
            </div>
          </div>

          <KpiGrid />

          {/* Main data area */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: spacing.xl }}>
            <OverdueReturnsTable />
            <RecentActivity />
          </div>

          {/* Secondary analytics */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: spacing.xl, marginTop: spacing.xl }}>
            <AssetDistribution />
            <NextAudit />
          </div>
        </div>

        <Footer />
      </main>

      {/* Floating action button */}
      <button
        style={{
          position: "fixed",
          bottom: spacing.lg,
          right: spacing.lg,
          width: "56px",
          height: "56px",
          backgroundColor: colors.primary,
          color: colors.onPrimary,
          borderRadius: "50%",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          cursor: "pointer",
          zIndex: 50,
        }}
      >
        <span style={icon({ fontSize: "28px", fontVariationSettings: "'FILL' 1" })}>add</span>
      </button>
    </div>
  );
}
