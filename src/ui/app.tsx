import { useAppData, type AppData } from './hooks/use-app-data';
import { useRoute, type Route } from './navigation';
import { HomeScreen } from './screens/home-screen';
import { OperatorScreen } from './screens/operator-screen';

function DataScreen({ route, data }: { route: Exclude<Route, { page: 'inicio' }>; data: AppData }) {
  switch (route.page) {
    case 'operador':
      return <OperatorScreen data={data} />;
    default:
      return <HomeScreen />;
  }
}

export function App() {
  const route = useRoute();
  const data = useAppData();

  if (route.page === 'inicio') return <HomeScreen />;
  if (!data) return <p className="p-6 text-center font-bold">Carregando…</p>;
  return <DataScreen route={route} data={data} />;
}
