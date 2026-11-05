import {
  Activity, ArrowRight, Ban, BadgeCheck, Bell, BriefcaseBusiness, Camera, Car, ChartLine, Check, ChevronDown, ChevronLeft,
  ChevronRight, ChevronUp, CircleAlert, CircleCheck, CirclePlay, CirclePlus, CircleX, Clapperboard, ClipboardList, Clock,
  Copy, Crop, Database, Download, Ellipsis, ExternalLink, Eye, EyeOff, FastForward, FileSearch, FileUp, FileVideo, Film,
  Fingerprint, Focus, FolderOpen, Funnel, Gauge, GanttChart, Grid3x3, HardDrive, History, IdCard, Image, ImageOff, Images,
  Info, KeyRound, Keyboard, LayoutGrid, ListChecks, LoaderCircle, Lock, LockOpen, LogOut, Mail, Map, MapPin, MapPinOff,
  Maximize, Maximize2, Menu, Minimize2, Pause, Pencil, Play, Plus, Radio, RectangleHorizontal, RefreshCw, RotateCcw, Route,
  Save, ScanEye, ScanSearch, ScrollText, Search, Settings, Shield, ShieldCheck, SkipForward, Tag, Trash2, Tv, Upload, User,
  UserCog, UserPlus, Users, Video, Volume2, VolumeX, Wrench, X, ZoomIn, ZoomOut,
} from 'lucide-react'

/**
 * Icons by their former Material Symbols names, drawn from one bundled stroke set (lucide) so they
 * look alike everywhere and still render when Google Fonts is unreachable.
 */
const ICONS = {
  add: Plus, add_circle: CirclePlus, arrow_forward: ArrowRight, assignment: ClipboardList, badge: IdCard, bell: Bell,
  block: Ban, camera: Camera, cancel: CircleX, car: Car, center_focus_strong: Focus, check: Check, check_circle: CircleCheck,
  chevron_down: ChevronDown, chevron_left: ChevronLeft, chevron_right: ChevronRight, chevron_up: ChevronUp,
  cleaning_services: Wrench, close: X, copy: Copy, crop_original: Crop, dashboard: LayoutGrid, database: Database,
  delete: Trash2, directions_car: Car, download: Download, edit: Pencil, error: CircleAlert, expand_less: ChevronUp,
  expand_more: ChevronDown, fact_check: ListChecks, fast_forward: FastForward, file: FileSearch, film: Film, filter: Funnel,
  filter_center_focus: ScanEye, find_in_page: FileSearch, fingerprint: Fingerprint, folder_open: FolderOpen,
  fullscreen: Maximize, grid: Grid3x3, group: Users, history: History, image: Image, image_not_supported: ImageOff,
  images: Images, info: Info, key: KeyRound, keyboard: Keyboard, label: Tag, live_tv: Tv, location: MapPin,
  location_off: MapPinOff, lock: Lock, lock_open: LockOpen, logout: LogOut, mail: Mail, manage_accounts: UserCog,
  manage_search: ScanSearch, map: Map, menu: Menu, minimize: Minimize2, more: Ellipsis, more_horiz: Ellipsis,
  open_in_full: Maximize2, open_in_new: ExternalLink, password: KeyRound, pause: Pause, perm_media: Images, person: User,
  person_add: UserPlus, photo_camera: Camera, plate: RectangleHorizontal, play: Play, play_arrow: Play,
  play_circle: CirclePlay, policy: ShieldCheck, progress_activity: LoaderCircle, radio: Radio, receipt_long: ScrollText,
  refresh: RefreshCw, remove: X, restart_alt: RotateCcw, route: Route, save: Save, schedule: Clock, search: Search,
  settings: Settings, shield: Shield, skip_next: SkipForward, speed: Gauge, status: Activity, storage: HardDrive,
  timeline: GanttChart, trend: ChartLine, upload: Upload, upload_file: FileUp, username: User, verified: BadgeCheck,
  verified_user: ShieldCheck, video: Video, video_file: FileVideo, video_library: Clapperboard, video_search: ScanSearch,
  videocam: Video, visibility: Eye, visibility_off: EyeOff, volume_off: VolumeX, volume_up: Volume2,
  work_off: BriefcaseBusiness, zoom_in: ZoomIn, zoom_out: ZoomOut,
}

/**
 * Decorative icon sized by the surrounding font size (pass a text-* class to change it).
 * @param {string} name - icon name, see ICONS
 */
export function MaterialIcon({ name, className = '', strokeWidth = 1.75, ...props }) {
  const Glyph = ICONS[name] || Info
  return (
    <span className={`inline-flex shrink-0 items-center justify-center leading-none select-none ${className}`} aria-hidden="true" {...props}>
      <Glyph size="1em" strokeWidth={strokeWidth} />
    </span>
  )
}

export default MaterialIcon
