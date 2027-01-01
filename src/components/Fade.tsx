import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  /** Цвет, в который уходит фото: #rrggbb. */
  color: string;
  to?: 'top' | 'bottom';
  /** Точки: [непрозрачность 0..1, место в процентах]. */
  stops?: [number, number][];
  style?: StyleProp<ViewStyle>;
};

const hex = (a: number) => Math.round(a * 255).toString(16).padStart(2, '0');

/** Мягкий переход фото в фон, чтобы слова читались на любом снимке. */
export function Fade({ color, to = 'top', stops = [[1, 4], [0.86, 34], [0, 100]], style }: Props) {
  const image = `linear-gradient(to ${to}, ${stops.map(([a, p]) => `${color}${hex(a)} ${p}%`).join(', ')})`;
  return <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0 }, paint(image), style]} />;
}

const paint = (image: string) => (Platform.OS === 'web' ? { backgroundImage: image } : { experimental_backgroundImage: image }) as ViewStyle;
