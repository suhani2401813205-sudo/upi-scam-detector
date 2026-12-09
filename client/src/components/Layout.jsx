// client/src/components/Layout.jsx
// Har page ka common frame: Navbar upar, Footer neeche, beech mein page (Outlet).
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet /> {/* yahan current route ka page aata hai */}
      </main>
      <Footer />
    </div>
  );
}
