export interface Member {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  birthday: string;
  gender?: "Male" | "Female" | string;
  status?: "Member" | "First-Timer" | "Convert" | "Leader" | string;
  role?: "member" | "admin" | "first-timer" | string;
  department: string;
  joinedDate: string;
  followUpStatus?: "New" | "Called" | "Visited" | "Established" | "pending" | "contacted" | "completed" | string;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  serviceType: string;
  men: number;
  women: number;
  teens: number;
  children: number;
  total: number;
  firstTimers?: number;
  preacher?: string;
  notes?: string;
}

export interface GivingRecord {
  id: string;
  date: string;
  donorName: string;
  category?: string;
  type?: "tithe" | "offering" | "thanksgiving" | "project" | "welfare" | string;
  amount: number;
  method?: string;
  paymentMethod?: "bank-transfer" | "pos" | "cash" | string;
  reference?: string;
  status?: string;
  memberId?: string;
}

export interface DutyRoster {
  id: string;
  serviceDate: string;
  department: string;
  assignedMembers: string[];
  notes?: string;
}

export interface PrayerRequest {
  id: string;
  requesterName: string;
  phone?: string;
  category: "Healing" | "Breakthrough" | "Family" | "Spiritual Growth" | "Job / Career" | "Other" | string;
  title: string;
  details: string;
  dateSubmitted: string;
  status: "Pending" | "Prayed For" | "Answered" | string;
  isConfidential: boolean;
  memberId?: string;
}

export interface Testimony {
  id: string;
  authorName: string;
  title: string;
  content: string;
  date: string;
  status: "Approved" | "Pending" | string;
  likes: number;
}

export interface BroadcastTemplate {
  id: string;
  title: string;
  targetAudience?: string;
  audience?: string;
  channel?: "whatsapp" | "sms" | "email" | string;
  sentDate?: string;
  status?: string;
  message: string;
}

// Empty initial defaults — populated live from the authenticated church's Supabase workspace
const initialMembers: Member[] = [];

const initialAttendance: AttendanceRecord[] = [];

const initialGiving: GivingRecord[] = [];

const initialRosters: DutyRoster[] = [];

const initialPrayers: PrayerRequest[] = [];

const initialTestimonies: Testimony[] = [];

const initialBroadcasts: BroadcastTemplate[] = [];

// Type Aliases for convenient page usage
export type FinanceRecord = GivingRecord;
export type BroadcastMessage = BroadcastTemplate;
export interface RosterAssignment {
  id: string;
  serviceDate: string;
  serviceName: string;
  memberName: string;
  department: string;
  role: string;
  status: string;
  notes?: string;
}

// Helper functions with localStorage support
export const getStoredData = () => {
  if (typeof window === "undefined") {
    return {
      members: initialMembers,
      attendance: initialAttendance,
      giving: initialGiving,
      rosters: initialRosters,
      prayers: initialPrayers,
      testimonies: initialTestimonies,
      broadcasts: initialBroadcasts,
    };
  }

  const members = localStorage.getItem("rccg_members");
  const attendance = localStorage.getItem("rccg_attendance");
  const giving = localStorage.getItem("rccg_giving");
  const rosters = localStorage.getItem("rccg_rosters");
  const prayers = localStorage.getItem("rccg_prayers");
  const testimonies = localStorage.getItem("rccg_testimonies");
  const broadcasts = localStorage.getItem("rccg_broadcasts");

  return {
    members: members ? JSON.parse(members) : initialMembers,
    attendance: attendance ? JSON.parse(attendance) : initialAttendance,
    giving: giving ? JSON.parse(giving) : initialGiving,
    rosters: rosters ? JSON.parse(rosters) : initialRosters,
    prayers: prayers ? JSON.parse(prayers) : initialPrayers,
    testimonies: testimonies ? JSON.parse(testimonies) : initialTestimonies,
    broadcasts: broadcasts ? JSON.parse(broadcasts) : initialBroadcasts,
  };
};

