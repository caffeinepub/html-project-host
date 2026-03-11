import { Toaster } from "@/components/ui/sonner";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import UploadPage from "./pages/Upload";
import ViewerPage from "./pages/Viewer";

// Initialize dark mode on first load
if (typeof window !== "undefined") {
  const saved = localStorage.getItem("theme");
  const dark = saved ? saved === "dark" : true;
  if (dark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <Outlet />
      <Toaster />
      <footer className="border-t border-border mt-12 py-4">
        <div className="container mx-auto px-4">
          <p className="font-mono text-[10px] text-muted-foreground text-center">
            &copy; {new Date().getFullYear()}. Built with ❤ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Dashboard,
});

const uploadRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/upload",
  component: UploadPage,
});

const viewerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/view/$projectId",
  component: ViewerPage,
});

const routeTree = rootRoute.addChildren([indexRoute, uploadRoute, viewerRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
