import { useState } from "react";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { PenTool, MapPin, GraduationCap, Calendar, CheckCircle2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProfile } from "@/lib/profiles";
import { getSignatures, createSignature } from "@/lib/signatures";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { SignatureCanvas } from "@/components/signature-canvas";

const signatureFormSchema = z.object({
  signerName: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
  message: z.string().optional(),
  signatureDataUrl: z.string().min(1, {
    message: "Please draw your signature above.",
  }),
});

type SignatureFormValues = z.infer<typeof signatureFormSchema>;

export function UserSignaturePage() {
  const params = useParams<{ username: string }>();
  // Route is /:username — strip leading "@" so "/@johndoe" → username "johndoe"
  const username = (params.username ?? "").replace(/^@/, "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasSigned, setHasSigned] = useState(false);

  const { data: user, isLoading: isLoadingUser, error: userError } = useQuery({
    queryKey: ["profile", username],
    queryFn: () => getProfile(username),
    enabled: !!username,
  });

  const { data: signatures, isLoading: isLoadingSignatures } = useQuery({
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
      toast({
        title: "Signature added!",
        description: "Thanks for leaving your mark.",
      });
      setHasSigned(true);
      queryClient.invalidateQueries({ queryKey: ["signatures", username] });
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
    defaultValues: {
      signerName: "",
      message: "",
      signatureDataUrl: "",
    },
  });

  function onSubmit(values: SignatureFormValues) {
    submitSignature.mutate(values);
  }

  if (isLoadingUser) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-12 md:py-24 space-y-12">
        <div className="space-y-4 max-w-2xl mx-auto text-center">
          <Skeleton className="h-12 w-64 mx-auto" />
          <Skeleton className="h-6 w-32 mx-auto" />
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

  return (
    <div className="container max-w-4xl mx-auto px-4 py-12 md:py-20 space-y-20">
      {/* Profile Header */}
      <div className="text-center space-y-6 max-w-2xl mx-auto">
        <div className="space-y-2">
          <h1 className="text-4xl md:text-6xl font-serif font-bold tracking-tight text-primary">
            {user.full_name}'s Book
          </h1>
          <p className="text-lg text-muted-foreground font-medium">
            @{user.username}
          </p>
        </div>

        {user.bio && (
          <p className="text-base text-foreground/70 font-serif italic max-w-lg mx-auto leading-relaxed">
            {user.bio}
          </p>
        )}

        <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
          {user.school && (
            <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-full">
              <GraduationCap className="h-4 w-4 text-primary" />
              <span>{user.school}</span>
            </div>
          )}
          {user.country && (
            <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-full">
              <MapPin className="h-4 w-4 text-primary" />
              <span>{user.country}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-full">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Joined {format(new Date(user.created_at), "MMM yyyy")}</span>
          </div>
        </div>
      </div>

      {/* Signing Area */}
      <div className="max-w-2xl mx-auto">
        {hasSigned ? (
          <Card className="border-primary/20 bg-primary/5 shadow-md">
            <CardContent className="p-12 text-center space-y-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-serif font-semibold text-primary">Signature added!</h3>
              <p className="text-muted-foreground">
                Your signature has been added to {user.full_name}'s book. It will be cherished!
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setHasSigned(false);
                  form.reset();
                }}
              >
                Sign again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/50 shadow-lg relative overflow-hidden bg-card/80 backdrop-blur-sm">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/40 via-primary/80 to-primary/40" />
            <CardContent className="p-6 md:p-8 space-y-8">
              <div className="flex items-center gap-3 border-b border-border/40 pb-4">
                <PenTool className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-serif font-semibold text-primary">Leave a mark</h2>
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                  <div className="space-y-2">
                    <label className="text-base font-medium leading-none">Draw your signature</label>
                    <SignatureCanvas
                      onCanvasChange={(dataUrl) =>
                        form.setValue("signatureDataUrl", dataUrl, { shouldValidate: true })
                      }
                      disabled={submitSignature.isPending}
                    />
                    {form.formState.errors.signatureDataUrl && (
                      <p className="text-sm font-medium text-destructive mt-2">
                        {form.formState.errors.signatureDataUrl.message}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-6">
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
                              className="resize-none h-24 bg-background"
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
                    className="w-full h-12 text-base font-medium"
                    disabled={submitSignature.isPending}
                    data-testid="button-submit-signature"
                  >
                    {submitSignature.isPending ? "Adding signature..." : "Sign Book"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </div>

      <Separator className="max-w-xs mx-auto" />

      {/* Signature Gallery */}
      <div className="space-y-8">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-2xl font-serif font-bold text-primary">Signatures</h2>
          <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-full">
            {signatures?.length ?? 0} entries
          </span>
        </div>

        {isLoadingSignatures ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        ) : signatures && signatures.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {signatures.map((sig) => (
              <Card
                key={sig.id}
                className="overflow-hidden border-border/40 shadow-sm bg-card/50 hover:bg-card transition-colors duration-300"
              >
                <div className="aspect-[2/1] w-full border-b border-border/30 p-4 flex items-center justify-center bg-background/50 relative">
                  <div
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                    }}
                  />
                  <img
                    src={sig.signature_data_url}
                    alt={`Signature by ${sig.signer_name}`}
                    className="max-w-full max-h-full object-contain filter dark:invert dark:hue-rotate-180"
                    draggable={false}
                  />
                </div>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <h4 className="font-serif font-bold text-lg text-primary">{sig.signer_name}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(sig.created_at), "MMMM d, yyyy")}
                    </p>
                  </div>
                  {sig.message && (
                    <div className="relative">
                      <span className="text-4xl text-primary/10 font-serif absolute -top-4 -left-2 select-none">
                        "
                      </span>
                      <p className="text-foreground italic font-serif leading-relaxed relative z-10 pl-4">
                        {sig.message}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center border-2 border-dashed border-border/60 rounded-2xl bg-card/20">
            <p className="text-xl font-serif text-muted-foreground mb-2">No signatures yet.</p>
            <p className="text-sm text-muted-foreground">
              Be the first to sign {user.full_name}'s book!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
