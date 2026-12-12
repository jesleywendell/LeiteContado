import { Wifi, WifiOff } from 'lucide-react';
import { useOnline } from '../hooks/use-online';

/** Says in words whether there is internet, because the app works either way. */
export function OnlineBadge() {
  const isOnline = useOnline();
  const ConnectionIcon = isOnline ? Wifi : WifiOff;

  return (
    <span role="status" className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-bold text-tinta">
      <ConnectionIcon aria-hidden className="size-5" />
      {isOnline ? 'Com internet' : 'Sem internet'}
    </span>
  );
}
