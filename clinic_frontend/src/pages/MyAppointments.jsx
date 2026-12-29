import { useEffect, useState } from "react";
import api from "../api/client";

export default function MyAppointments() {
  const [tab, setTab] = useState("upcoming"); // "upcoming" | "history"
  const [upcoming, setUpcoming] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  function loadAll() {
    setLoading(true);
    setError("");
    Promise.all([
      api.get("/appointments/upcoming").catch(() => ({ data: [] })),
      api.get("/appointments/history").catch(() => ({ data: [] }))
    ])
      .then(([up, hist]) => {
        setUpcoming(up.data);
        setHistory(hist.data);
      })
      .catch(() => setError("Couldn't load appointments right now."))
      .finally(() => setLoading(false));
  }

  async function handleCancel(id) {
    const reason = window.prompt("Reason for cancelling (e.g. emergency, feeling better)?");
    if (reason === null) return;

    setCancellingId(id);
    try {
      await api.post(`/appointments/${id}/cancel`, { reason });
      loadAll();
    } catch {
      alert("Couldn't cancel — please try again.");
    } finally {
      setCancellingId(null);
    }
  }

  const list = tab === "upcoming" ? upcoming : history;

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Consultation History & Appointments</h1>
            <p className="text-xs text-slate-500 mt-1">Track all your booked time-slots, uploaded records, and physician notes.</p>
          </div>
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTab("upcoming")}
              className={`px-4 py-2 rounded-lg transition ${tab === "upcoming" ? "bg-blue-600 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
            >
              Upcoming ({upcoming.length})
            </button>
            <button
              onClick={() => setTab("history")}
              className={`px-4 py-2 rounded-lg transition ${tab === "history" ? "bg-blue-600 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
            >
              History ({history.length})
            </button>
          </div>
        </div>

        {error && <p className="text-rose-600 text-xs font-semibold">{error}</p>}
        {loading && <div className="text-center py-12"><div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>}

        {!loading && list.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <i className="fa-solid fa-calendar-xmark text-4xl mb-3"></i>
            <h3 className="text-sm font-bold text-slate-700">{tab === "upcoming" ? "Nothing booked yet" : "No past visits"}</h3>
            <p className="text-xs mt-1">{tab === "upcoming" ? "Book a slot from the dashboard to see it here." : "Your visit history will show up here."}</p>
          </div>
        )}

        <div className="space-y-4">
          {list.map((appt) => {
            let statusBadge = "bg-emerald-100 text-emerald-800 border-emerald-200";
            if (appt.status === "cancelled" || appt.status === "Emergency Canceled") {
              statusBadge = "bg-rose-100 text-rose-800 border-rose-200";
            } else if (appt.status === "completed") {
              statusBadge = "bg-blue-100 text-blue-800 border-blue-200";
            }

            return (
              <div key={appt._id} className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-slate-800 text-base">{appt.doctor?.name || appt.doctorName}</span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-md">
                      {appt.doctor?.specialization || appt.department}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border capitalize ${statusBadge}`}>
                      {appt.status?.replace("-", " ")}
                    </span>
                    {appt.tokenNumber && (
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200">
                        Token #{appt.tokenNumber}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 flex items-center gap-4 flex-wrap">
                    <span><i className="fa-solid fa-calendar text-blue-600 mr-1"></i> {formatDate(appt.date)}</span>
                    <span><i className="fa-solid fa-clock text-emerald-600 mr-1"></i> Slot: {appt.startTime || appt.slot}</span>
                    {appt.doctor?.clinicName && <span><i className="fa-solid fa-hospital text-slate-400 mr-1"></i> {appt.doctor.clinicName}</span>}
                  </div>

                  {appt.consultationNotes && (
                    <p className="text-xs text-slate-700 bg-blue-50/60 p-2.5 rounded-xl border border-blue-100 mt-2">
                      <strong className="text-blue-900">Doctor's Notes:</strong> {appt.consultationNotes}
                    </p>
                  )}

                  {appt.cancelReason && (
                    <p className="text-xs text-rose-600 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-200 mt-2">
                      <i className="fa-solid fa-triangle-exclamation mr-1"></i> {appt.cancelReason}
                    </p>
                  )}

                  {appt.attachments && appt.attachments.length > 0 && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Attached Files:</span>
                      {appt.attachments.map((f, idx) => (
                        <span key={idx} className="text-[11px] bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-slate-600 inline-flex items-center gap-1.5">
                          <i className="fa-solid fa-paperclip text-blue-600"></i>{f.name} {f.size ? `(${f.size})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {tab === "upcoming" && appt.status === "booked" && (
                  <button
                    onClick={() => handleCancel(appt._id)}
                    disabled={cancellingId === appt._id}
                    className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition whitespace-nowrap self-start md:self-center"
                  >
                    {cancellingId === appt._id ? "Cancelling..." : "Cancel Appointment"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
