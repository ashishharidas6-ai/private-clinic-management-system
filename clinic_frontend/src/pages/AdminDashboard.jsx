import { useEffect, useState } from "react";
import api from "../api/client";

const EMPTY_DOCTOR = {
  name: "",
  specialization: "",
  clinicName: "",
  bio: "",
  fee: "",
  experienceYears: "",
  slotDurationMinutes: 30,
  day: "Monday",
  start: "10:00",
  end: "17:00",
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const STAT_CARDS = [
  { key: "totalDoctors", label: "Total Doctors" },
  { key: "activeDoctors", label: "Active Doctors" },
  { key: "totalPatients", label: "Patients" },
  { key: "totalAppointments", label: "Total Appointments" },
  { key: "todayAppointments", label: "Today's Appointments" },
  { key: "cancelledToday", label: "Cancelled Today" },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  // Doctor create / edit form
  const [editingId, setEditingId] = useState(null);
  const [doctorForm, setDoctorForm] = useState(EMPTY_DOCTOR);
  // Link user email per doctor id
  const [linkEmails, setLinkEmails] = useState({});

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    try {
      const [statsRes, docsRes, usersRes, logsRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/doctors"),
        api.get("/admin/users"),
        api.get("/admin/audit-logs"),
      ]);
      setStats(statsRes.data);
      setDoctors(docsRes.data);
      setUsers(usersRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't load admin data." });
    } finally {
      setLoading(false);
    }
  }

  async function refreshAfterChange() {
    // Reload stats, doctors and logs after a change. Keep the current tab.
    try {
      const [statsRes, docsRes, logsRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/doctors"),
        api.get("/admin/audit-logs"),
      ]);
      setStats(statsRes.data);
      setDoctors(docsRes.data);
      setLogs(logsRes.data);
    } catch {
      // Ignore refresh errors. The success message is already shown.
    }
  }

  function startEdit(doctor) {
    setEditingId(doctor._id);
    setDoctorForm({
      name: doctor.name || "",
      specialization: doctor.specialization || "",
      clinicName: doctor.clinicName || "",
      bio: doctor.bio || "",
      fee: doctor.fee ?? "",
      experienceYears: doctor.experienceYears ?? "",
      slotDurationMinutes: doctor.slotDurationMinutes || 30,
      day: doctor.workingHours?.[0]?.day || "Monday",
      start: doctor.workingHours?.[0]?.start || "10:00",
      end: doctor.workingHours?.[0]?.end || "17:00",
    });
    setTab("doctors");
  }

  function resetDoctorForm() {
    setEditingId(null);
    setDoctorForm(EMPTY_DOCTOR);
  }

  async function handleSaveDoctor(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    const payload = {
      name: doctorForm.name.trim(),
      specialization: doctorForm.specialization.trim(),
      clinicName: doctorForm.clinicName.trim(),
      bio: doctorForm.bio.trim(),
      fee: Number(doctorForm.fee) || 0,
      experienceYears: Number(doctorForm.experienceYears) || 0,
      slotDurationMinutes: Number(doctorForm.slotDurationMinutes) || 30,
    };

    // Working hours are set on create. Edit keeps the existing schedule.
    if (!editingId) {
      payload.workingHours = [
        { day: doctorForm.day, start: doctorForm.start, end: doctorForm.end },
      ];
    }

    try {
      if (editingId) {
        await api.patch(`/admin/doctors/${editingId}`, payload);
        setMessage({ type: "success", text: `Doctor ${payload.name} updated.` });
      } else {
        await api.post("/admin/doctors", payload);
        setMessage({ type: "success", text: `Doctor ${payload.name} created.` });
      }
      resetDoctorForm();
      await refreshAfterChange();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't save doctor." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivate(doctor) {
    if (!confirm(`Deactivate ${doctor.name}? Patients will not see this doctor.`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.patch(`/admin/doctors/${doctor._id}/deactivate`);
      setMessage({ type: "success", text: `${doctor.name} deactivated.` });
      await refreshAfterChange();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't deactivate doctor." });
    } finally {
      setBusy(false);
    }
  }

  async function handleLinkUser(doctor) {
    const email = (linkEmails[doctor._id] || "").trim();
    if (!email) {
      setMessage({ type: "error", text: "Enter the user email to link." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api.patch(`/admin/doctors/${doctor._id}/link-user`, { email });
      setMessage({ type: "success", text: `Linked ${email} to ${doctor.name}.` });
      setLinkEmails((prev) => ({ ...prev, [doctor._id]: "" }));
      await loadAll();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't link user." });
    } finally {
      setBusy(false);
    }
  }

  async function handleStaffRole(user, role) {
    setBusy(true);
    setMessage(null);
    try {
      await api.patch(`/admin/staff/${user._id}/role`, { role });
      setMessage({ type: "success", text: `${user.name || user.email} is now ${role}.` });
      setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, role } : u)));
      await refreshAfterChange();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't update role." });
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateSlots() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.post("/admin/generate-slots");
      setMessage({
        type: "success",
        text: `Slot generation complete: ${res.data.newSlots} new slot(s) for ${res.data.doctorsProcessed} doctor(s).`,
      });
      await refreshAfterChange();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Slot generation failed." });
    } finally {
      setBusy(false);
    }
  }

  const staff = users.filter((u) => u.role === "staff" || u.role === "manager");

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-800/90 to-amber-950/40 rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest inline-block">
            Clinic Operations Center
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">System Control & Operations</h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Manage clinical staff, view live appointment statistics, and monitor system activity logs across all AuraCare portals.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700 w-fit text-xs font-semibold flex-wrap">
        {[
          { id: "overview", label: "Overview", icon: "fa-chart-line" },
          { id: "doctors", label: "Doctors", icon: "fa-user-doctor" },
          { id: "staff", label: "Staff Management", icon: "fa-users" },
          { id: "logs", label: "Audit Logs", icon: "fa-clock-rotate-left" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${tab === item.id ? "bg-amber-500 text-slate-950 font-bold shadow" : "text-slate-300 hover:text-white"}`}
          >
            <i className={`fa-solid ${item.icon}`}></i> {item.label}
          </button>
        ))}
      </div>

      {message && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
          message.type === "error" ? "bg-rose-950/40 border-rose-800 text-rose-300" : "bg-emerald-950/40 border-emerald-800 text-emerald-300"
        }`}>
          <i className={`fa-solid ${message.type === "error" ? "fa-triangle-exclamation" : "fa-circle-check"} text-base`}></i>
          <span>{message.text}</span>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {/* Overview */}
      {!loading && tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {STAT_CARDS.map((card) => (
              <div key={card.key} className="bg-slate-800 p-5 rounded-2xl border border-slate-700/80 space-y-2">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">{card.label}</span>
                <span className="text-2xl font-black text-white">{stats ? stats[card.key] : "–"}</span>
              </div>
            ))}
          </div>

          <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Generate Slots</h3>
              <p className="text-xs text-slate-400 mt-1">
                Create the next 7 days of appointment slots for every active doctor. Safe to run again.
              </p>
            </div>
            <button
              onClick={handleGenerateSlots}
              disabled={busy}
              className="px-5 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition whitespace-nowrap"
            >
              <i className="fa-solid fa-calendar-plus mr-1.5"></i> Generate Slots Now
            </button>
          </div>
        </div>
      )}

      {/* Doctors */}
      {!loading && tab === "doctors" && (
        <div className="space-y-6">
          <form onSubmit={handleSaveDoctor} className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{editingId ? "Edit Doctor" : "Add Doctor"}</h3>
              {editingId && (
                <button type="button" onClick={resetDoctorForm} className="text-xs text-slate-400 hover:text-white">
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Name *</label>
                <input
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Specialization *</label>
                <input
                  value={doctorForm.specialization}
                  onChange={(e) => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Clinic Name *</label>
                <input
                  value={doctorForm.clinicName}
                  onChange={(e) => setDoctorForm({ ...doctorForm, clinicName: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Fee</label>
                <input
                  type="number"
                  min="0"
                  value={doctorForm.fee}
                  onChange={(e) => setDoctorForm({ ...doctorForm, fee: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Experience (years)</label>
                <input
                  type="number"
                  min="0"
                  value={doctorForm.experienceYears}
                  onChange={(e) => setDoctorForm({ ...doctorForm, experienceYears: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Slot length (minutes)</label>
                <input
                  type="number"
                  min="5"
                  value={doctorForm.slotDurationMinutes}
                  onChange={(e) => setDoctorForm({ ...doctorForm, slotDurationMinutes: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              {!editingId && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Working day</label>
                    <select
                      value={doctorForm.day}
                      onChange={(e) => setDoctorForm({ ...doctorForm, day: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Start time</label>
                    <input
                      type="time"
                      value={doctorForm.start}
                      onChange={(e) => setDoctorForm({ ...doctorForm, start: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">End time</label>
                    <input
                      type="time"
                      value={doctorForm.end}
                      onChange={(e) => setDoctorForm({ ...doctorForm, end: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </>
              )}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Bio</label>
                <textarea
                  rows="2"
                  value={doctorForm.bio}
                  onChange={(e) => setDoctorForm({ ...doctorForm, bio: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition"
            >
              {editingId ? "Save Changes" : "Create Doctor"}
            </button>
          </form>

          <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-6">
            <h3 className="text-lg font-bold text-white">Registered Doctor Directory</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {doctors.map((d) => (
                <div key={d._id} className="bg-slate-900 rounded-2xl p-5 border border-slate-700/80 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white">{d.name}</h4>
                      <p className="text-xs text-slate-400">{d.specialization}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${d.isActive ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border-rose-500/30"}`}>
                      {d.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div>Clinic: {d.clinicName || "N/A"}</div>
                    <div>Fee: {d.fee ?? "N/A"} · Experience: {d.experienceYears || 0} yrs</div>
                    <div>Slot length: {d.slotDurationMinutes || 30} min</div>
                    <div>Linked user: {d.user ? "Yes" : "Not linked"}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(d)}
                      className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 font-bold text-xs rounded-xl transition"
                    >
                      Edit
                    </button>
                    {d.isActive && (
                      <button
                        onClick={() => handleDeactivate(d)}
                        disabled={busy}
                        className="flex-1 py-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-400 font-bold text-xs rounded-xl transition disabled:opacity-50"
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      placeholder="User email to link"
                      value={linkEmails[d._id] || ""}
                      onChange={(e) => setLinkEmails((prev) => ({ ...prev, [d._id]: e.target.value }))}
                      className="flex-1 min-w-0 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-[11px] text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      onClick={() => handleLinkUser(d)}
                      disabled={busy}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-[11px] rounded-xl transition disabled:opacity-50 whitespace-nowrap"
                    >
                      Link
                    </button>
                  </div>
                </div>
              ))}
              {doctors.length === 0 && (
                <p className="text-xs text-slate-500 col-span-full">No doctors yet. Add the first doctor above.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Staff */}
      {!loading && tab === "staff" && (
        <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white">Staff Management</h3>
            <p className="text-xs text-slate-400 mt-1">Change the role of staff accounts. New staff accounts are created outside this screen.</p>
          </div>

          {staff.length === 0 && <p className="text-xs text-slate-500">No staff accounts found.</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="border-b border-slate-700 text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((u) => (
                  <tr key={u._id} className="border-b border-slate-800">
                    <td className="py-3 pr-4 font-bold text-white">{u.name || "–"}</td>
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        disabled={busy}
                        onChange={(e) => handleStaffRole(u, e.target.value)}
                        className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="staff">staff</option>
                        <option value="manager">manager</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Logs */}
      {!loading && tab === "logs" && (
        <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-4">
          <h3 className="text-lg font-bold text-white">System Audit Logs</h3>

          {logs.length === 0 && <p className="text-xs text-slate-500">No audit log entries yet.</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="border-b border-slate-700 text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} className="border-b border-slate-800">
                    <td className="py-3 pr-4 whitespace-nowrap">{log.createdAt ? new Date(log.createdAt).toLocaleString() : "–"}</td>
                    <td className="py-3 pr-4">{log.actor?.name || log.actor?.email || "–"}</td>
                    <td className="py-3 pr-4 font-bold text-white">{log.action}</td>
                    <td className="py-3 pr-4">{log.targetInfo || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
