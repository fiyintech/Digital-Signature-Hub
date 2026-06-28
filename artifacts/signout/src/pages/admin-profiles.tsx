import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdmin } from "@/contexts/admin-context";
import { adminGetProfiles, adminDeleteProfile, adminUpdateProfile } from "@/lib/profiles";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Pencil, Trash2, Users, PenLine, Star } from "lucide-react";
import { ThemePicker } from "@/components/theme-picker";

type Profile = {
  id: number;
  fullName: string;
  username: string;
  school?: string | null;
  country?: string | null;
  bio?: string | null;
  graduationYear?: number | null;
  photoUrl?: string | null;
  plan: string;
  theme?: string | null;
  signatureCount: number;
  createdAt: string;
};

type EditFormState = {
  fullName: string;
  school: string;
  country: string;
  bio: string;
  graduationYear: string;
  photoUrl: string;
  plan: "standard" | "premium";
  theme: string;
};

function avatarUrl(fullName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

export function AdminProfiles() {
  const { isAdmin, isVerifying, getToken } = useAdmin();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [editTarget, setEditTarget] = useState<Profile | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>({
    fullName: "", school: "", country: "", bio: "", graduationYear: "", photoUrl: "", plan: "standard", theme: "default",
  });

  if (isVerifying) return null;
  if (!isAdmin) {
    setLocation("/admin");
    return null;
  }

  const token = getToken() ?? "";

  const { data: profiles, isLoading } = useQuery<Profile[]>({
    queryKey: ["admin", "profiles"],
    queryFn: () => adminGetProfiles(token),
    enabled: !!token,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminDeleteProfile(token, id),
    onSuccess: () => {
      toast({ title: "Profile deleted", description: "The profile and all its signatures have been removed." });
      queryClient.invalidateQueries({ queryKey: ["admin", "profiles"] });
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Delete failed", description: err.message });
      setDeleteTarget(null);
    },
  });

  const editMutation = useMutation({
    mutationFn: (data: { id: number; fields: EditFormState }) =>
      adminUpdateProfile(token, data.id, {
        ...data.fields,
        graduationYear: data.fields.graduationYear || undefined,
        theme: data.fields.plan === "premium" ? data.fields.theme : undefined,
      }),
    onSuccess: () => {
      toast({ title: "Profile updated" });
      queryClient.invalidateQueries({ queryKey: ["admin", "profiles"] });
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      setEditTarget(null);
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Update failed", description: err.message });
    },
  });

  function openEdit(profile: Profile) {
    setEditTarget(profile);
    setEditForm({
      fullName: profile.fullName,
      school: profile.school ?? "",
      country: profile.country ?? "",
      bio: profile.bio ?? "",
      graduationYear: profile.graduationYear ? String(profile.graduationYear) : "",
      photoUrl: profile.photoUrl ?? "",
      plan: profile.plan === "premium" ? "premium" : "standard",
      theme: profile.theme ?? "default",
    });
  }

  function submitEdit() {
    if (!editTarget) return;
    editMutation.mutate({ id: editTarget.id, fields: editForm });
  }

  return (
    <div className="container max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/admin")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-serif font-bold text-primary">Manage Profiles</h1>
        </div>
        {profiles && (
          <span className="ml-auto text-sm text-muted-foreground font-medium">
            {profiles.length} {profiles.length === 1 ? "profile" : "profiles"}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : profiles && profiles.length > 0 ? (
        <div className="space-y-3">
          {profiles.map((profile) => (
            <Card
              key={profile.id}
              className={`border-border/40 ${profile.plan === "premium" ? "border-amber-300/60 bg-amber-50/30 dark:bg-amber-950/10" : ""}`}
            >
              <CardContent className="p-4 flex items-center gap-4">
                <img
                  src={profile.photoUrl || avatarUrl(profile.fullName)}
                  alt={profile.fullName}
                  className="h-12 w-12 rounded-full object-cover flex-shrink-0 ring-2 ring-border/40"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = avatarUrl(profile.fullName);
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif font-bold text-foreground">{profile.fullName}</span>
                    <span className="text-sm text-muted-foreground">@{profile.username}</span>
                    {profile.plan === "premium" && (
                      <Badge className="bg-amber-500 text-white text-xs gap-1 py-0">
                        <Star className="h-2.5 w-2.5 fill-white" />
                        Premium
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    {profile.school && <span>{profile.school}</span>}
                    {profile.country && <span>{profile.country}</span>}
                    {profile.graduationYear && <span>Class of {profile.graduationYear}</span>}
                    <span className="flex items-center gap-1">
                      <PenLine className="h-3 w-3" />
                      {profile.signatureCount} sig{profile.signatureCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openEdit(profile)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setDeleteTarget(profile)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center border-2 border-dashed border-border/60 rounded-2xl">
          <p className="text-muted-foreground font-medium">No profiles yet.</p>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete profile?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.fullName}</strong> (@{deleteTarget?.username})
              and all {deleteTarget?.signatureCount} of their signature{deleteTarget?.signatureCount !== 1 ? "s" : ""}.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update details for @{editTarget?.username}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Plan toggle */}
            <div className="space-y-1.5">
              <Label>Board Plan</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f, plan: "standard" }))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 text-sm font-medium transition-all ${
                    editForm.plan === "standard"
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  🎓 Standard
                </button>
                <button
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f, plan: "premium" }))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 text-sm font-medium transition-all ${
                    editForm.plan === "premium"
                      ? "border-amber-500 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400"
                      : "border-border hover:border-amber-400/50"
                  }`}
                >
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  Premium
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input value={editForm.fullName} onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Secondary School / High School</Label>
                <Input
                  value={editForm.school}
                  onChange={(e) => setEditForm((f) => ({ ...f, school: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Country</Label>
                <Input
                  value={editForm.country}
                  onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Graduation Year</Label>
              <Input
                value={editForm.graduationYear}
                onChange={(e) => setEditForm((f) => ({ ...f, graduationYear: e.target.value }))}
                placeholder="e.g. 2025"
                maxLength={4}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bio</Label>
              <Textarea
                value={editForm.bio}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
                placeholder="Optional"
                className="resize-none"
                rows={3}
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Photo URL</Label>
              <Input
                value={editForm.photoUrl}
                onChange={(e) => setEditForm((f) => ({ ...f, photoUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Board Theme</Label>
              <ThemePicker
                selectedTheme={editForm.plan === "premium" ? editForm.theme : "default"}
                onSelect={(id) => setEditForm((f) => ({ ...f, theme: id }))}
                isPremium={editForm.plan === "premium"}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)} disabled={editMutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={submitEdit}
              disabled={editMutation.isPending || !editForm.fullName.trim()}
              className={editForm.plan === "premium" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}
            >
              {editMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
