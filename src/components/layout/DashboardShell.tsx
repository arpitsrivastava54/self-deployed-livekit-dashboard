"use client";

import type { ReactNode } from "react";

import { AppSidebar } from "@/components/layout/AppSidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider defaultOpen className="min-h-svh bg-background text-foreground scheme-light">
      <AppSidebar />
      <SidebarInset className="bg-sidebar text-sidebar-foreground ring-1 ring-sidebar-border/40 md:peer-data-[variant=inset]:shadow-sm">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur-sm supports-backdrop-filter:bg-sidebar/90 md:px-6">
          <SidebarTrigger />
          <Separator
            orientation="vertical"
            className="mr-1 hidden h-6 bg-sidebar-border sm:block"
          />
          <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
            <span className="truncate text-sm font-medium text-sidebar-foreground">Admin console</span>
            <span className="truncate text-xs text-muted-foreground">
              SIP trunks, dispatch rules, tokens, and phone directory
            </span>
          </div>
        </header>
        <div className="min-h-[calc(100svh-3.5rem)] flex-1 px-4 py-8 md:px-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
