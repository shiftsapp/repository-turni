import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { Toaster } from "sonner";
import DashboardPage from "@/pages/DashboardPage";
import EmployeesPage from "@/pages/EmployeesPage";
import ServicesPage from "@/pages/ServicesPage";
import CdcPage from "@/pages/CdcPage";
import HolidaysPage from "@/pages/HolidaysPage";
import ShiftsPage from "@/pages/ShiftsPage";
import AbsencesPage from "@/pages/AbsencesPage";
import ShiftTypesPage from "@/pages/ShiftTypesPage";
import CalendarPage from "@/pages/CalendarPage";
import ThemePage from "@/pages/ThemePage";
import ReportPage from "@/pages/ReportPage";
import { ThemeProvider, useTheme } from "@/components/ThemeProvider";

const ThemedToaster = () => {
  const { theme } = useTheme();
  return <Toaster position="top-right" richColors theme={theme} />;
};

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
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
        <Route path="/" element={<AppLayout><DashboardPage /></AppLayout>} />
        <Route path="/anagrafiche/cdc" element={<AppLayout><CdcPage /></AppLayout>} />
        <Route path="/anagrafiche/servizi" element={<AppLayout><ServicesPage /></AppLayout>} />
        <Route path="/anagrafiche/dipendenti" element={<AppLayout><EmployeesPage /></AppLayout>} />
        <Route path="/anagrafiche/turni" element={<AppLayout><ShiftTypesPage /></AppLayout>} />
        <Route path="/shifts" element={<AppLayout><ShiftsPage /></AppLayout>} />
        <Route path="/absences" element={<AppLayout><AbsencesPage /></AppLayout>} />
        <Route path="/holidays" element={<AppLayout><HolidaysPage /></AppLayout>} />
        <Route path="/calendar" element={<AppLayout><CalendarPage /></AppLayout>} />
        <Route path="/theme" element={<AppLayout><ThemePage /></AppLayout>} />
        <Route path="/report" element={<AppLayout><ReportPage /></AppLayout>} />
        {/* Redirect vecchi path */}
        <Route path="/employees" element={<Navigate to="/anagrafiche/dipendenti" replace />} />
        <Route path="/services" element={<Navigate to="/anagrafiche/servizi" replace />} />
      </Routes>
      <ThemedToaster />
    </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
