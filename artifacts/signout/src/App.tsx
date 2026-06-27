import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { AdminProvider, useAdmin } from "@/contexts/admin-context";
import NotFound from "@/pages/not-found";
import { Header } from "@/components/header";
import { Home } from "@/pages/home";
import { CreateProfile } from "@/pages/create-profile";
import { UserSignaturePage } from "@/pages/user-signature-page";
import { AdminLogin } from "@/pages/admin-login";
import { AdminDashboard } from "@/pages/admin-dashboard";

const queryClient = new QueryClient();

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin, isVerifying } = useAdmin();
  if (isVerifying) return null;
  if (!isAdmin) return <Redirect to="/admin/login" />;
  return <>{children}</>;
}

function Router() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Switch>
          {/* Public routes */}
          <Route path="/" component={Home} />
          <Route path="/admin/login" component={AdminLogin} />

          {/* Protected admin routes */}
          <Route path="/admin">
            <RequireAdmin>
              <AdminDashboard />
            </RequireAdmin>
          </Route>
          <Route path="/create">
            <RequireAdmin>
              <CreateProfile />
            </RequireAdmin>
          </Route>

          {/* Legacy redirect — old /admin/profiles URL */}
          <Route path="/admin/profiles">
            <Redirect to="/admin" />
          </Route>

          {/* Public profile pages */}
          <Route path="/:username" component={UserSignaturePage} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AdminProvider>
              <Router />
            </AdminProvider>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
