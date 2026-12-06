export type Mode = 'kids' | 'elderly' | 'caregiver';
export type Lang = 'en' | 'kn' | 'hi';

/** Common fields on every stored record (mirrors the Firestore document shape). */
export interface Base {
  id: string;
  profileId: string;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
  /** Set on records that belong to another (remote) family account and were shared with us. */
  _ownerUid?: string;
}

export interface Profile {
  id: string;
  name: string;
  mode: Mode;
  avatar: string;
  ageGroup?: 'child' | 'teen' | 'adult' | 'senior';
  language: Lang;
  /** Guardian profile id for children (consent is given by the guardian). */
  guardianId?: string;
  /** "About me" details – optional, kept on this device (not synced). */
  ageBand?: string;
  interests?: string[];
  hobbies?: string;
  about?: string;
  /** Special title: 'auto' picks from interests (titleIndex chooses among suggestions), 'custom' uses customTitle, 'off' hides it. */
  titleMode?: 'auto' | 'custom' | 'off';
  titleIndex?: number;
  customTitle?: string;
  createdAt: number;
  updatedAt: number;
}

export type RoutinePeriod = 'morning' | 'school' | 'study' | 'evening' | 'bedtime' | 'daily' | 'custom';
export interface RoutineTask {
  id: string;
  title: string;
  icon: string;
  time?: string; // HH:MM
  guideId?: string;
  minutes?: number;
}
export interface Routine extends Base {
  name: string;
  period: RoutinePeriod;
  icon: string;
  tasks: RoutineTask[];
  createdBy: string; // profile id of creator (self or caregiver)
}

/** Homework / study items and one-off tasks. */
export interface Task extends Base {
  title: string;
  subject?: string;
  due?: string; // YYYY-MM-DD
  time?: string;
  done: boolean;
  kind: 'homework' | 'study' | 'todo';
}

export type ReminderKind = 'medicine' | 'water' | 'meal' | 'wake' | 'hygiene' | 'school' | 'bedtime' | 'custom';
export type ReminderSound = 'chime' | 'marimba' | 'sunrise' | 'bells';
export interface Reminder extends Base {
  kind: ReminderKind;
  title: string;
  time: string; // HH:MM
  days: number[]; // 0=Sun … 6=Sat
  notes?: string;
  /** Medicine only: dose text exactly as entered by user/caregiver/doctor. Never generated. */
  dose?: string;
  /** Medicine only: who verified this schedule. */
  verifiedBy?: string;
  /** Medicine only: up to 2 small photos (JPEG data URLs) taken by the user so they can recognise the strip/tablet.
   *  Shown for recognition only; never analysed to identify a medicine. */
  photos?: string[];
  enabled: boolean;
  createdBy: string;
  /** Sound to ring with (defaults by kind). */
  sound?: ReminderSound;
  /** Wake-up alarms: minutes to snooze (default 10). */
  snoozeMin?: number;
}

export interface Appointment extends Base {
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  location?: string;
  withWhom?: string;
  notes?: string;
}

export interface TrustedContact extends Base {
  name: string;
  relation: string;
  phone: string;
  isEmergencyService?: boolean;
  notifyOnSOS: boolean;
  notifyOnMissedCheckin: boolean;
  /** Firebase uid of this contact if they use LIFE-EASE (needed for push notifications). */
  linkedUid?: string;
}

export type ActivityType = 'task_complete' | 'reminder_done' | 'game_played' | 'guide_complete' | 'mood_logged' | 'homework_done' | 'checkin' | 'water';
export interface ActivityLog extends Base {
  type: ActivityType;
  refId?: string;
  title: string;
  date: string; // YYYY-MM-DD
}

export interface FoodPreference extends Base {
  vegetarian: boolean;
  eggetarian: boolean;
  allergies: string[];
  dislikes: string[];
  region: 'south' | 'north' | 'east' | 'west' | 'any';
  /** weekday (0-6) → meal slot → dish id */
  plan: Record<string, Partial<Record<MealSlot, string>>>;
  waterGoal: number;
}
export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface SavedMemory extends Base {
  item: string;
  location: string;
  note?: string;
  voiceNoteId?: string;
}

