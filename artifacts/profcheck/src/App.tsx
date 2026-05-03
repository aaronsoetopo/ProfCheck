import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/lib/store";
import { ThemeProvider } from "@/lib/theme";
import Home from "@/pages/home";
import Professor from "@/pages/professor";
import Compare from "@/pages/compare";
import CompareResult from "@/pages/compare-result";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/professor" component={Professor} />
      <Route path="/compare" component={Compare} />
      <Route path="/compare/result" component={CompareResult} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <StoreProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </StoreProvider>
    </ThemeProvider>
  );
}

export default App;
