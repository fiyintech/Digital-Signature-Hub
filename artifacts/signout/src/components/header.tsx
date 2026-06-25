import { Moon, Sun, ShieldCheck } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAdmin } from "@/contexts/admin-context";

export function Header() {
  const { theme, setTheme } = useTheme();
  const { isAdmin } = useAdmin();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container max-w-5xl mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="font-serif text-2xl font-bold tracking-tight text-primary transition-opacity hover:opacity-80">
          SignOut
        </Link>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
          {isAdmin && (
            <>
              <Link
                href="/create"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Create Profile
              </Link>
              <Link
                href="/admin"
                className="inline-flex h-9 items-center justify-center rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
                title="Admin panel"
              >
                <ShieldCheck className="h-4 w-4 text-green-600 dark:text-green-400" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
