import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  Mail,
  Fingerprint,
  Building2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Activity,
  Layers,
  Stethoscope,
  BadgeCheck,
  KeyRound,
  Check,
  X,
  HelpCircle,
  FileText,
  Calendar,
  Pill,
  CreditCard,
  ChevronRight
} from 'lucide-react';
import { User, Branch } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface LoginPageProps {
  onLoginSuccess: (user: User, branchId: string) => void;
  branches: Branch[];
  activeBranchId: string;
}

interface DemoProfile {
  name: string;
  email: string;
  role: string;
  specialty: string;
  avatarInitials: string;
  password: string;
  branchId: string;
}

const DEMO_PROFILES: DemoProfile[] = [
  {
    name: 'Dr. Rohan Wickramasinghe',
    email: 'rohan.w@dentflow.clinic',
    role: 'Clinic Owner',
    specialty: 'Oral Surgery & Implants',
    avatarInitials: 'RW',
    password: 'DentalClinic2026!',
    branchId: 'b-central',
  },
  {
    name: 'Dr. Sarah Jenkins',
    email: 'sarah.j@dentflow.clinic',
    role: 'Dental Surgeon',
    specialty: 'Orthodontist (BDS, MOrth)',
    avatarInitials: 'SJ',
    password: 'DentalClinic2026!',
    branchId: 'b-central',
  },
  {
    name: 'Dr. Marcus Lee',
    email: 'marcus.l@dentflow.clinic',
    role: 'Dentist',
    specialty: 'General Dentistry & Aesthetics',
    avatarInitials: 'ML',
    password: 'DentalClinic2026!',
    branchId: 'b-westside',
  },
  {
    name: 'Chamari Perera',
    email: 'chamari.p@dentflow.clinic',
    role: 'Receptionist',
    specialty: 'Front Desk & Patient Intake',
    avatarInitials: 'CP',
    password: 'DentalClinic2026!',
    branchId: 'b-central',
  },
  {
    name: 'Dineli Fernando',
    email: 'dineli.f@dentflow.clinic',
    role: 'Cashier',
    specialty: 'Billing & Claims Coordinator',
    avatarInitials: 'DF',
    password: 'DentalClinic2026!',
    branchId: 'b-central',
  },
  {
    name: 'Kasun Silva',
    email: 'kasun.s@dentflow.clinic',
    role: 'Dental Nurse',
    specialty: 'Sterilization & Inventory',
    avatarInitials: 'KS',
    password: 'DentalClinic2026!',
    branchId: 'b-central',
  },
];

