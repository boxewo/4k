import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { paymentApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';

export default function PricingPage() {
  const { isAuthenticated, user } = useAuthStore();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [selectedPlatform, setSelectedPlatform] = useState<'plex' | 'jellyfin'>('plex');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');

  const { data: plansData } = useQuery({
    queryKey: ['plans'],
    queryFn: () => paymentApi.getPlans().then((res) => res.data),
  });

  const { data: platformsData } = useQuery({
    queryKey: ['platforms'],
    queryFn: () => paymentApi.getPlatforms().then((res) => res.data),
  });

  const createPaymentMutation = useMutation({
    mutationFn: (data: { email: string; password?: string; planType: string; platform: string }) =>
      paymentApi.create(data),
    onSuccess: (response) => {
      window.location.href = response.data.checkoutUrl;
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur lors de la création du paiement');
    },
  });

  const handleSubscribe = () => {
    if (!email) {
      toast.error('Veuillez entrer votre email');
      return;
    }

    if (!isAuthenticated && !password) {
      toast.error('Veuillez entrer un mot de passe');
      return;
    }

    createPaymentMutation.mutate({
      email,
      password: isAuthenticated ? undefined : password,
      planType: selectedPlan,
      platform: selectedPlatform,
    });
  };

  const plans = plansData?.plans || [
    {
      id: 'monthly',
      name: 'Mensuel',
      price: 5,
      currency: 'EUR',
      features: ['Accès illimité au catalogue', 'Qualité 4K disponible', 'Support par email'],
    },
    {
      id: 'yearly',
      name: 'Annuel',
      price: 50,
      currency: 'EUR',
      features: ['Accès illimité au catalogue', 'Qualité 4K disponible', 'Support prioritaire', '2 mois offerts'],
      savings: '17%',
    },
  ];

  const platforms = platformsData?.platforms || [
    {
      id: 'plex',
      name: 'Plex',
      description: 'Interface élégante avec fonctionnalités avancées',
      color: '#e5a00d',
    },
    {
      id: 'jellyfin',
      name: 'Jellyfin',
      description: 'Solution open-source et légère',
      color: '#00a4dc',
    },
  ];

  return (
    <div className="min-h-screen py-16">
      <div className="container-custom">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="heading-1 text-white mb-4">Choisissez votre formule</h1>
          <p className="text-xl text-text-secondary max-w-2xl mx-auto">
            Même contenu disponible sur Plex et Jellyfin. Choisissez l'interface qui vous convient.
          </p>
        </motion.div>

        {/* Plans */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto mb-12">
          {plans.map((plan: any, index: number) => (
            <motion.button
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => setSelectedPlan(plan.id)}
              className={`relative p-6 rounded-2xl text-left transition-all ${
                selectedPlan === plan.id
                  ? 'bg-primary/10 border-2 border-primary'
                  : 'bg-surface border-2 border-transparent hover:border-background-tertiary'
              }`}
            >
              {plan.savings && (
                <span className="absolute -top-3 right-4 px-3 py-1 bg-success text-white text-xs font-medium rounded-full">
                  Économisez {plan.savings}
                </span>
              )}

              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-4xl font-bold text-white">{plan.price}€</span>
                <span className="text-text-secondary">
                  /{plan.id === 'monthly' ? 'mois' : 'an'}
                </span>
              </div>

              <h3 className="text-xl font-semibold text-white mb-4">{plan.name}</h3>

              <ul className="space-y-3">
                {plan.features.map((feature: string) => (
                  <li key={feature} className="flex items-center gap-3 text-text-secondary">
                    <Check className="w-5 h-5 text-success flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              {/* Selection indicator */}
              <div
                className={`absolute top-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                  selectedPlan === plan.id
                    ? 'border-primary bg-primary'
                    : 'border-text-muted'
                }`}
              >
                {selectedPlan === plan.id && <Check className="w-4 h-4 text-white" />}
              </div>
            </motion.button>
          ))}
        </div>

        {/* Platform Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-3xl mx-auto mb-12"
        >
          <h2 className="text-xl font-semibold text-white mb-4 text-center">
            Choisissez votre plateforme
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {platforms.map((platform: any) => (
              <button
                key={platform.id}
                onClick={() => setSelectedPlatform(platform.id)}
                className={`p-5 rounded-xl text-left transition-all ${
                  selectedPlatform === platform.id
                    ? 'bg-surface border-2'
                    : 'bg-surface-elevated border-2 border-transparent hover:border-background-tertiary'
                }`}
                style={{
                  borderColor: selectedPlatform === platform.id ? platform.color : undefined,
                }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${platform.color}20` }}
                  >
                    <span className="font-bold" style={{ color: platform.color }}>
                      {platform.name.charAt(0)}
                    </span>
                  </div>
                  <span className="text-lg font-semibold text-white">{platform.name}</span>
                </div>
                <p className="text-sm text-text-secondary">{platform.description}</p>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Subscription Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="max-w-md mx-auto"
        >
          <div className="bg-surface rounded-2xl p-6 border border-background-tertiary">
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="input"
                  disabled={isAuthenticated}
                />
              </div>

              {!isAuthenticated && (
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Mot de passe (nouveau compte)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 caractères"
                    className="input"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-background-tertiary pt-4 mb-6">
              <div className="flex justify-between text-text-secondary mb-2">
                <span>Plan {selectedPlan === 'monthly' ? 'mensuel' : 'annuel'}</span>
                <span>{plans.find((p: any) => p.id === selectedPlan)?.price}€</span>
              </div>
              <div className="flex justify-between text-text-secondary mb-2">
                <span>Plateforme</span>
                <span className="capitalize">{selectedPlatform}</span>
              </div>
              <div className="flex justify-between text-white font-semibold text-lg pt-2 border-t border-background-tertiary">
                <span>Total</span>
                <span>{plans.find((p: any) => p.id === selectedPlan)?.price}€</span>
              </div>
            </div>

            <button
              onClick={handleSubscribe}
              disabled={createPaymentMutation.isPending}
              className="btn-primary w-full justify-center text-lg py-4"
            >
              {createPaymentMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Création du paiement...
                </>
              ) : (
                'Payer en crypto'
              )}
            </button>

            <p className="text-xs text-text-muted text-center mt-4">
              Paiement sécurisé via BTCPay Server. Bitcoin et Lightning acceptés.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
