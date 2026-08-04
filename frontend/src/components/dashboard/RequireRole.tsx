import { Navigate, Outlet } from "react-router-dom"
import { getCurrentUser, type UserRole } from "@/lib/auth"

export default function RequireRole({ role, redirectTo }: { role: UserRole; redirectTo: string }) {
  const user = getCurrentUser()

  if (user?.role !== role) {
    return <Navigate to={redirectTo} replace />
  }

  return <Outlet />
}
