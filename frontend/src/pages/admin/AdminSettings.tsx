import { useQuery } from '@tanstack/react-query';
import { Server, CreditCard, Shield } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function AdminSettings() {
  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminApi.getSettings().then((res) => res.data),
  });

  const { data: health } = useQuery({
    queryKey: ['admin', 'health'],
    queryFn: () => adminApi.getHealth().then((res) => res.data),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="heading-2 text-white">Paramètres</h1>
        <p className="text-text-secondary">Configuration du système</p>
      </div>

      {/* System Health */}
      <div className="bg-surface rounded-xl p-6 border border-background-tertiary mb-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5" />
          État du système
        </h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-4 bg-background rounded-xl">
            <div
              className={`w-3 h-3 rounded-full ${
                health?.database === 'connected' ? 'bg-success' : 'bg-error'
              }`}
            />
            <div>
              <div className="text-white font-medium">Base de données</div>
              <div className="text-sm text-text-secondary">{health?.database || 'Inconnu'}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-4 bg-background rounded-xl">
            <div
              className={`w-3 h-3 rounded-full ${
                health?.plex === 'connected' ? 'bg-success' : 'bg-error'
              }`}
            />
            <div>
              <div className="text-white font-medium">Plex</div>
              <div className="text-sm text-text-secondary">{health?.plex || 'Inconnu'}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-4 bg-background rounded-xl">
            <div
              className={`w-3 h-3 rounded-full ${
                health?.btcpay === 'connected' ? 'bg-success' : 'bg-error'
              }`}
            />
            <div>
              <div className="text-white font-medium">BTCPay</div>
              <div className="text-sm text-text-secondary">{health?.btcpay || 'Inconnu'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Configuration */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Server Configuration */}
        <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Server className="w-5 h-5" />
            Configuration serveurs
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-text-muted mb-1">Plex</label>
              <div className="text-white">{settings?.env.plexUrl || 'Non configuré'}</div>
            </div>
            <div>
              <label className="block text-sm text-text-muted mb-1">Jellyfin</label>
              <div className="text-white">{settings?.env.jellyfinUrl || 'Non configuré'}</div>
            </div>
            <div>
              <label className="block text-sm text-text-muted mb-1">Wizarr</label>
              <div className="text-white">{settings?.env.wizarrUrl || 'Non configuré'}</div>
            </div>
            <div>
              <label className="block text-sm text-text-muted mb-1">BTCPay</label>
              <div className="text-white">{settings?.env.btcpayUrl || 'Non configuré'}</div>
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Tarification
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-background rounded-xl">
              <div>
                <div className="text-white font-medium">Abonnement mensuel</div>
                <div className="text-sm text-text-secondary">30 jours d'accès</div>
              </div>
              <div className="text-2xl font-bold text-white">
                {settings?.env.monthlyPrice || 5}€
              </div>
            </div>
            <div className="flex justify-between items-center p-4 bg-background rounded-xl">
              <div>
                <div className="text-white font-medium">Abonnement annuel</div>
                <div className="text-sm text-text-secondary">365 jours d'accès</div>
              </div>
              <div className="text-2xl font-bold text-white">
                {settings?.env.yearlyPrice || 50}€
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-background-tertiary rounded-xl">
        <p className="text-sm text-text-secondary">
          Les paramètres sont configurés via les variables d'environnement. Modifiez le fichier
          <code className="mx-1 px-2 py-0.5 bg-surface rounded text-primary">.env</code>
          et redémarrez le serveur pour appliquer les changements.
        </p>
      </div>
    </div>
  );
}
