"use client";
import { NavBar } from "./navbar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <NavBar />
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}



