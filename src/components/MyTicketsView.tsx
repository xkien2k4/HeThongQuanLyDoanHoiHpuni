import React, { useState } from 'react';
import { 
  Ticket, 
  Award, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  QrCode, 
  Download, 
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { EventItem, Attendee, AppUser } from '../types';
import { formatDateVi, getCategoryLabel } from '../utils/formatters';

interface MyTicketsViewProps {
  currentUser: AppUser;
  events: EventItem[];
  attendees: Attendee[];
  onOpenTicketModal: (attendee: Attendee, event: EventItem) => void;
  onExploreEvents: () => void;
}

export const MyTicketsView: React.FC<MyTicketsViewProps> = ({
  currentUser,
  events,
  attendees,
  onOpenTicketModal,
  onExploreEvents,
}) => {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'checked_in'>('all');

  // Filter student's tickets
  const myRegistrations = attendees.filter(
    a => a.studentId === currentUser.studentId || a.email === currentUser.email
  );

  const totalPoints = myRegistrations
    .filter(a => a.status === 'checked_in')
    .reduce((sum, a) => sum + (a.awardedPoints || 5), 0);

  const filteredRegistrations = myRegistrations.filter(a => {
    if (filter === 'checked_in') return a.status === 'checked_in';
    if (filter === 'upcoming') return a.status === 'registered';
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Profile & Points Card */}
      <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <img
              src={currentUser.avatar}
              alt={currentUser.fullName}
              className="w-16 h-16 rounded-full border-2 border-white/40 object-cover shadow-sm"
            />
            <div>
              <div className="text-xs text-blue-200 uppercase tracking-wider font-semibold">
                SỔ TAY ĐOÀN VIÊN • VÉ THAM DỰ SỰ KIỆN
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">{currentUser.fullName}</h2>
              <div className="text-xs text-blue-100 font-mono mt-0.5">
                MSV: {currentUser.studentId} • {currentUser.className} • {currentUser.faculty}
              </div>
            </div>
          </div>

          {/* Training points badge */}
          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20 flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-xs">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] text-amber-200 font-medium">Điểm rèn luyện tích lũy</div>
              <div className="text-2xl font-extrabold text-white">+{totalPoints} ĐRL</div>
              <div className="text-[10px] text-blue-200">Từ các hoạt động Đoàn - Hội</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              filter === 'all' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả vé ({myRegistrations.length})
          </button>
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              filter === 'upcoming' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sắp diễn ra ({myRegistrations.filter(a => a.status === 'registered').length})
          </button>
          <button
            onClick={() => setFilter('checked_in')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              filter === 'checked_in' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đã điểm danh ({myRegistrations.filter(a => a.status === 'checked_in').length})
          </button>
        </div>

        <button
          onClick={onExploreEvents}
          className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition cursor-pointer flex items-center"
        >
          Khám phá thêm sự kiện khác
          <ChevronRight className="w-4 h-4 ml-1" />
        </button>
      </div>

      {/* Ticket List Cards */}
      {filteredRegistrations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <Ticket className="w-12 h-12 mx-auto text-slate-300" />
          <h3 className="text-base font-bold text-slate-700">Chưa có vé nào trong mục này</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Hãy khám phá danh sách sự kiện của Đoàn - Hội Trường ĐHHP và đăng ký tham gia để tích lũy điểm rèn luyện!
          </p>
          <button
            onClick={onExploreEvents}
            className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer"
          >
            Xem danh sách sự kiện
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRegistrations.map((att) => {
            const event = events.find(e => e.id === att.eventId);
            if (!event) return null;

            const isCheckedIn = att.status === 'checked_in';
            const category = getCategoryLabel(event.category);

            return (
              <div
                key={att.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${category.bg} ${category.border}`}>
                      {category.label}
                    </span>

                    {isCheckedIn ? (
                      <span className="inline-flex items-center text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                        Đã điểm danh (+{att.awardedPoints || event.trainingPoints} ĐRL)
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-[11px] font-medium text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
                        Chờ điểm danh
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-slate-900 line-clamp-2 mb-2 leading-snug">
                    {event.title}
                  </h3>

                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-3">
                    <div className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 text-blue-600 mr-2 shrink-0" />
                      <span className="font-medium">{formatDateVi(event.startDate)}</span>
                    </div>

                    <div className="flex items-start">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 mr-2 shrink-0 mt-0.5" />
                      <span className="truncate">{event.location}</span>
                    </div>

                    <div className="flex items-center">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-600 mr-2 shrink-0" />
                      <span className="truncate">{event.organizer}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs bg-blue-50/70 px-3 py-2 rounded-xl border border-blue-100">
                    <span className="text-slate-600 font-mono text-[11px]">
                      Mã vé: <strong>{att.ticketCode}</strong>
                    </span>
                    <span className="font-bold text-amber-800 text-[11px]">
                      +{event.trainingPoints} ĐRL
                    </span>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    Đăng ký: {new Date(att.registeredAt).toLocaleDateString('vi-VN')}
                  </span>

                  <button
                    onClick={() => onOpenTicketModal(att, event)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer flex items-center"
                  >
                    <QrCode className="w-3.5 h-3.5 mr-1.5" />
                    Xem mã QR Vé
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
