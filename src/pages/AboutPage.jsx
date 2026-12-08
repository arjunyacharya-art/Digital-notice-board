import {
  BellRing,
  CheckCircle2,
  Clock,
  Cpu,
  FileCheck2,
  GraduationCap,
  Leaf,
  Lock,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { COLLEGE_INFO } from '../constants/notices';

export default function AboutPage() {
  const advantages = [
    {
      icon: Clock,
      title: 'Instant Real-Time Delivery',
      desc: 'Notices published by administrators appear on student dashboards automatically within seconds.',
    },
    {
      icon: Leaf,
      title: 'Eco-Friendly & Paperless',
      desc: 'Eliminates physical paper printing, pinning, and clutter across college corridors and department blocks.',
    },
    {
      icon: Search,
      title: 'Smart Search & Filtering',
      desc: 'Students can filter announcements by category, priority, keyword, or date instead of scanning crowded notice boards.',
    },
    {
      icon: BellRing,
      title: 'Urgent Priority Highlighting',
      desc: 'High-priority exam or schedule changes are visually highlighted so critical deadlines are never missed.',
    },
    {
      icon: FileCheck2,
      title: 'Automatic Expiry Management',
      desc: 'Outdated circulars automatically retire after their expiry date, keeping the student board clean and accurate.',
    },
    {
      icon: Lock,
      title: 'Role-Based Security',
      desc: 'Password-protected accounts and server-side role checks ensure only verified administrators can create, edit, or delete notices.',
    },
  ];

  const stakeholders = [
    {
      role: 'For Students',
      icon: GraduationCap,
      color: 'from-brand-600 to-indigo-600',
      points: [
        'Access all college circulars 24/7 from phone, tablet, or laptop.',
        'Receive unread indicators for newly published notices.',
        'Download official PDF schedules, hall tickets, and placement brochures.',
        'Filter notices specifically for Exams, Placements, Holidays, or Events.',
      ],
    },
    {
      role: 'For Faculty',
      icon: Users,
      color: 'from-emerald-600 to-teal-600',
      points: [
        'Ensure timely communication of lab schedules, assignments, and seminars.',
        'Reduce repetitive student inquiries about circulars and deadlines.',
        'Share verified academic resources and department notifications cleanly.',
        'Track active vs upcoming academic announcements effortlessly.',
      ],
    },
    {
      role: 'For Administrators',
      icon: ShieldCheck,
      color: 'from-violet-600 to-purple-600',
      points: [
        'Publish, edit, draft, or withdraw notices from a single dashboard.',
        'Attach PDFs, images, or official documents to any notice.',
        'Control notice visibility windows using publication and expiry dates.',
        'Monitor total published notices, urgent alerts, and student feedback.',
      ],
    },
  ];

  const techStack = [
    'React.js + Vite',
    'JavaScript (ES6+)',
    'Tailwind CSS',
    'Node.js + Express',
    'SQLite',
    'JWT Authentication',
    'Multer File Uploads',
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <section className="rounded-3xl gradient-hero border border-slate-200 dark:border-slate-800 p-8 sm:p-12 space-y-5">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-100 dark:bg-brand-950 px-3.5 py-1 text-xs font-bold text-brand-700 dark:text-brand-300">
          {COLLEGE_INFO.semesterTag}
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white leading-tight max-w-3xl">
          About the Digital Notice Board System
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          The <strong>Digital Notice Board System</strong> is a modern web platform engineered to
          modernize campus communication. It replaces traditional wooden and glass notice boards
          with a secure, real-time, cloud-powered portal where administrators publish verified
          announcements and students stay informed anywhere, anytime.
        </p>
      </section>

      {/* What & Why */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-sm space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            What is a Digital Notice Board System?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            A Digital Notice Board System is a centralized web application designed for colleges and
            universities to manage, categorize, schedule, and broadcast official notices online.
            Instead of relying on physical notice boards mounted in hallways, every announcement—from
            examination timetables to placement drives—is stored in a structured cloud database and
            delivered instantly to students.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-sm space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Why is it Needed?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Traditional paper notice boards suffer from space constraints, delayed updates,
            overlapping circulars, and limited accessibility—students must be physically present on
            campus to read them. Important urgent updates often go unnoticed, and expired notices
            accumulate on boards. A digital system solves all of these challenges with instant
            sync, searchability, attachments, and automated expiry.
          </p>
        </div>
      </section>

      {/* Advantages */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Key Advantages of the System
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Designed for speed, reliability, and effortless campus-wide adoption.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm card-hover space-y-3"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Helps Stakeholders */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            How It Helps Everyone on Campus
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Tailored workflows for Students, Faculty, and College Administrators.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {stakeholders.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.role}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-sm space-y-5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${group.color} text-white shadow-md`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {group.role}
                  </h3>
                </div>
                <ul className="space-y-3">
                  {group.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech Stack */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 dark:bg-brand-600 text-white shrink-0">
            <Cpu className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Technology Stack
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Full-stack modern web architecture built for CSE academic evaluation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
