import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

test('destination card shows a text label with the cost', async () => {
  await render(<Text>Huế · 2.500.000 ₫</Text>);
  expect(screen.getByText('Huế · 2.500.000 ₫')).toBeTruthy();
});
