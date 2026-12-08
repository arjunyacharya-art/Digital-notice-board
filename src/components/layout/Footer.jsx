import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { COLLEGE_INFO, NOTICE_CATEGORIES } from '../../constants/notices';
import BrandLogo from '../common/BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="md" />
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white">
                  Digital Notice Board
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {COLLEGE_INFO.semesterTag}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Replacing paper campus notice boards with instant, real-time, eco-friendly digital
              announcements accessible anywhere.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/notices"
                  className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  All Notices
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  About Project
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  Contact & Feedback
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  Student / Admin Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Notice Categories
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
              {NOTICE_CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/notices?category=${encodeURIComponent(cat)}`}
                    className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Department Contact
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                <span>{COLLEGE_INFO.departmentName}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
                <a
                  href={`mailto:${COLLEGE_INFO.email}`}
                  className="hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {COLLEGE_INFO.email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
                <span>{COLLEGE_INFO.phone}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} Digital Notice Board System • {COLLEGE_INFO.collegeName}
          </p>
          <p>Built with React, Vite, Tailwind CSS, Express & SQLite</p>
        </div>
      </div>
    </footer>
  );
}
