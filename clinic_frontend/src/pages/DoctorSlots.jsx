import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/client";

export default function DoctorSlots() {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [slots, setSlots] = useState([]);
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [attachments, setAttachments] = useState([]);

  useEffect(() => {
    loadData();
  }, [doctorId]);

  async function loadData() {
    setLoading(true);
    try {
      const [slotRes, docRes] = await Promise.all([
        api.get(`/doctors/${doctorId}/slots`),
        api.get(`/doctors`).catch(() => ({ data: [] }))
      ]);
      setSlots(slotRes.data);
      const foundDoc = docRes.data.find(d => d._id === doctorId);
      if (foundDoc) setDoctorInfo(foundDoc);

      const dates = Object.keys(groupByDate(slotRes.data));
      if (dates.length > 0 && !selectedDate) {
        setSelectedDate(dates[0]);
      }
    } catch {
      setMessage({ type: "error", text: "Couldn't load available slots." });
    } finally {
      setLoading(false);
    }
  }

  function groupByDate(slotList) {
    return slotList.reduce((acc, slot) => {
      acc[slot.date] = acc[slot.date] || [];
      acc[slot.date].push(slot);
      return acc;
    }, {});
  }

  const slotsByDate = groupByDate(slots);
  const dateKeys = Object.keys(slotsByDate);
  const activeDate = selectedDate || dateKeys[0] || "";

  function handleFileUpload(e) {
    const files = Array.from(e.target.files);
    const newFiles = files.map(f => ({
      name: f.name,
      size: (f.size / 1024).toFixed(1) + ' KB'
    }));
    setAttachments(prev => [...prev, ...newFiles]);
  }

  function removeFile(idx) {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  }

  async function handleConfirmBooking() {
    if (!selectedSlotId) {
      setMessage({ type: "error", text: "Please select a 30-minute time slot before confirming!" });
      return;
    }

    setBookingId(selectedSlotId);
    setMessage(null);
    try {
      const res = await api.post("/appointments/book", {
        slotId: selectedSlotId,
        attachments: attachments
      });
      setMessage({
        type: "success",
        text: `Consultation booked successfully! Your token number is #${res.data.tokenNumber}.`,
      });
      setSelectedSlotId(null);
      setAttachments([]);
      loadData();
      setTimeout(() => {
        navigate("/appointments");
      }, 1500);
    } catch (err) {
      if (err.response?.status === 409) {
        setMessage({ type: "error", text: err.response.data.message || "Slot already taken." });
        loadData();
      } else if (err.response?.status === 401) {
        navigate("/login");
      } else {
        setMessage({ type: "error", text: "Something went wrong. Try again." });
      }
    } finally {
      setBookingId(null);
    }
  }

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
      <button
        className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition flex items-center gap-2"
        onClick={() => navigate("/dashboard")}
      >
        <i className="fa-solid fa-arrow-left"></i> Back to Doctors
      </button>

      {/* Doctor Info Card */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex items-center justify-between border border-slate-800">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-2xl border-2 border-blue-400">
            {doctorInfo?.name ? doctorInfo.name.split(' ')[1]?.charAt(0) || 'D' : 'DR'}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{doctorInfo?.name || "Doctor Consultation"}</h1>
            <p className="text-xs text-blue-400 font-semibold">{doctorInfo?.specialization || doctorInfo?.department || "Specialist"} · {doctorInfo?.clinicName || "AuraCare Clinic"}</p>
          </div>
        </div>
        <div className="text-right hidden sm:block">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Consultation Fee</span>
          <span className="text-2xl font-extrabold text-white">${doctorInfo?.fee || 120}.00</span>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
          message.type === "error" ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-emerald-50 border-emerald-200 text-emerald-800"
        }`}>
          <i className={`fa-solid ${message.type === "error" ? "fa-triangle-exclamation" : "fa-circle-check"} text-base`}></i>
          <span>{message.text}</span>
        </div>
      )}

      {loading && <div className="text-center py-16"><div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>}

      {!loading && dateKeys.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 text-slate-400">
          <i className="fa-solid fa-calendar-xmark text-4xl mb-3"></i>
          <h3 className="text-sm font-bold text-slate-700">No open slots this week</h3>
          <p className="text-xs">This doctor has no availability in the next 7 days.</p>
        </div>
      )}

      {!loading && dateKeys.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          {/* 1. Date Picker Grid */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-3">1. Select Consultation Date</label>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {dateKeys.map((dateStr) => {
                const d = new Date(dateStr + "T00:00:00");
                const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
                const dayNum = d.getDate();
                const monthName = d.toLocaleDateString('en-US', { month: 'short' });
                const isSelected = activeDate === dateStr;

                return (
                  <button
                    key={dateStr}
                    onClick={() => setSelectedDate(dateStr)}
                    className={`flex-shrink-0 px-5 py-3 rounded-2xl text-center border transition ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-md'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className={`text-[10px] uppercase block tracking-wider ${isSelected ? 'text-blue-300' : 'text-slate-400'}`}>{dayName}</span>
                    <span className="text-sm font-extrabold">{dayNum} {monthName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Slot Legend & Grid */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <label className="block text-xs font-bold text-slate-700 uppercase">2. Choose 30-Minute Time Slot</label>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400"></span> Available</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-600"></span> Selected</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-100 border border-rose-300"></span> Booked</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(slotsByDate[activeDate] || []).map((slot) => {
                const isSelected = selectedSlotId === slot._id;
                const isBooked = !slot.isAvailable;
                let classes = 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-600 hover:text-white';
                let statusLabel = 'Available';

                if (isSelected) {
                  classes = 'bg-blue-600 text-white border-blue-600 font-bold ring-2 ring-blue-300';
                  statusLabel = 'Selected';
                } else if (isBooked) {
                  classes = 'bg-rose-50 text-rose-700 border-rose-200 cursor-not-allowed opacity-80';
                  statusLabel = 'Booked';
                }

                return (
                  <button
                    key={slot._id}
                    disabled={isBooked || bookingId === slot._id}
                    onClick={() => setSelectedSlotId(slot._id)}
                    className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center justify-center ${classes}`}
                  >
                    <span className="text-xs font-bold">{slot.startTime}</span>
                    <span className="text-[9px] uppercase font-medium mt-0.5">{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Report Attachment File Upload Area */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase">
              <i className="fa-solid fa-paperclip text-blue-600 mr-1"></i> 3. Attach Medical Reports / Lab PDFs (Optional)
            </label>
            <p className="text-[11px] text-slate-500">Upload previous doctor notes, blood test results, or diagnostic scans.</p>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 shadow-sm transition flex items-center gap-2">
                <i className="fa-solid fa-cloud-arrow-up text-blue-600 text-sm"></i>
                <span>Upload Document</span>
                <input type="file" multiple onChange={handleFileUpload} className="hidden" />
              </label>
              <span className="text-[10px] text-slate-400">Supported: PDF, PNG, JPG</span>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {attachments.map((file, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-medium border border-blue-200">
                    <i className="fa-solid fa-file-pdf text-rose-500"></i>
                    {file.name} ({file.size})
                    <button onClick={() => removeFile(idx)} className="text-blue-600 hover:text-rose-600 ml-1"><i className="fa-solid fa-xmark"></i></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Consultation Fee</span>
              <span className="text-xl font-extrabold text-slate-800">${doctorInfo?.fee || 120}.00</span>
            </div>
            <button
              onClick={handleConfirmBooking}
              disabled={!selectedSlotId || bookingId !== null}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center gap-2"
            >
              {bookingId ? <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : <i className="fa-solid fa-check"></i>}
              Confirm Appointment Booking
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
