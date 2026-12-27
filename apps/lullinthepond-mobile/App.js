// Lull in the Pond for iPhone and iPad.
//
// The game is the web version (apps/lullinthepond-web), built into one page and
// shipped inside the app: game.generated.js. Nothing is loaded from the network.
// This file adds what a page can't do by itself: progress kept in a file,
// haptics, and the parental gate in front of links.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import html from './game.generated';
import { bootScript, mayLoad, parseMessage } from './bridge';
import { useParentalGate } from './ParentalGate';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Screenshot builds only, see README.md. Expo inlines it at bundle time, and
// `fdevman ios-release` unsets it.
const SCENE = process.env.EXPO_PUBLIC_SCREENSHOT_SCENE;

const saveFile = () => new File(Paths.document, 'lull.json');

function readSaved() {
  try {
    const f = saveFile();
    return f.exists ? f.textSync() : '';
  } catch {
    return '';
  }
}

function writeSaved(state) {
  try {
    const f = saveFile();
    if (!f.exists) f.create();
    f.write(JSON.stringify(state));
  } catch {
    // A full disk must not stop the game. Progress is just not kept.
  }
}

const buzz = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

const hideSplash = () => SplashScreen.hideAsync().catch(() => {});

export default function App() {
  const web = useRef(null);
  const [gate, openLinkWithGate] = useParentalGate();
  // `run` counts page loads. iOS may end the page's process while the app is in
  // the background, which would leave a blank screen: load it again instead.
  const [page, setPage] = useState(() => ({ run: 0, boot: bootScript(readSaved(), SCENE) }));
  const reload = useCallback(
    () => setPage(p => ({ run: p.run + 1, boot: bootScript(readSaved(), SCENE) })),
    [],
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') web.current?.injectJavaScript('window.lull?.pause();true;');
    });
    // Never leave a player looking at the splash screen.
    const t = setTimeout(hideSplash, 4000);
    return () => { sub.remove(); clearTimeout(t); };
  }, []);

  const onMessage = useCallback(e => {
    const m = parseMessage(e.nativeEvent.data);
    if (!m) return;
    if (m.type === 'ready') hideSplash();
    else if (m.type === 'save') writeSaved(m.state);
    else if (m.type === 'haptic') buzz[m.kind]().catch(() => {});
    else if (m.type === 'open') openLinkWithGate(m.url);
  }, [openLinkWithGate]);

  return (
    <View style={styles.fill}>
      <StatusBar hidden />
      <WebView
        key={page.run}
        ref={web}
        style={styles.fill}
        source={{ html }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={r => mayLoad(r.url)}
        injectedJavaScriptBeforeContentLoaded={page.boot}
        onMessage={onMessage}
        onContentProcessDidTerminate={reload}
        // It is a game, not a document: no scrolling, selecting or link previews.
        scrollEnabled={false}
        bounces={false}
        textInteractionEnabled={false}
        allowsLinkPreview={false}
        dataDetectorTypes="none"
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        mediaPlaybackRequiresUserAction={false}
        webviewDebuggingEnabled={__DEV__}
      />
      {gate}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0a3440' },
});
