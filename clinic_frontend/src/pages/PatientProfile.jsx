import { useState, useEffect } from "react";
import api from "../api/client";

export default function PatientProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    try {
      const res = await api.get("/patient/profile");
      setProfile(res.data);
    } catch {
      setMessage({ type: "error", text: "Couldn't load profile" });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const formData = new FormData(e.target);
      const data = Object.fromEntries(formData.entries());

      const patientProfile = {
        dateOfBirth: data.dateOfBirth || null,
        gender: data.gender || null,
        bloodGroup: data.bloodGroup || null,
        emergencyContact: {
          name: data.emergencyContactName || "",
          phone: data.emergencyContactPhone || "",
          relationship: data.emergencyContactRelationship || "",
        },
        medicalHistory: data.medicalHistory?.split(",").map(s => s.trim()).filter(Boolean) || [],
        allergies: data.allergies?.split(",").map(s => s.trim()).filter(Boolean) || [],
        currentMedications: data.currentMedications?.split(",").map(s => s.trim()).filter(Boolean) || [],
      };

      await api.put("/patient/profile", {
        name: data.name,
        phone: data.phone,
        patientProfile,
      });

      setMessage({ type: "success", text: "Profile updated successfully!" });
      loadProfile();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to update profile" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const pProfile = profile?.patientProfile || {};

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-2xl font-bold text-slate-800">My Medical Profile</h1>
          <p className="text-xs text-slate-500 mt-1">Manage your personal information, blood group, emergency contacts, and medical history.</p>
        </div>

        {message && (
          <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
            message.type === "error" ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}>
            <i className={`fa-solid ${message.type === "error" ? "fa-triangle-exclamation" : "fa-circle-check"} text-base`}></i>
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Full Name</label>
              <input
                name="name"
                defaultValue={profile?.name || ""}
                placeholder="Full name"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Phone Number</label>
              <input
                name="phone"
                defaultValue={profile?.phone || ""}
                placeholder="+1 555-0192"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Date of Birth</label>
              <input
                type="date"
                name="dateOfBirth"
                defaultValue={pProfile.dateOfBirth ? pProfile.dateOfBirth.split('T')[0] : ""}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Gender</label>
              <select
                name="gender"
                defaultValue={pProfile.gender || "prefer_not_to_say"}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Blood Group</label>
              <select
                name="bloodGroup"
                defaultValue={pProfile.bloodGroup || "O+"}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
              >
                <option value="O+">O+</option>
                <option value="A+">A+</option>
                <option value="B+">B+</option>
                <option value="AB+">AB+</option>
                <option value="O-">O-</option>
                <option value="A-">A-</option>
                <option value="B-">B-</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Emergency Contact</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Contact Name</label>
                <input
                  name="emergencyContactName"
                  defaultValue={pProfile.emergencyContact?.name || ""}
                  placeholder="Name"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Contact Phone</label>
                <input
                  name="emergencyContactPhone"
                  defaultValue={pProfile.emergencyContact?.phone || ""}
                  placeholder="Phone"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Relationship</label>
                <input
                  name="emergencyContactRelationship"
                  defaultValue={pProfile.emergencyContact?.relationship || ""}
                  placeholder="Spouse / Parent / Sibling"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Medical Details</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Medical History (comma separated)</label>
                <input
                  name="medicalHistory"
                  defaultValue={Array.isArray(pProfile.medicalHistory) ? pProfile.medicalHistory.join(", ") : ""}
                  placeholder="e.g. Mild Asthma, Previous surgery"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Allergies (comma separated)</label>
                <input
                  name="allergies"
                  defaultValue={Array.isArray(pProfile.allergies) ? pProfile.allergies.join(", ") : ""}
                  placeholder="e.g. Penicillin, Dust"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Current Medications (comma separated)</label>
                <input
                  name="currentMedications"
                  defaultValue={Array.isArray(pProfile.currentMedications) ? pProfile.currentMedications.join(", ") : ""}
                  placeholder="e.g. Aspirin, Vitamin D"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition flex items-center gap-2"
            >
              {saving ? <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : <i className="fa-solid fa-floppy-disk"></i>}
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
