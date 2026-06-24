import { supabase } from "./supabase";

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
