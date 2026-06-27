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
import { AdminProfiles } from "@/pages/admin-profiles";

const queryClient = new QueryClient();

function ProtectedAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin, isVerifying } = useAdmin();
  if (isVerifying) return null;
  if (!isAdmin) return <Redirect to="/admin" />;
  return <>{children}</>;
}

function Router() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/admin" component={AdminLogin} />
          <Route path="/admin/profiles">
            <ProtectedAdmin>
              <AdminProfiles />
            </ProtectedAdmin>
          </Route>
          <Route path="/create">
            <ProtectedAdmin>
              <CreateProfile />
            </ProtectedAdmin>
          </Route>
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
