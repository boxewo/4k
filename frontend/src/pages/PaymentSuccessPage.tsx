import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Mail, ArrowRight } from 'lucide-react';

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-16 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg w-full text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
          className="w-24 h-24 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-8"
        >
          <CheckCircle className="w-12 h-12 text-success" />
        </motion.div>

        <h1 className="text-3xl font-bold text-white mb-4">Paiement réussi!</h1>
        <p className="text-xl text-text-secondary mb-8">
          Merci pour votre abonnement. Votre accès est maintenant actif.
        </p>

        <div className="bg-surface rounded-2xl p-6 border border-background-tertiary mb-8">
          <div className="flex items-center gap-4 text-left">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Mail className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Vérifiez votre email</h3>
              <p className="text-sm text-text-secondary">
                Nous vous avons envoyé un lien d'invitation pour créer votre compte sur la plateforme choisie.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <Link to="/catalogue" className="btn-primary w-full justify-center">
            Explorer le catalogue
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link to="/account" className="btn-secondary w-full justify-center">
            Mon compte
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
