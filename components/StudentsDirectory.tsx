"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Ticket,
} from "lucide-react";
import { StudentAvatar } from "@/components/StudentAvatar";
import { AttendanceTicket } from "@/components/AttendanceTicket";

export interface DirectoryStudent {
  id: string;
  cne: string;
  apogee: string | null;
  promo: "M1" | "M2";
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  institution: string | null;
}

export interface DirectoryAttendance {
  id: string;
  identifier: string;
  firstName: string;
  lastName: string;
  status: "PRESENT" | "JUSTIFIED";
  method: "QR_SCAN" | "MANUAL_CODE" | "PROF_OVERRIDE";
  checkedInAt: string;
}

interface StudentsDirectoryProps {
  students: DirectoryStudent[];
  attendances: DirectoryAttendance[];
  activeSessionTitle?: string;
  activeModuleName?: string;
  canManage?: boolean;
  onEdit: (student: DirectoryStudent) => void;
  onDelete: (studentId: string) => void;
}

export function StudentsDirectory({
  students,
  attendances,
  activeSessionTitle,
  activeModuleName,
  canManage = true,
  onEdit,
  onDelete,
}: StudentsDirectoryProps) {
  const [search, setSearch] = useState("");
  const [promoFilter, setPromoFilter] = useState<"ALL" | "M1" | "M2">("ALL");
  const [statusFilter, setStatusFilter] = useState<"all" | "present" | "absent">("all");
  const [selectedTicket, setSelectedTicket] = useState<{
    student: DirectoryStudent;
    attendance: DirectoryAttendance;
  } | null>(null);

  const attendanceMap = useMemo(() => {
    const map = new Map<string, DirectoryAttendance>();
    for (const a of attendances) {
      map.set(a.identifier.trim().toUpperCase(), a);
    }
    return map;
  }, [attendances]);

  const countsByPromo = useMemo(() => {
    let m1 = 0;
    let m2 = 0;
    for (const s of students) {
      if (s.promo === "M1") m1++;
      else m2++;
    }
    return { M1: m1, M2: m2, ALL: students.length };
  }, [students]);

  const promoScoped = useMemo(() => {
    return students
      .filter((s) => promoFilter === "ALL" || s.promo === promoFilter)
      .map((student) => {
        const cneKey = student.cne.trim().toUpperCase();
        const apogeeKey = (student.apogee || "").trim().toUpperCase();
        const attendance =
          attendanceMap.get(cneKey) ||
          (apogeeKey ? attendanceMap.get(apogeeKey) : undefined);
        return {
          student,
          attendance,
          isPresent: Boolean(attendance),
        };
      });
  }, [students, promoFilter, attendanceMap]);

  const presentCount = useMemo(
    () => promoScoped.filter((e) => e.isPresent).length,
    [promoScoped]
  );
  const absentCount = promoScoped.length - presentCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return promoScoped.filter(({ student, isPresent }) => {
      if (statusFilter === "present" && !isPresent) return false;
      if (statusFilter === "absent" && isPresent) return false;
      if (!q) return true;
      return (
        student.lastName.toLowerCase().includes(q) ||
        student.firstName.toLowerCase().includes(q) ||
        student.cne.toLowerCase().includes(q) ||
        (student.apogee || "").toLowerCase().includes(q) ||
        (student.institution || "").toLowerCase().includes(q)
      );
    });
  }, [promoScoped, search, statusFilter]);

  const showPromoTabs = countsByPromo.M1 > 0 && countsByPromo.M2 > 0;

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-[#111118] rounded-[28px] p-4 sm:p-5 border border-zinc-200/80 dark:border-white/[0.08] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.9}
            />
            <input
              type="text"
              placeholder="Rechercher par nom, prénom, CNE ou Apogée..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-[#1245D6] outline-none transition"
            />
          </div>

          {showPromoTabs && (
            <div className="flex items-center gap-1 bg-[#F4F6FA] dark:bg-[#171722] p-1 rounded-full border border-zinc-200/70 dark:border-white/[0.06] self-start sm:self-auto">
              {(
                [
                  { id: "ALL", label: `Toutes (${countsByPromo.ALL})` },
                  { id: "M1", label: `M1 • Promo 21 (${countsByPromo.M1})` },
                  { id: "M2", label: `M2 • Promo 20 (${countsByPromo.M2})` },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPromoFilter(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    promoFilter === p.id
                      ? "bg-[#1245D6] text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-[#F4F6FA] dark:bg-[#171722] p-1 rounded-full border border-zinc-200/70 dark:border-white/[0.06] w-fit">
          {(
            [
              { id: "all", label: `Tous (${promoScoped.length})` },
              { id: "present", label: `Présents (${presentCount})` },
              { id: "absent", label: `Absents (${absentCount})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                statusFilter === pill.id
                  ? pill.id === "present"
                    ? "bg-[#D9F94B] text-zinc-950 shadow-sm"
                    : "bg-[#1245D6] text-white shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Student Cards Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map(({ student, attendance, isPresent }) => (
          <div
            key={student.id}
            onClick={() => {
              if (attendance) {
                setSelectedTicket({ student, attendance });
              }
            }}
            role={isPresent ? "button" : undefined}
            tabIndex={isPresent ? 0 : undefined}
            onKeyDown={(e) => {
              if (attendance && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                setSelectedTicket({ student, attendance });
              }
            }}
            className={`group bg-white dark:bg-[#111118] rounded-[22px] p-4 border border-zinc-200/80 dark:border-white/[0.08] shadow-sm transition flex items-center gap-3.5 ${
              isPresent
                ? "cursor-pointer hover:border-[#1245D6]/50 hover:shadow-md"
                : ""
            }`}
          >
            <StudentAvatar
              cne={student.cne}
              apogee={student.apogee}
              firstName={student.firstName}
              lastName={student.lastName}
              size="md"
              shape="circle"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm text-zinc-950 dark:text-white truncate">
                  {student.firstName}{" "}
                  <span className="uppercase">{student.lastName}</span>
                </p>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    student.promo === "M1"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-blue-100 text-[#1245D6] dark:bg-blue-500/20 dark:text-blue-300"
                  }`}
                >
                  {student.promo}
                </span>
              </div>
              <p className="font-mono text-xs font-semibold text-[#1245D6] dark:text-blue-400 mt-0.5 truncate">
                {student.cne}
                {student.apogee && student.apogee !== student.cne
                  ? ` • ${student.apogee}`
                  : ""}
              </p>

              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {isPresent ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D9F94B] text-zinc-950 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" strokeWidth={2.3} />
                    {attendance?.status === "JUSTIFIED" ? "Justifié" : "Présent"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.08] text-zinc-500 dark:text-zinc-400 text-[11px] font-semibold">
                    <XCircle className="w-3 h-3" strokeWidth={2} />
                    Absent
                  </span>
                )}

                {isPresent && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1245D6] dark:text-blue-400 opacity-80 group-hover:opacity-100">
                    <Ticket className="w-3 h-3" />
                    Voir pass
                  </span>
                )}
              </div>
            </div>

            {canManage && (
              <div
                className="flex flex-col gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onEdit(student)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-[#1245D6] hover:bg-blue-50 dark:hover:bg-blue-500/10 transition"
                  title="Modifier"
                >
                  <Pencil className="w-4 h-4" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(student.id)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                  title="Supprimer"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white dark:bg-[#111118] rounded-[22px] p-10 text-center text-sm text-zinc-500 dark:text-zinc-400 border border-zinc-200/80 dark:border-white/[0.08]">
          Aucun étudiant trouvé pour ce filtre.
        </div>
      )}

      {selectedTicket && (
        <AttendanceTicket
          isModal
          cne={selectedTicket.student.cne}
          apogee={selectedTicket.student.apogee}
          promo={selectedTicket.student.promo}
          firstName={selectedTicket.student.firstName}
          lastName={selectedTicket.student.lastName}
          status={selectedTicket.attendance.status}
          checkedInAt={selectedTicket.attendance.checkedInAt}
          sessionTitle={activeSessionTitle}
          moduleName={activeModuleName}
          method={selectedTicket.attendance.method}
          onClose={() => setSelectedTicket(null)}
        />
      )}
    </section>
  );
}
