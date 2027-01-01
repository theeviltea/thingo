import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Face, Haze, Photo } from '@/components/Photo';
import { Shutter, type Snap } from '@/components/Shutter';
import { Dock, DockText, Eyes, Field, Icon, Lime, Round, Seam, Soft, T, Tap } from '@/components/ui';
import { ownerOf, useStore } from '@/data/store';
import { sampleTwo } from '@/data/mark';
import { cover, sample, type Thing } from '@/data/things';
import { buzz } from '@/lib';
import { c, inkOn, overPhoto } from '@/theme';
import { useLook } from '@/theme/look';

type Step = 'pick' | 'shoot' | 'form' | 'sent';

/** Обмен: чужая вещь сверху, моя снизу. Живёт поверх страницы вещи и сам ничего не навязывает. */
export function Trade({ thing, half, onClose }: { thing: Thing; half: number; onClose: () => void }) {
  const look = useLook();
  const { w, h } = useFrame();
  const store = useStore();
  const ms = useReducedMotion() ? 0 : 320;
  const [step, setStep] = useState<Step>(store.active ? 'pick' : 'shoot');
  const [snap, setSnap] = useState<Snap | null>(null);
  const [name, setName] = useState('');

  const mine = store.active;
  const demo = store.account === 'home' ? sampleTwo : sample;
  const shot = snap?.shots[0] ?? (mine && cover(mine));
  const rest = h - half;
  const who = ownerOf(thing);
  const over = overPhoto(look, thing.tone);

  const send = (my: Thing) => {
    store.offer(thing.id, my);
    buzz(true);
    setStep('sent');
  };
  const submit = () => {
    store.login('new');
    store.finishStart();
    if (!snap) return mine && send(mine);
    const my = store.add({ name, sample: snap.sample ? demo : undefined, open: true }, snap.sample ? demo.stories[0] : { title: '', shots: snap.shots });
    setSnap(null);
    send(my);
  };
  const back = () => {
    if (step === 'form' && snap) {
      setSnap(null);
      setStep('shoot');
    } else if (step === 'form') setStep('pick');
    else onClose();
  };

  return (
    <>
      <Animated.View entering={FadeIn.duration(ms)} style={{ position: 'absolute', left: 0, right: 0, top: half, bottom: 0, zIndex: 2, overflow: 'hidden', backgroundColor: shot?.bg ?? look.well }}>
        {step === 'shoot' || !shot ? (
          <>
            <Haze shot={cover(thing)} />
            <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '24%', textAlign: 'center' }}>{'Сфоткай, что\nотдашь взамен'}</T>
          </>
        ) : (
          <Photo key={shot === snap?.shots[0] ? 'snap' : mine?.id} shot={shot} w={w} h={rest} mode="half" mid={(rest - 90) / 2} alt="Твоя вещь" />
        )}
      </Animated.View>

      <Seam y={half} size={step === 'sent' ? 88 : 64}>{step === 'sent' ? <Eyes light={false} width={54} /> : <Icon name="swap" size={28} color={c.paper} />}</Seam>
      {step !== 'sent' && <Round tone={over} label="Назад" onPress={back}><Icon name="back" color={inkOn(over)} /></Round>}

      {step === 'shoot' && <Shutter demo={demo} onSnap={(s) => { setSnap(s); setName(s.sample ? demo.name : ''); setStep('form'); }} />}

      {step === 'pick' && mine && (
        <Dock column>
          {store.mine.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
              {store.mine.map((t) => (
                <Tap key={t.id} label={t.name} aria-selected={t.id === mine.id} onPress={() => store.setActive(t.id)} style={{ padding: 2, borderRadius: 26, borderWidth: 2, borderColor: t.id === mine.id ? look.ink : 'transparent' }}>
                  <Face shot={cover(t)} size={44} />
                </Tap>
              ))}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <DockText title={mine.name} note={`За вещь «${thing.name}»`} />
            <Lime text="Предложить" onPress={() => (store.telegram ? send(mine) : setStep('form'))} />
          </View>
        </Dock>
      )}

      {step === 'form' && (
        <Dock column>
          {snap && <View style={{ flexDirection: 'row' }}><Field label="Что это?" value={name} onChangeText={setName} /></View>}
          <Lime text={store.telegram ? 'Предложить обмен' : 'Войти через Telegram'} icon={store.telegram ? undefined : 'telegram'} wide onPress={submit} />
        </Dock>
      )}

      {step === 'sent' && (
        <Dock>
          <DockText title="Отправлено" note={`${who.name} ответит в «Чатах»`} />
          <Soft text="Отменить" label="Отменить предложение" onPress={() => { const d = store.bidOn(thing.id); if (d) store.recall(d.id); onClose(); }} />
          <Lime text="Ок" onPress={onClose} />
        </Dock>
      )}
    </>
  );
}
