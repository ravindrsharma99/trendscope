import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  if (!(await getAdminSession())) redirect("/admin/login");

  return (
    <div className="min-h-[80vh] border-b border-line bg-canvas">
      <div className="border-b border-line bg-panel/50">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 text-ink">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <span className="font-semibold text-ink">Operations console</span>
            <span className="hidden text-muted sm:inline">/ internal</span>
          </div>
          <Link
            href="/trends/world"
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to public site
          </Link>
        </div>
      </div>
      {children}
    </div>
  );
}
