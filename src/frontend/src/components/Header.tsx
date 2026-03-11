import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "@tanstack/react-router";
import { Upload } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import LoginButton from "./LoginButton";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  const { identity } = useInternetIdentity();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="container mx-auto flex h-12 items-center justify-between px-4">
        <Link
          to="/"
          data-ocid="nav.link"
          className="flex items-center gap-2 group"
        >
          <div className="flex items-center gap-1 font-mono text-sm font-semibold text-primary">
            <span className="text-muted-foreground">~/</span>
            <span>html.host</span>
            <span className="cursor-blink text-primary">_</span>
          </div>
        </Link>

        <nav className="flex items-center gap-2">
          {identity && (
            <Button
              size="sm"
              className="font-mono text-xs h-7 gap-1.5"
              onClick={() => navigate({ to: "/upload" })}
              data-ocid="nav.upload_button"
            >
              <Upload className="h-3 w-3" />
              new project
            </Button>
          )}
          <ThemeToggle />
          <LoginButton />
        </nav>
      </div>
    </header>
  );
}
