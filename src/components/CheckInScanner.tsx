import React, { useState, useRef, useEffect, useCallback } from 'react';
import jsQR from 'jsqr';
import { 
  QrCode, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Camera, 
  CameraOff,
  Volume2, 
  VolumeX, 
  Users, 
  Award, 
  Clock, 
  SwitchCamera,
  UploadCloud,
  Check,
  RefreshCw,
  Sparkles,
  Info,
  ExternalLink
} from 'lucide-react';
import { EventItem, Attendee, AppUser } from '../types';
import { playScannerSound, formatDateVi } from '../utils/formatters';

interface CheckInScannerProps {
  events: EventItem[];
  attendees: Attendee[];
  currentUser: AppUser;
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onPerformCheckIn: (attendeeId: string, eventId: string, operatorName: string) => { 
    success: boolean; 
    message: string; 
    attendee?: Attendee; 
    alreadyCheckedIn?: boolean 
  };
}

export const CheckInScanner: React.FC<CheckInScannerProps> = ({
  events,
  attendees,
  currentUser,
  selectedEventId,
  onSelectEvent,
  onPerformCheckIn,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isScanningActive, setIsScanningActive] = useState(true);
  const [lastScannedResult, setLastScannedResult] = useState<{
    status: 'success' | 'warning' | 'error' | null;
    message: string;
    attendee?: Attendee;
    timestamp?: string;
  }>({ status: null, message: '' });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastProcessedCodeRef = useRef<string>('');
  const lastProcessedTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load available camera devices
  const updateAvailableDevices = useCallback(async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        setAvailableCameras(videoInputs);
        if (videoInputs.length > 0 && !selectedCameraId) {
          setSelectedCameraId(videoInputs[0].deviceId);
        }
      } catch (e) {
        console.warn('Could not enumerate devices:', e);
      }
    }
  }, [selectedCameraId]);

  useEffect(() => {
    updateAvailableDevices();
  }, [updateAvailableDevices]);

  const activeEvent = events.find(e => e.id === selectedEventId) || events[0];
  const eventAttendees = attendees.filter(a => a.eventId === activeEvent?.id);
  const checkedInCount = eventAttendees.filter(a => a.status === 'checked_in').length;
  const registeredCount = eventAttendees.length;
  const checkInRate = registeredCount > 0 ? Math.round((checkedInCount / registeredCount) * 100) : 0;

  // Recent scans for this event
  const recentCheckIns = eventAttendees
    .filter(a => a.status === 'checked_in' && a.checkedInAt)
    .sort((a, b) => new Date(b.checkedInAt!).getTime() - new Date(a.checkedInAt!).getTime())
    .slice(0, 8);

  // Keep refs for callbacks so startCamera and scanVideoFrame are never recreated unnecessarily
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const activeEventRef = useRef(activeEvent);
  activeEventRef.current = activeEvent;
  const allAttendeesRef = useRef(attendees);
  allAttendeesRef.current = attendees;
  const eventAttendeesRef = useRef(eventAttendees);
  eventAttendeesRef.current = eventAttendees;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const onPerformCheckInRef = useRef(onPerformCheckIn);
  onPerformCheckInRef.current = onPerformCheckIn;
  const onSelectEventRef = useRef(onSelectEvent);
  onSelectEventRef.current = onSelectEvent;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [qrDetectedFlash, setQrDetectedFlash] = useState(false);

  const handleProcessCode = useCallback((rawCode: string) => {
    if (!rawCode || !rawCode.trim()) return;

    let cleanCode = rawCode.trim();

    // Try parsing if QR content is JSON encoded (e.g. {"ticketCode":"...", "studentId":"..."})
    try {
      if (cleanCode.startsWith('{') && cleanCode.endsWith('}')) {
        const parsed = JSON.parse(cleanCode);
        if (parsed.ticketCode) {
          cleanCode = parsed.ticketCode;
        } else if (parsed.studentId) {
          cleanCode = parsed.studentId;
        }
      }
    } catch {
      // Raw string format
    }

    // Normalize code: replace underscores with hyphens if needed
    const cleanUpper = cleanCode.toUpperCase();
    const cleanNormalized = cleanUpper.replace(/_/g, '-');

    // Debounce duplicate scans within 3 seconds
    const now = Date.now();
    if (
      (lastProcessedCodeRef.current === cleanUpper || lastProcessedCodeRef.current === cleanNormalized) &&
      now - lastProcessedTimeRef.current < 2500
    ) {
      return;
    }

    lastProcessedCodeRef.current = cleanUpper;
    lastProcessedTimeRef.current = now;

    // Flash green visual indicator
    setQrDetectedFlash(true);
    setTimeout(() => setQrDetectedFlash(false), 800);

    const currentEvent = activeEventRef.current;
    const allEvents = eventsRef.current;
    const currentAttendees = eventAttendeesRef.current;
    const allAttendees = allAttendeesRef.current;
    const performCheckIn = onPerformCheckInRef.current;
    const selectEvent = onSelectEventRef.current;
    const user = currentUserRef.current;

    // 1. Search in current event's attendee list first
    let target = currentAttendees.find(
      a => 
        a.ticketCode.toUpperCase() === cleanUpper || 
        a.ticketCode.toUpperCase() === cleanNormalized ||
        a.studentId.toUpperCase() === cleanUpper ||
        a.id.toUpperCase() === cleanUpper
    );

    let matchedEvent = currentEvent;

    // 2. If not found in current event, search globally in all attendees across all events!
    if (!target) {
      const globalTarget = allAttendees.find(
        a => 
          a.ticketCode.toUpperCase() === cleanUpper || 
          a.ticketCode.toUpperCase() === cleanNormalized ||
          a.studentId.toUpperCase() === cleanUpper ||
          a.id.toUpperCase() === cleanUpper
      );

      if (globalTarget) {
        target = globalTarget;
        matchedEvent = allEvents.find(e => e.id === globalTarget.eventId) || currentEvent;
        // Automatically switch event in dropdown to the matched event
        if (selectEvent && globalTarget.eventId !== currentEvent?.id) {
          selectEvent(globalTarget.eventId);
        }
      }
    }

    if (!target) {
      if (soundEnabledRef.current) playScannerSound('error');
      setLastScannedResult({
        status: 'error',
        message: `Mã "${cleanCode}" không tồn tại trong hệ thống vé sự kiện!`,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      });
      return;
    }

    if (target.status === 'checked_in') {
      if (soundEnabledRef.current) playScannerSound('warning');
      setLastScannedResult({
        status: 'warning',
        message: `Sinh viên ${target.fullName} (MSV: ${target.studentId}) ĐÃ ĐIỂM DANH trước đó vào lúc ${target.checkedInAt ? new Date(target.checkedInAt).toLocaleTimeString('vi-VN') : ''}!`,
        attendee: target,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      });
      return;
    }

    // Perform check-in
    const result = performCheckIn(target.id, target.eventId, user.fullName);
    if (result.success) {
      if (soundEnabledRef.current) playScannerSound('success');
      setLastScannedResult({
        status: 'success',
        message: `Điểm danh thành công! Đã cấp +${matchedEvent?.trainingPoints || 5} Điểm rèn luyện cho sinh viên ${target.fullName} (${target.faculty || 'ĐHHP'}).`,
        attendee: result.attendee,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      });
      setManualCode('');
    }
  }, []);

  // Frame scanning loop with optimized jsQR downscaling & attemptBoth
  const scanVideoFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (
      video &&
      canvas &&
      video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      video.videoWidth > 0 &&
      isScanningActive
    ) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        // Optimal scan resolution (max 640px) for fast 60fps QR decoding with zero CPU stall
        const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
        const scanWidth = Math.round(video.videoWidth * scale);
        const scanHeight = Math.round(video.videoHeight * scale);

        canvas.width = scanWidth;
        canvas.height = scanHeight;
        ctx.drawImage(video, 0, 0, scanWidth, scanHeight);

        const imageData = ctx.getImageData(0, 0, scanWidth, scanHeight);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (code && code.data) {
          handleProcessCode(code.data);
        }
      }
    }

    animFrameIdRef.current = requestAnimationFrame(scanVideoFrame);
  }, [handleProcessCode, isScanningActive]);

  // Stop Camera Stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Track stop error:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    setIsCameraActive(false);
    setIsStartingCamera(false);
  }, []);

  // Start Camera Stream with Progressive Fallbacks & Safety Timeout
  const startCamera = useCallback(async (overrideDeviceId?: string, overrideFacingMode?: 'environment' | 'user') => {
    setCameraError(null);
    setIsStartingCamera(true);

    const getUserMediaWithTimeout = (constraints: MediaStreamConstraints, timeoutMs = 8000) => {
      return Promise.race([
        navigator.mediaDevices.getUserMedia(constraints),
        new Promise<MediaStream>((_, reject) =>
          setTimeout(() => reject(new Error('Hết thời gian chờ phản hồi từ Camera (Timeout 8s). Trình duyệt hoặc ứng dụng khác có thể đang khóa camera.')), timeoutMs)
        ),
      ]);
    };

    try {
      // Stop existing stream if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          try {
            track.stop();
          } catch (e) {
            console.warn('Track stop error:', e);
          }
        });
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ truy cập MediaDevices Camera.');
      }

      const devId = overrideDeviceId !== undefined ? overrideDeviceId : selectedCameraId;
      const targetFacing = overrideFacingMode !== undefined ? overrideFacingMode : cameraFacingMode;
      let stream: MediaStream | null = null;

      // Strategy 1: Specific device ID if chosen
      if (devId) {
        try {
          stream = await getUserMediaWithTimeout({
            video: { deviceId: { exact: devId } },
            audio: false,
          });
        } catch (devErr) {
          console.warn('Selected deviceId failed, trying fallback...', devErr);
        }
      }

      // Strategy 2: Ideal facingMode
      if (!stream) {
        try {
          stream = await getUserMediaWithTimeout({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (e1) {
          console.warn('Strategy 2 ideal constraint failed, falling back to basic video...', e1);
          // Strategy 3: Basic generic video constraint
          stream = await getUserMediaWithTimeout({
            video: true,
            audio: false,
          });
        }
      }

      if (!stream) {
        throw new Error('Không thể lấy luồng dữ liệu từ Camera.');
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.setAttribute('autoplay', 'true');
        videoRef.current.setAttribute('muted', 'true');
        videoRef.current.muted = true;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn('Video play caught:', playErr);
        }
      }

      setIsCameraActive(true);
      setCameraError(null);
      setIsStartingCamera(false);

      // Start scan loop
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      animFrameIdRef.current = requestAnimationFrame(scanVideoFrame);

      // Refresh available device labels
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter(d => d.kind === 'videoinput');
          setAvailableCameras(videoInputs);
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setIsCameraActive(false);
      setIsStartingCamera(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Quyền Camera bị từ chối hoặc bị hạn chế bởi khung xem trước (iframe). Bạn hãy mở ứng dụng ở Tab mới hoặc bấm vào biểu tượng Ổ khóa / Camera trên thanh địa chỉ trình duyệt để Cho phép (Allow).');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('Không tìm thấy thiết bị Camera nào trên máy tính / điện thoại của bạn.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Camera đang bị ứng dụng khác (Zoom, Teams, Meet, Zalo...) sử dụng. Vui lòng đóng ứng dụng đó và bấm Thử lại.');
      } else if (err.name === 'OverconstrainedError') {
        setCameraError('Camera của thiết bị không đáp ứng độ phân giải yêu cầu. Đang tự động chuyển sang chế độ cơ bản.');
      } else {
        setCameraError('Không thể khởi động Camera: ' + (err.message || 'Lỗi không xác định'));
      }
    }
  }, [cameraFacingMode, scanVideoFrame, selectedCameraId]);

  // Clean up on component unmount only
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Handle image upload scan
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imgData.data, imgData.width, imgData.height);
          if (qr && qr.data) {
            handleProcessCode(qr.data);
          } else {
            if (soundEnabled) playScannerSound('error');
            setLastScannedResult({
              status: 'error',
              message: 'Không nhận diện được mã QR hợp lệ trong hình ảnh tải lên!',
              timestamp: new Date().toLocaleTimeString('vi-VN'),
            });
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();
    handleProcessCode(manualCode);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Event Selector Bar */}
      <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-sky-700 uppercase tracking-wider mb-1">
            <QrCode className="w-4 h-4 text-sky-600" />
            <span>CỔNG QUÉT QR & ĐIỂM DANH SỰ KIỆN TRỰC TIẾP</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 leading-tight">
            Quét mã Check-in tại Bàn Tiếp đón
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cán bộ điểm danh: <strong>{currentUser.fullName}</strong> ({currentUser.organizerUnit || 'Ban Tổ Chức'})
          </p>
        </div>

        {/* Event Selector Dropdown & Audio Toggle */}
        <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <label className="text-xs font-semibold text-slate-700 shrink-0">Chọn sự kiện:</label>
          <select
            value={activeEvent?.id || ''}
            onChange={(e) => onSelectEvent(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-sky-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-sky-50/50 font-sans max-w-md"
          >
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.title} ({evt.registeredCount} đã ĐK)
              </option>
            ))}
          </select>

          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl border transition cursor-pointer flex items-center justify-center ${
              soundEnabled ? 'bg-sky-50 border-sky-200 text-sky-700' : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            title={soundEnabled ? 'Âm thanh máy quét: Đang BẬT' : 'Âm thanh máy quét: Đang TẮT'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Real-time Event Metrics Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Tổng số đăng ký</div>
            <div className="text-lg font-bold text-slate-900">{registeredCount} <span className="text-xs font-normal text-slate-500">/ {activeEvent?.quota || 0}</span></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Đã điểm danh (Check-in)</div>
            <div className="text-lg font-bold text-emerald-700">{checkedInCount} sinh viên</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Chưa có mặt</div>
            <div className="text-lg font-bold text-amber-700">{Math.max(0, registeredCount - checkedInCount)} sinh viên</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 border border-cyan-100">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Tỷ lệ tham dự</div>
            <div className="text-lg font-bold text-cyan-700">{checkInRate}%</div>
          </div>
        </div>
      </div>

      {/* Main Scanner Section Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Scanner & Manual Input (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* QR Camera Scanner Viewport */}
          <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-lg text-white p-5 relative">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                <Camera className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>CAMERA MÁY QUÉT QR TRỰC TIẾP (jsQR Engine)</span>
              </div>

              {/* Camera Control Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Camera selector if multiple cameras detected */}
                {availableCameras.length > 1 && (
                  <select
                    value={selectedCameraId}
                    onChange={(e) => {
                      setSelectedCameraId(e.target.value);
                      if (isCameraActive) {
                        startCamera(e.target.value);
                      }
                    }}
                    className="bg-slate-800 text-slate-200 text-xs px-2 py-1 rounded-lg border border-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    {availableCameras.map((cam, idx) => (
                      <option key={cam.deviceId || idx} value={cam.deviceId}>
                        {cam.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const nextMode = cameraFacingMode === 'environment' ? 'user' : 'environment';
                    setCameraFacingMode(nextMode);
                    if (isCameraActive) {
                      startCamera();
                    }
                  }}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg border border-slate-700 transition cursor-pointer flex items-center"
                  title="Đổi camera trước / sau"
                >
                  <SwitchCamera className="w-3.5 h-3.5 mr-1 text-sky-400" />
                  <span>Đổi cam</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isCameraActive) {
                      stopCamera();
                    } else {
                      startCamera();
                    }
                  }}
                  disabled={isStartingCamera}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border transition cursor-pointer flex items-center ${
                    isCameraActive
                      ? 'bg-rose-950/70 border-rose-700 text-rose-300 hover:bg-rose-900'
                      : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500 shadow-xs'
                  }`}
                >
                  {isStartingCamera ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" />
                      Đang kết nối...
                    </>
                  ) : isCameraActive ? (
                    <>
                      <CameraOff className="w-3.5 h-3.5 mr-1" />
                      Tắt Camera
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5 mr-1" />
                      Bật Camera ngay
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live Camera Scanner Screen */}
            <div className="relative aspect-16/10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden">
              {/* Hidden Canvas for QR frame processing */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Live Video Feed - Always in DOM */}
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
                autoPlay
              />

              {/* Camera Inactive / Error Fallback Overlay */}
              {(!isCameraActive || cameraError || isStartingCamera) && (
                <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-10">
                  {isStartingCamera ? (
                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-full bg-sky-950 border border-sky-600 text-sky-400 flex items-center justify-center mx-auto animate-spin">
                        <RefreshCw className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold text-sm text-sky-200">Đang khởi tạo luồng Camera...</h4>
                      <p className="text-xs text-slate-400">Vui lòng chờ giây lát hoặc nhấn Cho phép khi trình duyệt yêu cầu quyền.</p>
                    </div>
                  ) : (
                    <div className="max-w-md space-y-3">
                      <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                        <CameraOff className="w-6 h-6 text-amber-400" />
                      </div>
                      <h4 className="font-bold text-sm text-slate-200">
                        {cameraError ? 'Không thể mở Camera' : 'Camera đang tạm tắt'}
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {cameraError || 'Nhấn nút "Bật Camera ngay" bên dưới để cho phép hệ thống mở máy ảnh và quét mã QR vé sinh viên.'}
                      </p>
                      <div className="pt-2 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => startCamera()}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center shadow-md"
                        >
                          <Camera className="w-4 h-4 mr-1.5" />
                          Bật Camera ngay
                        </button>

                        <button
                          type="button"
                          onClick={() => window.open(window.location.href, '_blank')}
                          className="px-3.5 py-2 bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 text-xs font-semibold rounded-xl transition cursor-pointer flex items-center border border-indigo-700"
                          title="Mở ứng dụng ở Tab riêng biệt để cấp quyền Camera trực tiếp trên thanh URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                          Mở ở Tab mới
                        </button>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold rounded-xl transition cursor-pointer flex items-center border border-slate-700"
                        >
                          <UploadCloud className="w-3.5 h-3.5 mr-1.5" />
                          Tải ảnh QR từ máy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Scanner HUD Overlay (When camera is active) */}
              {isCameraActive && !cameraError && (
                <>
                  {/* Green Flash upon successful scan */}
                  {qrDetectedFlash && (
                    <div className="absolute inset-0 bg-emerald-500/30 border-4 border-emerald-400 z-20 pointer-events-none transition-all duration-300 animate-pulse flex items-center justify-center">
                      <div className="bg-emerald-600 text-white font-bold text-sm px-4 py-2 rounded-xl shadow-lg flex items-center space-x-2">
                        <CheckCircle2 className="w-5 h-5 text-white animate-bounce" />
                        <span>ĐÃ NHẬN DIỆN MÃ QR THÀNH CÔNG!</span>
                      </div>
                    </div>
                  )}

                  {/* Grid backdrop */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-20 pointer-events-none"></div>

                  {/* Scanning laser line animation */}
                  <div className="absolute inset-x-8 top-0 h-1 bg-linear-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce duration-1000 pointer-events-none"></div>

                  {/* QR Focus Target Box */}
                  <div className="relative w-48 h-48 sm:w-56 sm:h-56 border-2 border-dashed border-cyan-400/60 rounded-2xl flex flex-col items-center justify-center p-3 pointer-events-none">
                    {/* Corner markers */}
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-cyan-400 rounded-tl-lg"></div>
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-cyan-400 rounded-tr-lg"></div>
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-cyan-400 rounded-bl-lg"></div>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-cyan-400 rounded-br-lg"></div>

                    <QrCode className="w-12 h-12 text-cyan-400/40 mb-1.5 animate-pulse" />
                    <span className="text-[10px] text-cyan-200 text-center font-medium bg-slate-900/80 px-2 py-0.5 rounded-full backdrop-blur-xs">
                      Đưa mã QR trên điện thoại vào giữa khung
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Upload File / Quick QR Image Drop */}
            <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-slate-400 flex items-center">
                <Info className="w-3.5 h-3.5 text-sky-400 mr-1 shrink-0" />
                <span>Hoặc chọn tệp ảnh QR vé sinh viên:</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="qr-image-upload"
              />
              <label
                htmlFor="qr-image-upload"
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold rounded-lg border border-slate-700 transition cursor-pointer flex items-center"
              >
                <UploadCloud className="w-3.5 h-3.5 mr-1.5 text-sky-400" />
                Tải ảnh QR vé để quét
              </label>
            </div>
          </div>

          {/* Manual Input Search Fallback */}
          <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center">
              <Search className="w-4 h-4 text-sky-600 mr-1.5" />
              Nhập thủ công Mã Vé hoặc Mã Sinh Viên (MSV)
            </h3>
            <form onSubmit={handleSubmitManual} className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="VD: DHHP-AI2026-22010150 hoặc MSV: 22010150"
                className="flex-1 px-3.5 py-2.5 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 uppercase bg-slate-50/50"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer flex items-center"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Điểm danh
              </button>
            </form>
          </div>

          {/* Quick 1-Click Check-In for registered students */}
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center">
                <Users className="w-3.5 h-3.5 text-sky-600 mr-1.5" />
                Danh sách Sinh viên đăng ký ({eventAttendees.length})
              </span>
              <span className="text-[11px] text-slate-400">Bấm để quét / điểm danh nhanh 1 chạm</span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {eventAttendees.map((att) => (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => handleProcessCode(att.ticketCode)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center space-x-1.5 transition cursor-pointer border ${
                    att.status === 'checked_in'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-sky-50/70 hover:bg-sky-100 border-sky-200 text-sky-900 font-medium'
                  }`}
                  title={`Mã vé: ${att.ticketCode} - MSV: ${att.studentId} - ${att.faculty}`}
                >
                  {att.status === 'checked_in' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <QrCode className="w-3 h-3 text-sky-600" />
                  )}
                  <span>{att.fullName}</span>
                  <span className="font-mono text-[10px] text-slate-500">({att.studentId})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Scan Result & Realtime Activity Log (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Real-time Scan Result Card */}
          <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3 flex items-center">
              <Sparkles className="w-4 h-4 text-amber-500 mr-1.5" />
              Kết quả quét mới nhất
            </h3>

            {lastScannedResult.status ? (
              <div
                className={`p-4 rounded-xl border animate-in zoom-in-95 duration-200 ${
                  lastScannedResult.status === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : lastScannedResult.status === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-start space-x-3">
                  {lastScannedResult.status === 'success' && (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  {lastScannedResult.status === 'warning' && (
                    <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  {lastScannedResult.status === 'error' && (
                    <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                  )}

                  <div className="flex-1 text-xs">
                    <div className="font-bold text-sm">
                      {lastScannedResult.status === 'success' && 'ĐIỂM DANH HỢP LỆ'}
                      {lastScannedResult.status === 'warning' && 'CẢNH BÁO: ĐÃ CHECK-IN TRƯỚC ĐÓ'}
                      {lastScannedResult.status === 'error' && 'VÉ KHÔNG HỢP LỆ'}
                    </div>

                    <div className="mt-1 text-xs leading-relaxed">
                      {lastScannedResult.message}
                    </div>

                    {lastScannedResult.attendee && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-white/80 p-2 rounded-lg">
                          <span className="text-[10px] text-slate-500 block">Họ tên sinh viên:</span>
                          <strong className="text-slate-900">{lastScannedResult.attendee.fullName}</strong>
                        </div>
                        <div className="bg-white/80 p-2 rounded-lg">
                          <span className="text-[10px] text-slate-500 block">Mã số sinh viên:</span>
                          <strong className="text-sky-700 font-mono">{lastScannedResult.attendee.studentId}</strong>
                        </div>
                        <div className="bg-white/80 p-2 rounded-lg col-span-2">
                          <span className="text-[10px] text-slate-500 block">Lớp / Khoa:</span>
                          <span className="text-slate-800">{lastScannedResult.attendee.className} - {lastScannedResult.attendee.faculty}</span>
                        </div>
                      </div>
                    )}

                    <div className="mt-2 text-[10px] text-slate-500 text-right">
                      Thời điểm: {lastScannedResult.timestamp}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center border-2 border-dashed border-sky-100 rounded-xl text-slate-400 text-xs bg-sky-50/20">
                <QrCode className="w-10 h-10 mx-auto text-sky-300 mb-2" />
                <p className="font-semibold text-slate-600">Chưa có lượt quét nào.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Hướng camera vào mã QR vé sinh viên để hiển thị kết quả ngay.</p>
              </div>
            )}
          </div>

          {/* Real-time Attendees Check-in Log */}
          <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center">
                <Clock className="w-4 h-4 text-sky-600 mr-1.5" />
                Lịch sử Điểm danh Vừa thực hiện ({recentCheckIns.length})
              </h3>
              <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                Thời gian thực
              </span>
            </div>

            {recentCheckIns.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">
                Chưa có sinh viên nào điểm danh cho sự kiện này.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {recentCheckIns.map((att) => (
                  <div
                    key={att.id}
                    className="p-2.5 rounded-xl bg-sky-50/40 hover:bg-sky-50 border border-sky-100 transition flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                        {att.fullName.slice(0, 1)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{att.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {att.studentId} • {att.className}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3 mr-0.5" />
                        {att.checkedInAt ? new Date(att.checkedInAt).toLocaleTimeString('vi-VN') : 'Đã check-in'}
                      </span>
                      <div className="text-[10px] text-amber-700 font-medium mt-0.5">
                        +{att.awardedPoints || activeEvent?.trainingPoints || 0} ĐRL
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
