"use client";
import Link from "next/link"; import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileText, LayoutDashboard, Compass, LogOut, DollarSign } from "lucide-react";

export function NavBar() {
  const { user, logout } = useAuth();
  const location = usePathname();

  const isFormFillPage = location.startsWith("/f/");
  if (isFormFillPage) return null;

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  const navLink = (href: string, label: string, icon?: React.ReactNode) => {
    const active = location === href || (href !== "/" && location.startsWith(href));
    return (
      <Link
        href={href}
        className={`flex items-center gap-1.5 text-sm font-medium transition-colors px-3 py-1.5 rounded-lg ${
          active
            ? "text-primary bg-primary/8"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
        }`}
      >
        {icon}
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-sm supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto max-w-7xl flex h-14 items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight text-slate-900">FormCraft</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            {navLink("/explore", "Explore", <Compass className="h-3.5 w-3.5" />)}
            {navLink("/pricing", "Pricing", <DollarSign className="h-3.5 w-3.5" />)}
            {user && navLink("/dashboard", "Dashboard", <LayoutDashboard className="h-3.5 w-3.5" />)}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors hidden sm:block"
              >
                Log in
              </Link>
              <Button
                asChild
                size="sm"
                className="h-8 px-4 rounded-lg text-sm font-semibold shadow-sm"
              >
                <Link href="/login">Get started</Link>
              </Button>
            </>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-xl p-1.5 pr-3 hover:bg-slate-100 transition-colors outline-none">
                  <Avatar className="h-7 w-7 border border-slate-200">
                    <AvatarImage src={user.profileImageUrl ?? undefined} alt={user.firstName ?? "User"} />
                    <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-slate-700 hidden sm:block max-w-[120px] truncate">
                    {user.firstName || user.email}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-3 py-2 border-b mb-1">
                  <p className="text-xs font-semibold text-slate-900 truncate">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className="flex cursor-pointer">
                    <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}



