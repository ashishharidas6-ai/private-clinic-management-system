import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { todayString } from "../utils/date";

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [date, setDate] = useState(todayString());
  const [queue, setQueue] = useState([]);
  const [doctorName, setDoctorName] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  // Active Tab: "appointments" | "schedule" | "patients"
  const [activeTab, setActiveTab] = useState("appointments");
  const [searchQuery, setSearchQuery] = useState("");

  // Complete Visit Modal State
  const [completeAppt, setCompleteAppt] = useState(null);
  const [completeForm, setCompleteForm] = useState({ notes: "", prescription: "" });

  // File Preview Modal State
  const [previewFile, setPreviewFile] = useState(null);

  // Patient history state (all visits with this doctor)
  const [historyPatient, setHistoryPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function loadPatientHistory(patient) {
    setHistoryPatient(patient);
    setPatientHistory([]);
    setHistoryLoading(true);
    setMessage(null);
    try {
      const res = await api.get(`/doctor/patients/${patient._id}/history`);
      setPatientHistory(res.data);
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't load patient history." });
    } finally {
      setHistoryLoading(false);
    }
  }

  // Schedule tab state: doctor's own slots for the selected date
  const [scheduleSlots, setScheduleSlots] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  useEffect(() => {
    loadQueue();
  }, [date]);

  useEffect(() => {
    if (activeTab === "schedule") loadSchedule();
  }, [activeTab, date]);

  async function loadSchedule() {
    setScheduleLoading(true);
    setMessage(null);
    try {
      const res = await api.get(`/doctor/slots?date=${date}`);
      setScheduleSlots(res.data.slots || []);
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't load schedule." });
    } finally {
      setScheduleLoading(false);
    }
  }

  async function handleBlockSlot(slot, block) {
    setProcessingId(slot._id);
    setMessage(null);
    try {
      await api.patch(`/doctor/slots/${slot._id}/${block ? "block" : "unblock"}`);
      setMessage({
        type: "success",
        text: block ? `Slot ${slot.startTime} blocked.` : `Slot ${slot.startTime} is open again.`,
      });
      await loadSchedule();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Couldn't update slot." });
    } finally {
      setProcessingId(null);
    }
  }

  async function loadQueue() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.get(`/doctor/queue?date=${date}`);
      setDoctorName(res.data.doctor);
      setQueue(res.data.appointments);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
      } else if (err.response?.status === 403) {
        setMessage({ type: "error", text: err.response.data.message });
      } else {
        setMessage({ type: "error", text: "Couldn't load queue." });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteSubmit() {
    if (!completeAppt) return;

    setProcessingId(completeAppt._id);
    setMessage(null);
    try {
      await api.patch(`/doctor/appointments/${completeAppt._id}/complete`, {
        consultationNotes: completeForm.notes || "",
        prescription: completeForm.prescription || "",
      });
      setMessage({ type: "success", text: `Visit completed for ${completeAppt.patient?.name || "patient"}.` });
      setCompleteAppt(null);
      setCompleteForm({ notes: "", prescription: "" });
      loadQueue();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to complete visit." });
    } finally {
      setProcessingId(null);
    }
  }

  async function handleNoShow(appt) {
    if (!confirm(`Mark ${appt.patient?.name || "patient"} as no-show? This frees up the slot.`)) return;

    setProcessingId(appt._id);
    setMessage(null);
    try {
      await api.patch(`/doctor/appointments/${appt._id}/no-show`);
      setMessage({ type: "success", text: `${appt.patient?.name || "Patient"} marked as no-show. Slot freed.` });
      loadQueue();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to mark no-show." });
    } finally {
      setProcessingId(null);
    }
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
  }

  const filteredQueue = queue.filter(appt => {
    const name = appt.patient?.name || appt.patientName || "";
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Welcome Header Banner */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-800/90 to-emerald-950/60 rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 relative z-10 max-w-2xl">
          <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest inline-block">
            Active Doctor Workspace
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, Dr. {doctorName || user?.name || "Jenkins"}
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Review patient consults, record consultation notes & prescriptions, download attached lab reports, and manage appointment schedules in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 w-full sm:w-auto">
          <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Consultation Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 bg-slate-800 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700 w-fit text-xs font-semibold">
        <button
          onClick={() => setActiveTab("appointments")}
          className={`px-4 py-2 rounded-xl transition ${activeTab === "appointments" ? "bg-emerald-600 text-slate-950 font-bold shadow" : "text-slate-300 hover:text-white"}`}
        >
          <i className="fa-solid fa-user-clock mr-1.5"></i> Today's Queue ({queue.length})
        </button>
        <button
          onClick={() => setActiveTab("schedule")}
          className={`px-4 py-2 rounded-xl transition ${activeTab === "schedule" ? "bg-emerald-600 text-slate-950 font-bold shadow" : "text-slate-300 hover:text-white"}`}
        >
          <i className="fa-solid fa-calendar-days mr-1.5"></i> My Schedule
        </button>
        <button
          onClick={() => setActiveTab("patients")}
          className={`px-4 py-2 rounded-xl transition ${activeTab === "patients" ? "bg-emerald-600 text-slate-950 font-bold shadow" : "text-slate-300 hover:text-white"}`}
        >
          <i className="fa-solid fa-hospital-user mr-1.5"></i> Patient History Vault
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
          message.type === "error" ? "bg-rose-950/40 border-rose-800 text-rose-300" : "bg-emerald-950/40 border-emerald-800 text-emerald-300"
        }`}>
          <i className={`fa-solid ${message.type === "error" ? "fa-triangle-exclamation" : "fa-circle-check"} text-base`}></i>
          <span>{message.text}</span>
        </div>
      )}

      {/* TAB 1: APPOINTMENTS QUEUE */}
      {activeTab === "appointments" && (
        <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Patient Consultations Queue — {formatDate(date)}</h3>
              <p className="text-xs text-slate-400">Manage token numbers, review lab attachments, and complete visit notes.</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient name..."
                className="px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {loading && (
            <div className="text-center py-16">
              <div className="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {!loading && filteredQueue.length === 0 && (
            <div className="text-center py-16 text-slate-500">
              <i className="fa-solid fa-calendar-xmark text-4xl mb-2"></i>
              <p className="text-xs font-bold">No patient appointments scheduled for this date.</p>
            </div>
          )}

          <div className="space-y-4">
            {filteredQueue.map((appt) => {
              const patient = appt.patient || {};
              let statusBadge = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
              if (appt.status === "completed") statusBadge = "bg-blue-500/20 text-blue-300 border-blue-500/30";
              if (appt.status === "cancelled" || appt.status === "no-show") statusBadge = "bg-rose-500/20 text-rose-400 border-rose-500/30";

              return (
                <div key={appt._id} className="bg-slate-900 rounded-2xl p-5 border border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 text-emerald-400 font-bold flex items-center justify-center border border-slate-700">
                        {patient.name ? patient.name.charAt(0) : "P"}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-sm">{patient.name || "Patient"}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${statusBadge}`}>
                            {appt.status}
                          </span>
                          {appt.tokenNumber && (
                            <span className="text-xs font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded-md border border-emerald-800">
                              Token #{appt.tokenNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Email: {patient.email || "N/A"} · Phone: {patient.phone || "N/A"}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300 flex items-center gap-4 flex-wrap">
                      <span><i className="fa-solid fa-clock text-emerald-400 mr-1"></i> Slot: {appt.startTime || appt.slot}</span>
                      {patient.patientProfile?.bloodGroup && <span><i className="fa-solid fa-droplet text-rose-400 mr-1"></i> Blood: {patient.patientProfile.bloodGroup}</span>}
                      {patient.patientProfile?.gender && <span><i className="fa-solid fa-venus-mars text-blue-400 mr-1"></i> {patient.patientProfile.gender}</span>}
                    </div>

                    {patient.patientProfile?.medicalHistory?.length > 0 && (
                      <p className="text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                        <strong className="text-slate-300">Medical History:</strong> {patient.patientProfile.medicalHistory.join(", ")}
                      </p>
                    )}

                    {appt.consultationNotes && (
                      <p className="text-xs text-emerald-300 bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-900">
                        <strong className="text-emerald-200">Notes:</strong> {appt.consultationNotes}
                        {appt.prescription && <span className="block mt-1"><strong className="text-emerald-200">Prescription:</strong> {appt.prescription}</span>}
                      </p>
                    )}

                    {appt.attachments && appt.attachments.length > 0 && (
                      <div className="flex items-center gap-2 pt-1 flex-wrap">
                        <span className="text-[10px] uppercase text-slate-500 font-bold">Attached Lab Reports:</span>
                        {appt.attachments.map((f, idx) => (
                          <button
                            key={idx}
                            onClick={() => setPreviewFile(f)}
                            className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 rounded-lg text-emerald-400 flex items-center gap-1.5 transition"
                          >
                            <i className="fa-solid fa-paperclip"></i> {f.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {appt.status === "booked" && (
                    <div className="flex items-center gap-2 self-start md:self-center">
                      <button
                        onClick={() => handleNoShow(appt)}
                        disabled={processingId === appt._id}
                        className="px-3.5 py-2.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800 rounded-xl text-xs font-bold transition"
                      >
                        No-Show
                      </button>
                      <button
                        onClick={() => setCompleteAppt(appt)}
                        disabled={processingId === appt._id}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-1.5"
                      >
                        <i className="fa-solid fa-check"></i> Complete Visit
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SCHEDULE TAB: block or open the doctor's own slots */}
      {activeTab === "schedule" && (
        <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-6">
          <div className="border-b border-slate-700 pb-4">
            <h3 className="text-lg font-bold text-white">My Schedule — {formatDate(date)}</h3>
            <p className="text-xs text-slate-400">Block a free slot to stop bookings. Open a blocked slot to allow bookings again.</p>
          </div>

          {scheduleLoading && (
            <div className="text-center py-12">
              <div className="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {!scheduleLoading && scheduleSlots.length === 0 && (
            <p className="text-xs text-slate-500">No slots exist for this date. Ask an admin to generate slots.</p>
          )}

          {!scheduleLoading && scheduleSlots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {scheduleSlots.map((slot) => {
                const isAvailable = slot.status === "available";
                const isBlocked = slot.status === "cancelled";
                return (
                  <div key={slot._id} className="bg-slate-900 rounded-2xl p-4 border border-slate-700/80 space-y-2 text-center">
                    <div className="text-sm font-bold text-white">{slot.startTime} – {slot.endTime}</div>
                    <div className={`text-[10px] font-bold uppercase ${isAvailable ? "text-emerald-400" : isBlocked ? "text-slate-400" : "text-blue-300"}`}>
                      {isAvailable ? "Available" : isBlocked ? "Blocked" : "Booked"}
                    </div>
                    {(isAvailable || isBlocked) && (
                      <button
                        onClick={() => handleBlockSlot(slot, isAvailable)}
                        disabled={processingId === slot._id}
                        className={`w-full py-2 rounded-xl text-[11px] font-bold border transition disabled:opacity-50 ${isAvailable ? "bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border-rose-800" : "bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-400 border-emerald-800"}`}
                      >
                        {processingId === slot._id ? "Saving..." : isAvailable ? "Block Slot" : "Open Slot"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PATIENT HISTORY VAULT */}
      {activeTab === "patients" && (
        <div className="bg-slate-800 rounded-3xl border border-slate-700/80 p-6 shadow-xl space-y-6">
          <div className="border-b border-slate-700 pb-4">
            <h3 className="text-lg font-bold text-white">Patient Record & Medical History Vault</h3>
            <p className="text-xs text-slate-400">View patient details and medical backgrounds across clinic visits.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {queue.map((appt) => {
              const p = appt.patient || {};
              const pProf = p.patientProfile || {};
              return (
                <div key={appt._id} className="bg-slate-900 rounded-2xl p-5 border border-slate-700 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="font-bold text-white text-sm">{p.name || "Patient"}</h4>
                      <span className="text-[11px] text-slate-400">{p.email}</span>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg text-xs font-bold border border-emerald-500/20">
                      Blood: {pProf.bloodGroup || "O+"}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div><strong className="text-slate-400">Phone:</strong> {p.phone || "N/A"}</div>
                    <div><strong className="text-slate-400">Gender:</strong> {pProf.gender || "N/A"}</div>
                    <div><strong className="text-slate-400">Medical History:</strong> {pProf.medicalHistory?.length ? pProf.medicalHistory.join(", ") : "None recorded"}</div>
                    <div><strong className="text-slate-400">Allergies:</strong> {pProf.allergies?.length ? pProf.allergies.join(", ") : "None"}</div>
                  </div>
                  {p._id && (
                    <button
                      onClick={() => loadPatientHistory(p)}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-400 font-bold text-xs rounded-xl transition"
                    >
                      <i className="fa-solid fa-clock-rotate-left mr-1.5"></i> View Full Visit History
                    </button>
                  )}
                </div>
              );
            })}
            {queue.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-500">
                <i className="fa-solid fa-folder-open text-4xl mb-2"></i>
                <p className="text-xs font-bold">No patient records found in today's queue.</p>
              </div>
            )}
          </div>

          {historyPatient && (
            <div className="bg-slate-900 rounded-2xl p-5 border border-slate-700 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h4 className="font-bold text-white text-sm">
                  Visit history: {historyPatient.name || "Patient"}
                </h4>
                <button
                  onClick={() => setHistoryPatient(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>

              {historyLoading && (
                <div className="text-center py-6">
                  <div className="inline-block w-6 h-6 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {!historyLoading && patientHistory.length === 0 && (
                <p className="text-xs text-slate-500">No visits found with this patient.</p>
              )}

              {!historyLoading && patientHistory.map((visit) => (
                <div key={visit._id} className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-white">{visit.date} · {visit.startTime}</span>
                    <span className="capitalize text-slate-400">{visit.status}</span>
                  </div>
                  {visit.consultationNotes && <div><strong className="text-slate-400">Notes:</strong> {visit.consultationNotes}</div>}
                  {visit.prescription && <div><strong className="text-slate-400">Prescription:</strong> {visit.prescription}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Complete Visit Modal */}
      {completeAppt && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-3xl max-w-lg w-full border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-lg font-bold text-white">Complete Visit: {completeAppt.patient?.name || "Patient"}</h3>
              <button onClick={() => setCompleteAppt(null)} className="text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Consultation Notes & Observations</label>
                <textarea
                  rows="3"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Enter diagnosis, symptoms, and advice..."
                  value={completeForm.notes}
                  onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Prescription (Medicines & Dosage)</label>
                <textarea
                  rows="3"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. Paracetamol 500mg - 1 tab twice daily..."
                  value={completeForm.prescription}
                  onChange={(e) => setCompleteForm({ ...completeForm, prescription: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-700">
              <button
                onClick={() => setCompleteAppt(null)}
                className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteSubmit}
                disabled={processingId === completeAppt._id}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition"
              >
                {processingId === completeAppt._id ? "Completing..." : "Submit & Complete Visit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-3xl max-w-md w-full border border-slate-700 shadow-2xl p-6 space-y-4 text-center">
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-2xl">
              <i className="fa-solid fa-file-medical"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">{previewFile.name}</h3>
              <p className="text-xs text-slate-400 mt-1">{previewFile.size || "Unknown size"}</p>
            </div>
            <p className="text-xs text-slate-400">
              Only the file name is saved with the booking. The file itself is not uploaded. Ask the patient for the paper or email copy.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPreviewFile(null)}
                className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xs rounded-xl transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