export const saveToStorage = (key: string, data: any) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(key, JSON.stringify(data));
  }
};

// Member Helpers
export const getMembers = (): Member[] => {
  return getStoredData().members;
};

export const saveMember = (member: Member) => {
  const current = getMembers();
  const existingIdx = current.findIndex((m) => m.id === member.id);
  let updated: Member[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = member;
  } else {
    updated = [member, ...current];
  }
  saveToStorage("rccg_members", updated);
  return updated;
};

// Attendance Helpers
export const getAttendance = (): AttendanceRecord[] => {
  return getStoredData().attendance;
};

export const saveAttendance = (record: AttendanceRecord) => {
  const current = getAttendance();
  const updated = [record, ...current];
  saveToStorage("rccg_attendance", updated);
  return updated;
};

// Giving / Finance Helpers
export const getGiving = (): GivingRecord[] => {
  return getStoredData().giving;
};

export const getFinances = (): FinanceRecord[] => {
  return getStoredData().giving;
};

export const saveGiving = (record: GivingRecord) => {
  const current = getGiving();
  const updated = [record, ...current];
  saveToStorage("rccg_giving", updated);
  return updated;
};

export const saveFinanceRecord = (record: FinanceRecord) => {
  return saveGiving(record);
};

// Duty Roster Helpers
const initialAssignments: RosterAssignment[] = [
  {
    id: "rst-1",
    serviceDate: "2026-09-20",
    serviceName: "Sunday Celebration Service",
    memberName: "Sister Blessing Adeyemi",
    department: "Choir (The Voice of Praise)",
    role: "Praise & Worship Leader",
    status: "confirmed",
    notes: "Soundcheck at 7:45 AM prompt",
  },
  {
    id: "rst-2",
    serviceDate: "2026-09-20",
    serviceName: "Sunday Celebration Service",
    memberName: "Brother Samuel Okon",
    department: "Ushering & Protocol",
    role: "Chief Usher & Offering Collector",
    status: "confirmed",
    notes: "Main Auditorium Door & First Timer reception",
  },
  {
    id: "rst-3",
    serviceDate: "2026-09-23",
    serviceName: "Midweek Faith Clinic",
    memberName: "Brother Kayode B.",
    department: "Media & Technical",
    role: "Livestream & Audio Tech",
    status: "confirmed",
    notes: "Setup system at 4:30 PM",
  },
];

export const getRosters = (): RosterAssignment[] => {
  if (typeof window === "undefined") return initialAssignments;
  const stored = localStorage.getItem("rccg_roster_assignments");
  return stored ? JSON.parse(stored) : initialAssignments;
};

export const saveRoster = (roster: RosterAssignment) => {
  const current = getRosters();
  const updated = [roster, ...current];
  saveToStorage("rccg_roster_assignments", updated);
  return updated;
};

// Prayer Request Helpers
export const getPrayers = (): PrayerRequest[] => {
  return getStoredData().prayers;
};

export const savePrayer = (prayer: PrayerRequest) => {
  const current = getPrayers();
  const updated = [prayer, ...current];
  saveToStorage("rccg_prayers", updated);
  return updated;
};

// Testimony Helpers
export const getTestimonies = (): Testimony[] => {
  return getStoredData().testimonies;
};

export const saveTestimony = (testimony: Testimony) => {
  const current = getTestimonies();
  const updated = [testimony, ...current];
  saveToStorage("rccg_testimonies", updated);
  return updated;
};

// Broadcast Helpers
export const getBroadcasts = (): BroadcastMessage[] => {
  return getStoredData().broadcasts;
};

export const saveBroadcast = (broadcast: BroadcastMessage) => {
  const current = getBroadcasts();
  const updated = [broadcast, ...current];
  saveToStorage("rccg_broadcasts", updated);
  return updated;
};
