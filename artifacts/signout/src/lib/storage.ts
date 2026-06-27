import { supabase } from "./supabase";

const BUCKET = "profile-images";
const MAX_SIZE_MB = 5;

export async function uploadProfilePhoto(file: File): Promise<string> {
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`Image must be smaller than ${MAX_SIZE_MB} MB.`);
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are allowed.");
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `profile-photos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });

  if (error) {
    if (
      error.message.toLowerCase().includes("bucket") ||
      error.message.toLowerCase().includes("not found") ||
      (error as { statusCode?: string }).statusCode === "404"
    ) {
      throw new Error(
        'Photo storage is not set up yet. Please create a public Supabase Storage bucket named "profile-images".'
      );
    }
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
