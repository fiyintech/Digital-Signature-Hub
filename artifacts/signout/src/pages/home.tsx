import { useState } from "react";
import { Link } from "wouter";
import {
  Search, PenLine, BookOpen, Star, Check, Shield,
  Zap, Infinity, MessageCircle, Mail, BadgeCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { searchProfiles } from "@/lib/profiles";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

function avatarUrl(fullName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

const STANDARD_FEATURES = [
  "Personalized digital sign-out board",
  "Unlimited handwritten signatures",
  "Personalized profile page",
  "Public shareable link",
  "Mobile-friendly design",
  "Lifetime access",
  "Fast delivery",
];

const PREMIUM_EXTRAS = [
  "Premium board design",
  "Custom background / theme",
  "Featured board (optional)",
  "Priority creation",
  "QR code for easy sharing",
  "Profile verification badge (optional)",
];

const TRUST_BADGES = [
  { icon: Shield, label: "Secure Payment" },
  { icon: Zap, label: "Fast Delivery" },
  { icon: Infinity, label: "Lifetime Access" },
  { icon: PenLine, label: "Unlimited Signatures" },
];

const CHECKLIST = [
  "Full Name",
  "Secondary School / High School",
  "Graduation Year",
  "Country",
  "A clear profile photo",
  "A short bio (optional)",
];

type UserCard = {
  id: number;
  fullName: string;
  username: string;
  school?: string | null;
  country?: string | null;
  graduationYear?: number | null;
  photoUrl?: string | null;
  plan?: string | null;
  signatureCount: number;
};

export function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

  const { data: users, isLoading } = useQuery({
    queryKey: ["profiles", "search", debouncedSearch],
    queryFn: () => searchProfiles(debouncedSearch),
  });

  return (
    <div className="container max-w-5xl mx-auto px-4 py-12 md:py-24 space-y-16">
      {/* ── Hero ── */}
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

      {/* ── Search ── */}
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

      {/* ── Profile Grid ── */}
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
              (users as UserCard[]).map((user) => {
                const isPremium = user.plan === "premium";
                return (
                  <Link key={user.id} href={`/@${user.username}`}>
                    <Card className={`overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group cursor-pointer h-full flex flex-col ${
                      isPremium
                        ? "border-amber-300/60 bg-amber-50/20 dark:bg-amber-950/10 hover:border-amber-400"
                        : "border-border/40 bg-card/50 hover:bg-card hover:border-primary/30"
                    }`}>
                      <CardContent className="p-6 flex flex-col h-full flex-1">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="relative flex-shrink-0">
                            <img
                              src={user.photoUrl || avatarUrl(user.fullName)}
                              alt={user.fullName}
                              className={`h-12 w-12 rounded-full object-cover ring-2 ${
                                isPremium ? "ring-amber-400/60" : "ring-border/40"
                              }`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = avatarUrl(user.fullName);
                              }}
                            />
                            {isPremium && (
                              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 ring-1 ring-background">
                                <Star className="h-2.5 w-2.5 fill-white text-white" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className={`font-serif font-bold text-lg transition-colors line-clamp-1 ${
                                isPremium
                                  ? "text-amber-800 dark:text-amber-300 group-hover:text-amber-600"
                                  : "text-foreground group-hover:text-primary"
                              }`}>
                                {user.fullName}
                              </h3>
                              {isPremium && (
                                <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0 h-4 gap-0.5 flex-shrink-0">
                                  ⭐
                                </Badge>
                              )}
                            </div>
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
                              <span className={`w-1.5 h-1.5 rounded-full inline-block flex-shrink-0 ${isPremium ? "bg-amber-400/60" : "bg-primary/40"}`} />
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
                            <span className={`text-xs font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
                              isPremium ? "text-amber-600 dark:text-amber-400" : "text-primary"
                            }`}>
                              <PenLine className="h-3.5 w-3.5" />
                              Sign &rarr;
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })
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

      <Separator />

      {/* ── Pricing ── */}
      <div className="space-y-10">
        <div className="text-center space-y-3">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-primary">Get your SignOut board</h2>
          <p className="text-muted-foreground text-lg font-serif italic">
            Choose the plan that's right for you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Standard */}
          <Card className="border-border/50 shadow-md flex flex-col">
            <CardContent className="p-7 flex flex-col flex-1">
              <div className="mb-5">
                <div className="text-2xl mb-1">🎓</div>
                <h3 className="text-xl font-serif font-bold text-foreground">Standard Board</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-primary">₦1,000</span>
                </div>
              </div>
              <ul className="space-y-2.5 flex-1 mb-7">
                {STANDARD_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-foreground/80">
                    <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
              <a
                href="https://wa.me/2347080991051"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center rounded-md border border-primary bg-background px-6 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Get Started
              </a>
            </CardContent>
          </Card>

          {/* Premium */}
          <Card className="border-amber-400/60 shadow-lg flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-300 via-amber-500 to-amber-300" />
            <CardContent className="p-7 flex flex-col flex-1">
              <div className="mb-5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-2xl">⭐</span>
                  <Badge className="bg-amber-500 text-white text-xs font-semibold">Most Popular</Badge>
                </div>
                <h3 className="text-xl font-serif font-bold text-foreground">Premium Board</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-amber-600">₦2,000</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4 font-medium">Everything in Standard, plus:</p>
              <ul className="space-y-2.5 flex-1 mb-7">
                {[...STANDARD_FEATURES, ...PREMIUM_EXTRAS].map((feat, i) => (
                  <li key={feat} className={`flex items-start gap-2.5 text-sm ${i >= STANDARD_FEATURES.length ? "text-foreground font-medium" : "text-foreground/70"}`}>
                    <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${i >= STANDARD_FEATURES.length ? "text-amber-500" : "text-primary/50"}`} />
                    {feat}
                  </li>
                ))}
              </ul>
              <a
                href="https://wa.me/2347080991051"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center rounded-md bg-amber-500 px-6 text-sm font-semibold text-white shadow transition-colors hover:bg-amber-600"
              >
                Go Premium
              </a>
            </CardContent>
          </Card>
        </div>
      </div>

      <Separator />

      {/* ── Contact / Order ── */}
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl md:text-3xl font-serif font-bold text-primary">
            Need Your Own Sign-Out Board?
          </h2>
          <p className="text-muted-foreground">
            Pay and contact the admin to get your personalized board created.
          </p>
        </div>

        {/* Bank details */}
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Payment Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Bank Name</p>
                <p className="font-semibold text-foreground">OPAY</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Account Number</p>
                <p className="font-semibold text-foreground font-mono">8106191702</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Account Name</p>
                <p className="font-semibold text-foreground">FIYINFOLUWA KAMSIYOCHUKWU AKINYEMI</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href="https://wa.me/2347080991051"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-green-500 text-white font-semibold text-base shadow hover:bg-green-600 transition-colors px-6"
          >
            <MessageCircle className="h-5 w-5" />
            Chat on WhatsApp
          </a>
          <a
            href="mailto:akinyemifiyinfoluwa1@gmail.com"
            className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-border bg-background font-medium text-sm hover:bg-muted transition-colors px-6"
          >
            <Mail className="h-4 w-4" />
            akinyemifiyinfoluwa1@gmail.com
          </a>
        </div>

        {/* Trust badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {TRUST_BADGES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary/5 border border-primary/10 text-center"
            >
              <Icon className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium text-foreground/80">{label}</span>
            </div>
          ))}
        </div>

        {/* Delivery note */}
        <div className="p-4 rounded-xl bg-muted/60 border border-border/50 text-sm text-muted-foreground text-center leading-relaxed">
          Your personalized SignOut board will be created after payment confirmation. Most boards are delivered within 24 hours.
        </div>

        {/* Checklist */}
        <Card className="border-border/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-foreground">Before contacting the admin, prepare:</h3>
            </div>
            <ul className="space-y-2">
              {CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-foreground/80">
                  <div className="h-5 w-5 rounded-full border-2 border-primary/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="h-2 w-2 rounded-full bg-primary/40" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
