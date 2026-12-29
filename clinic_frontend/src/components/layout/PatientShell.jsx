import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function PatientShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: "Find Doctors", icon: "fa-user-doctor" },
    { to: "/appointments", label: "Appointment History", icon: "fa-clock-rotate-left" },
    { to: "/profile", label: "My Profile", icon: "fa-user-gear" },
  ];

  return (
    <div className="h-full text-slate-800 bg-slate-50 flex flex-col antialiased min-h-screen">
      {/* Header */}
      <header className="bg-slate-900/95 backdrop-blur-md text-white sticky top-0 z-40 shadow-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/dashboard")}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <i className="fa-solid fa-heart-pulse text-xl"></i>
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">AuraCare</span>
                <span className="text-[10px] text-blue-400 font-bold block -mt-1 tracking-widest uppercase">Patient Portal</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="hidden md:flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-semibold">
              {navItems.map((item) => {
                const isActive = location.pathname === item.to || (item.to === "/dashboard" && location.pathname.startsWith("/doctors"));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
                      isActive
                        ? 'text-white bg-blue-600 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <i className={`fa-solid ${item.icon}`}></i> {item.label}
                  </Link>
                );
              })}
            </div>

            {/* User Session Badge & Logout */}
            <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-white">{user?.name || "Patient"}</div>
                <div className="text-[10px] text-slate-400">{user?.email || "patient@auracare.com"}</div>
              </div>
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm border-2 border-blue-400/40">
                {user?.name ? user.name.charAt(0).toUpperCase() : "P"}
              </div>
              <button
                onClick={async () => { await logout(); navigate("/login"); }}
                title="Logout"
                className="p-2 text-slate-400 hover:text-rose-400 transition rounded-lg hover:bg-slate-800/80"
              >
                <i className="fa-solid fa-right-from-bracket text-sm"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
