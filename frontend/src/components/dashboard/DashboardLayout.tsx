import { Outlet, useNavigate } from "react-router-dom"
import DashboardNavbar from "@/components/dashboard/DashboardNavbar"
import { logout } from "@/lib/auth"

export default function DashboardLayout() {
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate("/login")
  }

  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <DashboardNavbar onLogout={handleLogout} />

      <main className="flex flex-1 flex-col px-4 py-10 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
