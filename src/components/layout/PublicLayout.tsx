import { Outlet } from "react-router-dom";
import { PublicHeader } from "./PublicHeader";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-creme">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
