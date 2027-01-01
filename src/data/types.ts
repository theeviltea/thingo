import type { Shot } from './things';

export type { Person } from './things';

/** Сообщение в переписке. К нему может быть приложена вещь, снимки или предложение обмена. */
export type Msg = {
  id: string;
  by: string;
  text: string;
  at: number;
  thing?: string;
  shots?: Shot[];
  deal?: string;
  /** Строка от самого приложения: «Обменялись». */
  sys?: boolean;
  /** Ответ на другое сообщение. */
  re?: string;
};

export type Chat = { msgs: Msg[]; unread: number; muted?: boolean; /** Написал незнакомец: сначала спрашиваем, пускать ли. */ request?: boolean };

/**
 * Обмен от предложения до встречи:
 * wait ждёт ответа, yes по рукам, done обменялись, no отказ, off отменено.
 */
export type Deal = { id: string; who: string; from: string; mine: string; theirs: string; state: 'wait' | 'yes' | 'done' | 'no' | 'off' };

/** Событие под колокольчиком. `more`: сколько ещё людей сделали то же самое. */
export type News = { id: string; kind: 'like' | 'follow' | 'comment' | 'offer'; by: string; thing?: string; text?: string; more?: number; at: number; fresh: boolean };

export type Me = { name: string; nick: string; bio: string; city: string; face?: Shot; /** Любимая вещь: первая в сетке и фон профиля. */ pin?: string };

export type Prefs = {
  /** О чём сообщать. */
  like: boolean; comment: boolean; follow: boolean; message: boolean; offer: boolean;
  night: boolean;
  /** Кто может написать и кто может комментировать. */
  write: 'all' | 'follows' | 'none';
  talk: 'all' | 'fans' | 'none';
  /** Видео играет само. */
  video: boolean;
  /** Крупный текст историй. */
  big: boolean;
};
