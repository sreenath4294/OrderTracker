import { useOnlineStatus } from '../hooks/useOnlineStatus';
import AppLogo from './AppLogo';

export default function LoadingScreen() {
  const online = useOnlineStatus();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <AppLogo className="h-12 w-12 animate-spin text-cold [animation-duration:3s] motion-reduce:animate-none" />
      <p className="text-base font-medium">
        {online ? 'Loading your account' : 'You are offline. Waiting for a connection to check your account.'}
      </p>
    </div>
  );
}
