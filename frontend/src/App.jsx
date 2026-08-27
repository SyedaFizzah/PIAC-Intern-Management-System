import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AddIntern from "./pages/AddIntern.jsx";
import InternDetails from "./pages/InternDetails.jsx";
import VerifyIntern from "./pages/VerifyIntern.jsx";
import DepartmentStaff from "./pages/Departments.jsx";
import SecurityLetter from "./pages/SecurityLetter.jsx";
import IdCard from "./pages/IdCard.jsx";
import OfferLetter from "./pages/OfferLetter.jsx";
import Certificate from "./pages/Certificate.jsx";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("pia_admin_token");
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify/:uniqueId" element={<VerifyIntern />} />

      {/* Admin */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/add-intern"
        element={
          <ProtectedRoute>
            <AddIntern />
          </ProtectedRoute>
        }
      />
      <Route
        path="/interns/:internId"
        element={
          <ProtectedRoute>
            <InternDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/department-staff"
        element={
          <ProtectedRoute>
            <DepartmentStaff />
          </ProtectedRoute>
        }
      />
      <Route
        path="/department-staff/:departmentId"
        element={
          <ProtectedRoute>
            <DepartmentStaff />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security-letter"
        element={
          <ProtectedRoute>
            <SecurityLetter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/id-card"
        element={
          <ProtectedRoute>
            <IdCard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/offer-letter"
        element={
          <ProtectedRoute>
            <OfferLetter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/certificate"
        element={
          <ProtectedRoute>
            <Certificate />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
