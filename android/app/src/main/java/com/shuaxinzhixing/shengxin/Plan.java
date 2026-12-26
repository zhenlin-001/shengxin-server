package com.shuaxinzhixing.shengxin;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * 到点提醒。页面每次改动都把接下来两周的提醒交过来存好，系统闹钟只排最近的一个，响完再排下一个。
 * 另外每半小时自己去服务器取一次，电脑上新加的日程，手机不打开也能响。
 */
final class Plan {
    private static final long HALF_HOUR = 1800000, LATE = 12 * 3600000L;

    private Plan() {}

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("plan", Context.MODE_PRIVATE);
    }

    private static JSONObject obj(String s) {
        try {
            return new JSONObject(s);
        } catch (JSONException | NullPointerException e) {
            return new JSONObject();
        }
    }

    private static JSONArray arr(String s) {
        try {
            return new JSONArray(s);
        } catch (JSONException | NullPointerException e) {
            return new JSONArray();
        }
    }

    static long millis(JSONObject o) {
        if (o.has("ms")) return o.optLong("ms");
        try {
            return LocalDateTime.parse(o.optString("at")).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        } catch (RuntimeException e) {
            return 0;
        }
    }

    /** 页面交来的新计划。退出登录时列表是空的，令牌也一起清掉。 */
    static synchronized void save(Context c, String json) {
        JSONObject o = obj(json);
        SharedPreferences.Editor e = sp(c).edit().putString("list", o.optJSONArray("list") == null ? "[]" : o.optJSONArray("list").toString());
        String token = o.optString("token");
        e.putString("token", token).putString("base", o.optString("base")).putString("bases", o.optJSONArray("bases") == null ? "[]" : o.optJSONArray("bases").toString());
        if (token.isEmpty()) e.putString("extra", "[]").putString("done", "[]");
        if (!sp(c).contains("last")) e.putLong("last", System.currentTimeMillis());
        e.apply();
        arm(c);
    }

    private static PendingIntent bell(Context c, String action) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Bell.class).setAction(action), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** 排最近的一个闹钟，再排半小时后去服务器取一次。 */
    static synchronized void arm(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long last = sp(c).getLong("last", System.currentTimeMillis()), next = Long.MAX_VALUE;
        for (String k : new String[] {"list", "extra"}) {
            JSONArray l = arr(sp(c).getString(k, "[]"));
            for (int i = 0; i < l.length(); i++) {
                long t = millis(l.optJSONObject(i) == null ? new JSONObject() : l.optJSONObject(i));
                if (t > last && t < next) next = t;
            }
        }
        PendingIntent ring = bell(c, "ring");
        am.cancel(ring);
        if (next != Long.MAX_VALUE) {
            long at = Math.max(next, System.currentTimeMillis() + 200);
            try {
                PendingIntent open = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, open), ring);        // 和闹钟同级，省电模式下也准时
            } catch (SecurityException e) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring);               // 没给准时权限，可能晚几分钟
            }
        }
        if (!sp(c).getString("token", "").isEmpty()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + HALF_HOUR, bell(c, "pull"));
        else am.cancel(bell(c, "pull"));
    }

    /** 到点了：上次响过之后、现在之前的都弹出来，返回弹了几条。关机太久的不补。 */
    static synchronized int ring(Context c) {
        int n = 0;
        long now = System.currentTimeMillis(), last = sp(c).getLong("last", now - 60000);
        JSONArray keep = new JSONArray();
        for (String k : new String[] {"list", "extra"}) {
            JSONArray l = arr(sp(c).getString(k, "[]"));
            for (int i = 0; i < l.length(); i++) {
                JSONObject o = l.optJSONObject(i);
                if (o == null) continue;
                long t = millis(o);
                if (t > last && t <= now + 500 && now - t < LATE && show(c, o)) n++;
                if (k.equals("extra") && t > now + 500) keep.put(o);
            }
        }
        sp(c).edit().putLong("last", now + 500).putString("extra", keep.toString()).apply();
        arm(c);
        return n;
    }

    /** 声音和震动由 Tone 放，渠道本身不出声。以前装过的继续用原来的渠道，免得手机把新渠道的弹窗关掉。 */
    static String channel(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel("remind") != null) return "remind";
        NotificationChannel ch = new NotificationChannel("remind2", "到点提醒", NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
        return "remind2";
    }

    private static String when(JSONObject o) {
        String d = o.optString("date"), t = o.optBoolean("allDay") ? "" : " " + o.optString("start") + (o.optString("end").isEmpty() ? "" : "–" + o.optString("end"));
        try {
            LocalDate x = LocalDate.parse(d);
            long n = ChronoUnit.DAYS.between(LocalDate.now(), x);
            return (n == 0 ? "今天" : n == 1 ? "明天" : n == 2 ? "后天" : x.getMonthValue() + "月" + x.getDayOfMonth() + "日") + t;
        } catch (RuntimeException e) {
            return t.trim();
        }
    }

    private static boolean show(Context c, JSONObject o) {
        String ch = channel(c);
        int n = o.optString("k").hashCode() | 1;
        String id = o.optString("id"), orig = o.optString("orig");
        Intent open = new Intent(c, MainActivity.class).setAction("com.shuaxinzhixing.shengxin.OPEN").putExtra("id", id).putExtra("orig", orig);
        Notification.Builder b = new Notification.Builder(c, ch).setSmallIcon(R.drawable.ic_note).setColor(0xFFE3B04B).setContentTitle(o.optString("title")).setContentText(when(o))
            .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setAutoCancel(true).setWhen(System.currentTimeMillis()).setShowWhen(true)
            .setContentIntent(PendingIntent.getActivity(c, n, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (!id.isEmpty()) for (String[] a : new String[][] {{"done:", "做完了"}, {"later:", "10 分钟后再叫"}}) {
            Intent i = new Intent(c, Bell.class).setAction(a[0] + o.optString("k")).putExtra("n", n).putExtra("item", o.toString());
            b.addAction(new Notification.Action.Builder(null, a[1], PendingIntent.getBroadcast(c, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        }
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.notify(n, b.build());
            return nm.areNotificationsEnabled();
        } catch (SecurityException e) {
            return false;      // 没给通知权限，设置页会提示
        }
    }

    static synchronized void later(Context c, String item, long ms) {
        try {
            JSONObject o = obj(item).put("ms", System.currentTimeMillis() + ms);
            sp(c).edit().putString("extra", arr(sp(c).getString("extra", "[]")).put(o).toString()).apply();
        } catch (JSONException e) {
            return;
        }
        arm(c);
    }

    /** 通知上点了“做完了”：先记在本机，再告诉服务器；没网就等下次打开应用时补上。 */
    static void done(Context c, String item, BroadcastReceiver.PendingResult r) {
        JSONObject o = obj(item), d = new JSONObject();
        synchronized (Plan.class) {
            try {
                d.put("id", o.optString("id")).put("orig", o.optString("orig"));
            } catch (JSONException e) {
                // 两个都是字符串，不会到这里
            }
            sp(c).edit().putString("done", arr(sp(c).getString("done", "[]")).put(d).toString()).apply();
        }
        new Thread(() -> {
            try {
                call(c, "/api/sx/done", d.toString());
                pullNow(c);
            } finally {
                r.finish();
            }
        }).start();
    }

    static synchronized String takeDone(Context c) {
        String s = sp(c).getString("done", "[]");
        sp(c).edit().putString("done", "[]").apply();
        return s;
    }

    static void pull(Context c, BroadcastReceiver.PendingResult r) {
        new Thread(() -> {
            try {
                pullNow(c);
            } finally {
                r.finish();
            }
        }).start();
    }

    private static void pullNow(Context c) {
        String now = LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES).toString();
        String s = call(c, "/api/sx/due?from=" + now.substring(0, 16), null);
        if (s == null) return;
        JSONArray l = obj(s).optJSONArray("list");
        if (l == null) return;
        synchronized (Plan.class) {
            sp(c).edit().putString("list", l.toString()).apply();
            arm(c);
        }
    }

    private static String call(Context c, String path, String body) {
        String token = sp(c).getString("token", ""), base = sp(c).getString("base", "");
        if (token.isEmpty()) return null;
        JSONArray all = arr(sp(c).getString("bases", "[]")), order = new JSONArray().put(base);
        for (int i = 0; i < all.length(); i++) if (!base.equals(all.optString(i))) order.put(all.optString(i));
        for (int i = 0; i < order.length(); i++) {
            String b = order.optString(i);
            if (!b.startsWith("https://")) continue;
            try {
                HttpURLConnection h = (HttpURLConnection) new URL(b + path).openConnection();
                h.setConnectTimeout(8000);
                h.setReadTimeout(10000);
                h.setUseCaches(false);
                h.setRequestProperty("Authorization", token);
                if (body != null) {
                    h.setDoOutput(true);
                    h.setRequestProperty("Content-Type", "application/json");
                    try (OutputStream out = h.getOutputStream()) {
                        out.write(body.getBytes(StandardCharsets.UTF_8));
                    }
                }
                int code = h.getResponseCode();
                if (code != 200) {
                    h.disconnect();
                    if (code < 500) return null;
                    continue;
                }
                ByteArrayOutputStream buf = new ByteArrayOutputStream();
                try (InputStream in = h.getInputStream()) {
                    byte[] x = new byte[8192];
                    for (int n; (n = in.read(x)) > 0; ) buf.write(x, 0, n);
                }
                return new String(buf.toByteArray(), StandardCharsets.UTF_8);
            } catch (IOException e) {
                // 换下一个地址
            }
        }
        return null;
    }
}
