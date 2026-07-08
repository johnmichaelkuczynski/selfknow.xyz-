import {
  Switch,
  Route,
  Router as WouterRouter,
} from "wouter";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { useAuthUser } from "@/hooks/useAuthUser";
import SignIn from "@/pages/SignIn";
import Dashboard from "@/pages/Dashboard";
import Diagnostics from "@/pages/Diagnostics";
import UnitView from "@/pages/UnitView";
import LectureView from "@/pages/LectureView";
import AssignmentDetail from "@/pages/AssignmentDetail";
import AttemptsList from "@/pages/AttemptsList";
import AttemptRunner from "@/pages/AttemptRunner";
import Progress from "@/pages/Progress";
import Profile from "@/pages/Profile";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function AuthGate() {
  const { data, isLoading } = useAuthUser();

  if (isLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data?.authenticated) {
    return <SignIn />;
  }

  return (
    <Layout user={data.user}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/diagnostics" component={Diagnostics} />
        <Route path="/units/:unitNumber" component={UnitView} />
        <Route path="/lectures/:lectureId" component={LectureView} />
        <Route path="/assignments/:assignmentId" component={AssignmentDetail} />
        <Route path="/attempts" component={AttemptsList} />
        <Route path="/attempts/:attemptId" component={AttemptRunner} />
        <Route path="/profile" component={Profile} />
        <Route path="/progress" component={Progress} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthGate />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
