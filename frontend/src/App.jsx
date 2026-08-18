import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AddIntern from "./pages/AddIntern.jsx";
import InternDetails from "./pages/InternDetails.jsx";
import VerifyIntern from "./pages/VerifyIntern.jsx";
import SecurityLetter from "./pages/SecurityLetter.jsx";
import IdCard from "./pages/IdCard.jsx";
import OfferLetter from "./pages/OfferLetter.jsx";
import Certificate from "./pages/Certificate.jsx";
import DepartmentStaff from "./pages/DepartmentStaff.jsx";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("pia_admin_token");
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/verify/:uniqueId" element={<VerifyIntern />} />

      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/add-intern" element={<ProtectedRoute><AddIntern /></ProtectedRoute>} />
      <Route path="/department-staff" element={<ProtectedRoute><DepartmentStaff /></ProtectedRoute>} />
      <Route path="/interns/:internId" element={<ProtectedRoute><InternDetails /></ProtectedRoute>} />
      <Route path="/security-letter" element={<ProtectedRoute><SecurityLetter /></ProtectedRoute>} />
      <Route path="/id-card" element={<ProtectedRoute><IdCard /></ProtectedRoute>} />
      <Route path="/offer-letter" element={<ProtectedRoute><OfferLetter /></ProtectedRoute>} />
      <Route path="/certificate" element={<ProtectedRoute><Certificate /></ProtectedRoute>} />
    </Routes>
  );
}
