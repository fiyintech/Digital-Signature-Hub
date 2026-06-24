import { supabase } from "./supabase";

export async function getSignatures(username) {
  const { data, error } = await supabase
    .from("signatures")
    .select("id, signer_name, message, signature_data_url, created_at")
    .eq("profile_username", username.toLowerCase())
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createSignature(username, { signerName, message, signatureDataUrl }) {
  const { data, error } = await supabase
    .from("signatures")
    .insert({
      profile_username: username.toLowerCase(),
      signer_name: signerName,
      message: message || null,
      signature_data_url: signatureDataUrl,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}