export type MoodKey = 'happy' | 'sad' | 'worried' | 'lonely' | 'scared' | 'angry' | 'confused' | 'stressed';
export interface MoodEntry extends Base {
  mood: MoodKey;
  note?: string;
  shareWithFamily: boolean;
}

export type AssistanceType = 'emergency' | 'unsafe' | 'talk' | 'missed_checkin' | 'quick_help';
export interface AssistanceRequest extends Base {
  type: AssistanceType;
  status: 'opened' | 'call_opened' | 'notified' | 'notify_unavailable' | 'notify_failed' | 'cancelled' | 'resolved';
  contactId?: string;
  detail?: string;
}

export interface SmartDevice extends Base {
  name: string;
  room: string;
  type: 'light' | 'fan' | 'plug' | 'ac' | 'door' | 'speaker';
  on: boolean;
  level?: number;
  simulated: true;
}

export interface Note extends Base {
  title: string;
  body: string;
  voiceNoteId?: string;
  /** Only notes the owner explicitly marks are shared (and only with members granted 'notes'). */
  shareWithFamily?: boolean;
}

export interface SafeHomeSession extends Base {
  startedAt: number;
  checkInEvery: number; // minutes
  nextCheckInAt: number;
  endedAt?: number;
  missed: boolean;
  notifyCaregivers: boolean;
  checkins: number[];
}

export type SharePermission = 'progress' | 'mood' | 'reminders' | 'appointments' | 'notes' | 'food' | 'sos' | 'manage_reminders';
/** A consented sharing link: `ownerProfileId` shares listed items with `memberProfileId`. */
export interface FamilyLink extends Base {
  ownerProfileId: string;
  memberProfileId: string;
  status: 'pending' | 'approved' | 'revoked';
  permissions: SharePermission[];
  /** For remote (cloud) members */
  remoteUid?: string;
  remoteName?: string;
  /** Display name of the owner profile (so remote members can see who shared). */
  ownerProfileName?: string;
  ownerProfileMode?: Mode;
  ownerProfileAvatar?: string;
}

export interface FamilyGroupMember { name: string; status: 'pending' | 'approved'; joinedAt: number }
export interface FamilyGroup {
  id: string;
  name: string;
  ownerUid?: string;
  inviteCode?: string;
  members?: Record<string, FamilyGroupMember>;
  memberUids?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  language: Lang;
  theme: 'light' | 'dark' | 'system';
  fontScale: number; // 0.9 – 1.6
  highContrast: boolean;
  reducedMotion: boolean;
  voiceGuidance: boolean;
  voiceNavigation: boolean;
  largeTargets: boolean;
  remindersEnabled: boolean;
  aiCloudEnabled: boolean;
  emergencyNumber: string;
  medicalInfo: string; // free text shown on the emergency card (entered by user)
  homeAddress: string;
  /** Brightness: follow the phone (default) or use the app's own level (0.1 – 1). */
  brightnessFollowPhone: boolean;
  brightness: number;
  /** App-level switches – the app does not use these features when they are off. */
  micEnabled: boolean;
  cameraEnabled: boolean;
}

export interface Collections {
  routines: Routine[];
  tasks: Task[];
  reminders: Reminder[];
  appointments: Appointment[];
  trusted_contacts: TrustedContact[];
  activity_logs: ActivityLog[];
  food_preferences: FoodPreference[];
  saved_memories: SavedMemory[];
  mood_entries: MoodEntry[];
  assistance_requests: AssistanceRequest[];
  smart_devices: SmartDevice[];
  notes: Note[];
  safe_home_sessions: SafeHomeSession[];
  family_links: FamilyLink[];
}
export type CollectionName = keyof Collections;
export type ItemOf<C extends CollectionName> = Collections[C][number];

export interface AppState extends Collections {
  version: number;
  profiles: Profile[];
  activeProfileId: string | null;
  settings: Settings;
  familyGroup: FamilyGroup | null;
}
