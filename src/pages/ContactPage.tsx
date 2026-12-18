import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { NIGERIAN_UNIVERSITIES } from '../data/nigerianRoutes';
import {
  CAMPUS_HUBS,
  FAQ_ITEMS,
  loadContactTickets,
  saveContactTicket,
  type ContactTicket,
} from '../data/editorialContent';
import { RevealBlock } from '../components/StoryMotion';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [campus, setCampus] = useState(NIGERIAN_UNIVERSITIES[0]);
  const [topic, setTopic] = useState('Student Trip & Wallet Support');
  const [message, setMessage] = useState('');

  const [error, setError] = useState('');
  const [tickets, setTickets] = useState<ContactTicket[]>(() =>
    loadContactTickets()
  );
  const [latestTicket, setLatestTicket] = useState<ContactTicket | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLatestTicket(null);

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const phoneDigits = phone.replace(/\D/g, '');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!emailValid) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phoneDigits.length < 10) {
      setError('Please provide a valid Nigerian phone number (10+ digits).');
      return;
    }
    if (message.trim().length < 15) {
      setError('Please describe your inquiry in at least 15 characters.');
      return;
    }

    const ticket: ContactTicket = {
      id: `tkt_${Date.now()}`,
      reference: `CR-${Math.floor(100000 + Math.random() * 900000)}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      campus,
      topic,
      message: message.trim(),
      createdAt: new Date().toLocaleString('en-NG'),
    };

    const next = saveContactTicket(ticket);
    setTickets(next);
    setLatestTicket(ticket);
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-white py-14 px-6">
        <div className="mx-auto max-w-7xl space-y-4">
          <p className="animate-hero-lift text-xs font-medium text-emerald-700">
            Contact CampusRide Nigeria · 24/7 Safety & Dispatch Operations
          </p>
          <h1 className="animate-hero-lift text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl [text-wrap:balance]">
            Reach our regional campus desks or charter an executive fleet unit
          </h1>
          <p className="text-base text-slate-600 max-w-2xl">
            Whether verifying matriculation credentials, onboarding your vehicle,
            or booking a faculty charter, our dispatch team responds within
            minutes.
          </p>
        </div>
      </section>

      {/* Main Grid: Channels + Validated Form */}
      <section className="mx-auto max-w-7xl px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <RevealBlock direction="left" className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Direct Operations Channels
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Headphones className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">
                    24/7 Corridor Dispatch Desk
                  </p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    Live GPS escort, trip status & boarding PIN assistance
                  </p>
                  <p className="font-mono text-xs text-emerald-700 mt-1">
                    +234 (0) 800-CAMPUS-NG
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
                <Mail className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Operations & University Partnerships
                  </p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    Student union charters & terminal bay integration
                  </p>
                  <p className="font-mono text-xs text-emerald-700 mt-1">
                    dispatch@campusride.ng
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
                <ShieldAlert className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Highway Emergency & Safety Escalation
                  </p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    Immediate priority response for active interstate manifests
                  </p>
                  <p className="font-mono text-xs text-emerald-700 mt-1">
                    safety@campusride.ng
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Campus Terminal Desks
            </h2>
            <div className="space-y-4">
              {CAMPUS_HUBS.map((hub) => (
                <div
                  key={hub.id}
                  className="pt-3 first:pt-0 border-t first:border-t-0 border-slate-100 text-xs space-y-1"
                >
                  <p className="font-semibold text-slate-900">
                    {hub.university}
                  </p>
                  <p className="text-slate-600 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    {hub.terminalName}
                  </p>
                  <p className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {hub.dispatchHours}
                  </p>
                  <p className="font-mono text-emerald-700 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {hub.helpline}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </RevealBlock>

        <RevealBlock direction="right" className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-5"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Send a Dispatch or Charter Inquiry
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                All fields are validated before issuing a tracking reference.
              </p>
            </div>

            {latestTicket && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-emerald-950"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold">
                    Inquiry logged — Reference {latestTicket.reference}
                  </p>
                  <p className="text-emerald-800">
                    Our {latestTicket.campus} desk has queued your message under{' '}
                    {latestTicket.topic}.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chidinma Okafor"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu.ng"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Number (WhatsApp / Call)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 000 0000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nearest University Terminal
                </label>
                <select
                  value={campus}
                  onChange={(e) => setCampus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {NIGERIAN_UNIVERSITIES.map((uni) => (
                    <option key={uni} value={uni}>
                      {uni}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Inquiry Department
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="Student Trip & Wallet Support">
                  Student Trip & Wallet Support
                </option>
                <option value="Private Luxury SUV / Group Charter">
                  Private Luxury SUV / Group Charter
                </option>
                <option value="Driver & Fleet Partner Onboarding">
                  Driver & Fleet Partner Onboarding
                </option>
                <option value="Student ID Verification Assistance">
                  Student ID Verification Assistance
                </option>
                <option value="University Partnership Inquiry">
                  University Partnership Inquiry
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Message Details
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your corridor, travel date, booking PIN reference, or fleet onboarding question..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Submit Inquiry
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Your Recent Inquiry Tickets
              </h3>
              <div className="divide-y divide-slate-100">
                {tickets.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {t.reference} · {t.topic}
                      </p>
                      <p className="text-slate-500 truncate max-w-md">
                        {t.campus} — {t.message}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">
                      {t.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </RevealBlock>
      </section>

      {/* FAQ Accordion */}
      <section className="border-t border-slate-200 bg-white py-14 px-6">
        <div className="mx-auto max-w-4xl">
          <RevealBlock>
            <h2 className="text-2xl font-bold text-slate-900 text-center">
              Frequently Asked Questions
            </h2>
          </RevealBlock>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100/70 transition-colors cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
