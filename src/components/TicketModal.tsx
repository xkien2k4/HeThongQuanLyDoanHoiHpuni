import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { 
  X, 
  Download, 
  Printer, 
  Copy, 
  Check, 
  Calendar, 
  MapPin, 
  User, 
  Award, 
  Mail, 
  Share2, 
  ShieldCheck, 
  Sparkles,
  QrCode as QrIcon
} from 'lucide-react';
import { EventItem, Attendee } from '../types';
import { formatDateVi } from '../utils/formatters';
import { APP_CONFIG } from '../mockData';

interface TicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem;
  attendee: Attendee;
  onSimulateEmailResend?: (attendee: Attendee, event: EventItem) => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({
  isOpen,
  onClose,
  event,
  attendee,
  onSimulateEmailResend,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (isOpen && canvasRef.current && attendee.ticketCode) {
      QRCode.toCanvas(
        canvasRef.current,
        attendee.ticketCode,
        {
          width: 220,
          margin: 2,
          color: {
            dark: '#1e3a8a', // Deep Blue
            light: '#ffffff',
          },
        },
        (error) => {
          if (error) console.error('QR code generation error:', error);
        }
      );
    }
  }, [isOpen, attendee.ticketCode]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(attendee.ticketCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTicket = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `Ticket_${attendee.studentId}_${event.id}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSendEmail = () => {
    if (onSimulateEmailResend) {
      onSimulateEmailResend(attendee, event);
    }
    setEmailSent(true);
    setTimeout(() => setEmailSent(false), 4000);
  };

  const isCheckedIn = attendee.status === 'checked_in';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-sm sm:text-base">VÉ THAM DỰ SỰ KIỆN ĐOÀN - HỘI ĐHHP</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Ticket Pass Body */}
        <div className="p-6 bg-slate-50/50">
          <div className="bg-white rounded-xl border-2 border-dashed border-blue-200 p-5 shadow-xs relative overflow-hidden">
            {/* Corner Decorative circles for Ticket aesthetics */}
            <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-50 border-r-2 border-blue-200"></div>
            <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-50 border-l-2 border-blue-200"></div>

            {/* University & Union Branding */}
            <div className="text-center pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center justify-center space-x-2 mb-1.5">
                {APP_CONFIG.logoUrl && (
                  <img 
                    src={APP_CONFIG.logoUrl} 
                    alt="Logo ĐHHP" 
                    className="w-7 h-7 rounded-full object-contain bg-white border border-sky-200 p-0.5" 
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
                  TRƯỜNG ĐẠI HỌC HẢI PHÒNG • ĐOÀN THANH NIÊN
                </div>
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                {event.organizer}
              </div>
              <h4 className="font-bold text-base text-slate-900 mt-2 leading-tight px-4">
                {event.title}
              </h4>
            </div>

            {/* Main QR Code & Ticket Code */}
            <div className="flex flex-col items-center justify-center my-2">
              <div className="p-2 bg-white rounded-xl border border-blue-100 shadow-xs relative">
                <canvas ref={canvasRef} className="rounded-lg max-w-full" />
                {isCheckedIn && (
                  <div className="absolute inset-0 bg-emerald-900/80 backdrop-blur-xs rounded-xl flex flex-col items-center justify-center text-white p-2">
                    <Check className="w-10 h-10 text-emerald-300 mb-1" />
                    <span className="font-bold text-sm tracking-wide">ĐÃ ĐIỂM DANH</span>
                    <span className="text-[10px] text-emerald-200 mt-0.5">
                      {attendee.checkedInAt && new Date(attendee.checkedInAt).toLocaleTimeString('vi-VN')}
                    </span>
                  </div>
                )}
              </div>

              {/* Unique Ticket Code */}
              <div className="mt-3 flex items-center space-x-2 bg-blue-50/80 px-3 py-1.5 rounded-lg border border-blue-200">
                <span className="font-mono text-xs font-bold text-blue-900 tracking-wider">
                  {attendee.ticketCode}
                </span>
                <button
                  onClick={handleCopyCode}
                  className="text-blue-600 hover:text-blue-800 p-0.5 transition cursor-pointer"
                  title="Sao chép mã"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Attendee & Event Metadata */}
            <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-lg">
                <div className="text-[10px] text-slate-500 font-medium">Họ tên sinh viên</div>
                <div className="font-bold text-slate-900">{attendee.fullName}</div>
                <div className="text-[11px] text-blue-700 font-mono">MSV: {attendee.studentId}</div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-lg">
                <div className="text-[10px] text-slate-500 font-medium">Lớp / Khoa</div>
                <div className="font-semibold text-slate-800 truncate">{attendee.className}</div>
                <div className="text-[10px] text-slate-600 truncate">{attendee.faculty}</div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-lg col-span-2">
                <div className="flex items-center text-slate-700 font-medium mb-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 mr-1.5" />
                  <span>{formatDateVi(event.startDate)}</span>
                </div>
                <div className="flex items-start text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 mr-1.5 shrink-0 mt-0.5" />
                  <span className="text-[11px] text-slate-600">{event.location}</span>
                </div>
              </div>
            </div>

            {/* Training Points Confirmation */}
            <div className="mt-3 flex items-center justify-between text-xs bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg text-amber-900">
              <span className="flex items-center font-medium">
                <Award className="w-4 h-4 text-amber-600 mr-1.5" />
                Quyền lợi điểm danh:
              </span>
              <span className="font-bold text-amber-800">+{event.trainingPoints} Điểm rèn luyện</span>
            </div>

            <div className="text-center text-[10px] text-slate-400 mt-3 italic">
              * Vui lòng xuất trình mã QR này tại bàn tiếp đón của Ban Tổ Chức để điểm danh vào hội trường.
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownloadTicket}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition cursor-pointer flex items-center"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Tải ảnh vé PNG
            </button>

            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              In vé
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleSendEmail}
              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-200 transition cursor-pointer flex items-center"
              title="Gửi bản sao vé qua email sinh viên"
            >
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              {emailSent ? 'Đã gửi email mô phỏng!' : 'Gửi lại Email'}
            </button>

            <button
              onClick={onClose}
              className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
