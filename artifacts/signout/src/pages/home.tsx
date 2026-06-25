import { useState } from "react";
import { Link } from "wouter";
import { Search, PenLine, BookOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { searchProfiles } from "@/lib/profiles";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function avatarUrl(fullName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

export function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

  const { data: users, isLoading } = useQuery({
    queryKey: ["profiles", "search", debouncedSearch],
    queryFn: () => searchProfiles(debouncedSearch),
  });

  return (
    <div className="container max-w-5xl mx-auto px-4 py-12 md:py-24 space-y-16">
      <div className="text-center space-y-6 max-w-2xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-serif font-bold tracking-tight text-primary">
          Leave your mark.
        </h1>
        <p className="text-xl text-muted-foreground font-serif italic">
          A digital signature book for friends, classmates, and the people who matter.
          Create a profile, share your link, and collect memories.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Link
            href="/create"
            className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            <BookOpen className="mr-2 h-4 w-4" />
            Start your book
          </Link>
        </div>
      </div>

      <div className="max-w-xl mx-auto relative">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
          <Search className="h-5 w-5" />
        </div>
        <Input
          type="search"
          placeholder="Find someone by name, username, or school..."
          className="h-14 pl-10 pr-4 rounded-xl text-lg bg-card border-2 border-border/50 shadow-sm focus-visible:ring-primary focus-visible:border-primary transition-all duration-300"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="input-search-users"
        />
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          <h2 className="text-2xl font-serif font-semibold text-primary">
            {debouncedSearch ? "Search Results" : "Recently created profiles"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="overflow-hidden border-border/40 shadow-sm">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-1/3" />
                      </div>
                    </div>
                    <div className="space-y-2 pt-2">
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-3 w-2/5" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : users && users.length > 0 ? (
              users.map((user: {
                id: number; fullName: string; username: string;
                school?: string | null; country?: string | null;
                graduationYear?: number | null; photoUrl?: string | null;
                signatureCount: number;
              }) => (
                <Link key={user.id} href={`/@${user.username}`}>
                  <Card className="overflow-hidden border-border/40 shadow-sm hover:shadow-md transition-all duration-300 hover:border-primary/30 group cursor-pointer h-full flex flex-col bg-card/50 hover:bg-card">
                    <CardContent className="p-6 flex flex-col h-full flex-1">
                      <div className="flex items-center gap-3 mb-4">
                        <img
                          src={user.photoUrl || avatarUrl(user.fullName)}
                          alt={user.fullName}
                          className="h-12 w-12 rounded-full object-cover flex-shrink-0 ring-2 ring-border/40"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = avatarUrl(user.fullName);
                          }}
                        />
                        <div className="min-w-0">
                          <h3 className="font-serif font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">
                            {user.fullName}
                          </h3>
                          <p className="text-sm text-muted-foreground font-medium">
                            @{user.username}
                            {user.graduationYear && (
                              <span className="ml-1.5 text-xs text-muted-foreground/70">· '{String(user.graduationYear).slice(-2)}</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-auto pt-4 space-y-1.5 border-t border-border/30">
                        {user.school && (
                          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/40 inline-block flex-shrink-0" />
                            <span className="line-clamp-1">{user.school}</span>
                          </div>
                        )}
                        {user.country && (
                          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary-foreground/30 inline-block flex-shrink-0" />
                            <span className="line-clamp-1">{user.country}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-xs text-muted-foreground">
                            {user.signatureCount} {user.signatureCount === 1 ? "signature" : "signatures"}
                          </span>
                          <span className="text-xs font-medium text-primary flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <PenLine className="h-3.5 w-3.5" />
                            Sign &rarr;
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <div className="col-span-full py-12 text-center border-2 border-dashed border-border rounded-xl bg-card/30">
                <p className="text-muted-foreground font-medium">No profiles found.</p>
                {debouncedSearch && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Try a different search term.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
