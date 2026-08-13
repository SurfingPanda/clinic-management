import { Routes, Route } from "react-router-dom"
import LandingPage from "@/components/landing/LandingPage"
import LoginPage from "@/components/auth/LoginPage"
import RequireAuth from "@/components/dashboard/RequireAuth"
import RequireRole from "@/components/dashboard/RequireRole"
import DashboardLayout from "@/components/dashboard/DashboardLayout"
import DashboardEntry from "@/components/dashboard/DashboardEntry"
import Employees from "@/components/dashboard/Employees"
import EmployeeDetail from "@/components/dashboard/EmployeeDetail"
import EmployeeVisitation from "@/components/dashboard/EmployeeVisitation"
import Consultation from "@/components/dashboard/Consultation"
import BpMonitoring from "@/components/dashboard/BpMonitoring"
import IncidentReports from "@/components/dashboard/IncidentReports"
import Absenteeism from "@/components/dashboard/Absenteeism"
import Inventory from "@/components/dashboard/Inventory"
import Reports from "@/components/dashboard/Reports"
import AuditLogs from "@/components/dashboard/AuditLogs"
import Calendar from "@/components/dashboard/Calendar"
import ManageUsers from "@/components/dashboard/ManageUsers"
import AccountSettings from "@/components/dashboard/AccountSettings"
import ComingSoon from "@/components/dashboard/ComingSoon"

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardEntry />} />

        <Route element={<RequireRole role="staff" redirectTo="/dashboard/users" />}>
          <Route path="employees" element={<Employees />} />
          <Route path="employees/:id" element={<EmployeeDetail />} />
          <Route path="employee-visitation" element={<EmployeeVisitation />} />
          <Route path="consultation" element={<Consultation />} />
          <Route path="bp-monitoring" element={<BpMonitoring />} />
          <Route path="medical-certificates" element={<ComingSoon title="Medical Certificates" />} />
          <Route path="incident-reports" element={<IncidentReports />} />
          <Route path="absenteeism" element={<Absenteeism />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="reports" element={<Reports />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="calendar" element={<Calendar />} />
        </Route>

        <Route element={<RequireRole role="admin" redirectTo="/dashboard" />}>
          <Route path="users" element={<ManageUsers />} />
        </Route>

        <Route path="settings" element={<AccountSettings />} />
      </Route>
    </Routes>
  )
}

export default App
