import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, LogIn, LogOut } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function LoginButton() {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const queryClient = useQueryClient();

  const isAuthenticated = !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
    } else {
      try {
        await login();
      } catch (error: any) {
        if (error.message === "User is already authenticated") {
          await clear();
          setTimeout(() => login(), 300);
        }
      }
    }
  };

  return (
    <Button
      onClick={handleAuth}
      disabled={isLoggingIn}
      variant={isAuthenticated ? "outline" : "default"}
      size="sm"
      className="font-mono text-xs"
      data-ocid="auth.button"
    >
      {isLoggingIn ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : isAuthenticated ? (
        <LogOut className="h-3 w-3" />
      ) : (
        <LogIn className="h-3 w-3" />
      )}
      {isLoggingIn
        ? "connecting..."
        : isAuthenticated
          ? "disconnect"
          : "connect"}
    </Button>
  );
}
