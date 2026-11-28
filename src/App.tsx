import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { config } from './config';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CalendarProvider } from './context/CalendarContext';
import { EventEditorProvider } from './context/EventEditorContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AgendaPage } from './pages/AgendaPage';
import { CalendarPage } from './pages/CalendarPage';
import { FamilyPage } from './pages/FamilyPage';
import { LoginPage } from './pages/LoginPage';
import { SettingsPage } from './pages/SettingsPage';

/** The in-chat preview runs inside a sandboxed frame, so it keeps routes in memory instead of the URL. */
const Router = config.isPreview ? MemoryRouter : BrowserRouter;

function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash" aria-busy="true" />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <CalendarProvider>
      <EventEditorProvider>
        <AppShell />
      </EventEditorProvider>
    </CalendarProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<RequireAuth />}>
                <Route index element={<CalendarPage />} />
                <Route path="agenda" element={<AgendaPage />} />
                <Route path="family" element={<FamilyPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
