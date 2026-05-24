import type { User } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"
import type { Profile, UserRole } from "@/types"

type AuthProfile = Pick<Profile, "id" | "full_name" | "role">

async function createFallbackProfile(user: User) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      full_name:
        typeof user.user_metadata.full_name === "string"
          ? user.user_metadata.full_name
          : null,
      phone: null,
      address: null,
      role: "customer" satisfies UserRole,
    })
    .select("id, full_name, role")
    .single()

  if (error) {
    throw new Error(
      error.message || "Gagal menyiapkan profil pengguna di database."
    )
  }

  return data as AuthProfile
}

export async function getCurrentAuthProfile() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      user: null,
      profile: null,
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle()

  return {
    user,
    profile:
      (profile as AuthProfile | null) ?? (await createFallbackProfile(user)),
  }
}
