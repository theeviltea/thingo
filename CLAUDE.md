Expo / React Native приложение, mobile-first. Сначала прочитай README.md: там экраны, структура и правила интерфейса.

- Expo меняется каждый SDK. Перед работой с API сверяйся с типами в `node_modules` или с https://docs.expo.dev/versions/v57.0.0/
- Пакеты ставь через `npx expo install <package>`.
- Папок `ios/` и `android/` нет, нативные настройки живут в `app.json`.
- Перед сдачей: `npm run typecheck` и `npm run lint`.
- Анимации: CSS-переходы Reanimated 4 (`transitionProperty`) для смены состояний, shared values только для жестов. Учитывай `useReducedMotion`.
- SVG внутри `Glass` всегда через `Icon` / `Eyes` / `Wordmark`: голый svg на вебе уходит под стекло.
- `TextInput` не вкладывай в `Pressable`: на вебе это кнопка, и в поле нельзя печатать. Прямо в `Glass` тоже не клади, только в `View`: голый input уходит под стекло.
- Кнопку в кнопку не вкладывай: в карточке ленты фото это отдельный `Tap`, а всё остальное лежит поверх него в `box-none`.
- Видео растягивай явно, `width: '100%', height: '100%'`: `absoluteFill` на вебе тег video не растягивает.
- Градиенты только через `Fade`: `experimental_backgroundImage` на вебе не рисуется.
- Дизайн-система и макеты живут в артефактах THINGO Design System и THINGO App. Меняешь токен или компонент здесь, обнови и там.
- Демо-аккаунты живут в `store.tsx`: `login()` входит в обжитой (`mark.ts`, `inbox.ts`), `enter('new')` в новичка. Новую функцию проверяй в обоих и гостем.
- Обмен меняй только через `offer`, `answer`, `recall`, `finish`: они же закрывают чужие предложения и перевозят истории.
- Время в `render` не бери (`Date.now()`), запомни один раз через `useState(() => Date.now())`.
- Экраны без фото собирай из `Rows` (`Screen`, `Group`, `Row`, `Flip`, `Choice`). Строка настроек без последствий не нужна.
