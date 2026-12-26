import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Gavel, Menu, X, Plus, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from './Button';
import ThemeToggle from './ThemeToggle';

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const isFreelancer = user?.role === 'freelancer';

  const navLinks = [
    { name: 'Overview', path: '/' },
    { name: 'Auctions', path: '/projects' },
    ...(user
      ? [
          { name: 'Desk', path: '/dashboard' },
          isFreelancer
            ? { name: 'My Bids', path: '/applications' }
            : { name: 'My Listings', path: '/my-projects' },
          { name: 'Messages', path: '/messages' },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 w-full transition-colors duration-200">
      {/* Live Auction Ticker Strip */}
      <div className="bg-zinc-950 text-zinc-200 border-b border-zinc-800 text-[11px] font-semibold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between">
          <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 text-orange-400 font-bold tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              Live Bidding Floor
            </span>
            <span className="text-zinc-600 hidden sm:inline">|</span>
            <span className="hidden sm:inline text-zinc-400">Reverse Auctions • Sealed Tenders • Protected Escrow</span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-zinc-400">
            <span>0% Platform Fee</span>
            <span>•</span>
            <span className="text-emerald-400 font-bold">Escrow Active</span>
          </div>
        </div>
      </div>

      {/* Main Command Bar */}
      <div className="bg-[#FAF9F6]/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 dark:bg-indigo-600 text-white shadow-sm group-hover:scale-105 transition-transform">
                <Gavel className="w-4 h-4" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="text-lg font-black tracking-tight text-zinc-900 dark:text-white">
                  Play<span className="text-indigo-600 dark:text-indigo-400">Lance</span>
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Auction House
                </span>
              </div>
            </Link>

            {/* Centered Segmented Nav */}
            <nav className="hidden md:flex items-center bg-stone-200/70 dark:bg-zinc-900 p-1 rounded-xl border border-stone-300/70 dark:border-zinc-800">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all ${
                      isActive
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                    }`
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </nav>

            {/* Right Controls */}
            <div className="hidden md:flex items-center gap-2.5">
              <ThemeToggle />

              {user && (
                <Link
                  to="/notifications"
                  className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                </Link>
              )}

              {!isFreelancer && (
                <Link to="/post-project">
                  <Button size="sm" variant="primary">
                    <Plus className="w-3.5 h-3.5" />
                    Launch Auction
                  </Button>
                </Link>
              )}

              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-indigo-500 transition-colors"
                  >
                    <span className="w-7 h-7 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                      {getInitials(user.name)}
                    </span>
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100 max-w-[100px] truncate">
                      {user.name}
                    </span>
                  </Link>
                  <Button size="sm" variant="ghost" onClick={handleLogout}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link to="/login">
                    <Button size="sm" variant="outline">Sign in</Button>
                  </Link>
                  <Link to="/signup">
                    <Button size="sm" variant="secondary">Join Free</Button>
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-zinc-700 dark:text-zinc-200 hover:bg-stone-200/70 dark:hover:bg-zinc-800"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950 px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-bold ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-900'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex flex-col gap-2">
              {!isFreelancer && (
                <Link to="/post-project" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" variant="primary" className="w-full">+ Launch Auction</Button>
                </Link>
              )}
              {user ? (
                <Button size="sm" variant="outline" className="w-full" onClick={handleLogout}>
                  Sign out
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button size="sm" variant="outline" className="w-full">Sign in</Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button size="sm" variant="secondary" className="w-full">Join Free</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
