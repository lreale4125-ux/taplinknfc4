import { useNavigate } from 'react-router-dom';
import { LogOut, ScanLine } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function DashboardLayout({ children }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Sanitizzazione: usa textContent invece di innerHTML
  const safeUsername = user?.username || 'Utente';

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
          <ScanLine /> TAPLINK
        </h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Ciao, {safeUsername}</span>
          <button 
            onClick={handleLogout} 
            className="text-gray-500 hover:text-red-600 transition"
            aria-label="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
      </nav>
      <main className="p-2 sm:p-4 lg:p-6 w-full">
        {children}
      </main>
    </div>
  );
}

