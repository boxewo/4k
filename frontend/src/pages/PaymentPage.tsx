import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { paymentApi } from '../services/api';

export default function PaymentPage() {
  const { invoiceId } = useParams<{ invoiceId: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['payment', invoiceId],
    queryFn: () => paymentApi.getStatus(invoiceId!).then((res) => res.data),
    enabled: !!invoiceId,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-error mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Paiement non trouvé</h1>
          <Link to="/pricing" className="btn-primary">
            Retour aux tarifs
          </Link>
        </div>
      </div>
    );
  }

  const payment = data.payment;
  const status = payment.status;

  return (
    <div className="min-h-screen flex items-center justify-center py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="bg-surface rounded-2xl p-8 border border-background-tertiary text-center">
          {status === 'confirmed' ? (
            <>
              <CheckCircle className="w-20 h-20 text-success mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-white mb-2">Paiement confirmé!</h1>
              <p className="text-text-secondary mb-8">
                Votre abonnement est maintenant actif. Vous allez recevoir un email avec votre invitation.
              </p>
              <Link to="/catalogue" className="btn-primary w-full justify-center">
                Explorer le catalogue
              </Link>
            </>
          ) : status === 'expired' || status === 'cancelled' ? (
            <>
              <XCircle className="w-20 h-20 text-error mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-white mb-2">
                {status === 'expired' ? 'Paiement expiré' : 'Paiement annulé'}
              </h1>
              <p className="text-text-secondary mb-8">
                Le paiement n'a pas abouti. Vous pouvez réessayer.
              </p>
              <Link to="/pricing" className="btn-primary w-full justify-center">
                Réessayer
              </Link>
            </>
          ) : (
            <>
              <Loader2 className="w-20 h-20 text-primary mx-auto mb-6 animate-spin" />
              <h1 className="text-2xl font-bold text-white mb-2">En attente de paiement</h1>
              <p className="text-text-secondary mb-6">
                Veuillez compléter le paiement dans la fenêtre BTCPay.
              </p>

              <div className="bg-background rounded-xl p-4 mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-text-muted">Montant</span>
                  <span className="text-white font-medium">
                    {payment.amount} {payment.currency}
                  </span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-text-muted">Plan</span>
                  <span className="text-white font-medium capitalize">{payment.planType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Plateforme</span>
                  <span className="text-white font-medium capitalize">{payment.platform}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-text-secondary text-sm">
                <Clock className="w-4 h-4" />
                <span>Cette page se met à jour automatiquement</span>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
