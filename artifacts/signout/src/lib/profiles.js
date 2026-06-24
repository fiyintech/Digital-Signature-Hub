import { supabase } from "./supabase";

export async function searchProfiles(query) {
  let q = supabase
    .from("profiles")
    .select("id, full_name, username, school, country, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  if (query && query.trim()) {
    const term = query.trim();
    q = q.or(
      `full_name.ilike.%${term}%,username.ilike.%${term}%,school.ilike.%${term}%`
    );
  }

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function checkUsernameAvailable(username) {
  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data === null;
}

export async function getProfile(username) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, username, school, country, bio, created_at")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function createProfile({ fullName, username, school, country, bio }) {
  const { data, error } = await supabase
    .from("profiles")
    .insert({
      full_name: fullName,
      username: username.toLowerCase(),
      school: school || null,
      country: country || null,
      bio: bio || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Username already taken");
    }
    throw new Error(error.message);
  }

  return data;
}
