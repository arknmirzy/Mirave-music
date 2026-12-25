package com.mirave.music;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private BroadcastReceiver mediaActionReceiver;

    private class MiraveMediaBridge {
        @JavascriptInterface
        public void updateMetadata(String title, String artist, String artUrl, boolean playing) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_UPDATE);
            i.putExtra("title", title);
            i.putExtra("artist", artist);
            i.putExtra("artUrl", artUrl);
            i.putExtra("playing", playing);
            ContextCompat.startForegroundService(MainActivity.this, i);
        }

        @JavascriptInterface
        public void setPlaybackState(boolean playing) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_STATE);
            i.putExtra("playing", playing);
            ContextCompat.startForegroundService(MainActivity.this, i);
        }

        @JavascriptInterface
        public void updateProgress(long positionMs, long durationMs, float playbackRate) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_UPDATE_PROGRESS);
            i.putExtra("positionMs", positionMs);
            i.putExtra("durationMs", durationMs);
            i.putExtra("playbackRate", playbackRate);
            try {
                startService(i);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void startNativeBackground(String streamUrl, String title, String artist, String artUrl, int positionMs) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_PLAY_NATIVE);
            i.putExtra("streamUrl", streamUrl);
            i.putExtra("title", title);
            i.putExtra("artist", artist);
            i.putExtra("artUrl", artUrl);
            i.putExtra("positionMs", positionMs);
            ContextCompat.startForegroundService(MainActivity.this, i);
        }

        @JavascriptInterface
        public long stopNativeBackground() {
            long pos = MediaPlaybackService.lastNativePositionMs;
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_STOP_NATIVE);
            startService(i);
            return pos;
        }

        @JavascriptInterface
        public long getNativePositionMs() {
            return MediaPlaybackService.lastNativePositionMs;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1002
                );
            }
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            WebSettings settings = wv.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setAllowFileAccessFromFileURLs(false);
            settings.setAllowUniversalAccessFromFileURLs(false);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            }
            wv.addJavascriptInterface(new MiraveMediaBridge(), "MiraveMediaBridge");
        }

        mediaActionReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String cmd = intent.getStringExtra("cmd");
                if (cmd == null || getBridge() == null || getBridge().getWebView() == null) return;
                if (MediaPlaybackService.CMD_SEEK_TO.equals(cmd)) {
                    long seekMs = intent.getLongExtra("seekMs", -1L);
                    if (seekMs >= 0 && seekMs <= 86_400_000L) {
                        double seekSec = seekMs / 1000.0;
                        if (Double.isFinite(seekSec)) {
                            getBridge().getWebView().post(() ->
                                getBridge().getWebView().evaluateJavascript(
                                    "(function(){ if(window.player && window.player.seek) window.player.seek(" + seekSec + "); })()",
                                    null
                                )
                            );
                        }
                    }
                    return;
                }
                if (!MediaPlaybackService.CMD_PLAY_PAUSE.equals(cmd)
                    && !MediaPlaybackService.CMD_NEXT.equals(cmd)
                    && !MediaPlaybackService.CMD_PREV.equals(cmd)
                    && !MediaPlaybackService.EVT_NATIVE_STARTED.equals(cmd)
                    && !MediaPlaybackService.EVT_NATIVE_ENDED.equals(cmd)
                    && !MediaPlaybackService.EVT_NATIVE_ERROR.equals(cmd)
                    && !MediaPlaybackService.EVT_NATIVE_PAUSED.equals(cmd)
                    && !MediaPlaybackService.EVT_NATIVE_RESUMED.equals(cmd)) {
                    return;
                }
                getBridge().getWebView().post(() ->
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ if(window.player && window.player['" + cmd + "']) window.player['" + cmd + "'](); })()",
                        null
                    )
                );
            }
        };
        IntentFilter filter = new IntentFilter(MediaPlaybackService.ACTION_MEDIA_EVENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(mediaActionReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(mediaActionReceiver, filter);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ return window.miraveHandleBack ? window.miraveHandleBack() : false; })()",
                        result -> {
                            if (!"true".equals(result)) {
                                moveTaskToBack(true);
                            }
                        }
                    );
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
    }

    @Override
    public void onPause() {
        super.onPause();
        // Keep WebView media playback & timers active when app is backgrounded or screen is locked
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            wv.onResume();
            wv.resumeTimers();
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            wv.onResume();
            wv.resumeTimers();
        }
    }

    @Override
    public void onDestroy() {
        if (mediaActionReceiver != null) {
            try { unregisterReceiver(mediaActionReceiver); } catch (Exception ignored) {}
        }
        if (isFinishing()) {
            try { stopService(new Intent(this, MediaPlaybackService.class)); } catch (Exception ignored) {}
        }
        super.onDestroy();
    }
}
