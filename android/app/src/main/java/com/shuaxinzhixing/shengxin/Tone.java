package com.shuaxinzhixing.shengxin;

import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;

/**
 * 提示音和震动自己放，不靠通知渠道：华为、荣耀对自己下载的应用常把通知设成不响不震。
 * 响铃状态：响铃加震动；静音或震动状态：只震动；勿扰：到点只弹通知。
 */
final class Tone {
    private static final AudioAttributes SOUND = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    private static final AudioAttributes BUZZ = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build();      // 静音时系统只放行这一类震动

    private Tone() {}

    private static boolean loud(Context c) {
        return c.getSystemService(AudioManager.class).getRingerMode() == AudioManager.RINGER_MODE_NORMAL;
    }

    /** 到点提醒。放完（或放不出来）调用 end，只调一次。 */
    static void remind(Context c, Runnable end) {
        int f = c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        boolean dnd = f > NotificationManager.INTERRUPTION_FILTER_ALL, sound = !dnd && loud(c);
        Log.i("sx-tone", "remind sound=" + sound + " buzz=" + !dnd);
        if (!dnd) buzz(c, new long[] {0, 400, 200, 400, 500, 400});
        if (sound) play(c, R.raw.remind, end);
        else new Handler(Looper.getMainLooper()).postDelayed(end, dnd ? 0 : 2200);
    }

    /** 打勾：响铃状态“叮”一声加轻轻一震，静音时只轻轻一震。 */
    static void done(Context c) {
        boolean sound = loud(c);
        Log.i("sx-tone", "done sound=" + sound);
        buzz(c, new long[] {0, sound ? 25 : 45});
        if (sound) play(c, R.raw.done, () -> { });
    }

    private static void buzz(Context c, long[] p) {
        try {
            Vibrator v = c.getSystemService(Vibrator.class);
            if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createWaveform(p, -1), BUZZ);
        } catch (RuntimeException e) {
            Log.w("sx-tone", "buzz", e);
        }
    }

    private static void play(Context c, int res, Runnable end) {
        Handler h = new Handler(Looper.getMainLooper());
        boolean[] over = {false};
        MediaPlayer[] box = {null};
        Runnable stop = () -> {
            if (over[0]) return;
            over[0] = true;
            if (box[0] != null) box[0].release();
            end.run();
        };
        try {
            MediaPlayer m = MediaPlayer.create(c, res, SOUND, c.getSystemService(AudioManager.class).generateAudioSessionId());
            box[0] = m;
            if (m == null) {
                stop.run();
                return;
            }
            m.setOnCompletionListener(x -> h.post(stop));
            m.setOnErrorListener((x, a, b) -> h.post(stop));
            m.start();
            h.postDelayed(stop, 5000);
        } catch (RuntimeException e) {
            Log.w("sx-tone", "play", e);
            stop.run();
        }
    }
}
