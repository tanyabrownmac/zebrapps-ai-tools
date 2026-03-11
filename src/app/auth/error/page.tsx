import Link from "next/link";

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const error = searchParams.error;

  let errorMessage = "An authentication error occurred.";

  if (error === "AccessDenied") {
    errorMessage = "Access denied. Your account is not authorized to access the admin panel.";
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Access Denied</h1>
          <p className="text-muted-foreground">{errorMessage}</p>
        </div>

        <div className="space-y-3 pt-4">
          <p className="text-sm text-muted-foreground">
            Only authorized admin accounts can access this area.
          </p>
          <p className="text-sm text-muted-foreground">
            Contact the administrator if you believe you should have access.
          </p>
        </div>

        <div className="pt-6">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
