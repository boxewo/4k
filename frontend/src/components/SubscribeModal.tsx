import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

interface SubscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SubscribeModal({ isOpen, onClose }: SubscribeModalProps) {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-backdrop"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="relative bg-surface-elevated rounded-2xl p-8 max-w-md w-full shadow-2xl border border-background-tertiary">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-text-muted hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Content */}
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                  <Lock className="w-8 h-8 text-primary" />
                </div>

                <h3 className="text-2xl font-bold text-white mb-3">
                  {isAuthenticated ? 'Abonnement requis' : 'Connectez-vous'}
                </h3>

                <p className="text-text-secondary mb-8">
                  {isAuthenticated
                    ? user?.subscriptionStatus === 'expired'
                      ? 'Votre abonnement a expiré. Renouvelez-le pour continuer à regarder.'
                      : 'Abonnez-vous pour accéder à l\'intégralité du catalogue et regarder vos contenus préférés.'
                    : 'Connectez-vous ou créez un compte pour accéder au catalogue.'}
                </p>

                <div className="space-y-3">
                  {isAuthenticated ? (
                    <>
                      <Link
                        to="/pricing"
                        onClick={onClose}
                        className="btn-primary w-full justify-center"
                      >
                        Voir les offres
                      </Link>
                      <Link
                        to="/account"
                        onClick={onClose}
                        className="btn-secondary w-full justify-center"
                      >
                        Mon compte
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={onClose}
                        className="btn-primary w-full justify-center"
                      >
                        Se connecter
                      </Link>
                      <Link
                        to="/pricing"
                        onClick={onClose}
                        className="btn-secondary w-full justify-center"
                      >
                        Créer un compte
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
