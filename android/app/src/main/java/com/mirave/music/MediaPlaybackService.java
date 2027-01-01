package com.mirave.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MediaPlaybackService extends Service {
    public static final String CHANNEL_ID = "mirave_media_playback";
    public static final int NOTIFICATION_ID = 1001;

    public static final String ACTION_UPDATE = "com.mirave.music.ACTION_UPDATE";
    public static final String ACTION_SET_STATE = "com.mirave.music.ACTION_SET_STATE";
    public static final String ACTION_UPDATE_PROGRESS = "com.mirave.music.ACTION_UPDATE_PROGRESS";
    public static final String ACTION_PLAY_NATIVE = "com.mirave.music.ACTION_PLAY_NATIVE";
    public static final String ACTION_STOP_NATIVE = "com.mirave.music.ACTION_STOP_NATIVE";
    public static final String ACTION_MEDIA_EVENT = "com.mirave.music.MEDIA_EVENT";

    public static final String CMD_PLAY_PAUSE = "togglePlayPause";
    public static final String CMD_NEXT = "playNext";
    public static final String CMD_PREV = "playPrev";
    public static final String CMD_SEEK_TO = "seekFromNative";
    public static final String EVT_NATIVE_STARTED = "onNativeStarted";
    public static final String EVT_NATIVE_ENDED = "onNativeTrackEnded";
    public static final String EVT_NATIVE_ERROR = "onNativePlaybackError";
    public static final String EVT_NATIVE_PAUSED = "onNativePaused";
    public static final String EVT_NATIVE_RESUMED = "onNativeResumed";

    public static volatile boolean nativeActive = false;
    public static volatile long lastNativePositionMs = 0;

    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private MediaPlayer nativePlayer;
    private boolean nativePrepared = false;
    private int pendingSeekMs = 0;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private String currentTitle = "Mirave Music";
    private String currentArtist = "Mirave Audio";
    private String currentArtUrl = "";
    private Bitmap currentArtBitmap = null;
    private boolean isPlaying = false;
    private long currentPositionMs = 0;
    private long currentDurationMs = 0;
    private float currentPlaybackRate = 1.0f;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();

        mediaSession = new MediaSession(this, "MiraveMediaSession");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() { handlePlayPauseCommand(); }
            @Override
            public void onPause() { handlePlayPauseCommand(); }
            @Override
            public void onSkipToNext() { dispatchToWeb(CMD_NEXT); }
            @Override
            public void onSkipToPrevious() { dispatchToWeb(CMD_PREV); }
            @Override
            public void onSeekTo(long pos) { handleSeekToCommand(pos); }
        });
        mediaSession.setActive(true);

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MiraveMusic::PlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
        }

        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(mode, "MiraveMusic::PlaybackWifiLock");
            wifiLock.setReferenceCounted(false);
        }
    }

    private void handlePlayPauseCommand() {
        if (nativeActive && nativePlayer != null && nativePrepared) {
            try {
                if (nativePlayer.isPlaying()) {
                    lastNativePositionMs = nativePlayer.getCurrentPosition();
                    nativePlayer.pause();
                    isPlaying = false;
                    dispatchToWeb(EVT_NATIVE_PAUSED);
                } else {
                    nativePlayer.start();
                    isPlaying = true;
                    dispatchToWeb(EVT_NATIVE_RESUMED);
                }
                updateLocks();
                updateSessionState();
                startForegroundCompat(buildNotification());
                return;
            } catch (Exception ignored) {}
        }
        dispatchToWeb(CMD_PLAY_PAUSE);
    }

    private void handleSeekToCommand(long posMs) {
        long clamped = Math.max(0L, posMs);
        if (currentDurationMs > 0 && clamped > currentDurationMs) {
            clamped = currentDurationMs;
        }
        currentPositionMs = clamped;
        if (nativeActive && nativePlayer != null && nativePrepared) {
            try {
                nativePlayer.seekTo((int) clamped);
                lastNativePositionMs = clamped;
                updateSessionState();
                return;
            } catch (Exception ignored) {}
        }
        updateSessionState();
        Intent b = new Intent(ACTION_MEDIA_EVENT);
        b.setPackage(getPackageName());
        b.putExtra("cmd", CMD_SEEK_TO);
        b.putExtra("seekMs", clamped);
        sendBroadcast(b);
    }

    private void startNativeMediaPlayer(String streamUrl, int seekMs) {
        releaseNativePlayer(false);
        if (streamUrl == null || !streamUrl.startsWith("https://")) {
            dispatchToWeb(EVT_NATIVE_ERROR);
            return;
        }
        nativeActive = true;
        nativePrepared = false;
        pendingSeekMs = Math.max(0, seekMs);
        lastNativePositionMs = pendingSeekMs;
        isPlaying = true;

        try {
            MediaPlayer mp = new MediaPlayer();
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            );
            Map<String, String> headers = new HashMap<>();
            headers.put("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36");
            mp.setDataSource(getApplicationContext(), Uri.parse(streamUrl), headers);
            mp.setOnPreparedListener(player -> {
                if (player != nativePlayer) return;
                nativePrepared = true;
                try { player.setVolume(1.0f, 1.0f); } catch (Exception ignored) {}
                player.start();
                int dur = 0;
                try { dur = player.getDuration(); } catch (Exception ignored) {}
                if (pendingSeekMs > 500 && (dur <= 0 || pendingSeekMs < dur - 500)) {
                    try { player.seekTo(pendingSeekMs); } catch (Exception ignored) {}
                }
                isPlaying = true;
                if (dur > 0 && dur >= currentDurationMs - 5000) currentDurationMs = dur;
                updateLocks();
                updateSessionState();
                startForegroundCompat(buildNotification());
                dispatchToWeb(EVT_NATIVE_STARTED);
            });
            mp.setOnCompletionListener(player -> {
                if (player != nativePlayer) return;
                lastNativePositionMs = 0;
                nativePrepared = false;
                dispatchToWeb(EVT_NATIVE_ENDED);
            });
            mp.setOnErrorListener((player, what, extra) -> {
                if (player != nativePlayer) return true;
                releaseNativePlayer(false);
                dispatchToWeb(EVT_NATIVE_ERROR);
                return true;
            });
            nativePlayer = mp;
            mp.prepareAsync();
        } catch (Exception e) {
            releaseNativePlayer(false);
            dispatchToWeb(EVT_NATIVE_ERROR);
        }
    }

    private void releaseNativePlayer(boolean savePosition) {
        if (nativePlayer != null) {
            try {
                if (savePosition && nativePrepared) {
                    lastNativePositionMs = nativePlayer.getCurrentPosition();
                }
                if (nativePlayer.isPlaying()) {
                    nativePlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                nativePlayer.release();
            } catch (Exception ignored) {}
            nativePlayer = null;
        }
        nativePrepared = false;
        nativeActive = false;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            String action = intent.getAction();
            if (ACTION_UPDATE.equals(action)) {
                String t = intent.getStringExtra("title");
                String a = intent.getStringExtra("artist");
                String art = intent.getStringExtra("artUrl");
                isPlaying = intent.getBooleanExtra("playing", isPlaying);
                if (t != null && !t.isEmpty()) {
                    if (!t.equals(currentTitle)) {
                        currentPositionMs = 0;
                        currentDurationMs = 0;
                    }
                    currentTitle = t;
                }
                if (a != null && !a.isEmpty()) currentArtist = a;
                if (art != null && !art.equals(currentArtUrl)) {
                    currentArtUrl = art;
                    currentArtBitmap = null;
                    loadArtworkAsync(art);
                }
            } else if (ACTION_SET_STATE.equals(action)) {
                if (!nativeActive) {
                    isPlaying = intent.getBooleanExtra("playing", false);
                }
            } else if (ACTION_UPDATE_PROGRESS.equals(action)) {
                long posMs = intent.getLongExtra("positionMs", -1L);
                long durMs = intent.getLongExtra("durationMs", -1L);
                float rate = intent.getFloatExtra("playbackRate", 1.0f);
                if (posMs >= 0) currentPositionMs = posMs;
                if (durMs > 0) currentDurationMs = durMs;
                if (rate > 0.1f) currentPlaybackRate = rate;
                updateSessionState();
                return START_NOT_STICKY;
            } else if (ACTION_PLAY_NATIVE.equals(action)) {
                String t = intent.getStringExtra("title");
                String a = intent.getStringExtra("artist");
                String art = intent.getStringExtra("artUrl");
                String streamUrl = intent.getStringExtra("streamUrl");
                int posMs = intent.getIntExtra("positionMs", 0);
                if (t != null && !t.isEmpty()) {
                    if (!t.equals(currentTitle)) {
                        currentPositionMs = 0;
                        currentDurationMs = 0;
                    }
                    currentTitle = t;
                }
                if (a != null && !a.isEmpty()) currentArtist = a;
                if (art != null && !art.equals(currentArtUrl)) {
                    currentArtUrl = art;
                    currentArtBitmap = null;
                    loadArtworkAsync(art);
                }
                startNativeMediaPlayer(streamUrl, posMs);
            } else if (ACTION_STOP_NATIVE.equals(action)) {
                releaseNativePlayer(true);
            } else if (CMD_PLAY_PAUSE.equals(action)) {
                handlePlayPauseCommand();
            } else if (CMD_NEXT.equals(action) || CMD_PREV.equals(action)) {
                dispatchToWeb(action);
            }
        }

        updateLocks();
        updateSessionState();
        Notification notif = buildNotification();
        startForegroundCompat(notif);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIFICATION_ID, notif);
        return START_NOT_STICKY;
    }

    private void startForegroundCompat(Notification notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void updateLocks() {
        try {
            if (isPlaying) {
                if (wakeLock != null) wakeLock.acquire(); // membatalkan batas 60 detik
                if (wifiLock != null && !wifiLock.isHeld()) wifiLock.acquire();
            } else {
                // Jeda antar lagu: tahan CPU 60 detik supaya lagu berikutnya sempat dimuat saat layar mati
                if (wakeLock != null && wakeLock.isHeld()) wakeLock.acquire(60_000L);
            }
        } catch (Exception ignored) {}
    }

    private void updateSessionState() {
        if (mediaSession == null) return;
        long actions = PlaybackState.ACTION_PLAY
            | PlaybackState.ACTION_PAUSE
            | PlaybackState.ACTION_PLAY_PAUSE
            | PlaybackState.ACTION_SKIP_TO_NEXT
            | PlaybackState.ACTION_SKIP_TO_PREVIOUS
            | PlaybackState.ACTION_SEEK_TO;

        long pos = (nativeActive && nativePlayer != null && nativePrepared)
            ? nativePlayer.getCurrentPosition()
            : currentPositionMs;
        long dur = currentDurationMs;
        if (nativeActive && nativePlayer != null && nativePrepared) {
            try {
                int nd = nativePlayer.getDuration();
                if (nd > 0 && nd >= currentDurationMs - 5000) dur = nd;
            } catch (Exception ignored) {}
        }

        float speed = isPlaying ? Math.max(0.25f, currentPlaybackRate) : 0.0f;
        PlaybackState state = new PlaybackState.Builder()
            .setActions(actions)
            .setState(isPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                Math.max(0L, pos), speed)
            .build();
        mediaSession.setPlaybackState(state);

        MediaMetadata.Builder meta = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, "Mirave Music");
        if (dur > 0) {
            meta.putLong(MediaMetadata.METADATA_KEY_DURATION, dur);
        }
        if (currentArtBitmap != null) {
            meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, currentArtBitmap);
        }
        mediaSession.setMetadata(meta.build());
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent prevPi = serviceActionIntent(CMD_PREV, 1);
        PendingIntent playPausePi = serviceActionIntent(CMD_PLAY_PAUSE, 2);
        PendingIntent nextPi = serviceActionIntent(CMD_NEXT, 3);

        Notification.Builder builder = new Notification.Builder(this, CHANNEL_ID)
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(contentIntent)
            .setOngoing(isPlaying)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(
                android.R.drawable.ic_media_previous, "Prev", prevPi).build())
            .addAction(new Notification.Action.Builder(
                isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "Pause" : "Play", playPausePi).build())
            .addAction(new Notification.Action.Builder(
                android.R.drawable.ic_media_next, "Next", nextPi).build())
            .setStyle(new Notification.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2));

        if (currentArtBitmap != null) {
            builder.setLargeIcon(currentArtBitmap);
        }
        return builder.build();
    }

    private PendingIntent serviceActionIntent(String cmd, int reqCode) {
        Intent i = new Intent(this, MediaPlaybackService.class);
        i.setAction(cmd);
        return PendingIntent.getService(
            this, reqCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void dispatchToWeb(String cmd) {
        Intent b = new Intent(ACTION_MEDIA_EVENT);
        b.setPackage(getPackageName());
        b.putExtra("cmd", cmd);
        sendBroadcast(b);
    }

    private void loadArtworkAsync(final String urlStr) {
        if (urlStr == null || !urlStr.startsWith("https://")) return;
        executor.execute(() -> {
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("User-Agent", "MiraveMusic/2.0 (Android)");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(5000);
                conn.setDoInput(true);
                conn.connect();
                try (InputStream is = conn.getInputStream()) {
                    Bitmap bmp = BitmapFactory.decodeStream(is);
                    if (bmp != null && urlStr.equals(currentArtUrl)) {
                        currentArtBitmap = bmp;
                        updateSessionState();
                        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                        if (nm != null) nm.notify(NOTIFICATION_ID, buildNotification());
                    }
                }
            } catch (Exception ignored) {}
        });
    }

    private void createNotificationChannel() {
        NotificationChannel ch = new NotificationChannel(
            CHANNEL_ID, "Mirave Music Playback", NotificationManager.IMPORTANCE_LOW
        );
        ch.setShowBadge(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.createNotificationChannel(ch);
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopPlaybackService();
        super.onTaskRemoved(rootIntent);
    }

    private void stopPlaybackService() {
        isPlaying = false;
        releaseNativePlayer(false);
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        } catch (Exception ignored) {}
        if (mediaSession != null) {
            try { mediaSession.setActive(false); } catch (Exception ignored) {}
        }
        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        releaseNativePlayer(false);
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        } catch (Exception ignored) {}
        if (mediaSession != null) mediaSession.release();
        executor.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
