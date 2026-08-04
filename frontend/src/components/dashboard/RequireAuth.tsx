import { useEffect, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { isAuthenticated } from "@/lib/auth"

export default function RequireAuth({ children }: { children: ReactNode }) {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login", { replace: true })
    }
  }, [navigate])

  if (!isAuthenticated()) {
    return null
  }

  return <>{children}</>
}
