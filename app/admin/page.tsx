import type { Metadata } from "next";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import AdminLoginForm from "./AdminLoginForm";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Admin | Qira Store",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return <AdminLoginForm />;
  }

  return <AdminDashboard />;
}
