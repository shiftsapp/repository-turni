import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { Toaster } from "sonner";
import DashboardPage from "@/pages/DashboardPage";
import EmployeesPage from "@/pages/EmployeesPage";
import ServicesPage from "@/pages/ServicesPage";
import HolidaysPage from "@/pages/HolidaysPage";
import ShiftsPage from "@/pages/ShiftsPage";
import CalendarPage from "@/pages/CalendarPage";

const AppLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 min-h-screen p-8 md:p-10" data-testid="main-content">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout><DashboardPage /></AppLayout>} />
        <Route path="/employees" element={<AppLayout><EmployeesPage /></AppLayout>} />
        <Route path="/services" element={<AppLayout><ServicesPage /></AppLayout>} />
        <Route path="/shifts" element={<AppLayout><ShiftsPage /></AppLayout>} />
        <Route path="/holidays" element={<AppLayout><HolidaysPage /></AppLayout>} />
        <Route path="/calendar" element={<AppLayout><CalendarPage /></AppLayout>} />
      </Routes>
      <Toaster position="top-right" richColors theme="dark" />
    </BrowserRouter>
  );
}

export default App;
