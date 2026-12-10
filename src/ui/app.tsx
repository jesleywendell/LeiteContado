import { useRoute } from './navigation';
import { HomeScreen } from './screens/home-screen';

export function App() {
  const route = useRoute();

  switch (route.page) {
    default:
      return <HomeScreen />;
  }
}
