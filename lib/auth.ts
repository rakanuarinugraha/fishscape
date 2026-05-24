import type { User } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"
import type { Profile, UserRole } from "@/types"

type AuthProfile = Pick<
  Profile,
  "id" | "full_name" | "phone" | "address" | "role"
>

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
    .select("id, full_name, phone, address, role")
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
  let user: User | null = null

  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch (error) {
    console.warn("Supabase auth fetch failed:", error)

    return {
      user: null,
      profile: null,
    }
  }

  if (!user) {
    return {
      user: null,
      profile: null,
    }
  }

  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, phone, address, role")
      .eq("id", user.id)
      .maybeSingle()

    return {
      user,
      profile:
        (profile as AuthProfile | null) ?? (await createFallbackProfile(user)),
    }
  } catch (error) {
    console.warn("Supabase profile fetch failed:", error)

    return {
      user,
      profile: null,
    }
  }
}
