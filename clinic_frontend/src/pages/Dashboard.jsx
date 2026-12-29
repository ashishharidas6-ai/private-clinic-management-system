import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDept, setActiveDept] = useState("All");
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/doctors")
      .then((res) => setDoctors(res.data))
      .catch(() => setError("Couldn't load doctors right now."))
      .finally(() => setLoading(false));
  }, []);

  const departments = ["All", "Cardiology", "Neurology", "Pediatrics", "Orthopedics", "Dermatology", "General Medicine"];

  const filteredDoctors = doctors.filter((doc) => {
    const matchesDept = activeDept === "All" || doc.specialization?.toLowerCase().includes(activeDept.toLowerCase()) || doc.department?.toLowerCase().includes(activeDept.toLowerCase());
    const matchesQuery = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || doc.specialization?.toLowerCase().includes(searchQuery.toLowerCase()) || doc.clinicName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesQuery;
  });

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Patient Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-slate-800">
        <div className="space-y-2 relative z-10 max-w-2xl">
          <span className="bg-blue-500/20 text-blue-300 border border-blue-400/30 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest inline-block">
            Verified Patient Portal
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Welcome, {user?.name || "Patient"}</h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Select an available specialist doctor, pick a convenient 30-minute consultation slot, attach diagnostic reports, and manage your health timeline.
          </p>
        </div>

        <div className="flex gap-3 relative z-10 w-full sm:w-auto">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Patient Account</span>
              <span className="font-extrabold text-blue-400">{user?.email || "Active"}</span>
            </div>
            <div className="border-l border-slate-700 pl-4">
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Role</span>
              <span className="font-extrabold text-emerald-400">Patient</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Department Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-3 text-slate-400 text-xs"></i>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctor by name or specialty..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Department Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 text-xs font-semibold">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setActiveDept(dept)}
              className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${
                activeDept === dept
                  ? "bg-blue-600 text-white font-bold shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-rose-600 text-xs font-semibold">{error}</p>}
      {loading && <div className="text-center py-12"><div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>}

      {!loading && filteredDoctors.length === 0 && !error && (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-400">
          <i className="fa-solid fa-user-slash text-4xl mb-3"></i>
          <p className="text-xs font-bold">No doctors found matching your criteria.</p>
        </div>
      )}

      {/* Doctor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDoctors.map((doc) => (
          <div key={doc._id} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-100">
                  {doc.name.split(' ')[1] ? doc.name.split(' ')[1].charAt(0) : 'D'}
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold rounded-lg text-xs border border-amber-200/80">
                  <i className="fa-solid fa-star text-amber-400 mr-1"></i>{doc.rating || '4.9'}
                </span>
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-800">{doc.name}</h4>
                <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md inline-block mt-1">
                  {doc.specialization || doc.department || 'General'}
                </span>
                {doc.clinicName && <p className="text-xs text-slate-500 mt-1"><i className="fa-solid fa-hospital mr-1.5 text-slate-400"></i>{doc.clinicName}</p>}
              </div>

              <div className="text-xs text-slate-500 space-y-1 pt-1">
                <div><i class="fa-solid fa-briefcase mr-2 text-slate-400"></i> Experience: {doc.experienceYears || 10} Years</div>
                <div><i class="fa-solid fa-calendar-week mr-2 text-slate-400"></i> {doc.workingHours?.map(w => `${w.day} ${w.start}-${w.end}`).join(', ') || 'Mon - Fri'}</div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Consultation Fee</span>
                <span className="text-base font-extrabold text-slate-800">${doc.fee || 100}.00</span>
              </div>
              <button
                onClick={() => navigate(`/doctors/${doc._id}`)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition flex items-center gap-1.5"
              >
                Book Slot <i class="fa-solid fa-chevron-right text-[10px]"></i>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
