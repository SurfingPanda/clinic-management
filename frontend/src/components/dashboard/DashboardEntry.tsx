import { Navigate } from "react-router-dom"
import { getCurrentUser } from "@/lib/auth"
import DashboardHome from "@/components/dashboard/DashboardHome"

export default function DashboardEntry() {
  const user = getCurrentUser()

  if (user?.role === "admin") {
    return <Navigate to="/dashboard/users" replace />
  }

  return <DashboardHome />
}
