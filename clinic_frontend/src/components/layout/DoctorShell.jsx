import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function DoctorShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/doctor/dashboard", label: "Appointments & Queue", icon: "fa-user-clock" },
    { to: "/public/doctors/search", label: "Find Doctors", icon: "fa-user-doctor" },
  ];

  return (
    <div className="h-full text-slate-100 bg-slate-900 flex flex-col antialiased min-h-screen">
      {/* Glass Header */}
      <header className="bg-slate-900/95 backdrop-blur-md text-white sticky top-0 z-40 shadow-2xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/doctor/dashboard")}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 font-black">
                <i className="fa-solid fa-stethoscope text-xl"></i>
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-emerald-300 bg-clip-text text-transparent">AuraCare</span>
                <span className="text-[10px] text-emerald-400 font-bold block -mt-1 tracking-widest uppercase">Physician Workspace</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="hidden md:flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-semibold">
              {navItems.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
                      isActive
                        ? 'text-white bg-emerald-600 shadow'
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
                <div className="text-xs font-bold text-white">Dr. {user?.name || "Doctor"}</div>
                <div className="text-[10px] text-emerald-400 font-medium">Specialist Physician</div>
              </div>
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm border-2 border-emerald-400/40">
                {user?.name ? user.name.charAt(0).toUpperCase() : "D"}
              </div>
              <button
                onClick={async () => { await logout(); navigate("/login"); }}
                title="Logout"
                className="p-2 text-slate-400 hover:text-rose-400 transition rounded-lg hover:bg-slate-800"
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
