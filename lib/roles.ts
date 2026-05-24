import type { UserRole } from "@/types"

export function canManageProducts(role: UserRole | null | undefined) {
  return role === "seller" || role === "admin"
}

export function canReviewSellerRequests(role: UserRole | null | undefined) {
  return role === "admin"
}

export function getDefaultRouteForRole(role: UserRole | null | undefined) {
  if (role === "admin") {
    return "/admin"
  }

  if (role === "seller") {
    return "/dashboard"
  }

  return "/"
}
