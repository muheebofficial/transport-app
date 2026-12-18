import React, { useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  MapPin,
  Truck,
} from 'lucide-react';
import { NIGERIAN_UNIVERSITIES } from '../data/nigerianRoutes';
import { useApp } from '../context/AppContext';

export const OnboardingModal: React.FC<{
  onClose?: () => void;
}> = ({ onClose }) => {
  const {
    profile,
    completeOnboarding,
    firebaseUser,
    locationStatus,
    requestGoogleLocation,
  } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<'student' | 'driver'>(
    profile?.role || 'student'
  );
  const [displayName, setDisplayName] = useState(
    profile?.displayName || firebaseUser?.displayName || ''
  );
  const [phone, setPhone] = useState(profile?.phone || '+234 ');
  const [university, setUniversity] = useState(
    profile?.university || NIGERIAN_UNIVERSITIES[0]
  );
  const [matricNumber, setMatricNumber] = useState(profile?.matricNumber || '');
  const [academicLevel, setAcademicLevel] = useState(
    profile?.academicLevel || '300 Level'
  );
  const [campusEmail, setCampusEmail] = useState(profile?.campusEmail || '');
  const [emergencyContact, setEmergencyContact] = useState(
    profile?.emergencyContact || ''
  );
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canDismiss = Boolean(onClose && profile?.onboardingCompleted);

  const handleNextStep = () => {
    if (displayName.trim().length < 2) {
      setFormError('Please enter your full name to continue.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setFormError('Please enter a valid Nigerian mobile number.');
      return;
    }
    setFormError('');
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSubmitting(true);
    setFormError('');
    try {
      await completeOnboarding({
        displayName,
        phone,
        university,
        matricNumber,
        academicLevel,
        campusEmail,
        emergencyContact,
        role,
      });
      await requestGoogleLocation();
      onClose?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-700">
              Step {step} of 2 · Complete CampusRide Session
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {profile?.onboardingCompleted
                ? 'Update your Nigeria campus profile'
                : 'Complete your Nigeria campus profile'}
            </h2>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {step === 1 ? (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Primary Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      role === 'student'
                        ? 'border-emerald-600 bg-emerald-50/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Student Rider
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Book buses, ride-shares &amp; split fares
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('driver')}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      role === 'driver'
                        ? 'border-emerald-600 bg-emerald-50/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Truck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Fleet Driver
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Operate 18-seater buses or car hires
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Adebayo Oluwaseun"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nigerian Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Emergency Guardian Contact
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & Phone (for interstate SOS safety alerts)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600">{formError}</p>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  {role === 'driver'
                    ? 'Next: Fleet Hub & Location'
                    : 'Next: Campus Verification'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {role === 'driver'
                    ? 'Primary Campus Dispatch Hub'
                    : 'University / Campus Hub'}
                </label>
                <select
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none"
                >
                  {NIGERIAN_UNIVERSITIES.map((uni) => (
                    <option key={uni} value={uni}>
                      {uni}
                    </option>
                  ))}
                </select>
              </div>

              {role === 'student' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Matriculation Number
                      </label>
                      <input
                        type="text"
                        value={matricNumber}
                        onChange={(e) => setMatricNumber(e.target.value)}
                        placeholder="e.g. 210404018"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Academic Level
                      </label>
                      <select
                        value={academicLevel}
                        onChange={(e) => setAcademicLevel(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="100 Level">100 Level</option>
                        <option value="200 Level">200 Level</option>
                        <option value="300 Level">300 Level</option>
                        <option value="400 Level">400 Level</option>
                        <option value="500 Level">500 Level</option>
                        <option value="Postgraduate">Postgraduate / Staff</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Campus Email (.edu.ng optional for fast-track)
                    </label>
                    <input
                      type="email"
                      value={campusEmail}
                      onChange={(e) => setCampusEmail(e.target.value)}
                      placeholder="student@unilag.edu.ng"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
                  After saving your session profile, register your 18-seater
                  bus, shared sedan, or luxury SUV inside the Driver Console for
                  Fleet Operations approval.
                </div>
              )}

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-950">
                  <MapPin className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    {locationStatus === 'granted'
                      ? 'Google Location GPS is active and verified.'
                      : 'Google Location GPS will be activated on completion.'}
                  </span>
                </div>
                {locationStatus !== 'granted' && (
                  <button
                    type="button"
                    onClick={() => void requestGoogleLocation()}
                    className="rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer shrink-0"
                  >
                    Allow GPS
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting
                    ? 'Completing Session...'
                    : 'Complete Session & Launch'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
