import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AiOutlineHome } from "react-icons/ai";
import { FiSettings, FiLogOut } from "react-icons/fi";

export function MenuAdmin() {
  const Item = ({ to, Icon, label, end }: { to: string; Icon: any; label: string; end?: boolean }) => (
    <NavLink to={to} end={end} className="block">
      {({ isActive }: { isActive: boolean }) => (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-lg ${isActive ? "bg-teal-50" : "hover:bg-gray-50"}`}>
          <span className={`${isActive ? "text-teal-600" : "text-gray-500"} inline-block w-6 text-center`}>
            <Icon />
          </span>
          <span className={`${isActive ? "text-teal-700 font-medium" : "text-gray-700"} text-sm`}>{label}</span>
        </div>
      )}
    </NavLink>
  );

  return (
    <aside className="fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200 shadow-sm">
      <div className="px-6 py-5 border-b">
        <h2 className="text-2xl font-extrabold text-teal-600">IntegraMed</h2>
      </div>

      <nav className="px-2 py-4 space-y-2">
        <Item to="/admin" Icon={AiOutlineHome} label="Início" end />

        <div className="block">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50`}>
            <span className={`text-gray-500 inline-block w-6 text-center`}>
              <FiSettings />
            </span>
            <span className={`text-gray-700 text-sm`}>Configurações</span>
          </div>
        </div>
      </nav>

      <LogoutArea />
    </aside>
  );
}

function LogoutArea() {
  const navigate = useNavigate();

  function handleLogout() {
    // Clear common auth keys used in the app
    try {
      localStorage.removeItem("auth");
      localStorage.removeItem("token");
      localStorage.removeItem("medico");
      localStorage.removeItem("usuario");
    } catch (err) {
      // ignore
    }

    // redirect to admin login
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="absolute bottom-6 left-0 w-full px-4">
      <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 text-gray-700">
        <FiLogOut className="w-5 h-5 text-gray-500" />
        <span className="text-sm">Sair do Sistema</span>
      </button>
    </div>
  );
}

export default MenuAdmin;
