import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Film } from 'lucide-react';

// Registration is handled through the pricing page
export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <Link to="/" className="inline-flex items-center gap-2 mb-8">
          <Film className="w-10 h-10 text-primary" />
          <span className="text-2xl font-bold text-white">PlexSub</span>
        </Link>

        <h1 className="text-2xl font-bold text-white mb-4">Créer un compte</h1>
        <p className="text-text-secondary mb-8">
          L'inscription se fait lors de votre premier abonnement.
          Choisissez votre formule pour commencer.
        </p>

        <div className="space-y-3">
          <Link to="/pricing" className="btn-primary w-full justify-center">
            Voir les offres
          </Link>
          <Link to="/login" className="btn-secondary w-full justify-center">
            Déjà un compte ? Se connecter
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
