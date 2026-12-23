export type ThemeColors = {
  background: string;
  surface: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  primary: string;
  onPrimary: string;
  secondaryAccent: string;
  focus: string;
  selectedBackground: string;
  disabled: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  visit: string;
  meal: string;
  rest: string;
  lodging: string;
};

export const lightColors: ThemeColors = {
  background: '#F7FAF9',
  surface: '#FFFFFF',
  surfaceSecondary: '#F0F5F3',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#16302C',
  textSecondary: '#5B6F6B',
  border: '#D7E3E0',
  primary: '#0F766E',
  onPrimary: '#FFFFFF',
  secondaryAccent: '#C2410C',
  focus: '#0F766E',
  selectedBackground: '#E0F2EF',
  disabled: '#A8B8B3',
  success: '#15803D',
  warning: '#B45309',
  error: '#B91C1C',
  info: '#2563EB',
  visit: '#0F766E',
  meal: '#C2410C',
  rest: '#A16207',
  lodging: '#4338CA',
};

export const darkColors: ThemeColors = {
  background: '#0E1A18',
  surface: '#162623',
  surfaceSecondary: '#1C302C',
  surfaceElevated: '#203631',
  textPrimary: '#E7F2EF',
  textSecondary: '#A9BDB8',
  border: '#2C403B',
  primary: '#2DD4BF',
  onPrimary: '#0E1A18',
  secondaryAccent: '#FB923C',
  focus: '#2DD4BF',
  selectedBackground: '#16443D',
  disabled: '#52635E',
  success: '#4ADE80',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',
  visit: '#2DD4BF',
  meal: '#FB923C',
  rest: '#FBBF24',
  lodging: '#A5B4FC',
};

export const mapStyles = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};
