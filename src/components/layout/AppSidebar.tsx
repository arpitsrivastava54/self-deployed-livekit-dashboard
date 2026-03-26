"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clapperboard,
  DoorOpen,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  Phone,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const navItems = [
  { href: "/livekit/inbound", label: "Inbound trunks", icon: ArrowDownLeft },
  { href: "/livekit/outbound", label: "Outbound trunks", icon: ArrowUpRight },
  { href: "/livekit/dispatch-rules", label: "Dispatch rules", icon: GitBranch },
  { href: "/livekit/rooms", label: "Rooms", icon: DoorOpen },
  { href: "/livekit/egress", label: "Egress", icon: Clapperboard },
  { href: "/livekit/access-token", label: "Access token", icon: KeyRound },
  { href: "/livekit/phone-numbers", label: "Phone numbers", icon: Phone },
] as const;

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="gap-3 border-b border-sidebar-border/80 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              isActive={false}
              tooltip="LiveKit Dashboard"
              render={<Link href="/livekit/inbound" />}
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <LayoutDashboard className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">LiveKit</span>
                <span className="truncate text-xs text-sidebar-foreground/70">Dashboard</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={<Link href={item.href} />}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarSeparator className="mx-0" />
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Shortcuts</SidebarGroupLabel>
          <SidebarGroupContent>
            <p className="px-2 text-xs leading-relaxed text-sidebar-foreground/60">
              Press{" "}
              <kbd className="pointer-events-none inline-flex h-5 min-w-5 items-center justify-center rounded border border-sidebar-border bg-sidebar-accent px-1 font-mono text-[10px] font-medium">
                ⌘B
              </kbd>{" "}
              /{" "}
              <kbd className="pointer-events-none inline-flex h-5 min-w-5 items-center justify-center rounded border border-sidebar-border bg-sidebar-accent px-1 font-mono text-[10px] font-medium">
                Ctrl+B
              </kbd>{" "}
              to toggle the sidebar.
            </p>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
