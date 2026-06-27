import { useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { uploadProfilePhoto } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";

interface PhotoUploadProps {
  currentUrl?: string | null;
  onUpload: (url: string) => void;
  onClear: () => void;
  size?: number;
}

function avatarUrl(seed: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=1e3a5f&fontColor=ffffff&radius=50`;
}

export function PhotoUpload({
  currentUrl,
  onUpload,
  onClear,
  size = 112,
}: PhotoUploadProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const displayUrl = previewUrl || currentUrl;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show local preview immediately
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setUploading(true);

    try {
      const publicUrl = await uploadProfilePhoto(file);
      URL.revokeObjectURL(objectUrl);
      setPreviewUrl(null);
      onUpload(publicUrl);
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setPreviewUrl(null);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description:
          err instanceof Error ? err.message : "Could not upload photo.",
      });
    } finally {
      setUploading(false);
      // Reset input so same file can be re-selected
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    setPreviewUrl(null);
    onClear();
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Avatar circle */}
        <img
          src={displayUrl || avatarUrl("?")}
          alt="Profile photo"
          className="rounded-full object-cover w-full h-full ring-4 ring-border/40"
          onError={(e) => {
            (e.target as HTMLImageElement).src = avatarUrl("?");
          }}
        />

        {/* Upload overlay button */}
        <button
          type="button"
          onClick={() => !uploading && inputRef.current?.click()}
          disabled={uploading}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 hover:opacity-100 transition-opacity duration-200 cursor-pointer disabled:cursor-not-allowed"
          aria-label="Upload photo"
        >
          {uploading ? (
            <Loader2 className="h-7 w-7 text-white animate-spin" />
          ) : (
            <Camera className="h-7 w-7 text-white drop-shadow" />
          )}
        </button>

        {/* Clear button — only shown when a photo is set */}
        {displayUrl && !uploading && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90 transition-colors"
            aria-label="Remove photo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Text button below the avatar */}
      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        className="text-sm font-medium text-primary hover:underline underline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
      >
        {uploading
          ? "Uploading…"
          : displayUrl
          ? "Change photo"
          : "Upload photo"}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
