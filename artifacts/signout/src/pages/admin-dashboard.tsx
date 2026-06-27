import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdmin } from "@/contexts/admin-context";
import { adminGetProfiles, adminDeleteProfile, adminUpdateProfile } from "@/lib/profiles";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Pencil, Trash2, Users, PenLine, Star, Search,
  LogOut, Plus, ShieldCheck,
} from "lucide-react";
import { PhotoUpload } from "@/components/photo-upload";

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
};

function avatarUrl(fullName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

export function AdminDashboard() {
  const { logout, getToken } = useAdmin();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [editTarget, setEditTarget] = useState<Profile | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>({
    fullName: "", school: "", country: "", bio: "",
    graduationYear: "", photoUrl: "", plan: "standard",
  });

  const token = getToken() ?? "";

  const { data: profiles, isLoading } = useQuery<Profile[]>({
    queryKey: ["admin", "profiles"],
    queryFn: () => adminGetProfiles(token),
    enabled: !!token,
  });

  const filtered = useMemo(() => {
    if (!profiles) return [];
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        (p.school ?? "").toLowerCase().includes(q) ||
        (p.country ?? "").toLowerCase().includes(q)
    );
  }, [profiles, search]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminDeleteProfile(token, id),
    onSuccess: () => {
      toast({ title: "Profile deleted", description: "Profile and all signatures removed." });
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
    });
  }

  function submitEdit() {
    if (!editTarget) return;
    editMutation.mutate({ id: editTarget.id, fields: editForm });
  }

  function handleLogout() {
    logout();
    setLocation("/");
  }

  const totalSignatures = profiles?.reduce((sum, p) => sum + p.signatureCount, 0) ?? 0;
  const premiumCount = profiles?.filter((p) => p.plan === "premium").length ?? 0;

  return (
    <div className="container max-w-5xl mx-auto px-4 py-10 space-y-8">

      {/* ── Header bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
            <ShieldCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-primary">Admin Dashboard</h1>
            <p className="text-xs text-muted-foreground">Manage all profiles</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/create">
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              New Profile
            </Button>
          </Link>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </div>

      {/* ── Stats ── */}
      {profiles && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="border-border/40">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-primary">{profiles.length}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Profiles</p>
            </CardContent>
          </Card>
          <Card className="border-border/40">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-primary">{totalSignatures}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Signatures</p>
            </CardContent>
          </Card>
          <Card className="border-amber-300/50 bg-amber-50/30 dark:bg-amber-950/10">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{premiumCount}</p>
              <p className="text-xs text-muted-foreground mt-1">Premium Boards</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Separator />

      {/* ── Search ── */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="search"
          placeholder="Search by name, username, school..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* ── Profile list ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>
            {isLoading
              ? "Loading…"
              : search
              ? `${filtered.length} of ${profiles?.length ?? 0} profiles`
              : `${profiles?.length ?? 0} profiles`}
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((profile) => {
              const isPremium = profile.plan === "premium";
              return (
                <Card
                  key={profile.id}
                  className={`border-border/40 transition-colors ${
                    isPremium ? "border-amber-300/60 bg-amber-50/20 dark:bg-amber-950/10" : ""
                  }`}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <img
                      src={profile.photoUrl || avatarUrl(profile.fullName)}
                      alt={profile.fullName}
                      className={`h-11 w-11 rounded-full object-cover flex-shrink-0 ring-2 ${
                        isPremium ? "ring-amber-400/60" : "ring-border/40"
                      }`}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = avatarUrl(profile.fullName);
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-foreground leading-tight">{profile.fullName}</span>
                        <span className="text-sm text-muted-foreground">@{profile.username}</span>
                        {isPremium && (
                          <Badge className="bg-amber-500 text-white text-[10px] gap-1 py-0 px-1.5 h-4">
                            <Star className="h-2.5 w-2.5 fill-white" />
                            Premium
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                        {profile.school && <span>{profile.school}</span>}
                        {profile.country && <span>{profile.country}</span>}
                        {profile.graduationYear && <span>Class of {profile.graduationYear}</span>}
                        <span className="flex items-center gap-0.5">
                          <PenLine className="h-3 w-3" />
                          {profile.signatureCount} sig{profile.signatureCount !== 1 ? "s" : ""}
                        </span>
                        <Link
                          href={`/@${profile.username}`}
                          className="text-primary hover:underline"
                          target="_blank"
                        >
                          View page →
                        </Link>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-8"
                        onClick={() => openEdit(profile)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="gap-1.5 h-8"
                        onClick={() => setDeleteTarget(profile)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="py-16 text-center border-2 border-dashed border-border/60 rounded-2xl">
            <p className="text-muted-foreground font-medium">
              {search ? "No profiles match your search." : "No profiles yet."}
            </p>
            {!search && (
              <Link href="/create">
                <Button variant="outline" className="mt-4 gap-2">
                  <Plus className="h-4 w-4" />
                  Create first profile
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>

      {/* ── Delete confirmation ── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this profile?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.fullName}</strong>{" "}
              (@{deleteTarget?.username}) and all{" "}
              <strong>{deleteTarget?.signatureCount}</strong> of their signature
              {deleteTarget?.signatureCount !== 1 ? "s" : ""}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Yes, delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Edit dialog ── */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Editing @{editTarget?.username}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Plan */}
            <div className="space-y-1.5">
              <Label>Board Plan</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f, plan: "standard" }))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 text-sm font-medium transition-all ${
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
                  className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 text-sm font-medium transition-all ${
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
              <Input
                value={editForm.fullName}
                onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
              />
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

            <div className="flex flex-col items-center pt-1 pb-1">
              <PhotoUpload
                currentUrl={editForm.photoUrl || null}
                onUpload={(url) => setEditForm((f) => ({ ...f, photoUrl: url }))}
                onClear={() => setEditForm((f) => ({ ...f, photoUrl: "" }))}
                size={96}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditTarget(null)}
              disabled={editMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={submitEdit}
              disabled={editMutation.isPending || !editForm.fullName.trim()}
              className={
                editForm.plan === "premium"
                  ? "bg-amber-500 hover:bg-amber-600 text-white"
                  : ""
              }
            >
              {editMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
