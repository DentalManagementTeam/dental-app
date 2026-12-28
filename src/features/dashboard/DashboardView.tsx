import React, { useState } from 'react';
import {
  Calendar,
  DollarSign,
  AlertTriangle,
  Lightbulb,
  Sparkles,
  TrendingUp,
  XCircle,
  Check,
  ChevronRight,
  Info,
  Stethoscope,
  BarChart3,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Appointment,
  Branch,
  DentalLabCase,
  InventoryItem,
  Invoice,
  Patient,
  PatientRecall,
  Payment,
  TreatmentPlan,
  User,
} from '../../types/dental';
import { OperationalDashboardView } from './OperationalDashboardView';

interface DashboardViewProps {
  metrics: {
    totalPatients: number;
    todayAppointments: number;
    inChair: number;
    waiting: number;
    completedToday: number;
    scheduledUpcoming: number;
    totalRevenueBilled: number;
    totalCollected: number;
    totalOutstanding: number;
    lowStockCount: number;
    activeLabCases: number;
    availableDentistsCount: number;
    totalChairs: number;
  };
  todayAppointments: Appointment[];
  activeBranch: Branch;
  currentUser: User;
  onNavigate: (tab: string) => void;
  onSelectPatient: (patientId: string) => void;
  onUpdateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  patients?: Patient[];
  appointments?: Appointment[];
  invoices?: Invoice[];
  payments?: Payment[];
  inventory?: InventoryItem[];
  labCases?: DentalLabCase[];
  treatmentPlans?: TreatmentPlan[];
  recalls?: PatientRecall[];
  branches?: Branch[];
  users?: User[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  todayAppointments,
  activeBranch,
  currentUser,
  onNavigate,
  onSelectPatient,
  onUpdateAppointmentStatus,
  patients = [],
  appointments = [],
  invoices = [],
  payments = [],
  inventory = [],
  labCases = [],
  treatmentPlans = [],
  recalls = [],
  branches = [],
  users = [],
}) => {
  const [dashboardMode, setDashboardMode] = useState<'clinical' | 'operational'>('clinical');

  // Chair utilization data matching image_981fdeff.png
  const chairUtilization = [
    { chair: 'Chair 1', rate: 82, booked: 7.2, operatory: 'General Operatory A', status: 'In Use' },
    { chair: 'Chair 2', rate: 94, booked: 8.5, operatory: 'Surgical Suite 1', status: 'In Use' },
    { chair: 'Chair 3', rate: 76, booked: 6.8, operatory: 'Orthodontic Bay', status: 'Available' },
    { chair: 'Chair 4', rate: 85, booked: 7.6, operatory: 'Hygiene & Scaling', status: 'In Use' },
    { chair: 'Chair 5', rate: 92, booked: 8.2, operatory: 'Pediatric Clinic', status: 'In Use' },
  ];

  const [hoveredChair, setHoveredChair] = useState<number | null>(null);

  // AI Insights interactive state
  const [insights, setInsights] = useState([
    {
      id: 'no-show',
      icon: AlertTriangle,
      iconColor: 'text-amber-500',
      iconBg: 'bg-amber-50',
      title: 'No-show Prediction',
      body: 'AI predicts 3 likely no-shows today based on patient history and rainy weather patterns.',
      confidence: '87%',
      actionLabel: 'View Details',
      actionTab: 'appointments',
      dismissed: false,
      applied: false,
    },
    {
      id: 'scheduling',
      icon: Lightbulb,
      iconColor: 'text-[#16a34a]',
      iconBg: 'bg-emerald-50',
      title: 'Scheduling Optimization',
      body: 'AI suggests overbooking Chair 3 at 2:00 PM to maximize utilization without wait time.',
      confidence: '92%',
      actionLabel: 'Apply',
      actionTab: 'appointments',
      dismissed: false,
      applied: false,
    },
    {
      id: 'revenue',
      icon: TrendingUp,
      iconColor: 'text-[#16a34a]',
      iconBg: 'bg-emerald-50',
      title: 'Revenue Opportunity',
      body: '15 patients are due for preventive cleanings this month. Automated recall campaign ready.',
      confidence: '+$3,450',
      actionLabel: 'Send Recalls',
      actionTab: 'patients',
      dismissed: false,
      applied: false,
    },
  ]);

  const handleApplyInsight = (id: string, actionTab: string) => {
    setInsights(prev =>
      prev.map(item => (item.id === id ? { ...item, applied: true } : item))
    );
    if (actionTab) {
      onNavigate(actionTab);
    }
  };

  const handleDismissInsight = (id: string) => {
    setInsights(prev =>
      prev.map(item => (item.id === id ? { ...item, dismissed: true } : item))
    );
  };

  // Revenue Trend dataset matching reference image_696b95de.png ($0K - $180K over Jan - Dec)
  const revenueTrendData = [
    { month: 'Jan', fullName: 'January 2026', revenue: 98, target: 92, invoices: 142, growth: '+6.5%' },
    { month: 'Feb', fullName: 'February 2026', revenue: 104, target: 98, invoices: 156, growth: '+8.2%' },
    { month: 'Mar', fullName: 'March 2026', revenue: 111, target: 105, invoices: 168, growth: '+9.4%' },
    { month: 'Apr', fullName: 'April 2026', revenue: 118, target: 112, invoices: 174, growth: '+10.8%' },
    { month: 'May', fullName: 'May 2026', revenue: 125, target: 118, invoices: 189, growth: '+12.1%' },
    { month: 'Jun', fullName: 'June 2026', revenue: 132, target: 125, invoices: 195, growth: '+14.5%' },
    { month: 'Jul', fullName: 'July 2026', revenue: 127, target: 125, invoices: 182, growth: '+11.2%' },
    { month: 'Aug', fullName: 'August 2026', revenue: 135, target: 130, invoices: 201, growth: '+15.3%' },
    { month: 'Sep', fullName: 'September 2026', revenue: 142, target: 135, invoices: 215, growth: '+16.8%' },
    { month: 'Oct', fullName: 'October 2026', revenue: 138, target: 135, invoices: 208, growth: '+14.9%' },
    { month: 'Nov', fullName: 'November 2026', revenue: 146, target: 140, invoices: 224, growth: '+17.4%' },
    { month: 'Dec', fullName: 'December 2026', revenue: 152, target: 145, invoices: 236, growth: '+18.4%' },
  ];

  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(null);

  // SVG dimensions & Catmull-Rom smooth cubic bezier spline calculations
  // viewBox: 0 0 900 240
  // Clean coordinates with increased vertical amplitude for maximum clarity
  const chartPoints = revenueTrendData.map((d, i) => {
    const x = 15 + i * (870 / (revenueTrendData.length - 1));
    const y = 240 - (d.revenue / 180) * 240;
    return { ...d, x, y };
  });

  const getSplinePath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    const d = [`M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = i > 0 ? pts[i - 1] : pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = i + 2 < pts.length ? pts[i + 2] : p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d.push(`C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`);
    }
    return d.join(' ');
  };

  const revenueLinePath = getSplinePath(chartPoints);
  const revenueAreaPath = `${revenueLinePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)},240 L ${chartPoints[0].x.toFixed(1)},240 Z`;

  const yAxisLevels = [
    { label: '$180K', y: 15 },
    { label: '$150K', y: 45.8 },
    { label: '$120K', y: 76.7 },
    { label: '$90K', y: 107.5 },
    { label: '$60K', y: 138.3 },
    { label: '$30K', y: 169.2 },
    { label: '$0K', y: 200 },
  ];

  const activeMonthData = hoveredMonthIndex !== null ? chartPoints[hoveredMonthIndex] : chartPoints[chartPoints.length - 1];

  const doctorLastName = currentUser?.name?.split(' ').pop() || 'Mitchell';
  const todayCount = metrics.todayAppointments || todayAppointments.length || 24;

  return (
    <div className="space-y-4 max-w-7xl mx-auto bg-white min-h-full pb-8">
      {/* Dashboard Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-md ring-1 ring-slate-900/5">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setDashboardMode('clinical')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
              dashboardMode === 'clinical'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className={`w-3.5 h-3.5 ${dashboardMode === 'clinical' ? 'text-[#16a34a]' : 'text-slate-400'}`} />
            <span>Clinical Doctor View</span>
          </button>

          <button
            type="button"
            onClick={() => setDashboardMode('operational')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
              dashboardMode === 'operational'
                ? 'bg-[#16a34a] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-[#16a34a]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Operational & Executive Overview</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                dashboardMode === 'operational' ? 'bg-[#15803d] text-white' : 'bg-emerald-100 text-[#16a34a]'
              }`}
            >
              Comprehensive
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#16a34a] animate-pulse"></span>
            Real-time DB Engine
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-semibold text-slate-700">{activeBranch?.name}</span>
        </div>
      </div>

      {dashboardMode === 'operational' ? (
        <OperationalDashboardView
          patients={patients}
          appointments={appointments.length > 0 ? appointments : todayAppointments}
          invoices={invoices}
          payments={payments}
          inventory={inventory}
          labCases={labCases}
          treatmentPlans={treatmentPlans}
          recalls={recalls}
          branches={branches}
          users={users}
          activeBranch={activeBranch}
          currentUser={currentUser}
          onNavigate={onNavigate}
          onSelectPatient={onSelectPatient}
        />
      ) : (
        <>
          {/* 1. Compact Header Section matching image_981fdeff.png */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Welcome back, Dr. {doctorLastName}. Here's what's happening at your clinic today.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                Facility: {activeBranch?.name || 'Downtown Clinic'}
              </span>
              <button
                onClick={() => onNavigate('appointments')}
                className="px-3 py-1 bg-[#16a34a] hover:bg-[#15803d] active:bg-[#166534] text-white text-xs font-semibold rounded-md shadow-2xs transition-colors flex items-center gap-1"
              >
                <span>Operatory Schedule</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

      {/* 2. Top KPI Stat Cards (4 compact cards matching image_981fdeff.png with sharp border & elevated shadow) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Today's Appointments */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-between hover:border-slate-300 ring-1 ring-slate-900/5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Today's Appointments
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
              {todayCount}
            </div>
            <div className="text-[11px] font-semibold text-[#16a34a] mt-0.5">
              +3 from yesterday
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-[#16a34a] flex items-center justify-center shrink-0 shadow-2xs">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Cancellations / No-shows */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-between hover:border-slate-300 ring-1 ring-slate-900/5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Cancellations / No-shows
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
              3
            </div>
            <div className="text-[11px] font-semibold text-amber-600 mt-0.5">
              12.5% rate
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0 shadow-2xs">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Revenue Today */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-between hover:border-slate-300 ring-1 ring-slate-900/5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Revenue Today
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
              ${metrics.totalRevenueBilled > 0 ? (metrics.totalRevenueBilled / 100).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '8,450'}
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
              $127K this month
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-[#16a34a] flex items-center justify-center shrink-0 shadow-2xs">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Outstanding Payments */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-between hover:border-slate-300 ring-1 ring-slate-900/5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Outstanding Payments
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
              ${metrics.totalOutstanding > 0 ? (metrics.totalOutstanding / 100).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '12,340'}
            </div>
            <div className="text-[11px] font-semibold text-rose-600 mt-0.5">
              18 overdue invoices
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Main Two-Column Grid:
          - Left Column (7 Cols): Appointment Utilization + Revenue Trend (same size and after Appointment Utilization)
          - Right Column (5 Cols): AI Insights + Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left Column (7 Cols): Appointment Utilization + Revenue Trend */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Card 1: Appointment Utilization Bar Chart */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 ring-1 ring-slate-900/5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                  Appointment Utilization
                </h2>
                <p className="text-[11px] text-slate-500">
                  Operating chair occupancy & treatment load today
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#16a34a] border border-emerald-200">
                Avg: 85.8% Optimal
              </span>
            </div>

            {/* Bar Chart Canvas with Y-Axis */}
            <div className="relative pt-4 pb-1">
              <div className="flex">
                {/* Y-Axis Labels */}
                <div className="flex flex-col justify-between text-[10px] font-mono text-slate-400 pr-3 pb-6 select-none h-48 text-right shrink-0">
                  <span>100%</span>
                  <span>80%</span>
                  <span>60%</span>
                  <span>40%</span>
                  <span>20%</span>
                  <span>0%</span>
                </div>

                {/* Chart Grid Lines & Vertical Bars */}
                <div className="flex-1 relative h-48 border-l border-b border-slate-200">
                  {/* Horizontal guide lines */}
                  <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-100" />
                  <div className="absolute inset-x-0 top-[20%] border-t border-dashed border-slate-100" />
                  <div className="absolute inset-x-0 top-[40%] border-t border-dashed border-slate-100" />
                  <div className="absolute inset-x-0 top-[60%] border-t border-dashed border-slate-100" />
                  <div className="absolute inset-x-0 top-[80%] border-t border-dashed border-slate-100" />

                  {/* Vertical Bar Columns */}
                  <div className="absolute inset-0 flex items-end justify-around px-3 sm:px-6">
                    {chairUtilization.map((c, i) => {
                      const isHovered = hoveredChair === i;
                      return (
                        <div
                          key={c.chair}
                          onMouseEnter={() => setHoveredChair(i)}
                          onMouseLeave={() => setHoveredChair(null)}
                          className="flex flex-col items-center h-full justify-end group cursor-pointer relative w-10 sm:w-14"
                        >
                          {/* Interactive Tooltip on Hover */}
                          {isHovered && (
                            <div className="absolute -top-12 z-20 bg-slate-900 text-white text-[11px] px-2.5 py-1 rounded shadow-lg whitespace-nowrap animate-fadeIn pointer-events-none">
                              <span className="font-bold">{c.chair}: {c.rate}%</span>
                              <span className="text-slate-300 ml-1">({c.booked} hrs booked)</span>
                            </div>
                          )}

                          {/* Bar Body with user's Green Color */}
                          <div
                            style={{ height: `${c.rate}%` }}
                            className={`w-full rounded-t-md transition-all duration-300 ${
                              isHovered
                                ? 'bg-[#15803d] shadow-sm'
                                : 'bg-[#22c55e] hover:bg-[#16a34a]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* X-Axis Labels */}
              <div className="flex justify-around pl-9 sm:pl-10 pr-3 sm:pr-6 pt-2 text-xs font-semibold text-slate-700">
                {chairUtilization.map((c, i) => (
                  <div
                    key={c.chair}
                    className={`text-center w-10 sm:w-14 truncate transition-colors ${
                      hoveredChair === i ? 'text-[#16a34a]' : ''
                    }`}
                  >
                    {c.chair}
                  </div>
                ))}
              </div>
            </div>

            {/* Chair Quick Summary Footer */}
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
                  <span>Operating Active (4)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span>Available / Sanitized (1)</span>
                </span>
              </div>
              <button
                onClick={() => onNavigate('appointments')}
                className="text-[#16a34a] hover:text-[#15803d] font-semibold text-xs flex items-center gap-1"
              >
                <span>View Chair Schedule</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 2: Revenue Trend (Enlarged size, high clarity green spline) */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 ring-1 ring-slate-900/5 space-y-3.5">
            {/* Card Header matching Appointment Utilization format */}
            <div className="flex items-center justify-between mb-1 border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Revenue Trend
                </h2>
                <p className="text-[11px] text-slate-500">
                  Annual clinical billing progression & collections trajectory
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-[#16a34a] border border-emerald-200">
                  {activeMonthData.fullName}: ${(activeMonthData.revenue * 1000).toLocaleString()} ({activeMonthData.growth})
                </span>
              </div>
            </div>

            {/* High-Clarity Chart Canvas with enlarged height & crisp HTML Y-Axis */}
            <div className="relative pt-2 pb-1">
              <div className="flex">
                {/* Crisp HTML Y-Axis Labels (Always sharp, never blurry or squeezed) */}
                <div className="flex flex-col justify-between text-[11px] sm:text-xs font-mono font-semibold text-slate-400 pr-3 pb-6 select-none h-60 sm:h-64 text-right shrink-0">
                  <span>$180K</span>
                  <span>$150K</span>
                  <span>$120K</span>
                  <span>$90K</span>
                  <span>$60K</span>
                  <span>$30K</span>
                  <span>$0K</span>
                </div>

                {/* Chart Grid Area & Enlarged Spline Curve */}
                <div className="flex-1 relative h-60 sm:h-64 border-l border-b border-slate-200">
                  {/* Subtle horizontal dashed grid lines */}
                  <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-200/90" />
                  <div className="absolute inset-x-0 top-[16.66%] border-t border-dashed border-slate-200/90" />
                  <div className="absolute inset-x-0 top-[33.33%] border-t border-dashed border-slate-200/90" />
                  <div className="absolute inset-x-0 top-[50%] border-t border-dashed border-slate-200/90" />
                  <div className="absolute inset-x-0 top-[66.66%] border-t border-dashed border-slate-200/90" />
                  <div className="absolute inset-x-0 top-[83.33%] border-t border-dashed border-slate-200/90" />

                  {/* High-Clarity SVG Spline and Gradient Area */}
                  <svg
                    viewBox="0 0 900 240"
                    className="absolute inset-0 w-full h-full overflow-visible select-none"
                  >
                    <defs>
                      <linearGradient id="revenueGradientGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#16a34a" stopOpacity="0.28" />
                        <stop offset="60%" stopColor="#16a34a" stopOpacity="0.08" />
                        <stop offset="100%" stopColor="#16a34a" stopOpacity="0.00" />
                      </linearGradient>

                      <filter id="greenGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#16a34a" floodOpacity="0.4" />
                      </filter>
                    </defs>

                    {/* Translucent Green Gradient Area Fill */}
                    <path
                      d={revenueAreaPath}
                      fill="url(#revenueGradientGreen)"
                    />

                    {/* Bold Green Curve Stroke (strokeWidth 3.5 for maximum clarity) */}
                    <path
                      d={revenueLinePath}
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Interactive Cursor Guide */}
                    {hoveredMonthIndex !== null && (
                      <line
                        x1={chartPoints[hoveredMonthIndex].x}
                        y1={0}
                        x2={chartPoints[hoveredMonthIndex].x}
                        y2={240}
                        stroke="#16a34a"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Data Point Dots on Curve */}
                    {chartPoints.map((pt, i) => {
                      const isHovered = hoveredMonthIndex === i;
                      return (
                        <g key={pt.month}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 7.5 : 4.5}
                            fill={isHovered ? '#15803d' : '#ffffff'}
                            stroke={isHovered ? '#ffffff' : '#16a34a'}
                            strokeWidth={isHovered ? 3 : 2.5}
                            className="transition-all duration-150 cursor-pointer"
                            filter={isHovered ? 'url(#greenGlow)' : undefined}
                          />

                          {/* Hover Hit Box */}
                          <rect
                            x={pt.x - 35}
                            y={0}
                            width={70}
                            height={240}
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredMonthIndex(i)}
                            onMouseLeave={() => setHoveredMonthIndex(null)}
                            onClick={() => onNavigate('billing')}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Interactive Tooltip on Hover */}
                  {hoveredMonthIndex !== null && (
                    <div
                      style={{
                        left: `${(chartPoints[hoveredMonthIndex].x / 900) * 100}%`,
                        top: `${(chartPoints[hoveredMonthIndex].y / 240) * 100}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-12 z-30 bg-slate-900 text-white text-[11px] px-2.5 py-1 rounded shadow-lg whitespace-nowrap animate-fadeIn pointer-events-none"
                    >
                      <span className="font-bold text-emerald-400">
                        {chartPoints[hoveredMonthIndex].fullName}: ${(chartPoints[hoveredMonthIndex].revenue * 1000).toLocaleString()}
                      </span>
                      <span className="text-slate-300 ml-1">({chartPoints[hoveredMonthIndex].growth})</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Crisp HTML X-Axis Month Labels */}
              <div className="flex justify-between pl-12 sm:pl-14 pr-2 pt-2.5 text-xs font-semibold text-slate-600">
                {revenueTrendData.map((d, i) => (
                  <div
                    key={d.month}
                    className={`text-center cursor-pointer transition-colors ${
                      hoveredMonthIndex === i ? 'text-[#16a34a] font-bold' : ''
                    }`}
                    onMouseEnter={() => setHoveredMonthIndex(i)}
                    onMouseLeave={() => setHoveredMonthIndex(null)}
                  >
                    {d.month}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Summary Bar */}
            <div className="mt-2 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
                  <span>Billed Actual</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>Target Achieved (&gt;98%)</span>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-slate-600">Annual Total: <strong className="text-slate-900 font-bold">$1,518,000</strong></span>
                <button
                  onClick={() => onNavigate('billing')}
                  className="text-[#16a34a] hover:text-[#15803d] font-semibold text-xs flex items-center gap-1"
                >
                  <span>View Billing & Invoices</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Today's Patient Schedule (Same size and directly after Revenue Trend) */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 ring-1 ring-slate-900/5 space-y-3.5">
            {/* Header matching reference image_0541a374.png */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Today's Schedule
                </h2>
                <p className="text-[11px] text-slate-500">
                  Confirmed patient appointments & operatory allocations
                </p>
              </div>
              <button
                onClick={() => onNavigate('appointments')}
                className="text-xs font-semibold text-[#16a34a] hover:text-[#15803d] transition-colors flex items-center gap-1"
              >
                <span>View Full Calendar</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Schedule Items List matching image_0541a374.png */}
            <div className="space-y-2.5">
              {[
                {
                  id: 'sch-1',
                  time: '9:00 AM',
                  patientName: 'Emma Thompson',
                  procedure: 'Routine Cleaning - Chair 1',
                  status: 'Confirmed',
                  statusBadgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
                  dotColor: 'bg-[#22c55e]',
                },
                {
                  id: 'sch-2',
                  time: '10:30 AM',
                  patientName: 'Michael Rodriguez',
                  procedure: 'Crown Preparation - Chair 2',
                  status: 'Risk: No-show',
                  statusBadgeClass: 'bg-amber-50/90 text-amber-700 border-amber-200/80',
                  dotColor: 'bg-amber-500',
                },
                {
                  id: 'sch-3',
                  time: '1:00 PM',
                  patientName: 'Sarah Chen',
                  procedure: 'Root Canal - Chair 3',
                  status: 'Pending',
                  statusBadgeClass: 'bg-blue-50/90 text-blue-700 border-blue-200/80',
                  dotColor: 'bg-blue-500',
                },
                {
                  id: 'sch-4',
                  time: '3:30 PM',
                  patientName: 'David Park',
                  procedure: 'Consultation - Chair 1',
                  status: 'Confirmed',
                  statusBadgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
                  dotColor: 'bg-[#22c55e]',
                },
              ].map((item) => (
                <div
                  key={item.id}
                  onClick={() => onNavigate('appointments')}
                  className="bg-slate-50/70 hover:bg-slate-100/80 border border-slate-200/80 rounded-xl px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                >
                  {/* Left Side: Time + Patient Name & Procedure */}
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-16 sm:w-20 shrink-0 text-xs sm:text-sm font-bold text-slate-800 font-mono sm:font-sans">
                      {item.time}
                    </span>

                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#16a34a] transition-colors truncate">
                        {item.patientName}
                      </div>
                      <div className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
                        {item.procedure}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Status Badge with Dot on the Right (matching image_0541a374.png) */}
                  <div className="shrink-0 flex items-center">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${item.statusBadgeClass} shadow-2xs`}
                    >
                      <span>{item.status}</span>
                      <span className={`w-2 h-2 rounded-full ${item.dotColor} shrink-0`} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): AI Insights Panel */}
        <div className="lg:col-span-5 space-y-3.5 sticky top-4">
          {/* Card: AI Insights Panel */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 space-y-3 ring-1 ring-slate-900/5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#16a34a]" />
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                  AI Insights
                </h2>
              </div>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-50 text-[#16a34a] border border-emerald-200">
                Live Clinical Engine
              </span>
            </div>

            {/* Insights Cards List */}
            <div className="space-y-2.5">
              {insights.filter(i => !i.dismissed).map(item => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm hover:shadow-md ring-1 ring-slate-900/5"
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded-md ${item.iconBg} ${item.iconColor} shrink-0`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-xs font-bold text-slate-800 tracking-tight">
                        {item.title}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.body}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-[11px] font-medium text-slate-500">
                        Confidence: <strong className="text-slate-800">{item.confidence}</strong>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleDismissInsight(item.id)}
                          className="text-[11px] text-slate-400 hover:text-slate-600 font-medium px-2 py-0.5 rounded transition-colors"
                        >
                          {item.id === 'scheduling' ? 'Ignore' : 'Dismiss'}
                        </button>

                        <button
                          onClick={() => handleApplyInsight(item.id, item.actionTab)}
                          className="px-2.5 py-1 bg-[#16a34a] hover:bg-[#15803d] active:bg-[#166534] text-white text-[11px] font-semibold rounded-md shadow-2xs transition-colors flex items-center gap-1"
                        >
                          {item.applied ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Done</span>
                            </>
                          ) : (
                            <span>{item.actionLabel}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Notice Banner */}
            <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 text-[11px] text-slate-600 flex items-center gap-2">
              <Info className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>AI model synchronized with today's real-time chair schedules and patient confirmations.</span>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
