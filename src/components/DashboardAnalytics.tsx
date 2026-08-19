import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  BarChart3, 
  Users, 
  CheckCircle2, 
  Award, 
  TrendingUp, 
  Calendar, 
  ShieldCheck,
  GraduationCap,
  Sparkles
} from 'lucide-react';
import { EventItem, Attendee } from '../types';

interface DashboardAnalyticsProps {
  events: EventItem[];
  attendees: Attendee[];
}

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];

export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({
  events,
  attendees,
}) => {
  // 1. Metric calculations
  const totalEvents = events.length;
  const totalRegistrations = attendees.length;
  const totalCheckedIn = attendees.filter(a => a.status === 'checked_in').length;
  const overallRate = totalRegistrations > 0 ? Math.round((totalCheckedIn / totalRegistrations) * 100) : 0;
  const totalTrainingPointsAwarded = attendees
    .filter(a => a.status === 'checked_in')
    .reduce((sum, a) => sum + (a.awardedPoints || 5), 0);

  // 2. Bar Chart Data: Event Registration vs Check-In
  const eventBarData = events.map(e => {
    const eventAtts = attendees.filter(a => a.eventId === e.id);
    const checked = eventAtts.filter(a => a.status === 'checked_in').length;
    return {
      name: e.title.length > 20 ? e.title.slice(0, 18) + '...' : e.title,
      fullName: e.title,
      'Đăng ký': eventAtts.length || e.registeredCount,
      'Đã Check-in': checked,
      quota: e.quota,
    };
  });

  // 3. Pie Chart Data: Faculty distribution
  const facultyCounts: Record<string, number> = {};
  attendees.forEach(a => {
    const fac = a.faculty || 'Khác';
    facultyCounts[fac] = (facultyCounts[fac] || 0) + 1;
  });

  const facultyPieData = Object.keys(facultyCounts).map(fac => ({
    name: fac.replace('Khoa ', ''),
    fullName: fac,
    value: facultyCounts[fac],
  }));

  // 4. Category distribution
  const categoryCounts: Record<string, number> = {
    'Học thuật & AI': 0,
    'Tình nguyện': 0,
    'Văn nghệ - Thể thao': 0,
    'Kỹ năng': 0,
    'Đại hội & Tọa đàm': 0,
  };

  events.forEach(e => {
    if (e.category === 'academic') categoryCounts['Học thuật & AI'] += e.registeredCount;
    else if (e.category === 'volunteering') categoryCounts['Tình nguyện'] += e.registeredCount;
    else if (e.category === 'sports_arts') categoryCounts['Văn nghệ - Thể thao'] += e.registeredCount;
    else if (e.category === 'skills') categoryCounts['Kỹ năng'] += e.registeredCount;
    else categoryCounts['Đại hội & Tọa đàm'] += e.registeredCount;
  });

  const categoryBarData = Object.keys(categoryCounts).map(k => ({
    category: k,
    count: categoryCounts[k],
  }));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <span>BÁO CÁO TỔNG HỢP & PHÂN TÍCH HIỆU QUẢ HOẠT ĐỘNG ĐOÀN - HỘI ĐHHP</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 leading-tight">
            Bảng Thống kê & Báo cáo Tỷ lệ Tham dự
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dữ liệu thống kê số lượng đăng ký, điểm danh trực tiếp qua QR code và cấp điểm rèn luyện
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200 text-blue-900 text-xs font-semibold">
          <Calendar className="w-4 h-4 text-blue-600 mr-1" />
          <span>Học kỳ I • Năm học 2026 - 2027</span>
        </div>
      </div>

      {/* 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Tổng số sự kiện</div>
            <div className="text-2xl font-extrabold text-slate-900">{totalEvents}</div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">Đoàn - Hội ĐHHP</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Tổng lượt đăng ký</div>
            <div className="text-2xl font-extrabold text-indigo-700">{totalRegistrations}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Trên toàn trường</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Đã điểm danh (Check-in)</div>
            <div className="text-2xl font-extrabold text-emerald-700">{totalCheckedIn}</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">Tỷ lệ: {overallRate}%</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Điểm rèn luyện đã cấp</div>
            <div className="text-2xl font-extrabold text-amber-700">+{totalTrainingPointsAwarded}</div>
            <div className="text-[11px] text-amber-800 font-semibold mt-0.5">ĐRL tích lũy</div>
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Registration vs Check-In Comparison (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <TrendingUp className="w-4 h-4 text-blue-600 mr-2" />
                Số lượng Đăng ký vs Điểm danh thực tế theo Sự kiện
              </h3>
              <p className="text-[11px] text-slate-500">So sánh chỉ số tham gia giữa các hoạt động Đoàn - Hội</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eventBarData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 11, fill: '#64748b' }} 
                  angle={-15} 
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any, name: any) => [`${value} sinh viên`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="Đăng ký" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Đã Check-in" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Faculty Distribution Pie Chart (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <GraduationCap className="w-4 h-4 text-blue-600 mr-2" />
              Tỷ lệ Tham gia theo Khoa / Viện
            </h3>
            <p className="text-[11px] text-slate-500">Phân bố sinh viên tham gia phong trào</p>
          </div>

          <div className="h-60 w-full relative flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={facultyPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {facultyPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  formatter={(value: any) => [`${value} sinh viên`, 'Tham gia']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Mini legend */}
          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 text-[10px]">
            {facultyPieData.slice(0, 4).map((f, idx) => (
              <div key={idx} className="flex items-center space-x-1.5 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                <span className="truncate text-slate-700">{f.name}: <strong>{f.value}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Insights: Top Performing Events and Units */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center">
            <Sparkles className="w-4 h-4 text-amber-500 mr-2" />
            Top Sự kiện Đoàn - Hội thu hút Sinh viên nhất
          </h3>
          <div className="space-y-3">
            {events.slice(0, 3).map((evt, idx) => {
              const rate = Math.round((evt.registeredCount / evt.quota) * 100);
              return (
                <div key={evt.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900 line-clamp-1">{evt.title}</div>
                      <div className="text-[11px] text-slate-500">{evt.organizer}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-blue-700">{evt.registeredCount}/{evt.quota} vé</div>
                    <div className="text-[10px] text-emerald-600 font-semibold">{rate}% chỉ tiêu</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center">
            <ShieldCheck className="w-4 h-4 text-blue-600 mr-2" />
            Đơn vị Đoàn - Hội Tổ chức Nổi bật
          </h3>
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-slate-900">Ban Chấp hành Đoàn Trường ĐHHP</div>
                <div className="text-[11px] text-slate-500">Cấp Trường • 4 sự kiện lớn trong học kỳ</div>
              </div>
              <span className="px-2.5 py-1 bg-blue-600 text-white font-bold rounded-lg text-[11px]">
                965 ĐK
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-slate-900">Liên chi đoàn Khoa Công nghệ Thông tin</div>
                <div className="text-[11px] text-slate-500">Khoa / Viện • Hội thảo AI & Cuộc thi lập trình</div>
              </div>
              <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 font-bold rounded-lg text-[11px]">
                198 ĐK
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-slate-900">CLB Hiến máu Nhân đạo - Hội Sinh viên ĐHHP</div>
                <div className="text-[11px] text-slate-500">Câu lạc bộ • Ngày hội Giọt Hồng Sinh viên</div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg text-[11px]">
                385 ĐK
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
