import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Reception from './pages/Reception'
import OPD from './pages/OPD'
import IPD from './pages/IPD'
import Prescription from './pages/Prescription'
import Lab from './pages/Lab'
import Pharmacy from './pages/Pharmacy'
import Billing from './pages/Billing'
import Staff from './pages/Staff'
import { LoadingSpinner } from './components/UI'

function ProtectedRoute({ children }) {
  const { user, loading } = useApp()
  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}><LoadingSpinner text="Authenticating…" /></div>
  if (!user) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

export default function App() {
  const { user, loading } = useApp()

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <LoadingSpinner text="Loading MediCare HMS…" />
    </div>
  )

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/reception" element={<ProtectedRoute><Reception /></ProtectedRoute>} />
      <Route path="/opd" element={<ProtectedRoute><OPD /></ProtectedRoute>} />
      <Route path="/ipd" element={<ProtectedRoute><IPD /></ProtectedRoute>} />
      <Route path="/prescription" element={<ProtectedRoute><Prescription /></ProtectedRoute>} />
      <Route path="/lab" element={<ProtectedRoute><Lab /></ProtectedRoute>} />
      <Route path="/pharmacy" element={<ProtectedRoute><Pharmacy /></ProtectedRoute>} />
      <Route path="/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute><Staff /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
