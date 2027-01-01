'use client';

import { useState } from 'react';
import { X, CheckCircle2, RefreshCw } from 'lucide-react';
// Adjust this path to wherever studentForm.shared.ts lives
import { RE, sanitize, generateUsername, generatePassword, passwordError } from '../../(protected)/admin/dashboard/student/studentForm.shared';

interface Props {
  courses: { id: string; title: string; price: number }[];
  isDarkMode: boolean;
  onClose: () => void;
  onSuccess: (courseIds: string[]) => void;
}

const empty = {
  firstName: '', lastName: '', studentMobile: '', studentEmail: '', parentMobile: '',
  standard: '', username: '', password: '', confirmPassword: '',
};
type Field = keyof typeof empty;

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => { script.remove(); resolve(false); };
    document.body.appendChild(script);
  });

export default function EnrollModal({ courses, isDarkMode, onClose, onSuccess }: Props) {
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [paidResponse, setPaidResponse] = useState<object | null>(null); // paid, not yet verified

  const set = (key: Field, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const total = courses.reduce((sum, c) => sum + c.price, 0);
  const fullName = `${form.firstName} ${form.lastName}`.trim();

  const validate = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) return 'Enter first and last name';
    if (!RE.phone.test(form.studentMobile)) return 'Mobile number must be 10 digits';
    if (!RE.email.test(form.studentEmail)) return 'Enter a valid email address';
    if (!RE.phone.test(form.parentMobile)) return 'Parent mobile number must be 10 digits';
    if (!form.standard.trim()) return 'Enter your class or grade';
    if (form.username.length < 6 || !RE.username.test(form.username))
      return 'User ID: 6-20 lowercase letters, numbers or dots, starting with a letter';
    if (passwordError(form.password)) return passwordError(form.password);
    if (form.password !== form.confirmPassword) return 'Passwords do not match';
    return '';
  };

  const post = async (url: string, body: object) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Something went wrong');
    return json;
  };

  const finish = () => {
    setDone(true);
    onSuccess(courses.map((c) => c.id));
  };

  const fail = (e: unknown) => {
    setError(e instanceof Error ? e.message : 'Something went wrong');
    setSaving(false);
  };

  const verify = async (response: object) => {
    setSaving(true);
    setError('');
    try {
      await post('/api/enroll/verify', response);
      finish();
      setSaving(false);
    } catch (e) {
      fail(e);
    }
  };

  const submit = async () => {
    // Already paid: only retry the check, never charge twice
    if (paidResponse) return verify(paidResponse);
    const problem = validate();
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      if (!(await loadRazorpay())) throw new Error("Couldn't load Razorpay. Check your connection.");
      const { confirmPassword, ...details } = form;
      const order = await post('/api/enroll', { ...details, courseIds: courses.map((c) => c.id) });
      if (order.free) {
        finish();
        setSaving(false);
        return;
      }
      new (window as any).Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: 'INR',
        name: 'Code Excellence',
        description: courses.map((c) => c.title).join(', ').slice(0, 250),
        prefill: { name: fullName, email: form.studentEmail, contact: form.studentMobile },
        theme: { color: '#49205E' },
        handler: (response: object) => {
          setPaidResponse(response);
          verify(response);
        },
        modal: { ondismiss: () => setSaving(false) },
      }).open();
    } catch (e) {
      fail(e);
    }
  };

  const card = isDarkMode ? 'bg-[#2a1635] text-white' : 'bg-white text-gray-900';
  const input = 'w-full px-3 py-2 rounded-xl border-2 border-purple-200 bg-transparent text-sm focus:border-[#BC579E] focus:outline-none';
  const main = 'w-full py-3 rounded-xl font-bold bg-[#D9E254] text-[#49205E] disabled:opacity-40';

  const field = (key: Field, label: string, clean: (v: string) => string, type = 'text') => (
    <label className="block text-sm font-semibold space-y-1">
      <span>{label}</span>
      <input
        className={input}
        type={type}
        value={form[key]}
        onChange={(e) => set(key, clean(e.target.value))}
        onBlur={() => {
          if ((key === 'firstName' || key === 'lastName') && form.firstName && form.lastName && !form.username)
            set('username', generateUsername(fullName));
        }}
      />
    </label>
  );
  const digits = (v: string) => sanitize.digits(v, 10);
  const pwType = show ? 'text' : 'password';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className={`${card} w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl`}>
        <div className="bg-gradient-to-r from-[#49205E] to-[#BC579E] p-5 text-white flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold">{done ? 'Payment successful' : 'Your details'}</h3>
            <p className="text-sm text-white/80">{courses.map((c) => c.title).join(', ')}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg bg-white/20"><X className="w-4 h-4" /></button>
        </div>

        {done ? (
          <div className="p-6 text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 mx-auto text-green-500" />
            <p>Your User ID is <strong>{form.username}</strong>. Note it down with your password.</p>
            <p className="text-sm opacity-80">Your courses are now active.</p>
            <button onClick={onClose} className={main}>Done</button>
          </div>
        ) : (
          <div className="p-5 space-y-3 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {field('firstName', 'First name', sanitize.name)}
              {field('lastName', 'Last name', sanitize.name)}
              {field('studentMobile', 'Mobile number', digits, 'tel')}
              {field('studentEmail', 'Email', sanitize.email, 'email')}
              {field('parentMobile', 'Parent mobile number', digits, 'tel')}
              {field('standard', 'Class / grade', (v) => v.slice(0, 20))}
            </div>
            {field('username', 'User ID', sanitize.username)}
            <button type="button" onClick={() => set('username', generateUsername(fullName))} className="text-sm font-semibold text-[#BC579E] flex items-center gap-1">
              <RefreshCw className="w-3 h-3" /> Generate User ID
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {field('password', 'Password', sanitize.password, pwType)}
              {field('confirmPassword', 'Confirm password', sanitize.password, pwType)}
            </div>
            <div className="flex justify-between text-sm font-semibold text-[#BC579E]">
              <button
                type="button"
                onClick={() => {
                  const pw = generatePassword();
                  setForm((f) => ({ ...f, password: pw, confirmPassword: pw }));
                  setShow(true);
                }}
              >
                Generate password
              </button>
              <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
            </div>
            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
            <button onClick={submit} disabled={saving} className={main}>
              {saving ? 'Please wait...' : paidResponse ? 'Retry confirmation' : `Pay ₹${total.toLocaleString('en-IN')}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}