const SHOWCASE_SLIDES = [
  {
    icon: Layers,
    title: 'Interactive FDI Odontogram',
    subtitle: 'High-Precision 2-Digit Dental Charting',
    description: 'Comprehensive 5-surface mapping for all 32 adult and 20 primary teeth. Real-time visual tracking of caries, root canals, zirconia crowns, and periodontal pocket depths.',
    tag: 'Clinical Intelligence',
  },
  {
    icon: Calendar,
    title: 'Multi-Chair Operatory Calendar',
    subtitle: 'Zero Conflict Scheduling Engine',
    description: 'Real-time multi-branch operatory chair management. Proactively detects dentist schedule collisions, patient double-booking, and chair sanitization buffers.',
    tag: 'Operatory Optimization',
  },
  {
    icon: Pill,
    title: 'Controlled E-Prescriptions',
    subtitle: 'Automated Drug-Allergy Cross Checks',
    description: 'SLMC-compliant digital formulary with dosage safeguards, contraindication warnings, and automatic allergy interaction alerts before authorization.',
    tag: 'Patient Safety',
  },
  {
    icon: CreditCard,
    title: 'Financial Ledger & POS Tokenization',
    subtitle: 'PCI-DSS Compliant Multi-Branch Billing',
    description: 'Seamless itemized invoicing, split-item insurance estimates, payment plans, and official receipt issuance with zero raw card data storage.',
    tag: 'Financial Governance',
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  branches = [],
  activeBranchId,
}) => {
  const [usernameOrEmail, setUsernameOrEmail] = useState('rohan.w@dentflow.clinic');
  const [password, setPassword] = useState('DentalClinic2026!');
  const [selectedBranchId, setSelectedBranchId] = useState(activeBranchId || 'b-central');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState<number | null>(null);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [biometricScanning, setBiometricScanning] = useState(false);

  // Auto-advance showcase slides every 6 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutSeconds && lockoutSeconds > 0) {
      const interval = setInterval(() => {
        setLockoutSeconds((prev) => (prev && prev > 1 ? prev - 1 : null));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [lockoutSeconds]);

  // Caps lock detection
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    if (!usernameOrEmail.trim()) {
      setErrorMessage('Please enter your clinic email or username.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.login({
        usernameOrEmail: usernameOrEmail.trim(),
        password,
        rememberMe,
      });

      if (response && response.user) {
        onLoginSuccess(response.user, response.user.branchId || selectedBranchId);
      } else {
        setErrorMessage('Sign-in did not return a user profile. Check that the API is running.');
      }
    } catch (err: unknown) {
      console.warn('Login request failed:', err);
      const msg = getErrorMessage(err) || 'Invalid username or password. Please verify credentials.';
      setErrorMessage(msg);

      if (msg.includes('locked') || msg.includes('Too many failed')) {
        setLockoutSeconds(900); // 15 mins
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const applyDemoProfile = (profile: DemoProfile) => {
    setUsernameOrEmail(profile.email);
    setPassword(profile.password);
    setSelectedBranchId(profile.branchId);
    setErrorMessage(null);
  };

  const handleBiometricAuth = () => {
    setBiometricScanning(true);
    setErrorMessage(null);
    setTimeout(() => {
      setBiometricScanning(false);
      const adminProfile = DEMO_PROFILES[0];
      setUsernameOrEmail(adminProfile.email);
      setPassword(adminProfile.password);
      handleLogin();
    }, 1200);
  };

  const [activeTab, setActiveTab] = useState<'Clinical Staff' | 'Patient Portal' | 'Administrator'>('Administrator');

  const handleTabChange = (tab: 'Clinical Staff' | 'Patient Portal' | 'Administrator') => {
    setActiveTab(tab);
    setErrorMessage(null);
    if (tab === 'Administrator') {
      applyDemoProfile(DEMO_PROFILES[0]);
    } else if (tab === 'Clinical Staff') {
      applyDemoProfile(DEMO_PROFILES[1]);
    } else {
      applyDemoProfile(DEMO_PROFILES[3]);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-end overflow-hidden bg-[#053824] p-4 font-sans sm:p-10">
      <img
        src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1800&q=80"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#053824]/80 via-[#053824]/35 to-[#053824]/55" />
      <div className="absolute left-8 top-8 z-10 hidden items-center gap-2 text-white sm:flex">
        <span className="inline-block h-3 w-3 rounded-full bg-[#8fd4ae]" />
        <span className="text-lg font-semibold tracking-wide">DentalOS</span>
      </div>

      <div className="relative z-10 mr-6 w-full max-w-[420px] rounded-2xl border border-[#b7e4cc] bg-white px-6 py-7 shadow-[0_10px_30px_rgba(5,130,93,0.18)] sm:mr-16 lg:mr-28">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#05825D] text-white shadow-md">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 3v18M3 12h18" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-3xl font-black tracking-tight text-[#05825D]">DMS</div>
          <div className="text-sm font-semibold text-slate-800">Dental Management System</div>
          <div className="mt-1 text-[11px] font-medium text-[#05825D]">Better Care | Healthier Tomorrow</div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-[#f3fbf7] p-1">
          {(['Clinical Staff', 'Patient Portal', 'Administrator'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabChange(tab)}
              className={`rounded-full px-2 py-1.5 text-[11px] font-semibold ${activeTab === tab ? 'bg-[#05825D] text-white' : 'text-slate-600'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {lockoutSeconds && (
          <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">Account locked. Wait {Math.floor(lockoutSeconds / 60)}m {lockoutSeconds % 60}s.</p>
        )}
        {errorMessage && !lockoutSeconds && (
          <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMessage}</p>
        )}

        <form onSubmit={handleLogin} onKeyDown={handleKeyDown} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            {activeTab === 'Administrator' ? 'Administrator user ID' : activeTab === 'Clinical Staff' ? 'Clinical staff user ID' : 'Patient portal user ID'}
            <span className="mt-1 flex h-10 items-center gap-2 rounded-lg border border-[#b7e4cc] px-3 focus-within:border-[#05825D]">
              <UserIcon className="h-4 w-4 text-[#05825D]" />
              <input
                type="text"
                required
                value={usernameOrEmail}
                onChange={event => setUsernameOrEmail(event.target.value)}
                disabled={isSubmitting || !!lockoutSeconds}
                className="w-full bg-transparent text-sm outline-none"
              />
            </span>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Secure access password
            <span className="mt-1 flex h-10 items-center gap-2 rounded-lg border border-[#b7e4cc] px-3 focus-within:border-[#05825D]">
              <Lock className="h-4 w-4 text-[#05825D]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={event => setPassword(event.target.value)}
                disabled={isSubmitting || !!lockoutSeconds}
                className="w-full bg-transparent text-sm outline-none"
              />
              <button type="button" tabIndex={-1} onClick={() => setShowPassword(value => !value)} className="text-slate-400">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
            {capsLockActive && <span className="mt-1 block text-[11px] font-medium text-amber-700">Caps Lock is on</span>}
          </label>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} className="accent-[#05825D]" />
              Keep session active
            </label>
            <button type="button" onClick={() => setShowForgotPasswordModal(true)} className="text-xs font-semibold text-[#05825D]">Reset access?</button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !!lockoutSeconds}
            className="h-11 w-full rounded-lg bg-gradient-to-r from-[#3dae78] to-[#05825D] text-sm font-semibold text-white hover:from-[#05825D] hover:to-[#03553c] disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in to portal'}
          </button>
        </form>

        <div className="mt-4 border-t border-slate-100 pt-3 text-center">
          <div className="text-[10px] font-bold tracking-wider text-[#05825D]">DEVELOPMENT SIGN-IN</div>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {DEMO_PROFILES.filter(profile => {
              if (activeTab === 'Administrator') return profile.role === 'Clinic Owner';
              if (activeTab === 'Clinical Staff') return profile.role === 'Dental Surgeon' || profile.role === 'Dentist';
              return profile.role === 'Receptionist' || profile.role === 'Cashier' || profile.role === 'Dental Nurse';
            }).map(profile => (
              <button key={profile.email} type="button" onClick={() => applyDemoProfile(profile)} className="rounded-full border border-[#b7e4cc] px-3 py-1 text-[11px] text-slate-700 hover:border-[#05825D] hover:text-[#05825D]">
                {profile.email}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-[#05825D]" />
          Secure sign-in for authorized clinic staff
        </p>
      </div>
      

      {/* FORGOT PASSWORD MODAL */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-sm bg-white border border-[#cbeee0] rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => {
                setShowForgotPasswordModal(false);
                setResetSuccess(false);
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-10 h-10 rounded-xl bg-[#e8f6f0] border border-[#bce5d5] flex items-center justify-center text-[#05825D] mb-4 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-slate-900">Reset Clinical Password</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Enter your verified practice email address. We will dispatch a secure time-limited verification token to your clinician inbox.
            </p>

            {resetSuccess ? (
              <div className="p-3.5 bg-[#e8f6f0] border border-[#b2e3cf] rounded-xl text-slate-800 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#05825D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#05825D]">Reset Link Dispatched</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Instructions sent to <span className="font-mono font-semibold text-slate-900">{resetEmail}</span>. Please verify within 15 minutes.
                  </p>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (resetEmail.trim()) {
                    setResetSuccess(true);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Staff Clinical Email
                  </label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="doctor@dentflow.clinic"
                    className="w-full bg-white border border-[#c6eadc] rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D] shadow-2xs font-medium"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotPasswordModal(false)}
                    className="px-3 py-2 text-xs text-slate-600 hover:text-slate-900 cursor-pointer font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#05825D] hover:bg-[#047152] text-white font-semibold text-xs rounded-xl shadow-md shadow-[#05825D]/20 cursor-pointer"
                  >
                    Send Verification Code
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

