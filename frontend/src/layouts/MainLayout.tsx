import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, LogOut, Film, Settings } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

export default function MainLayout() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [location]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/catalogue', label: 'Catalogue' },
    { to: '/pricing', label: 'Tarifs' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? 'bg-background/95 backdrop-blur-md shadow-lg' : 'bg-transparent'
        }`}
      >
        <div className="container-custom">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <Film className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold text-white">PlexSub</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-sm font-medium transition-colors hover:text-white ${
                    location.pathname === link.to ? 'text-white' : 'text-text-secondary'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Right section */}
            <div className="flex items-center gap-4">
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-elevated transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-sm font-medium text-white">
                        {user?.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="hidden md:block text-sm text-text-secondary">
                      {user?.email}
                    </span>
                  </button>

                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute right-0 mt-2 w-56 bg-surface-elevated border border-background-tertiary rounded-xl shadow-xl overflow-hidden"
                      >
                        <div className="p-3 border-b border-background-tertiary">
                          <p className="text-sm font-medium text-white">{user?.email}</p>
                          {user?.subscriptionPlatform && (
                            <span
                              className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${
                                user.subscriptionPlatform === 'plex'
                                  ? 'bg-plex/20 text-plex'
                                  : 'bg-jellyfin/20 text-jellyfin'
                              }`}
                            >
                              {user.subscriptionPlatform.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="py-2">
                          <Link
                            to="/account"
                            className="flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-white hover:bg-background-tertiary transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Mon compte
                          </Link>
                          {user?.role === 'admin' && (
                            <Link
                              to="/admin"
                              className="flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-white hover:bg-background-tertiary transition-colors"
                            >
                              <Settings className="w-4 h-4" />
                              Administration
                            </Link>
                          )}
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-white hover:bg-background-tertiary transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                            Déconnexion
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-3">
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-white transition-colors"
                  >
                    Connexion
                  </Link>
                  <Link to="/pricing" className="btn-primary text-sm">
                    S'abonner
                  </Link>
                </div>
              )}

              {/* Mobile menu button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 text-text-secondary hover:text-white"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-surface border-t border-background-tertiary"
            >
              <div className="container-custom py-4 space-y-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="block px-4 py-2 text-text-secondary hover:text-white hover:bg-background-tertiary rounded-lg transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                {!isAuthenticated && (
                  <>
                    <Link
                      to="/login"
                      className="block px-4 py-2 text-text-secondary hover:text-white hover:bg-background-tertiary rounded-lg transition-colors"
                    >
                      Connexion
                    </Link>
                    <Link to="/pricing" className="block btn-primary text-center">
                      S'abonner
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Main content */}
      <main className="pt-16 md:pt-20">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-surface border-t border-background-tertiary mt-20">
        <div className="container-custom py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <Link to="/" className="flex items-center gap-2 mb-4">
                <Film className="w-8 h-8 text-primary" />
                <span className="text-xl font-bold text-white">PlexSub</span>
              </Link>
              <p className="text-text-secondary text-sm max-w-md">
                Votre service de streaming personnel. Accédez à une bibliothèque de films et séries
                via Plex ou Jellyfin.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Liens</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/catalogue" className="text-sm text-text-secondary hover:text-white">
                    Catalogue
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="text-sm text-text-secondary hover:text-white">
                    Tarifs
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Légal</h4>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-sm text-text-secondary hover:text-white">
                    Mentions légales
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-text-secondary hover:text-white">
                    CGV
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-background-tertiary text-center text-sm text-text-muted">
            &copy; {new Date().getFullYear()} PlexSub. Tous droits réservés.
          </div>
        </div>
      </footer>
    </div>
  );
}
