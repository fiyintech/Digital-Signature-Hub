import { useState } from "react";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import {
  PenTool, MapPin, GraduationCap, Calendar, CheckCircle2,
  Share2, Copy, Check, PenLine, Star,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProfile } from "@/lib/profiles";
import { getSignatures, createSignature } from "@/lib/signatures";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { SignatureCanvas } from "@/components/signature-canvas";
import { QrShareCard } from "@/components/qr-share-card";

function avatarUrl(fullName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

const signatureFormSchema = z.object({
  signerName: z.string().min(2, { message: "Name must be at least 2 characters." }),
  message: z.string().optional(),
  signatureDataUrl: z.string().min(1, { message: "Please draw your signature above." }),
});

type SignatureFormValues = z.infer<typeof signatureFormSchema>;

type Profile = {
  id: number; fullName: string; username: string;
  school?: string | null; country?: string | null;
  bio?: string | null; graduationYear?: number | null;
  photoUrl?: string | null; signatureCount: number;
  plan?: string | null;
  createdAt: string;
};

type Signature = {
  id: number; signerName: string; message?: string | null;
  signatureDataUrl: string; createdAt: string;
};

function ShareButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function handleShare() {
    const url = `${window.location.origin}/@${username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Sign ${username}'s book on SignOut`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast({ title: "Link copied!", description: "Share it with your friends." });
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast({ title: "Link copied!", description: "Share it with your friends." });
      } catch {
        toast({ variant: "destructive", title: "Couldn't copy link." });
      }
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleShare} className="gap-2 h-9 px-4">
      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Share2 className="h-4 w-4" />}
      {copied ? "Copied!" : "Share"}
    </Button>
  );
}

