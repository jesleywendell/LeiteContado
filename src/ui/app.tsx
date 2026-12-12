import { isSignedIn, useAppData } from './hooks/use-app-data';
import { useAutoSync } from './hooks/use-auto-sync';
import { useRoute } from './navigation';
import { AddScreen } from './screens/add-screen';
import { CommunityScreen } from './screens/community-screen';
import { HomeScreen } from './screens/home-screen';
import { SetupScreen } from './screens/setup-screen';

export function App() {
  const route = useRoute();
  const data = useAppData();
  useAutoSync(data);

  if (!data) {
    return (
      <p className="titulo flex flex-col items-center gap-3 p-12 text-2xl">
        <img src="/logo-mark.svg" alt="" className="h-24 w-auto" />
        Carregando…
      </p>
    );
  }
  if (!isSignedIn(data)) return <SetupScreen />;

  switch (route.page) {
    case 'anotar':
      // A new phrase starts a new conversation.
      return <AddScreen key={route.phrase ?? ''} data={data} phrase={route.phrase} />;
    case 'comunidade':
      return <CommunityScreen data={data} />;
    case 'inicio':
      return <HomeScreen data={data} />;
  }
}
