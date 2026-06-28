import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { BookOpen, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PhotoUpload } from "@/components/photo-upload";
import { ThemePicker } from "@/components/theme-picker";
import { checkUsernameAvailable, createProfile } from "@/lib/profiles";

const currentYear = new Date().getFullYear();

const formSchema = z.object({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  username: z
    .string()
    .min(3, { message: "Username must be at least 3 characters." })
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: "Username can only contain letters, numbers, and underscores.",
    }),
  school: z.string().optional(),
  country: z.string().optional(),
  bio: z.string().max(200, { message: "Bio must be 200 characters or less." }).optional(),
  graduationYear: z
    .string()
    .optional()
    .refine(
      (v) => !v || (/^\d{4}$/.test(v) && Number(v) >= 1900 && Number(v) <= currentYear + 10),
      { message: "Enter a valid 4-digit year." }
    ),
  plan: z.enum(["standard", "premium"]).default("standard"),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateProfile() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState("default");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      username: "",
      school: "",
      country: "",
      bio: "",
      graduationYear: "",
      plan: "standard",
    },
  });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    try {
      const available = await checkUsernameAvailable(values.username);
      if (!available) {
        form.setError("username", {
          type: "manual",
          message: "This username is already taken. Please choose another.",
        });
        return;
      }

      await createProfile({
        fullName: values.fullName,
        username: values.username,
        school: values.school || undefined,
        country: values.country || undefined,
        bio: values.bio || undefined,
        graduationYear: values.graduationYear ? Number(values.graduationYear) : undefined,
        photoUrl: photoUrl || undefined,
        plan: values.plan,
        theme: values.plan === "premium" ? selectedTheme : undefined,
      });

      toast({
        title: "Profile created!",
        description: "Your digital signature book is ready.",
      });

      setLocation(`/@${values.username.toLowerCase()}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create profile.";
      if (message === "Username already taken") {
        form.setError("username", {
          type: "manual",
          message: "This username is already taken. Please choose another.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Something went wrong.",
          description: message,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const bioValue = form.watch("bio") ?? "";
  const selectedPlan = form.watch("plan");

  return (
    <div className="container max-w-2xl mx-auto px-4 py-12 md:py-24">
      <Card className="border-border/50 shadow-md bg-card/80 backdrop-blur-sm">
        <CardHeader className="text-center space-y-4 pb-8">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-3xl font-serif text-primary">Start your book</CardTitle>
            <CardDescription className="text-base font-serif italic">
              Create your profile to start collecting signatures from friends.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              {/* Profile photo upload */}
              <div className="flex flex-col items-center pt-2 pb-2">
                <PhotoUpload
                  currentUrl={photoUrl}
                  onUpload={(url) => setPhotoUrl(url)}
                  onClear={() => setPhotoUrl(null)}
                  size={112}
                />
              </div>

              {/* Plan selector */}
              <FormField
                control={form.control}
                name="plan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Board Plan</FormLabel>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <button
                        type="button"
                        onClick={() => field.onChange("standard")}
                        className={`relative flex flex-col items-start gap-1 rounded-xl border-2 p-4 text-left transition-all ${
                          field.value === "standard"
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background hover:border-primary/40"
                        }`}
                      >
                        <span className="text-sm font-semibold text-foreground">🎓 Standard</span>
                        <span className="text-xs text-muted-foreground">₦1,000</span>
                        {field.value === "standard" && (
                          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => field.onChange("premium")}
                        className={`relative flex flex-col items-start gap-1 rounded-xl border-2 p-4 text-left transition-all ${
                          field.value === "premium"
                            ? "border-amber-500 bg-amber-50 dark:bg-amber-950/20"
                            : "border-border bg-background hover:border-amber-400/50"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          <span className="text-sm font-semibold text-foreground">Premium</span>
                        </div>
                        <span className="text-xs text-muted-foreground">₦2,000</span>
                        {field.value === "premium" && (
                          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500" />
                        )}
                      </button>
                    </div>
                    {selectedPlan === "premium" && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium">
                        ⭐ Premium board — includes custom design, QR code, and verification badge.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Theme picker (always visible, locked for standard) */}
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Board Theme</label>
                <ThemePicker
                  selectedTheme={selectedPlan === "premium" ? selectedTheme : "default"}
                  onSelect={(id) => setSelectedTheme(id)}
                  isPremium={selectedPlan === "premium"}
                />
              </div>

              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Jane Doe"
                        className="bg-background"
                        {...field}
                        data-testid="input-fullname"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <span className="text-muted-foreground sm:text-sm">@</span>
                        </div>
                        <Input
                          placeholder="janedoe"
                          className="pl-8 bg-background"
                          {...field}
                          data-testid="input-username"
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      Your unique URL: signout.app/@{field.value || "username"}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="school"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Secondary School / High School (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Secondary School / High School..."
                          className="bg-background"
                          {...field}
                          data-testid="input-school"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="United States"
                          className="bg-background"
                          {...field}
                          data-testid="input-country"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="graduationYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Graduation Year (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={String(currentYear)}
                        className="bg-background"
                        maxLength={4}
                        {...field}
                        data-testid="input-graduation-year"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="A little something about yourself..."
                        className="bg-background resize-none"
                        rows={3}
                        {...field}
                        data-testid="input-bio"
                      />
                    </FormControl>
                    <FormDescription className="text-right">
                      {bioValue.length}/200
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  className={`w-full h-12 text-base font-medium ${
                    selectedPlan === "premium"
                      ? "bg-amber-500 hover:bg-amber-600 text-white"
                      : ""
                  }`}
                  disabled={isSubmitting}
                  data-testid="button-submit-profile"
                >
                  {isSubmitting
                    ? "Creating..."
                    : selectedPlan === "premium"
                    ? "⭐ Create Premium Profile"
                    : "Create Profile"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
