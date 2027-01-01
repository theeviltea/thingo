import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';

import type { Focus, Shot } from '@/data/things';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * Кадрирование. Focus: центр интереса и сколько пикселей оригинала видно по ширине.
 * free: фон снимка сливается с экраном, поэтому фото может не закрывать кадр целиком.
 */
export function place(shot: Shot, f: Focus | undefined, w: number, h: number, mid = h / 2, cover = h) {
  const focus = f ?? { cx: shot.w / 2, cy: shot.h / 2, span: shot.w };
  let s = w / focus.span;
  if (!shot.free) s = Math.max(s, w / shot.w, cover / shot.h);
  const left = w / 2 - focus.cx * s;
  const top = mid - focus.cy * s;
  return {
    width: shot.w * s,
    height: shot.h * s,
    left: shot.free ? left : clamp(left, w - shot.w * s, 0),
    top: shot.free ? top : clamp(top, h - shot.h * s, 0),
  };
}

const dark0 = '#181917';
const toShot = (a: ImagePicker.ImagePickerAsset): Shot => ({
  src: Platform.OS === 'web' && a.base64 && a.type !== 'video' ? { uri: a.base64.startsWith('data:') ? a.base64 : `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` } : { uri: a.uri },
  w: a.width || 3,
  h: a.height || 4,
  bg: dark0,
  video: a.type === 'video',
});

const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images', 'videos'], quality: 0.85, videoMaxDuration: 60, base64: Platform.OS === 'web' };

export async function fromGallery(): Promise<Shot | null> {
  const r = await ImagePicker.launchImageLibraryAsync(options);
  return r.canceled ? null : toShot(r.assets[0]);
}

/** Сразу пачкой: у одной истории может быть много снимков. */
export async function manyFromGallery(limit = 10): Promise<Shot[]> {
  const r = await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true, selectionLimit: limit });
  return r.canceled ? [] : r.assets.slice(0, limit).map(toShot);
}

export async function fromCamera(): Promise<Shot | null> {
  if (Platform.OS !== 'web') {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return fromGallery();
  }
  const r = await ImagePicker.launchCameraAsync(options);
  return r.canceled ? null : toShot(r.assets[0]);
}

/** 1 вещь, 2 вещи, 5 вещей. */
export const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10;
  const t = n % 100;
  return d === 1 && t !== 11 ? one : d > 1 && d < 5 && (t < 12 || t > 14) ? few : many;
};

export const tales = (n: number) => `${n} ${plural(n, 'история', 'истории', 'историй')}`;
export const bids = (n: number) => `${n} ${plural(n, 'предложение', 'предложения', 'предложений')}`;

const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const days = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
/** Сколько полуночей прошло: «вчера» это вчерашний день, а не 24 часа назад. */
const nights = (at: number) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);

/** 14:05 */
export const clock = (at: number) => {
  const d = new Date(at);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/** Разделитель в переписке: «Сегодня», «Вчера», «14 сентября». */
export const dayOf = (at: number) => {
  const n = nights(at);
  const d = new Date(at);
  return n === 0 ? 'Сегодня' : n === 1 ? 'Вчера' : `${d.getDate()} ${months[d.getMonth()]}`;
};
/** Коротко, для списка: «14:05», «вчера», «пн», «14 сен». */
export const shortWhen = (at: number) => {
  const n = nights(at);
  const d = new Date(at);
  return n === 0 ? clock(at) : n === 1 ? 'вчера' : n < 7 ? days[d.getDay()] : `${d.getDate()} ${months[d.getMonth()].slice(0, 3)}`;
};

/** true, если ссылка скопирована, а не отдана системному окну. */
async function share(path: string, message: string): Promise<boolean> {
  const url = Linking.createURL(path);
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message: `${message} ${url}` });
      return false;
    }
    await Clipboard.setStringAsync(url);
    return true;
  } catch {
    return false;
  }
}

export const copyText = async (text: string) => { try { await Clipboard.setStringAsync(text); return true; } catch { return false; } };
export const shareThing = (id: string, title: string, name: string) => share(`/t/${id}`, title ? `${name}. «${title}»:` : `${name}:`);
export const sharePerson = (who: string, name: string) => share(`/u/${who}`, `${name}: вещи и их истории`);

export const buzz = (strong = false) => {
  if (Platform.OS === 'web') return;
  if (strong) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};