export function UserSignaturePage() {
  const params = useParams<{ username: string }>();
  const username = (params.username ?? "").replace(/^@/, "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasSigned, setHasSigned] = useState(false);

  const { data: user, isLoading: isLoadingUser, error: userError } = useQuery<Profile | null>({
    queryKey: ["profile", username],
    queryFn: () => getProfile(username),
    enabled: !!username,
  });

  const { data: signatures, isLoading: isLoadingSignatures } = useQuery<Signature[]>({
    queryKey: ["signatures", username],
    queryFn: () => getSignatures(username),
    enabled: !!username && !!user,
  });

  const submitSignature = useMutation({
    mutationFn: (values: SignatureFormValues) =>
      createSignature(username, {
        signerName: values.signerName,
        message: values.message,
        signatureDataUrl: values.signatureDataUrl,
      }),
    onSuccess: () => {
      toast({ title: "Signature added!", description: "Thanks for leaving your mark." });
      setHasSigned(true);
      queryClient.invalidateQueries({ queryKey: ["signatures", username] });
      queryClient.invalidateQueries({ queryKey: ["profile", username] });
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Something went wrong.",
        description: err.message || "Failed to add signature.",
      });
    },
  });

  const form = useForm<SignatureFormValues>({
    resolver: zodResolver(signatureFormSchema),
    defaultValues: { signerName: "", message: "", signatureDataUrl: "" },
  });

  function onSubmit(values: SignatureFormValues) {
    submitSignature.mutate(values);
  }

  const isPremium = user?.plan === "premium";

  if (isLoadingUser) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-10 md:py-16 space-y-10">
        <div className="flex flex-col items-center gap-5 text-center">
          <Skeleton className="h-28 w-28 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-5 w-24 mx-auto" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-[400px] w-full max-w-2xl mx-auto rounded-xl" />
      </div>
    );
  }

  if (userError || !user) {
    return (
      <div className="container max-w-3xl mx-auto px-4 py-24 text-center space-y-6">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl">?</span>
        </div>
        <h1 className="text-3xl font-serif font-bold">Book not found</h1>
        <p className="text-muted-foreground text-lg">
          We couldn't find a signature book for @{username}.
        </p>
        <Button variant="outline" className="mt-8" onClick={() => window.history.back()}>
          Go back
        </Button>
      </div>
    );
  }

  const sigCount = signatures?.length ?? user.signatureCount ?? 0;

  return (
    <div className={`min-h-screen ${isPremium ? "bg-gradient-to-b from-amber-50/40 to-background dark:from-amber-950/10" : ""}`}>
      <div className="container max-w-4xl mx-auto px-4 py-10 md:py-16 space-y-12">

        {/* ── Profile Hero ── */}
        <div className="flex flex-col items-center gap-5 text-center">
          {/* Avatar */}
          <div className="relative">
            <img
              src={user.photoUrl || avatarUrl(user.fullName)}
              alt={user.fullName}
              className={`h-28 w-28 md:h-32 md:w-32 rounded-full object-cover shadow-xl ${
                isPremium
                  ? "ring-4 ring-amber-400 ring-offset-2 ring-offset-background"
                  : "ring-4 ring-background"
              }`}
              onError={(e) => {
                (e.target as HTMLImageElement).src = avatarUrl(user.fullName);
              }}
            />
            <div className={`absolute -bottom-1 -right-1 rounded-full p-1.5 ring-2 ring-background ${
              isPremium ? "bg-amber-500" : "bg-primary"
            }`}>
              <PenLine className="h-3.5 w-3.5 text-white" />
            </div>
          </div>

          {/* Name & username */}
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <h1 className={`text-3xl md:text-5xl font-serif font-bold tracking-tight ${
                isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"
              }`}>
                {user.fullName}
              </h1>
              {isPremium && (
                <Badge className="bg-amber-500 text-white gap-1 text-sm py-0.5">
                  <Star className="h-3 w-3 fill-white" />
                  Premium
                </Badge>
              )}
            </div>
            <p className="text-base text-muted-foreground font-medium">@{user.username}</p>
          </div>

          {/* Bio */}
          {user.bio && (
            <p className="text-sm md:text-base text-foreground/70 font-serif italic max-w-lg leading-relaxed">
              {user.bio}
            </p>
          )}

          {/* Metadata pills */}
          <div className="flex flex-wrap justify-center gap-2 text-sm text-muted-foreground">
            {user.graduationYear && (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold ${
                isPremium
                  ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                  : "bg-primary/10 text-primary"
              }`}>
                <GraduationCap className="h-4 w-4" />
                <span>Class of {user.graduationYear}</span>
              </div>
            )}
            {user.school && (
              <div className="flex items-center gap-1.5 bg-secondary/60 px-3 py-1.5 rounded-full">
                <GraduationCap className="h-4 w-4 text-primary/70" />
                <span>{user.school}</span>
              </div>
            )}
            {user.country && (
              <div className="flex items-center gap-1.5 bg-secondary/60 px-3 py-1.5 rounded-full">
                <MapPin className="h-4 w-4 text-primary/70" />
                <span>{user.country}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 bg-secondary/60 px-3 py-1.5 rounded-full">
              <Calendar className="h-4 w-4 text-primary/70" />
              <span>Joined {format(new Date(user.createdAt), "MMM yyyy")}</span>
            </div>
          </div>

          {/* Signature counter + share */}
          <div className="flex items-center gap-4 pt-1">
            <div className={`flex items-center gap-2 border px-4 py-2 rounded-full ${
              isPremium
                ? "bg-amber-50 dark:bg-amber-950/20 border-amber-300/50"
                : "bg-primary/5 border-primary/20"
            }`}>
              <PenLine className={`h-4 w-4 ${isPremium ? "text-amber-600" : "text-primary"}`} />
              <span className={`text-sm font-semibold ${isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"}`}>
                {sigCount} {sigCount === 1 ? "signature" : "signatures"}
              </span>
            </div>
            <ShareButton username={user.username} />
          </div>
        </div>

        {/* ── QR Code Share Card ── */}
        <QrShareCard username={user.username} isPremium={isPremium} />

        {/* ── Sign the Book ── */}
        <div className="max-w-2xl mx-auto w-full">
          {hasSigned ? (
            <Card className={`shadow-md ${isPremium ? "border-amber-300/50 bg-amber-50/50 dark:bg-amber-950/10" : "border-primary/20 bg-primary/5"}`}>
              <CardContent className="p-10 md:p-14 text-center space-y-5">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                  isPremium ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600" : "bg-primary/10 text-primary"
                }`}>
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className={`text-2xl font-serif font-semibold ${isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"}`}>
                  Signature added!
                </h3>
                <p className="text-muted-foreground">
                  Your signature has been added to {user.fullName}'s book. It will be cherished!
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <Button
                    variant="outline"
                    onClick={() => { setHasSigned(false); form.reset(); }}
                  >
                    Sign again
                  </Button>
                  <Button
                    variant="ghost"
                    className="gap-2"
                    onClick={() => {
                      const url = `${window.location.origin}/@${user.username}`;
                      navigator.clipboard.writeText(url).catch(() => {});
                      toast({ title: "Link copied!" });
                    }}
                  >
                    <Copy className="h-4 w-4" /> Copy link to share
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className={`shadow-lg relative overflow-hidden ${
              isPremium
                ? "border-amber-300/60 bg-card/80 backdrop-blur-sm"
                : "border-border/50 bg-card/80 backdrop-blur-sm"
            }`}>
              <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${
                isPremium
                  ? "from-amber-300/40 via-amber-500/80 to-amber-300/40"
                  : "from-primary/40 via-primary/80 to-primary/40"
              }`} />
              <CardContent className="p-5 md:p-8 space-y-7">
                <div className="flex items-center gap-3 border-b border-border/40 pb-4">
                  <PenTool className={`h-5 w-5 ${isPremium ? "text-amber-600" : "text-primary"}`} />
                  <h2 className={`text-xl font-serif font-semibold ${isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"}`}>
                    Leave a mark
                  </h2>
                </div>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-7">
                    <div className="space-y-2">
                      <label className="text-sm font-medium leading-none">Draw your signature</label>
                      <SignatureCanvas
                        onCanvasChange={(dataUrl) =>
                          form.setValue("signatureDataUrl", dataUrl, { shouldValidate: true })
                        }
                        disabled={submitSignature.isPending}
                      />
                      {form.formState.errors.signatureDataUrl && (
                        <p className="text-sm font-medium text-destructive">
                          {form.formState.errors.signatureDataUrl.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-5">
                      <FormField
                        control={form.control}
                        name="signerName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="John Doe"
                                className="bg-background"
                                {...field}
                                disabled={submitSignature.isPending}
                                data-testid="input-signer-name"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Message (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Write a little note..."
                                className="resize-none h-20 bg-background"
                                {...field}
                                disabled={submitSignature.isPending}
                                data-testid="input-signer-message"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button
                      type="submit"
                      className={`w-full h-12 text-base font-medium ${
                        isPremium ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
                      }`}
                      disabled={submitSignature.isPending}
                      data-testid="button-submit-signature"
                    >
                      {submitSignature.isPending ? "Adding signature…" : "Sign Book"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </div>

        <Separator className="max-w-xs mx-auto" />

        {/* ── Signature Gallery ── */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className={`text-2xl font-serif font-bold ${isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"}`}>
              Signatures
            </h2>
            <span className={`text-sm font-semibold border px-3 py-1 rounded-full ${
              isPremium
                ? "text-amber-700 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-900/20 border-amber-300/50"
                : "text-primary bg-primary/10 border-primary/20"
            }`}>
              {sigCount}
            </span>
          </div>

          {isLoadingSignatures ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : signatures && signatures.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {signatures.map((sig) => (
                <Card
                  key={sig.id}
                  className={`overflow-hidden shadow-sm transition-colors duration-300 ${
                    isPremium
                      ? "border-amber-200/50 hover:bg-amber-50/30 dark:hover:bg-amber-950/10 bg-card/50"
                      : "border-border/40 hover:bg-card bg-card/50"
                  }`}
                >
                  <div className="aspect-[2/1] w-full border-b border-border/30 p-3 flex items-center justify-center bg-background/50 relative">
                    <div
                      className="absolute inset-0 opacity-[0.03] pointer-events-none"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                      }}
                    />
                    <img
                      src={sig.signatureDataUrl}
                      alt={`Signature by ${sig.signerName}`}
                      className="max-w-full max-h-full object-contain filter dark:invert dark:hue-rotate-180"
                      draggable={false}
                    />
                  </div>
                  <CardContent className="p-5 space-y-3">
                    <div>
                      <h4 className={`font-serif font-bold text-base leading-tight ${
                        isPremium ? "text-amber-700 dark:text-amber-400" : "text-primary"
                      }`}>
                        {sig.signerName}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {format(new Date(sig.createdAt), "MMMM d, yyyy")}
                      </p>
                    </div>
                    {sig.message && (
                      <div className={`relative pl-4 border-l-2 ${isPremium ? "border-amber-300/50" : "border-primary/20"}`}>
                        <p className="text-sm text-foreground/80 italic font-serif leading-relaxed">
                          {sig.message}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center border-2 border-dashed border-border/60 rounded-2xl bg-card/20">
              <p className="text-xl font-serif text-muted-foreground mb-2">No signatures yet.</p>
              <p className="text-sm text-muted-foreground">
                Be the first to sign {user.fullName}'s book!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
