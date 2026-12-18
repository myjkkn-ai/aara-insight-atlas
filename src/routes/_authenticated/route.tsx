import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      const isProductUpload = location.pathname === "/entrepreneur/products" && location.href.includes("upload=1");
      throw redirect({ to: "/auth", search: isProductUpload ? { returnTo: "product-upload" } : {} });
    }
  },
  component: () => <Outlet />,
});