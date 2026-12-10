import { useAppData, type AppData } from './hooks/use-app-data';
import { useRoute, type Route } from './navigation';
import { BulletinScreen } from './screens/bulletin-screen';
import { CowsScreen } from './screens/cows-screen';
import { HomeScreen } from './screens/home-screen';
import { OperatorScreen } from './screens/operator-screen';
import { PanelScreen } from './screens/panel-screen';
import { ProducerPickerScreen } from './screens/producer-picker-screen';
import { ProducerScreen } from './screens/producer-screen';

function DataScreen({ route, data }: { route: Exclude<Route, { page: 'inicio' }>; data: AppData }) {
  switch (route.page) {
    case 'operador':
      return <OperatorScreen data={data} />;
    case 'produtores':
      return <ProducerPickerScreen data={data} />;
    case 'painel':
      return <PanelScreen data={data} />;
    case 'produtor':
    case 'boletim':
    case 'vacas': {
      const producer = data.producers.find(({ id }) => id === route.producerId);
      if (!producer) return <ProducerPickerScreen data={data} />;
      if (route.page === 'boletim') return <BulletinScreen key={producer.id} data={data} producer={producer} />;
      if (route.page === 'vacas') return <CowsScreen key={producer.id} data={data} producer={producer} />;
      return <ProducerScreen key={producer.id} data={data} producer={producer} />;
    }
  }
}

export function App() {
  const route = useRoute();
  const data = useAppData();

  if (route.page === 'inicio') return <HomeScreen />;
  if (!data) {
    return (
      <p className="titulo flex flex-col items-center gap-3 p-12 text-2xl">
        <img src="/logo-mark.svg" alt="" className="h-24 w-auto" />
        Carregando…
      </p>
    );
  }
  return <DataScreen route={route} data={data} />;
}
