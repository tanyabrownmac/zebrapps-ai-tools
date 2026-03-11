import Link from "next/link";

import { LogoutButton } from "./logout-button";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
              ← Public site
            </Link>
            <div className="h-4 w-px bg-border" />
            <Link href="/admin" className="text-lg font-semibold tracking-tight">
              Admin
            </Link>
          </div>
          <nav className="flex items-center gap-3 text-sm text-muted-foreground">
            <Link href="/admin" className="hover:text-foreground">
              Tools
            </Link>
            <Link href="/admin/analytics" className="hover:text-foreground">
              Analytics
            </Link>
            <Link href="/admin/ai-add" className="hover:text-foreground">
              AI add
            </Link>
            <div className="h-4 w-px bg-border" />
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}

