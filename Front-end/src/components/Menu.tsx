import { IoExitOutline, IoHomeOutline, IoCalendarOutline, IoDocumentTextOutline, IoBarChartOutline, IoSettingsOutline } from "react-icons/io5"
import { FaUsers } from "react-icons/fa6"
import { Link, useNavigate, useLocation } from "react-router-dom"

export function MenuLateral() {
  const navigate = useNavigate()
  const location = useLocation()

  // Detectar o tipo de usuário para redirecionar para a home correta
  const getHomeRoute = () => {
    const auth = localStorage.getItem('auth')
    if (auth) {
      const { tipo } = JSON.parse(auth)
      const tipoUpper = tipo?.toUpperCase()?.trim()
      return tipoUpper === 'RECEPCIONISTA' ? '/home-recepcionista' : '/home'
    }
    return '/home'
  }

  function adminSair() {
    if (confirm("Confirma Saída?")) {
      localStorage.removeItem('auth')
      localStorage.removeItem('token')
      localStorage.removeItem('medico')
      navigate("/login", { replace: true })
    }
  }

  const isActive = (path: string) => location.pathname === path

  return (
    <aside id="default-sidebar" className="fixed top-0 left-0 z-40 w-64 h-screen bg-white border-r border-gray-200 transition-transform -translate-x-full sm:translate-x-0" aria-label="Sidebar">
      <div className="h-full flex flex-col">
        {/* Logo/Header */}
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-teal-600">IntegraMed</h1>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 px-3 py-6 overflow-y-auto">
          <ul className="space-y-1">
            <li>
              <Link 
                to={getHomeRoute()} 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/home') || isActive('/home-recepcionista')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <IoHomeOutline className="text-xl" />
                <span className="font-medium">Início</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/pacientes" 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/pacientes')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <FaUsers className="text-xl" />
                <span className="font-medium">Pacientes</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/calendario" 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/calendario')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <IoCalendarOutline className="text-xl" />
                <span className="font-medium">Agenda</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/prescricoes" 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/prescricoes')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <IoDocumentTextOutline className="text-xl" />
                <span className="font-medium">Prescrições</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/relatorio" 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/relatorio')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <IoBarChartOutline className="text-xl" />
                <span className="font-medium">Relatórios</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/configuracoes" 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive('/configuracoes')
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <IoSettingsOutline className="text-xl" />
                <span className="font-medium">Configurações</span>
              </Link>
            </li>
          </ul>
        </nav>

        {/* Logout Button */}
        <div className="p-3 border-t border-gray-200">
          <button 
            onClick={adminSair}
            className="flex items-center gap-3 px-4 py-3 rounded-lg w-full text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <IoExitOutline className="text-xl" />
            <span className="font-medium">Sair do Sistema</span>
          </button>
        </div>
      </div>
    </aside>
  )
}