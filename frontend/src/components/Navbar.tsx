'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="gatewrx-navbar">
      <div className="nav-container">
        <Link href="/test-gate" className="nav-brand font-mono">
          GATEWRX
        </Link>
        <div className="nav-links">
          <Link
            href="/test-gate"
            className={`nav-link ${pathname === '/test-gate' ? 'active' : ''}`}
          >
            Verify Gate
          </Link>
          <Link
            href="/admin"
            className={`nav-link ${pathname === '/admin' ? 'active' : ''}`}
          >
            Admin Panel
          </Link>
        </div>
      </div>
    </nav>
  );
}
