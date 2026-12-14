import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { RequireAuth, RequireAdmin } from "@/components/auth/RequireAuth";
import { MenuPage } from "@/pages/public/MenuPage";
import { ForbiddenPage } from "@/pages/public/ForbiddenPage";
import { NotFoundPage } from "@/pages/public/NotFoundPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { AccountPage } from "@/pages/client/AccountPage";
import { CheckoutPage } from "@/pages/client/CheckoutPage";
import { OrderStatusPage } from "@/pages/client/OrderStatusPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminProductsPage } from "@/pages/admin/AdminProductsPage";
import { AdminKanbanPage } from "@/pages/admin/AdminKanbanPage";
import { AdminReportsPage } from "@/pages/admin/AdminReportsPage";
import { AdminWhatsAppPage } from "@/pages/admin/AdminWhatsAppPage";
import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />

        <Route element={<PublicLayout />}>
          <Route path="/" element={<MenuPage />} />
          <Route path="/cardapio" element={<Navigate to="/" replace />} />
          <Route path="/acesso-negado" element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/minha-conta" element={<AccountPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pedido/:id" element={<OrderStatusPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="pedidos" element={<AdminKanbanPage />} />
            <Route path="kanban" element={<Navigate to="/admin/pedidos" replace />} />
            <Route path="produtos" element={<AdminProductsPage />} />
            <Route path="relatorios" element={<AdminReportsPage />} />
            <Route path="reports" element={<Navigate to="/admin/relatorios" replace />} />
            <Route path="whatsapp" element={<AdminWhatsAppPage />} />
            <Route path="configuracoes" element={<AdminSettingsPage />} />
            <Route path="settings" element={<Navigate to="/admin/configuracoes" replace />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
